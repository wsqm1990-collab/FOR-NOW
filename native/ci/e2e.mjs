// Walks through the installed app on the emulator through Chrome DevTools (the debug build
// allows it) and checks the native parts: the session service with the screen off, Switch, the
// voice, the nap alarm ringing on time, the deep link from the widget/tile, the night screen and
// the automatic update. Writes results.json, summary.txt and screenshots.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const OUT = process.argv[2] || 'test-out';
const PKG = process.argv[3] || 'com.wsqm1990.fornow';
const UP = Number(process.argv[4] || 0);
const SHELL_ID = process.argv[5] || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const adb = (...a) => (spawnSync('adb', a, { encoding: 'utf8', maxBuffer: 64 << 20 }).stdout || '');
const results = [];
function check(name, ok, info, fatal = true) {
  results.push({ name, ok: !!ok, fatal, info: info === undefined ? null : info });
  console.log(`${ok ? 'PASS' : fatal ? 'FAIL' : 'WARN'} ${name}${info === undefined ? '' : ' — ' + JSON.stringify(info).slice(0, 400)}`);
}
function screen(name) {
  const r = spawnSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64 << 20 });
  if (r.stdout && r.stdout.length > 1000) fs.writeFileSync(`${OUT}/${name}.png`, r.stdout);
}
const logcat = () => adb('logcat', '-d', '-s', 'ForNow:*');
let parte = 0;
/* the full log is saved before every clear, so nothing is lost for diagnosis */
function limparLog() { fs.writeFileSync(`${OUT}/logcat-part${++parte}.txt`, adb('logcat', '-d')); adb('logcat', '-c'); }

class CDP {
  constructor(url) { this.url = url; this.id = 0; this.pending = new Map(); this.events = []; }
  open() {
    return new Promise((res, rej) => {
      this.ws = new WebSocket(this.url);
      this.ws.onopen = () => res();
      this.ws.onerror = e => rej(new Error('websocket error ' + (e && e.message)));
      this.ws.onmessage = e => {
        const m = JSON.parse(e.data);
        if (m.id && this.pending.has(m.id)) { const p = this.pending.get(m.id); this.pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
        else this.events.push(m);
      };
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => { this.pending.set(id, { res, rej }); setTimeout(() => { if (this.pending.has(id)) { this.pending.delete(id); rej(new Error('timeout ' + method)); } }, 30000); });
  }
  close() { try { this.ws.close(); } catch { /* closed */ } }
}

let cdp = null;
const todosEventos = [];
async function connect() {
  if (cdp) { todosEventos.push(...cdp.events); cdp.close(); }
  for (let i = 0; i < 40; i++) {
    const pid = adb('shell', 'pidof', PKG).trim().split(/\s+/)[0];
    /* a big APK can still be finishing its install and the system restarts the app: open it again */
    if (!pid && (i === 8 || i === 20 || i === 32)) adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`);
    if (pid) {
      adb('forward', '--remove-all');
      adb('forward', 'tcp:9222', `localabstract:webview_devtools_remote_${pid}`);
      try {
        const list = await (await fetch('http://127.0.0.1:9222/json')).json();
        const paginas = list.filter(t => t.type === 'page');
        if (paginas.length > 1) console.log('note: ' + paginas.length + ' pages in the app: ' + paginas.map(t => t.url).join(', '));
        const page = list.find(t => t.type === 'page' && /localhost/.test(t.url));
        if (page) {
          cdp = new CDP(page.webSocketDebuggerUrl);
          await cdp.open();
          await cdp.send('Runtime.enable');
          return page;
        }
      } catch { /* not ready */ }
    }
    await sleep(1000);
  }
  throw new Error('could not reach the app WebView');
}
async function ev(expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
  return r.result.value;
}
const q = s => JSON.stringify(s);
const click = async (sel, wait = 300) => { await ev(`(() => { const el = document.querySelector(${q(sel)}); if (!el) throw new Error('missing ' + ${q(sel)}); el.click(); return true; })()`); await sleep(wait); };
async function waitFor(expr, ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(expr)) return true; } catch { /* page busy */ } await sleep(300); }
  return false;
}
const A = (a, extra = '') => `[data-a="${a}"]${extra}`;
const pronto = () => waitFor(`typeof window.FN_BUILD === 'number' && typeof Sessao === 'object' && !!document.querySelector('#app section')`, 40000);
const estadoGuia = () => ev(`Nat.call('guiaState')`);
// every button stays on screen with its words inside (the emulator screen is small, like a phone
// with a big display-size setting)
const FORA = `(() => { const W = innerWidth, out = [];
  if (document.documentElement.scrollWidth > W + 1) out.push('page scrolls sideways');
  for (const el of document.querySelectorAll('button, .btn, .chip, a')) {
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    const n = (el.dataset.a || el.tagName) + ' ' + el.textContent.trim().slice(0, 24);
    if (r.left < -1 || r.right > W + 1) out.push(n + ' off screen'); else if (el.scrollWidth > el.clientWidth + 2) out.push(n + ' cut');
  } return out; })()`;
async function cabe(nome) { const r = await ev(FORA); check(`${nome}: every button fits on screen`, r.length === 0, r); }

async function main() {
  await connect();
  check('app opens to the home screen', await pronto() && await waitFor(`!!document.querySelector('[data-a="pico"]')`, 20000));
  check('native bridge is on', await ev('Nat.on'), await ev('({ build: window.FN_BUILD, lang: LANG, ua: navigator.userAgent })'));
  const info = await ev(`Nat.call('info')`);
  check('the APK carries the same native fingerprint as version.json (so page updates reach it)', info && info.shellId && info.shellId === SHELL_ID, { app: info && info.shellId, release: SHELL_ID });
  await sleep(6000);
  check('the page is listening to Android\'s events', await waitFor(`Nat.call('ouvintes').then(o => o.guia && o.alarme && o.launch)`, 8000), await ev(`Nat.call('ouvintes')`));
  check('English is the main language', (await ev(`document.querySelector('[data-a="pico"]').textContent.trim()`)) === "It's hard right now");
  check('screen size', true, await ev('({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio })'));
  await cabe('home');
  screen('01-home');

  // ---- spike: one tap, the first sentence right away, the service keeps the timeline
  // (with the phone's own voice here, to test text-to-speech; the recorded voices come later)
  await ev(`setPref('vozTipo', 'android')`);
  const t0 = Date.now();
  await click(A('pico'), 200);
  const primeira = await waitFor(`Sessao.fase === 'guia' && (document.querySelector('#instr') || {}).textContent === 'Feel where your feet meet the floor.'`, 3000);
  check('spike shows the first sentence within 3 s of the tap', primeira, Date.now() - t0);
  const st1 = await (async () => { for (let i = 0; i < 20; i++) { const s = await estadoGuia(); if (s && s.running) return s; await sleep(250); } return await estadoGuia(); })();
  check('the session runs in the Android service', st1 && st1.running, st1);
  await cabe('spike');
  screen('02-spike');
  adb('shell', 'cmd', 'statusbar', 'expand-notifications'); await sleep(1500); screen('03-spike-notification'); adb('shell', 'cmd', 'statusbar', 'collapse'); await sleep(500);
  const notifs = adb('shell', 'dumpsys', 'notification', '--noredact');
  check('the session notification is neutral (no session details)', notifs.includes(PKG) && !/Feel where your feet/.test(notifs), null, false);

  // screen off: the voice keeps going from the service
  limparLog();
  adb('shell', 'input', 'keyevent', 'KEYCODE_HOME'); await sleep(1500);
  adb('shell', 'input', 'keyevent', 'KEYCODE_POWER');
  await sleep(30000);
  const lc1 = logcat();
  fs.writeFileSync(`${OUT}/logcat-background.txt`, lc1);
  const falas = (lc1.match(/fala result=\d/g) || []).length;
  check('with the screen off, the session kept speaking', falas >= 2, { falas }, false);
  check('text-to-speech accepted the sentences', /fala result=0/.test(lc1), (lc1.match(/tts init status=-?\d+|fala result=-?\d+/g) || []).slice(0, 6), false);
  adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP'); await sleep(800);
  adb('shell', 'wm', 'dismiss-keyguard'); await sleep(800);
  adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`); await sleep(2500);
  await connect(); await pronto();
  check('back in the app, the same session is still on', await waitFor(`Sessao.ativa && Sessao.modo === 'pico'`, 8000));

  // Switch: no menu; from breathing straight back to the surroundings
  await ev(`(() => { if (Sessao.fase !== 'guia') Sessao.tocar('ambiente'); return true; })()`); await sleep(500);
  const antes = await ev('Sessao.tec');
  await click(A('sTrocar'), 800);
  const depois = await ev('Sessao.tec');
  check('Switch changes the technique at once', antes !== depois, { antes, depois });
  const st2 = await estadoGuia();
  check('the new technique is playing on the phone', st2 && st2.running && st2.id === (await ev('Guia.g && Guia.g.id')), st2);
  screen('04-switch');
  await click(A('sSair'), 1000);
  const st3 = await estadoGuia();
  check('Leave stops the session on the phone', st3 && !st3.running, st3);
  check('history keeps the session as "left before the end"', await ev(`(() => { const h = Hist.todos(); const r = h[h.length - 1]; return r && r.saida === 'saiu' && r.resp === null; })()`));

  // ---- peace with a sound: pause and resume reach the service
  await click(A('pazAbrir')); await click(A('paz', '[data-v="somLongo"]'), 1500);
  await click(A('sPausar'), 800);
  const p1 = await estadoGuia();
  check('pause reaches the phone', p1 && p1.pausadoEm > 0, p1);
  await cabe('peace, paused');
  await click(A('sContinuar'), 800);
  const p2 = await estadoGuia();
  check('resume reaches the phone', p2 && p2.running && p2.pausadoEm === 0, p2);
  screen('05-peace');
  await click(A('sSair'), 800);

  // ---- nap: never claims an alarm Android did not confirm
  await click(A('cochilo'), 1500);
  const semPermissao = await ev(`!!document.querySelector('[data-a="cochiloAutorizar"]') || !!document.querySelector('[data-a="cochiloComecar"]')`);
  check('nap screen shows either Start or the honest "not guaranteed" panel', semPermissao);
  await cabe('nap');
  const dia = await ev(`(() => { const p = Dia.plano('cochilo'); return p && { nome: p.nome, vs: p.camadas.map(c => c.v) }; })()`);
  check("the nap screen shows today's pick, built from sounds on the phone", dia && dia.vs.length && await ev(`!!document.querySelector('.cartao.dia')`), dia, false);
  screen('06-nap-before');
  adb('shell', 'appops', 'set', PKG, 'SCHEDULE_EXACT_ALARM', 'allow');
  adb('shell', 'pm', 'grant', PKG, 'android.permission.POST_NOTIFICATIONS');
  await ev('Coch.checar()'); await sleep(800);
  check('with permission, Start appears', await ev(`!!document.querySelector('[data-a="cochiloComecar"]')`), await ev('Coch.st'));
  screen('07-nap-ready');
  await click(A('voltar'), 500);

  // the real alarm, with the screen off: rings on time, the Turn off screen comes up
  limparLog();
  const alvo = Date.now() + 40000;
  const ag = await ev(`Nat.call('alarmeAgendar', { at: ${alvo}, tipo: 'teste' })`);
  check('Android confirmed the test alarm', ag && ag.ok && ag.confirmado, ag);
  const dumpAlarm = adb('shell', 'dumpsys', 'alarm');
  check('the alarm is an alarm clock in Android', dumpAlarm.includes(PKG), null, false);
  adb('shell', 'input', 'keyevent', 'KEYCODE_HOME'); await sleep(1000);
  adb('shell', 'input', 'keyevent', 'KEYCODE_POWER');
  let tocou = null;
  for (let i = 0; i < 40 && !tocou; i++) {
    await sleep(2000);
    const lc = logcat();
    const m = lc.match(/alarme tocou tipo=teste previsto=(\d+) real=(\d+)/);
    if (m) tocou = { previsto: +m[1], real: +m[2], atraso: +m[2] - +m[1] };
  }
  check('the test alarm rang', !!tocou, tocou);
  check('it rang within 10 s of the time', tocou && Math.abs(tocou.atraso) <= 10000, tocou, false);
  await sleep(2500);
  screen('08-alarm-ringing');
  const topo = adb('shell', 'dumpsys', 'activity', 'activities');
  check('the Turn off screen opened over the lock screen', /AlarmeActivity/.test(topo), null, false);
  adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP'); await sleep(500);
  adb('shell', 'wm', 'dismiss-keyguard'); await sleep(500);
  adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`); await sleep(2500);
  await connect(); await pronto();
  check('opening the app while it rings shows the Turn off screen', await waitFor(`S.tela === 'alarme'`, 6000), await ev('S.tela'));
  screen('08b-alarm-in-app');
  const tocando = await ev(`Nat.call('alarmeStatus').then(s => s.tocando)`);
  check('the alarm is still ringing until it is turned off', tocando, null, false);
  await ev(`Nat.call('alarmeDesligar')`); await sleep(1500);
  check('Turn off stops the alarm', !(await ev(`Nat.call('alarmeStatus').then(s => s.tocando)`)));
  check('the page left the alarm screen', await waitFor(`S.tela !== 'alarme' && !S.alarmeTocando`, 5000), await ev('S.tela'));
  const log = await ev(`Nat.call('alarmeLog').then(r => r.itens)`);
  check('the diagnostics log has predicted, rang and turned off', log && log.some(x => x.tipo === 'teste' && x.tocou && x.desligado), log && log.slice(-2));
  fs.writeFileSync(`${OUT}/logcat-alarm.txt`, logcat());
  await ev(`(() => { S.tela = 'inicio'; render(); return true; })()`);

  // ---- the widget, tile and shortcuts open the session straight away (fornow://pico)
  // First drop the page's listeners, as Capacitor does when a page start runs late: the tap must
  // still work, because the page asks for the action itself when it comes back to the front.
  await ev(`Nat.call('removeAllListeners')`);
  check('listeners dropped for the test (as a late page start does)', await ev(`Nat.call('ouvintes').then(o => !o.guia && !o.alarme && !o.launch)`), null, false);
  adb('shell', 'input', 'keyevent', 'KEYCODE_HOME'); await sleep(1000);
  adb('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', 'fornow://pico', '-n', `${PKG}/.MainActivity`); await sleep(2500);
  await connect(); await pronto();
  check('fornow://pico (widget, tile, shortcut) starts the session', await waitFor(`Sessao.ativa && Sessao.modo === 'pico' && S.tela === 'sessao'`, 6000));
  check('the page added its listeners back', await waitFor(`Nat.call('ouvintes').then(o => o.guia && o.alarme && o.launch)`, 6000), await ev(`Nat.call('ouvintes')`));
  screen('09-from-widget');
  await ev(`(() => { Sessao.sair(); return true; })()`); await sleep(600);
  const pkgInfo = adb('shell', 'dumpsys', 'package', PKG);
  check('the quick settings tile and the widget are installed', /PicoTile/.test(pkgInfo) && /PicoWidget/.test(pkgInfo), null, false);

  // ---- night: dark and dim, no questions
  await click(A('madrugada'), 1200);
  check('night screen is dark', (await ev(`document.documentElement.dataset.noite`)) === '1');
  await cabe('night');
  screen('10-night');
  await click(A('madVoltar'), 600);

  // ---- the recorded English voice (a calm human voice, no longer the phone's)
  await ev(`(() => { setPref('vozTipo', 'feminina'); S.tela = 'inicio'; render(); })()`); await sleep(500);
  limparLog();
  await click(A('pico'), 7000);
  let lce = logcat();
  check('English speaks with the recorded voice', /clip midia\/voz-en\/feminina\//.test(lce), (lce.match(/(clip|som|fala) [^\n]+/g) || []).slice(0, 6));
  check('no English recording failed to open', !/W ForNow.*(asset|clip) midia/.test(lce), (lce.match(/W ForNow[^\n]+/g) || []).slice(0, 4), false);
  await click(A('sSair'), 800);

  // ---- languages
  await click(A('ajustes'), 600); await click(A('ajLang', '[data-v="pt"]'), 600); await click(A('voltar'), 400);
  check('Portuguese works', (await ev(`document.querySelector('[data-a="pico"]').textContent.trim()`)) === 'Está difícil agora');
  await cabe('Portuguese home');
  screen('11-home-pt');

  // ---- the recordings: human voice (Portuguese), breathing with its music, songs that follow one another
  check('the recordings are inside the app', !!(info && info.midia), info);
  limparLog();
  await click(A('pico'), 7000);
  let lcv = logcat();
  check('Portuguese speaks with the recorded voice', /clip midia\/voz\/feminina\//.test(lcv), (lcv.match(/(clip|som) [^\n]+/g) || []).slice(0, 6));
  check('no recording failed to open', !/W ForNow.*(asset|clip) midia/.test(lcv), (lcv.match(/W ForNow[^\n]+/g) || []).slice(0, 4), false);
  await click(A('sSair'), 800);

  await ev(`(() => { S.tela = 'respirar'; render(); })()`); await sleep(600);
  await cabe('breathing list');
  screen('12-breathe');
  limparLog();
  await click(A('respComecar', '[data-v="coerente"]'), 12000);
  const stR = await ev(`Nat.call('guiaState')`);
  check('breathing runs in the Android service', stR && stR.running, stR);
  let lcr = logcat();
  check('breathing plays its background sound (real waves)', /som midia\/sons\/N02\.ogg/.test(lcr), (lcr.match(/(clip|som) [^\n]+/g) || []).slice(0, 6));
  check('the voice guides the breathing', /clip midia\/voz\/feminina\//.test(lcr), null, false);
  await sleep(4000);
  lcr = logcat();
  const clipDois = await ev(`VOZ_PT.feminina['Dois.']`), clipInspire = await ev(`VOZ_PT.feminina['Inspire.']`);
  check('the voice says the phase with the recorded voice ("Inspire"), with no counting', !!clipInspire && lcr.includes('clip ' + clipInspire) && !(clipDois && lcr.includes('clip ' + clipDois)),
    (lcr.match(/clip [^\n]+/g) || []).slice(-6), false);
  await cabe('breathing session');
  screen('13-breathe-session');
  await click(A('sSair'), 800);
  check('leaving breathing stops the sound', !(await ev(`Nat.call('guiaState').then(s => s.running)`)));

  await ev(`(() => { S.tela = 'musica'; render(); })()`); await sleep(600);
  await cabe('music list');
  screen('14-music');
  limparLog();
  await click(A('musTocar', '[data-v="R01"]'), 3000);
  await cabe('music playing');
  screen('15-music-playing');
  await click(A('musProxima'), 4000);
  let lcm = logcat();
  // A Chopin nocturne is "to relax": it goes on with the other songs of that list (read from the app,
  // so a new song in the list doesn't break the check)
  const listaRelax = await ev(`Mus.lista('R01', 'uso')`) || [];
  const nRelax = listaRelax.length;
  check('music: the chosen song plays', nRelax > 1 && lcm.includes(`som midia/musicas/R01.ogg (1/${nRelax})`), (lcm.match(/som [^\n]+/g) || []).slice(0, 6));
  check('music: Next goes smoothly to the next song of the same list', nRelax > 1 && lcm.includes(`som ${listaRelax[1]} (2/${nRelax})`), [listaRelax, (lcm.match(/som [^\n]+/g) || []).slice(0, 6)]);
  check('the screen shows the new song', await waitFor(`Guia.g && Guia.g.faixa === 1`, 6000), await ev(`Guia.g && Guia.g.faixa`), false);
  await click(A('sSair'), 800);

  // ---- a sound underneath the music, at the chosen volume
  await ev(`(() => { S.tela = 'musica'; render(); })()`); await sleep(500);
  await click(A('musUso', '[data-v="dormir"]'), 600);
  limparLog();
  await click(A('musTocar', '[data-v="R08"]'), 2500);
  await click(A('extraEscolher'), 800);
  await click('#folha ' + A('extraSom', '[data-v="midia/sons/N06.ogg"]'), 3000);
  await click('#folha ' + A('fecharFolha'), 300);  // the list stays open for more sounds; close it
  let lcu = logcat();
  check('music: rain plays underneath the song, together', /som midia\/musicas\/R08\.ogg/.test(lcu) && /som midia\/sons\/N06\.ogg/.test(lcu) && /mix 2 camadas/.test(lcu),
    (lcu.match(/(som|mix) [^\n]+/g) || []).slice(0, 8));
  check('music: no layer failed to open', !/W ForNow.*som midia/.test(lcu), (lcu.match(/W ForNow[^\n]+/g) || []).slice(0, 4), false);
  await cabe('music with a sound underneath');
  screen('15b-music-rain-underneath');

  // ---- a frequency underneath: a tone made on the phone, steady through pause and resume
  limparLog();
  await click(A('extraEscolher'), 800);
  await click('#folha ' + A('extraSom', '[data-v="midia/frequencias/f528.ogg"]'), 3000);
  await click('#folha ' + A('fecharFolha'), 300);  // the list stays open for more sounds; close it
  await click(A('sPausar'), 1500);
  await click(A('sContinuar'), 2500);
  let lct = logcat();
  const stT = await ev(`Nat.call('guiaState')`);
  check('music: 528 Hz joins the rain underneath, as a tone made on the phone (3 layers)', /som tom:528:528:/.test(lct) && /mix 3 camadas/.test(lct) && stT && stT.running && !stT.pausadoEm,
    (lct.match(/(som|mix|tom) [^\n]+/g) || []).slice(0, 8));
  check('the tone made no error on the phone (start, pause, resume)', !/W ForNow.*tom/.test(lct) && !/AudioTrack.*(error|fail)/i.test(lct.split('\n').filter(l => /ForNow|fn-tom/.test(l)).join('\n')),
    (lct.match(/W ForNow[^\n]+/g) || []).slice(0, 4), false);
  await cabe('music with a frequency underneath');
  screen('15c-music-528-underneath');

  // ---- nootropic sounds underneath: a pulsing tone and a pulsing pink noise, both made on the phone
  limparLog();
  await click(A('extraEscolher'), 800);
  await click('#folha ' + A('extraSom', '[data-v="midia/nootropicos/smr14.ogg"]'), 2500);
  await click('#folha ' + A('fecharFolha'), 300);  // the list stays open for more sounds; close it
  await click(A('extraEscolher'), 800);
  await click('#folha ' + A('extraSom', '[data-v="midia/nootropicos/ruido16.ogg"]'), 3000);
  await click('#folha ' + A('fecharFolha'), 300);  // the list stays open for more sounds; close it
  const lcn = logcat();
  const stN = await ev(`Nat.call('guiaState')`);
  check('music: a pulsing tone and a pulsing noise join underneath, made on the phone (5 layers)', /som iso:220:14:/.test(lcn) && /som ruido:rosa:16:0\.5:/.test(lcn) && /mix 5 camadas/.test(lcn) && stN && stN.running && !stN.pausadoEm,
    (lcn.match(/(som|mix|receita) [^\n]+/g) || []).slice(0, 8));
  check('the nootropic sounds made no error on the phone', !/W ForNow.*(tom|receita)/.test(lcn), (lcn.match(/W ForNow[^\n]+/g) || []).slice(0, 4), false);
  await cabe('music with nootropic sounds underneath');
  screen('15d-music-nootropic-underneath');
  await click(A('sSair'), 800);
  await ev(`setPref('musica.fundos', [])`);
  await click(A('musDormir'), 2500);
  check('sleep now: dark screen', (await ev(`document.documentElement.dataset.noite`)) === '1');
  screen('16-sleep');
  await click(A('sSair'), 800);

  // ---- 8D, and a sound that repeats for a long time with no gap at the joint
  await ev(`(() => { setPref('oitoD', true); setPref('som.paz', 'midia/sons/N01.ogg'); S.tela = 'paz'; render(); })()`); await sleep(600);
  limparLog();
  await click(A('paz', '[data-v="somLongo"]'), 5000);
  let lc8 = logcat();
  check('8D: the rain plays in its 8D version', /som midia\/8d\/sons\/N01\.ogg \(1\/1\)/.test(lc8), (lc8.match(/som [^\n]+/g) || []).slice(0, 6));
  check('no sound failed to open', !/W ForNow.*som midia/.test(lc8), (lc8.match(/W ForNow[^\n]+/g) || []).slice(0, 4), false);
  screen('17-peace-8d');
  await click(A('sSair'), 800);
  // the real rain is 140 s long; pink noise is a 60 s loop, so its joint comes sooner
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('oitoD', false); setPref('som.paz', 'midia/ruidos/rosa.ogg'); S.tela = 'paz'; render(); })()`); await sleep(600);
  limparLog();
  await click(A('paz', '[data-v="somLongo"]'), 64000);
  let lcl = logcat();
  check('a 60 s loop (pink noise) joins itself with no gap (not Android\'s looping)', /som laço midia\/ruidos\/rosa\.ogg/.test(lcl), (lcl.match(/som [^\n]+/g) || []).slice(0, 6));
  check('noise and tones open on the phone', /som midia\/ruidos\/rosa\.ogg/.test(lcl) && !/W ForNow.*som midia/.test(lcl), (lcl.match(/W ForNow[^\n]+/g) || []).slice(0, 4), false);
  await click(A('sSair'), 800);
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('som.paz', 'midia/sons/N01.ogg'); S.tela = 'inicio'; render(); })()`); await sleep(400);

  // ---- create my mix: several layers play together and change live
  await ev(`(() => { S.tela = 'musica'; render(); })()`); await sleep(600);
  await cabe('music by purpose');
  screen('18-music-by-purpose');
  limparLog();
  await click(A('mixNovo'), 800);
  await click(A('mixCamada', '[data-v="midia/musicas/R03.ogg"]'), 1500);
  await click(A('mixCamada', '[data-v="midia/sons/N01.ogg"]'), 1500);
  await click(A('mixCamada', '[data-v="midia/binaural/delta.ogg"]'), 3000);
  let lcx = logcat();
  const stX = await ev(`Nat.call('guiaState')`);
  check('mix: a song, rain and a binaural tone play together on the phone', /som midia\/musicas\/R03\.ogg/.test(lcx) && /som midia\/sons\/N01\.ogg/.test(lcx) && /som tom:149:151:/.test(lcx) && /mix 3 camadas/.test(lcx) && stX && stX.running,
    (lcx.match(/(som|mix) [^\n]+/g) || []).slice(0, 8));
  check('mix: no layer failed to open', !/W ForNow.*som midia/.test(lcx), (lcx.match(/W ForNow[^\n]+/g) || []).slice(0, 4), false);
  await cabe('mixer');
  screen('19-mixer');
  await click(A('voltar'), 1000);
  check('mix: leaving the mixer stops its sound', !(await ev(`Nat.call('guiaState').then(s => s.running)`)));

  // ---- the mix assistant on the phone: each layer's EQ reaches Android's equalizer; headphones; the AI's door
  const fon = await ev(`Nat.call('fones')`);
  check('the headphones check answers on the phone', fon && typeof fon.fones === 'boolean', fon);
  const ruim = await ev(`Nat.call('httpJson', { url: 'https://example.com/', headers: {}, body: '{}' }).then(() => 'aceitou', () => 'recusou')`);
  check('the AI door only opens to Anthropic and Google', ruim === 'recusou', ruim);
  const semChave = await ev(`Nat.call('httpJson', { url: 'https://api.anthropic.com/v1/messages', headers: { 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: '{}' }).then(r => r.status, e => 'erro: ' + e.message)`);
  check('a request reaches Anthropic from the phone (without a key: 401)', semChave === 401, semChave, false);
  limparLog();
  await ev(`(async () => { LS.del('ia.chave'); const m = await Assist.criar('dormir com chuva', { fone: false }); S.assistId = m.id; S.tela = 'assistente'; render(); return m.id; })()`);
  await sleep(1200);
  await cabe('assistant result');
  screen('20-assistant');
  await click(A('assistTocar'), 4000);
  const lca = logcat();
  // no equalizer any more: on HyperOS it made Bluetooth crackle and cut out with the screen off
  check('the assistant mix plays the rain, with no equalizer on it', /som midia\/sons\/N01\.ogg/.test(lca) && !/ eq -?\d+\/-?\d+\/-?\d+ dB/.test(lca), (lca.match(/(som|eq|mix) [^\n]+/g) || []).slice(0, 8));
  await click(A('sSair'), 800);

  // ---- playing along with other apps (Spotify...): no audio focus, so the other app keeps playing.
  // The focus list in "dumpsys audio" names the app holding it (the event log after it is left out).
  const focoAudio = () => { const d = adb('shell', 'dumpsys', 'audio'); const i = d.indexOf('Audio Focus stack entries'); if (i < 0) return null; const j = d.indexOf('focus policy', i); return d.slice(i, j > i ? j : i + 600); };
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('juntoApps', false); Mus.tocar('R03'); })()`);
  await sleep(2500);
  const focoNormal = focoAudio();
  await click(A('sSair'), 800);
  await ev(`(() => { setPref('juntoApps', true); Mus.tocar('R03'); })()`);
  await sleep(2500);
  const focoJunto = focoAudio();
  const logJunto = await ev(`Nat.call('somLog').then(r => JSON.stringify((r.itens || []).slice(-12)))`);
  check('playing along with other apps: For Now takes no audio focus, so Spotify (or another app) keeps playing', !!focoNormal && focoNormal.includes(PKG) && focoJunto != null && !focoJunto.includes(PKG) && /junto com outros apps/.test(logJunto || ''), [focoNormal && focoNormal.slice(0, 220), focoJunto && focoJunto.slice(0, 220), (logJunto || '').slice(-220)]);
  await cabe('music playing along with other apps');
  await click(A('sSair'), 800);
  await ev(`setPref('juntoApps', false)`);

  // ---- guided meditation: its recorded voice comes with the page (no APK) and plays over its own sounds
  limparLog();
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('vozTipo', 'feminina'); setPref('voz.meditar', true); S.medId = 'ansiedade'; Medita.comecar('ansiedade'); })()`);
  await sleep(5000);
  const lcMed = logcat();
  check('meditation: the recorded voice (sent with the page) plays over the meditation\'s own sounds', /clip voz-(en|pt)\/feminina\//.test(lcMed) && /som midia\//.test(lcMed),
    (lcMed.match(/(clip|som|mix) [^\n]+/g) || []).slice(0, 6));
  await cabe('meditation');
  screen('25-meditation');
  await click(A('sSair'), 800);

  // ---- ambient jazz: songs that come with the page (no APK); Android opens them from the page's files, also in 8D
  limparLog();
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('oitoD', false); Mus.tocar('M14'); })()`);
  await sleep(3000);
  const lcJazz = logcat();
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('oitoD', true); Mus.tocar('M16'); })()`);
  await sleep(3000);
  const lcJazz8 = logcat();
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('oitoD', false); S.tela = 'musica'; render(); })()`); await sleep(500);
  check('ambient jazz: "Onde a Luz Fica" plays from the page\'s file, and in 8D too', /som (laço )?musicas\/M14 \(\d+\/\d+\)/.test(lcJazz) && /som (laço )?8d\/musicas\/M16 \(\d+\/\d+\)/.test(lcJazz8)
    && !/(asset sons|extrator) (8d\/)?musicas\/M1[46]/.test(lcJazz + lcJazz8),
    [(lcJazz.match(/som [^\n]+/g) || []).slice(0, 3), (lcJazz8.match(/som [^\n]+/g) || []).slice(0, 3)]);

  // ---- Start with: a breathing before the workout plays with its own sound; Skip goes to the workout and its music comes in
  limparLog();
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('oitoD', false); setPref('antes.treino', { tipo: 'resp', resp: 'quadrada', rmin: 1 }); S.tela = 'treino'; render(); })()`);
  await sleep(600);
  await click(A('treinoComecar'), 3000);
  const naPrep = await ev(`!!(Guia.naPreparacao() && document.querySelector('#circulo'))`);
  const lcPre = logcat();
  screen('26-start-with-breathing');
  await cabe('start with breathing');
  await click(A('antesPular'), 3500);
  const lcPos = logcat();
  const noTreino = await ev(`!!(!Guia.naPreparacao() && document.querySelector('#descanso'))`);
  const musTreino = /som (laço )?midia\/musicas\/T0\d\.ogg \(\d+\/\d+\)/;
  check('Start with: a breathing comes first with its own sound; Skip goes to the workout and its music comes in', naPrep && noTreino && !musTreino.test(lcPre) && musTreino.test(lcPos),
    [naPrep, noTreino, (lcPre.match(/som [^\n]+/g) || []).slice(0, 2), (lcPos.match(/som [^\n]+/g) || []).slice(-2)]);
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('antes.treino', { tipo: 'nada' }); S.tela = 'inicio'; render(); })()`);
  await sleep(500);

  // ---- Workout: the rest cue comes from Android, so it works with the screen off
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('treino.descanso', 8); setPref('treino.som', 'midia/musicas/T02.ogg'); S.tela = 'treino'; render(); })()`); await sleep(600);
  await cabe('workout');
  screen('21-workout');
  limparLog();
  await click(A('treinoComecar'), 3000);
  await click(A('treinoDescanso'), 10000);
  const lcw = logcat();
  check('workout: the funk-pop choice now plays the acid rave, then the other workout songs, and "next set" sounds when the rest ends', /som midia\/musicas\/T03\.ogg \(1\/4\)/.test(lcw) && /aviso em \d+ s/.test(lcw) && /aviso tocou/.test(lcw), (lcw.match(/(som|aviso) [^\n]+/g) || []).slice(0, 8));
  screen('22-workout-session');
  await click(A('sSair'), 800);
  // ---- Study: focus blocks with spoken cues, here with the new lo-fi
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('treino.descanso', 90); S.tela = 'estudo'; render(); })()`); await sleep(600);
  await cabe('study');
  limparLog();
  await click(A('estudoSom', '[data-v="midia/musicas/E01.ogg"]'), 800);
  await click(A('estudoComecar'), 3000);
  const lcs = logcat();
  const stE = await ev(`Nat.call('guiaState')`);
  check('study: the lo-fi plays and the session runs', /som midia\/musicas\/E01\.ogg/.test(lcs) && stE && stE.running, (lcs.match(/som [^\n]+/g) || []).slice(0, 4));
  await cabe('study session');
  screen('23-study-session');
  await click(A('sSair'), 800);
  await ev(`(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); S.tela = 'inicio'; render(); })()`); await sleep(400);
  await ev(`(() => { S.tela = 'inicio'; render(); })()`); await sleep(400);
  await ev(`(() => { S.tela = 'inicio'; render(); })()`); await sleep(400);
  await click(A('ajustes'), 600); await click(A('ajLang', '[data-v="en"]'), 600); await click(A('voltar'), 400);

  // ---- automatic update: switch to a newer copy of the page, data stays
  if (UP && fs.existsSync('upd.zip')) {
    adb('push', 'upd.zip', '/data/local/tmp/upd.zip');
    adb('shell', `cat /data/local/tmp/upd.zip | run-as ${PKG} sh -c 'mkdir -p files/bundles && cat > files/upd.zip && rm -rf files/bundles/${UP} && mkdir files/bundles/${UP} && cd files/bundles/${UP} && unzip -q -o ../../upd.zip && ls'`);
    const dir = `/data/user/0/${PKG}/files/bundles/${UP}`;
    const nHist = await ev('Hist.todos().length');
    await ev(`(() => { LS.set('staged', { build: ${UP}, path: ${q(dir)} }); return aplicarAtualizacao(); })()`);
    await sleep(6000);
    await connect(); await pronto();
    check('update: the app switched to the new version', (await ev('window.FN_BUILD')) === UP, await ev('window.FN_BUILD'), false);
    await sleep(3000);
    check('update: the new version confirmed itself', (await ev(`LS.get('trying')`)) == null, null, false);
    check('update: history kept', (await ev('Hist.todos().length')) === nHist, null, false);
    adb('shell', 'am', 'force-stop', PKG); await sleep(1000);
    adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`); await sleep(5000);
    await connect(); await pronto();
    check('update: still on the new version after a restart', (await ev('window.FN_BUILD')) === UP, null, false);
  }

  todosEventos.push(...cdp.events);
  const excecoes = todosEventos.filter(m => m.method === 'Runtime.exceptionThrown').map(m => (m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text);
  check('no uncaught JavaScript errors', excecoes.length === 0, excecoes.slice(0, 10));
  const erros = todosEventos.filter(m => m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error').map(m => m.params.args.map(a => a.value || a.description).join(' '));
  check('no console errors', erros.length === 0, erros.slice(0, 10), false);
}

try { await main(); } catch (e) { check('test ran to the end', false, String((e && e.stack) || e)); screen('99-crash'); }
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
const failed = results.filter(r => !r.ok && r.fatal);
fs.writeFileSync(`${OUT}/summary.txt`, results.map(r => `${r.ok ? 'PASS' : r.fatal ? 'FAIL' : 'WARN'} ${r.name}${r.ok ? '' : ' — ' + JSON.stringify(r.info).slice(0, 300)}`).join('\n') + '\n');
console.log(`\n${results.length - failed.length}/${results.length} checks passed (warnings don't block)`);
if (cdp) cdp.close();
process.exit(failed.length ? 1 : 0);
