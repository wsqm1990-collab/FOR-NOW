/* ---------- o assistente de mix ----------
   Você diz o que quer ("estou ansioso, quero dormir com chuva"); ele monta um mix com as músicas e sons
   do app, acerta o volume e a equalização de cada camada, afina os tons na nota da música, dá um nome,
   salva em Mixes e explica cada escolha com o que a pesquisa diz (e quão forte ela é).
   Dois cérebros: o do celular (sempre funciona, sem internet: entende palavras) e, se houver uma chave,
   uma IA online (Claude ou Gemini) que entende qualquer frase. A IA só escolhe dentro do catálogo; o
   app confere tudo (sons que existem, volumes, fone para binaural, frases proibidas) e mede e
   equaliza do mesmo jeito. Se a IA falhar, o do celular faz. */

const semAcento = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const existeSom = v => v === 'silencio' || FUNDOS.some(f => f.v === v);
const ehMusicaV = v => /^midia\/musicas\//.test(v || '');
const disponivel = v => existeSom(v) && (v === 'silencio' || !v.startsWith('midia/') || temMidia() || !Nat.on);

/* ----- entender o pedido ----- */
/* sono e foco são o que a pessoa vai fazer; ansiedade e relaxar são como ela está: no empate, a atividade decide */
const PALAVRAS_OBJ = [
  [/\b(dorm\w*|sono|sonolen\w*|insoni\w*|insomn\w*|adormec\w*|deitar|cama|sleep\w*|asleep|bedtime|sueno|acostar\w*)\b/, { dormir: 1.2 }],
  [/\b(cochil\w*|soneca|nap|siesta)\b/, { dormir: 1.2 }, 'cochilo'],
  [/\b(foc\w*|concentr\w*|atenc\w*|attention|tarefa\w*|tasks?|produtiv\w*|productiv\w*|trabalh\w*|work|working|trabaj\w*|enfoc\w*)\b/, { focar: 1.1 }],
  [/\b(estud\w*|stud\w*|ler|leitura|reading|leer|lectura|prova\w*|exam\w*|decorar|memoriz\w*|aprender|learn\w*)\b/, { focar: 1.1 }, 'estudo'],
  [/\b(trein\w*|malh\w*|academia|gym|exercic\w*|exercis\w*|workout|correr|corrida|running|run|muscula\w*|entren\w*|gimnasio|ejercicio\w*|pesos|weights?)\b/, { focar: 1.1 }, 'treino'],
  [/\b(relax\w*|descans\w*|rest|unwind|chill|tranquil\w*|relaj\w*)\b/, { relaxar: 1 }],
  [/\b(ansi\w*|anxi\w*|nervos\w*|panic\w*|panico|preocup\w*|worr\w*|medo|fear|miedo|angust\w*|estress\w*|stress\w*|estres\w*|agitad\w*|acalm\w*|calm\w*|sooth\w*|crise|crisis|aflit\w*|tensao|tenso|tense|inquiet\w*)\b/, { acalmar: 1 }],
  [/\b(medit\w*|respir\w*|breath\w*|mindful\w*|orac\w*|rezar|pray\w*)\b/, { acalmar: 0.6, relaxar: 0.4 }],
  [/\b(distra\w*|tdah|adhd|hiperativ\w*|dispers\w*)\b/, { focar: 1 }, 'distrai'],
];
const PALAVRAS_SOM = [
  [/\b(varanda|alpendre|porch|porche|barrac\w*|tenda|tent|carpa|cabana|cabin|telhado|roof|techo)\b/, 'midia/sons/N06.ogg'],
  [/\b(chuv\w*|rain\w*|lluvi\w*|garoa|tempestade|storm\w*|tormenta|chove\w*|chover)\b/, 'midia/sons/N01.ogg'],
  [/\b(mar|praia|ondas?|ocean\w*|sea|beach|waves?|playa|olas?|oceano)\b/, 'midia/sons/N02.ogg'],
  [/\b(riach\w*|rio|corrego|cachoeir\w*|stream|river|brook|creek|waterfall|arroyo|cascada)\b/, 'midia/sons/N04.ogg'],
  [/\b(lareir\w*|fogueir\w*|fogo|fire\w*|chimenea|hoguera|fuego|brasas?)\b/, 'midia/sons/N05.ogg'],
  [/\b(grilos?|crickets?|grillos?|insetos?|insects?|insectos?|pinheir\w*|pines?|pinar|anoitecer|nightfall|anochecer|campo|countryside|fazenda|floresta|mata|forest|bosque|selva)\b/, 'midia/sons/N03.ogg'],
  [/\b(ruido marrom|brown noise|ruido marron)\b/, 'midia/ruidos/marrom.ogg'],
  [/\b(ruido rosa|pink noise)\b/, 'midia/ruidos/rosa.ogg'],
  [/\b(ruido branco|white noise|ruido blanco)\b/, 'midia/ruidos/branco.ogg'],
  [/\b(ruidos?|noise)\b/, 'ruido'],
  [/\b(binaur\w*)\b/, 'binaural'],
  [/\b(nootrop\w*|isocron\w*|isochron\w*)\b/, 'nootropico'],
  [/\b(solfe\w*|frequenc\w*|frecuenc\w*)\b/, 'frequencia'],
  [/\b(delta)\b/, 'banda:delta'], [/\b(teta|theta)\b/, 'banda:teta'], [/\b(alfa|alpha)\b/, 'banda:alfa'], [/\b(smr)\b/, 'banda:smr'],
  [/\b(beta)\b/, 'banda:beta'], [/\b(gama|gamma|40 ?hz)\b/, 'banda:gama'], [/\b(schumann|7[.,]83)\b/, 'banda:schumann'],
];
const PALAVRAS_MUSICA = [
  [/\b(chopin|noturnos?|nocturnes?|nocturnos?)\b/, ['R01', 'R02', 'R03', 'R04', 'R05', 'R06']],
  [/\b(satie|gymnop\w*)\b/, ['R08']],
  [/\b(bach|goldberg)\b/, ['R07']],
  [/\b(piano)\b/, ['R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08']],
  [/\b(cordas?|strings?|violin\w*|violino\w*|orquest\w*|orchestr\w*|cuerdas?)\b/, ['M03']],
  [/\b(classic\w*|classica)\b/, ['M03', 'R01', 'R04', 'R07', 'R08']],
  [/\b(harpa|harp|arpa)\b/, ['M04']],
  [/\b(flauta|flute|celta|celtic|irland\w*)\b/, ['M07', 'M04']],
  [/\b(coral|coro|choir|vozes|voices|voces|canticos?|gregori\w*|etere\w*|ethereal)\b/, ['M08', 'M12', 'M13']],
  /* the two songs in the styles Walter likes: the singer's name or the style points to the matching one */
  [/\b(aurora|nordic\w*|acalanto|lullaby|nana|canc\w* de ninar)\b/, ['M12']],
  [/\b(enya|new ?age)\b/, ['M13']],
  [/\b(celta|celtas|celtic|irland\w*)\b/, ['M13']],
  [/\b(violao|guitar\w*|guitarra|acoustic)\b/, ['M10']],
  [/\b(manha|morning|amanhecer|despertar|acordar|wake\w*|manana)\b/, ['M11']],
  [/\b(lo-?fi)\b/, ['E01']],
  [/\b(eletronic\w*|electronic\w*|eletro|electro|edm|house|techno|tecno|dance|synth\w*|sintetizador\w*)\b/, ['T01', 'T03', 'T04', 'T05']],
  [/\b(raves?)\b/, ['T03', 'T04']],
  [/\b(acid|acid[ao]s?|303|blade)\b/, ['T03']],
  [/\b(industrial)\b/, ['T04', 'T05']],
  [/\b(metal|metaleir\w*|rock|headbang\w*|guitarras? pesadas?|heavy guitars?)\b/, ['T05']],
];
const SEM_MUSICA = /\b(sem musica|no music|without music|sin musica|nada de musica|so (sons|natureza|ruido|chuva|o mar)|only (nature|noise|sounds|rain)|solo (naturaleza|ruido|sonidos|lluvia))\b/;
const QUER_MUSICA = /\b(musicas?|music|songs?|cancion\w*|melodi\w*)\b/;
const COM_FONE = /\b(com fones?|de fones?|fones? de ouvido|headphones?|earphones?|earbuds?|con auriculares|auriculares|cascos)\b/;
const SEM_FONE = /\b(sem fones?|no headphones|without headphones|sin auriculares|caixa de som|speakers?|alto-?falantes?|altavoz\w*)\b/;
const NEGA = /\b(sem|nao|nada de|without|no|sin|nunca|evit\w*|avoid|tira\w*|menos)\s+(\w+\s+)?$/;

function entender(texto) {
  const s = ' ' + semAcento(texto).replace(/[^a-z0-9.,\- ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  const it = { usos: { relaxar: 0, focar: 0, acalmar: 0, dormir: 0 }, primeiro: {}, modos: [], quer: [], evita: [], musicas: [], evitaMusicas: [], tipos: [], freq: [], fone: null, minutos: null, semMusica: false, querMusica: false };
  const negado = i => NEGA.test(s.slice(Math.max(0, i - 24), i));
  const cada = (re, fn) => { const g = new RegExp(re.source, 'g'); let m; while ((m = g.exec(s))) fn(m, m.index); };
  if (SEM_FONE.test(s)) it.fone = false; else if (COM_FONE.test(s)) it.fone = true;
  if (SEM_MUSICA.test(s)) it.semMusica = true;
  for (const [re, pesos, modo] of PALAVRAS_OBJ) {
    cada(re, (m, i) => {
      if (negado(i)) return;
      for (const [u, w] of Object.entries(pesos)) { it.usos[u] += w; if (!(u in it.primeiro)) it.primeiro[u] = i; }
      if (modo && !it.modos.includes(modo)) it.modos.push(modo);
    });
  }
  for (const [re, v] of PALAVRAS_SOM) {
    cada(re, (m, i) => {
      const alvo = negado(i) ? it.evita : (v.includes('/') ? it.quer : it.tipos);
      if (!alvo.includes(v)) alvo.push(v);
    });
  }
  /* "chuva na barraca" é um som só */
  if (it.quer.includes('midia/sons/N06.ogg')) it.quer = it.quer.filter(v => v !== 'midia/sons/N01.ogg');
  /* um ruído com cor já é o ruído */
  if (it.quer.some(v => v.startsWith('midia/ruidos/'))) it.tipos = it.tipos.filter(v => v !== 'ruido');
  cada(/\b(174|285|396|417|432|528|639|741|852|963)\s?hz\b|\b(174|285|396|417|432|528|639|741|852|963)\b/, m => { const n = m[1] || m[2]; if (!it.freq.includes(n)) it.freq.push(n); });
  /* cada palavra que aponta para uma música conta: "rave" serve às duas raves, "Blade" só à ácida */
  it.vezesMusica = {};
  for (const [re, ids] of PALAVRAS_MUSICA) {
    let pegou = false;
    cada(re, (m, i) => {
      const neg = negado(i), alvo = neg ? it.evitaMusicas : it.musicas;
      for (const id of ids) if (!alvo.includes(id)) alvo.push(id);
      if (!neg) pegou = true;
    });
    if (pegou) for (const id of ids) it.vezesMusica[id] = (it.vezesMusica[id] || 0) + 1;
  }
  it.musicas = it.musicas.filter(id => !it.evitaMusicas.includes(id));
  if (QUER_MUSICA.test(s) && !it.semMusica) it.querMusica = true;
  const d = /\b(\d{1,3})\s?(min\w*|h|hr|horas?|hours?)\b/.exec(s);
  if (d) it.minutos = Math.max(5, Math.min(480, Number(d[1]) * (/^h/.test(d[2]) ? 60 : 1)));
  /* o objetivo: o que mais apareceu (no empate, o que veio primeiro); sem nada, o que os sons pedidos sugerem */
  let obj = null, melhor = 0;
  for (const u of USOS) {
    const p = it.usos[u];
    if (p > melhor || (p === melhor && p > 0 && it.primeiro[u] < it.primeiro[obj])) { obj = u; melhor = p; }
  }
  if (!obj) {
    const tot = { relaxar: 0, focar: 0, acalmar: 0, dormir: 0 };
    for (const v of [...it.quer, ...it.musicas.map(caminhoMusica)]) if (PERFIL[v]) PERFIL[v][0].forEach((w, i) => { tot[USOS[i]] += w; });
    const u = USOS.reduce((a, b) => (tot[b] > tot[a] ? b : a), USOS[0]);
    if (tot[u] > 0) obj = u;
  }
  it.adivinhou = !obj;
  const h = new Date().getHours();
  it.objetivo = obj || (h >= 22 || h < 5 ? 'dormir' : 'relaxar');
  it.modo = it.modos.includes('treino') ? 'treino' : it.modos.includes('estudo') ? 'estudo' : it.modos.includes('cochilo') ? 'cochilo' : null;
  it.distrai = it.modos.includes('distrai');
  return it;
}

/* ----- níveis: cada camada em dB em relação à música (ou ao som principal), medidos ----- */
/* metade da curva de igual sonoridade (ISO 226, 40 fones), a mesma das frequências: graves vêm mais fortes */
const CURVA = [[110, -19.2], [130, -20.6], [174, -22.6], [285, -25.9], [396, -27.8], [528, -29.0], [741, -30.1], [963, -30.3]];
function curvaHz(f) {
  const x = Math.log2(f);
  if (f <= CURVA[0][0]) return CURVA[0][1];
  for (let i = 1; i < CURVA.length; i++) {
    if (f <= CURVA[i][0]) { const [a, la] = CURVA[i - 1], [b, lb] = CURVA[i]; return la + (lb - la) * (x - Math.log2(a)) / (Math.log2(b) - Math.log2(a)); }
  }
  return CURVA[CURVA.length - 1][1];
}
/* o volume medido (LUFS) de cada coisa que pode tocar: arquivos pela ficha, tons pela receita */
function lufsDe(v, hz) {
  if (FICHA[v]) return FICHA[v].lufs;
  const p = PULSOS[v];
  if (p) return p[0] === 'iso' && hz ? p[3] + curvaHz(hz) - curvaHz(p[2]) : p[3];
  const t = TONS[v];
  if (t) return t[2];
  return -24;
}
/* a portadora padrão de um tom (para escolher a oitava da afinação) */
function portadoraDe(v) {
  const p = PULSOS[v];
  if (p && p[0] === 'iso') return p[2];
  const t = TONS[v];
  return t && v.startsWith('midia/binaural/') ? (t[0] + t[1]) / 2 : 0;
}
/* a tônica da música na oitava mais perto da portadora do tom */
function afinarEm(tonica, portadora) {
  let melhor = tonica, d = Infinity;
  for (let k = -1; k <= 2; k++) { const f = tonica * 2 ** k, dd = Math.abs(Math.log2(f / portadora)); if (dd < d) { d = dd; melhor = f; } }
  return Math.round(melhor * 100) / 100;
}
const VOL_MUSICA = 0.85, VOL_PRINCIPAL = 0.8;
function volDe(v, db, ref, hz) {
  const vol = ref.vol * Math.pow(10, (ref.lufs - lufsDe(v, hz) + db) / 20);
  return Math.round(Math.max(0.05, Math.min(1, vol)) * 100) / 100;
}

/* ----- escolher ----- */
const ID_USO = u => USOS.indexOf(u);
function pontuarMusica(id, obj, it, modo) {
  const v = caminhoMusica(id), f = FICHA[v] || {}, p = PERFIL[v];
  let s = p ? p[0][ID_USO(obj)] * 3 : 0;
  const lra = f.lra || 10, br = f.brilho || 500, bpm = f.bpm || 0;
  if (obj === 'dormir') s += -0.08 * Math.max(0, lra - 9) - 0.003 * Math.max(0, br - 480) - (f.andamento === 'calmo' ? 0.3 : 0) - (bpm > 75 ? 0.3 : 0);
  if (obj === 'acalmar') s += -0.05 * Math.max(0, lra - 11) - 0.002 * Math.max(0, br - 520);
  if (obj === 'relaxar') s += -0.03 * Math.max(0, lra - 13);
  if (obj === 'focar') s += -0.08 * Math.max(0, lra - 8) + (bpm >= 60 && bpm <= 80 ? 0.2 : 0);
  if (modo === 'treino') s += (bpm >= 100 ? 2 : 0) + (f.batida || 0);
  if (it.musicas.includes(id)) s += 5 + 2 * Math.max(0, ((it.vezesMusica || {})[id] || 1) - 1);   /* mais palavras para a mesma música, mais certeza */
  if (it.evitaMusicas.includes(id)) s -= 50;
  return s + Math.random() * 0.25;     /* um pouco de variação: o mesmo pedido não dá sempre o mesmo mix */
}
const AGUA = ['midia/sons/N01.ogg', 'midia/sons/N02.ogg', 'midia/sons/N04.ogg', 'midia/sons/N06.ogg'];
function pontuarFundo(v, obj, it, comMusica) {
  const f = FICHA[v] || {}, p = PERFIL[v];
  let s = p ? p[0][ID_USO(obj)] * 3 : 0;
  const firme = f.firme == null ? 2 : f.firme, br = f.brilho || 2000;
  if (obj === 'dormir') s += -0.15 * firme - 0.0002 * Math.max(0, br - 2000);
  if (obj === 'acalmar') s += (AGUA.includes(v) ? 0.4 : 0) - 0.05 * firme;
  /* para foco: constante e sem chiado (ruído branco cansa mais que o rosa e o marrom) */
  if (obj === 'focar') s += -0.2 * firme + (v.startsWith('midia/ruidos/') ? 0.3 : 0) - 0.0004 * Math.max(0, br - 2500) - (v === 'midia/ruidos/branco.ogg' && comMusica ? 0.5 : 0);
  if (it.evita.includes(v)) s -= 50;
  return s + Math.random() * 0.25;
}
/* a batida binaural (com fone) ou o tom que pulsa (sem fone) de cada ritmo do cérebro */
const BANDAS = {
  delta: ['midia/binaural/delta.ogg', null], teta: ['midia/binaural/teta.ogg', null], schumann: ['midia/binaural/schumann.ogg', null],
  alfa: ['midia/binaural/alfa.ogg', 'midia/nootropicos/alfa10.ogg'], smr: [null, 'midia/nootropicos/smr14.ogg'],
  beta: ['midia/binaural/beta.ogg', 'midia/nootropicos/beta18.ogg'], gama: ['midia/binaural/gama.ogg', 'midia/nootropicos/gama40.ogg'],
};
const BANDA_DO_OBJ = { dormir: 'delta', acalmar: 'teta', relaxar: 'alfa', focar: 'beta' };

/* ----- montar o mix (o cérebro do celular) ----- */
function montarMix(texto, opc = {}) {
  const it = entender(texto);
  const fone = it.fone != null ? it.fone : !!opc.fone;
  const obj = it.objetivo, modo = opc.modo || it.modo;
  const avisos = [];
  /* a música */
  let musica = null;
  const querSem = it.semMusica || (!it.querMusica && !it.musicas.length && (modo === 'estudo' || (obj === 'focar' && it.quer.length && !modo)));
  if (!querSem) {
    const ids = MUSICAS.map(m => m[0]).filter(id => disponivel(caminhoMusica(id)));
    const pedidas = it.musicas.filter(id => ids.includes(id));
    if (it.musicas.length && !pedidas.length) avisos.push(t('assist_no_music_like'));
    const cands = (pedidas.length ? pedidas : ids).map(id => [id, pontuarMusica(id, obj, it, modo)]).sort((a, b) => b[1] - a[1]);
    if (cands.length) musica = caminhoMusica(cands[0][0]);
    /* treino pede batida animada; sem ela no app, melhor o tom de foco e um ruído que cobre a academia do que música calma */
    if (modo === 'treino' && musica && !(FICHA[musica] && FICHA[musica].bpm >= 100) && !it.musicas.length) { musica = null; avisos.push(t('assist_no_workout_music')); }
  }
  /* os sons por baixo: os pedidos, ou o melhor para o objetivo */
  const fundos = [];
  for (const v of it.quer) if (disponivel(v) && !fundos.includes(v)) fundos.push(v);
  if (it.tipos.includes('ruido') && !fundos.some(v => v.startsWith('midia/ruidos/'))) {
    const r = ['midia/ruidos/marrom.ogg', 'midia/ruidos/rosa.ogg', 'midia/ruidos/branco.ogg'].filter(disponivel).sort((a, b) => pontuarFundo(b, obj, it, !!musica) - pontuarFundo(a, obj, it, !!musica))[0];
    if (r) fundos.push(r);
  }
  if (obj === 'focar' && (it.distrai || (modo === 'estudo' && it.distrai)) && disponivel('midia/nootropicos/ruido16.ogg') && !fundos.includes('midia/nootropicos/ruido16.ogg')) fundos.push('midia/nootropicos/ruido16.ogg');
  if (modo === 'treino' && !musica && !fundos.length) {
    for (const v of ['midia/ruidos/marrom.ogg', 'midia/nootropicos/beta18.ogg']) if (disponivel(v)) fundos.push(v);
  }
  if (!fundos.length && modo !== 'treino') {
    const cands = FUNDOS.filter(f => (f.c === 'natureza' || f.c === 'ruido') && disponivel(f.v)).map(f => f.v);
    const melhor = cands.sort((a, b) => pontuarFundo(b, obj, it, !!musica) - pontuarFundo(a, obj, it, !!musica))[0];
    if (melhor) fundos.push(melhor);
  }
  /* tons: só quando pedidos (a pesquisa sobre eles é pequena); binaural só com fone */
  const tons = [];
  const bandas = it.tipos.filter(x => x.startsWith('banda:')).map(x => x.slice(6));
  const querBin = it.tipos.includes('binaural'), querNoo = it.tipos.includes('nootropico');
  if ((querBin || querNoo) && !bandas.length) bandas.push(modo === 'estudo' && querNoo ? 'smr' : BANDA_DO_OBJ[obj]);
  for (const b of bandas) {
    const [bin, iso] = BANDAS[b] || [];
    let v = null;
    if (querNoo && iso) v = iso;
    else if (bin && fone) v = bin;
    else if (iso) { v = iso; if (bin && (querBin || !querNoo)) avisos.push(t('assist_swap_iso')); }
    else if (bin) { avisos.push(t('assist_need_phones')); }
    if (v && disponivel(v) && !tons.includes(v)) tons.push(v);
  }
  for (const n of it.freq) { const v = `midia/frequencias/f${n}.ogg`; if (disponivel(v) && !tons.includes(v)) tons.push(v); }
  if (it.tipos.includes('frequencia') && !it.freq.length) {
    const f = FREQUENCIAS.map(([v]) => v).find(v => usoDe(v) === obj && disponivel(v));
    if (f) tons.push(f);
  }
  /* no máximo 4 camadas: música + 3 */
  const resto = [...fundos, ...tons].slice(0, musica ? 3 : 4);
  return montarCamadas({ obj, modo, fone, musica, fundos: resto.filter(v => !ehTomV(v)), tons: resto.filter(ehTomV), avisos, it, pedido: texto, origem: 'celular' });
}
const ehTomV = v => !!TONS[v] || !!PULSOS[v] && PULSOS[v][0] === 'iso';

/* volumes (dB), equalização ([graves, médios, agudos] em dB) e afinação: as regras de som, iguais para os dois cérebros */
const DB_FUNDO = { dormir: -9, acalmar: -7, relaxar: -6, focar: -5 };
function eqPadrao(v, obj, comMusica, modo) {
  if (ehMusicaV(v)) return obj === 'dormir' ? [0, 0, -3] : obj === 'acalmar' ? [0, 0, -2] : null;
  if (ehTomV(v)) return null;
  const br = (FICHA[v] || {}).brilho || 2000, claro = br > 3500;
  if (obj === 'dormir') return v === 'midia/ruidos/marrom.ogg' ? [0, 0, -2] : [0, 0, claro ? -9 : -6];
  if (obj === 'acalmar' || obj === 'relaxar') return claro ? [0, 0, -6] : [0, 0, -3];
  if (obj === 'focar') return comMusica ? [0, -3, claro ? -4 : -2] : (claro ? [0, 0, -3] : null);
  return null;
}
function montarCamadas(o) {
  const { obj, modo, fone, musica } = o;
  const camadas = [];
  const fichaM = musica ? FICHA[musica] : null;
  const ref = musica ? { lufs: lufsDe(musica), vol: VOL_MUSICA } : null;
  const tonica = fichaM && fichaM.tom ? fichaM.tom.tonica : 0;
  const tunar = !!(musica && tonica && o.tons.some(v => portadoraDe(v)));
  if (musica) camadas.push({ v: musica, vol: VOL_MUSICA, eq: o.eqDe && o.eqDe[musica] !== undefined ? o.eqDe[musica] : eqPadrao(musica, obj, true, modo), db: 0, so: tunar || undefined });
  let base = ref;
  o.fundos.forEach((v, i) => {
    const db = o.dbDe && o.dbDe[v] != null ? o.dbDe[v] : musica ? (modo === 'treino' ? -10 : DB_FUNDO[obj]) - 3 * i : i === 0 ? 0 : -4 - 2 * i;
    if (!base) base = { lufs: lufsDe(v), vol: VOL_PRINCIPAL };
    const vol = !ref && i === 0 ? VOL_PRINCIPAL : volDe(v, db, base);
    camadas.push({ v, vol, eq: o.eqDe && o.eqDe[v] !== undefined ? o.eqDe[v] : eqPadrao(v, obj, !!musica, modo), db });
  });
  for (const v of o.tons) {
    const hz = tunar && portadoraDe(v) ? afinarEm(tonica, portadoraDe(v)) : undefined;
    const db = o.dbDe && o.dbDe[v] != null ? o.dbDe[v] : -12;
    if (!base) base = { lufs: lufsDe(v, hz), vol: VOL_PRINCIPAL };
    camadas.push({ v, vol: camadas.length ? volDe(v, db, base, hz) : VOL_PRINCIPAL, eq: null, db, hz });
  }
  for (const c of camadas) { if (!c.eq || c.eq.every(x => !x)) delete c.eq; if (c.hz === undefined) delete c.hz; if (!c.so) delete c.so; }
  return Object.assign({}, o, { camadas, tonica: tunar ? fichaM.tom : null });
}

/* ----- explicar ----- */
const dbTxt = db => `${Math.abs(Math.round(db))} dB`;
function eqTxt(eq) {
  if (!eq) return '';
  const partes = [];
  const nomes = [t('eq_lows'), t('eq_mids'), t('eq_highs')];
  eq.forEach((x, i) => { if (x) partes.push(t(x < 0 ? 'eq_cut' : 'eq_boost', { b: nomes[i], n: Math.abs(x) })); });
  return partes.join(', ');
}
function notaTxt(tom) { return tom ? tr(NOTAS_MUSICAIS[tom.nota] || [tom.nota, tom.nota, tom.nota]) : ''; }
function linhaMusica(v, obj) {
  const f = FICHA[v] || {};
  const and = f.andamento === 'animado' ? t('tempo_lively') : f.andamento === 'calmo' ? t('tempo_calm') : t('tempo_slow');
  const bpm = f.bpm ? ` (${t('about_bpm', { n: f.bpm })})` : f.marcacao ? ` (${f.marcacao})` : '';
  const carater = (f.lra || 10) <= 6 ? t('char_steady') : (f.lra || 10) <= 12 ? t('char_soft') : t('char_swells');
  const timbre = (f.brilho || 500) <= 350 ? `, ${t('char_dark')}` : (f.brilho || 500) >= 600 ? `, ${t('char_bright')}` : '';
  return `${nomeSom(v)}: ${and}${bpm}, ${carater}${timbre}.`;
}
/* as notas da pesquisa que cada escolha traz */
function notasDo(plano) {
  const n = [];
  const add = k => { if (CIENCIA[k] && !n.includes(k)) n.push(k); };
  const { obj, modo } = plano;
  for (const c of plano.camadas) {
    const v = c.v;
    if (ehMusicaV(v)) {
      if (modo === 'treino') { add('musicaTreino'); add('focoExterno'); }
      if (v === 'midia/musicas/T05.ogg') add('musicaPesada');
      else if (obj === 'dormir') { add('musicaSono'); add('andamento'); }
      else if (obj === 'acalmar' || obj === 'relaxar') { add('musicaEstresse'); add('andamento'); }
    } else if (v === 'midia/nootropicos/ruido16.ogg') { add('pulso16'); add('ruidoFoco'); }
    else if (modo === 'treino' && v.startsWith('midia/ruidos/')) { add('mascara'); add('focoExterno'); }
    else if (v.startsWith('midia/ruidos/')) { if (obj === 'dormir') add('ruidoSono'); else if (obj === 'focar') { add('mascara'); add('ruidoFoco'); } add('constante'); }
    else if (v.startsWith('midia/sons/')) { add('natureza'); if (obj === 'focar') add('mascara'); if (obj === 'dormir') add('constante'); }
    else if (v.startsWith('midia/binaural/')) add('binaural');
    else if (v === 'midia/nootropicos/gama40.ogg') { add('isocronico'); add('gama40'); }
    else if (v.startsWith('midia/nootropicos/')) add('isocronico');
    else if (v.startsWith('midia/frequencias/')) add('solfeggio');
    if (c.eq && c.eq[2] < 0 && !ehMusicaV(v)) add('agudos');
    if (c.eq && c.eq[1] < 0) add('espaco');
    if (c.hz) add('afinado');
  }
  if (plano.camadas.length > 1 && plano.camadas.some(c => ehMusicaV(c.v))) add('nivel');
  if (obj === 'dormir') add('volume');
  if (modo === 'estudo') add('pausas');
  return n;
}
/* cada camada: o que foi medido e feito (nível, equalização, afinação) e por que ela está ali (da IA, ou do texto do som) */
function explicar(plano) {
  const { obj, camadas } = plano;
  const temM = camadas.some(c => ehMusicaV(c.v));
  const ponto = x => x.replace(/([^.!?])$/, '$1.');
  return camadas.map((c, i) => {
    const razao = ((plano.porqueDe && plano.porqueDe[c.v]) || '').trim();
    if (ehMusicaV(c.v)) return [linhaMusica(c.v, obj), razao && ponto(razao), c.so && t('assist_one_song')].filter(Boolean).join(' ');
    const eq = eqTxt(c.eq);
    const onde = temM ? t('assist_below_music', { n: dbTxt(c.db) }) : i === 0 ? t('assist_main_sound') : t('assist_below_main', { n: dbTxt(c.db) });
    const hz = c.hz ? t('assist_tuned', { nota: notaTxt(plano.tonica) }) : '';
    const fone = c.v.startsWith('midia/binaural/') ? t('assist_with_phones') : '';
    const praQue = razao || (praQueCurto(c.v) || '').trim();
    return [`${nomeSom(c.v)}, ${onde}${eq ? `; ${eq}` : ''}.`, hz, fone, praQue && ponto(praQue)].filter(Boolean).join(' ');
  });
}
function nomeDoMix(plano) {
  const m = plano.camadas.find(c => ehMusicaV(c.v));
  const f = plano.camadas.find(c => !ehMusicaV(c.v));
  const curto = v => (NOME_CURTO[v] ? tr(NOME_CURTO[v]) : nomeSom(v).replace(/,.*$/, ''));
  const para = tr(OBJ_PARA[plano.modo === 'treino' || plano.modo === 'estudo' ? plano.modo : plano.obj]);
  let base = f && m ? `${curto(f.v)} ${t('and_short')} ${curto(m.v)}` : curto((f || m || plano.camadas[0]).v);
  base = base.charAt(0).toUpperCase() + base.slice(1);
  let nome = `${base} ${para}`;
  if (nome.length > 40) nome = `${curto((f || m).v)} ${para}`.slice(0, 40);
  const nomes = Mix.todos().map(x => x.nome);
  let final = nome, k = 2;
  while (nomes.includes(final)) final = `${nome.slice(0, 37)} ${k++}`;
  return final;
}
function resumoDo(plano) {
  const partes = [];
  const m = plano.camadas.find(c => ehMusicaV(c.v));
  if (m) partes.push((FICHA[m.v] || {}).bpm >= 100 ? t('sum_music_beat') : t('sum_music_slow'));
  const fundos = plano.camadas.filter(c => !ehMusicaV(c.v) && !ehTomV(c.v));
  if (fundos.length) partes.push(t(m ? 'sum_under' : 'sum_main', { s: fundos.map(c => nomeSom(c.v).toLowerCase()).join(t('and_word')) }));
  const tons = plano.camadas.filter(c => ehTomV(c.v));
  if (tons.length) partes.push(tons.map(c => nomeSom(c.v)).join(t('and_word')));
  if (plano.camadas.some(c => c.eq && c.eq[2] < 0 && !ehMusicaV(c.v))) partes.push(t('sum_soft_highs'));
  const txt = partes.join(', ');
  return `${tr(OBJ_PARA[plano.modo === 'treino' || plano.modo === 'estudo' ? plano.modo : plano.obj]).replace(/^./, x => x.toUpperCase())}: ${txt}.`;
}

/* ----- a IA online (Claude ou Gemini), com a chave da pessoa, guardada só neste celular ----- */
const IA = {
  chave() { return LS.get('ia.chave', '') || ''; },
  provedor(k = this.chave()) { return /^sk-ant-/.test(k) ? 'claude' : /^AIza/.test(k) ? 'gemini' : ''; },
  nome(p = this.provedor()) { return p === 'claude' ? 'Claude' : p === 'gemini' ? 'Gemini' : ''; },
  ligada() { return !!(Nat.on && this.provedor()); },
  salvar(k) { k = String(k || '').trim(); if (!this.provedor(k)) return false; LS.set('ia.chave', k); LS.del('ia.modelo'); LS.del('ia.ws'); return true; },
  apagar() { LS.del('ia.chave'); LS.del('ia.modelo'); LS.del('ia.ws'); },
  /* uma chave do Claude que não está presa a um workspace precisa dizer qual usar em cada pedido:
     o app acha o "Default" da conta e guarda (como no Swordbell) */
  cabClaude(k, json) {
    const h = { 'x-api-key': k, 'anthropic-version': '2023-06-01' };
    if (json) h['content-type'] = 'application/json';
    const ws = LS.get('ia.ws', '');
    if (ws) h['anthropic-workspace-id'] = ws;
    return h;
  },
  async descobrirWs(k) {
    const r = await this.http('https://api.anthropic.com/v1/organizations/workspaces?include_default=true&limit=20', { 'x-api-key': k, 'anthropic-version': '2023-06-01' }, null, 'GET');
    const lista = (r.json && r.json.data) || [];
    const w = lista.find(x => /default/i.test(x.name || '') || /default/i.test(x.id || '')) || lista[0];
    return (w && w.id) || '';
  },
  async http(url, headers, body, metodo = 'POST') {
    const r = await Nat.call('httpJson', { url, headers, body: body ? JSON.stringify(body) : '', metodo, timeoutMs: 60000 });
    let j = null;
    try { j = JSON.parse(r.text || 'null'); } catch { j = null; }
    return { status: r.status || 0, json: j };
  },
  /* o modelo: o preferido; se a conta não tiver, o mais novo da mesma linha que ela tiver */
  async modelo(p, k) {
    const salvo = LS.get('ia.modelo', '');
    if (salvo) return salvo;
    return p === 'claude' ? 'claude-haiku-5-5' : 'gemini-flash-latest';
  },
  async achar(p, k) {
    if (p === 'claude') {
      const r = await this.http('https://api.anthropic.com/v1/models?limit=50', this.cabClaude(k), null, 'GET');
      const ids = ((r.json && r.json.data) || []).map(m => m.id);
      return ids.find(i => /haiku/.test(i)) || ids.find(i => /sonnet/.test(i)) || ids[0] || '';
    }
    const r = await this.http('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', { 'x-goog-api-key': k }, null, 'GET');
    const ms = ((r.json && r.json.models) || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
    return ms.filter(n => /flash/.test(n) && !/lite|image|tts|live|audio/.test(n)).sort().reverse()[0] || ms[0] || '';
  },
  /* uma pergunta curta para testar a chave */
  async testar() {
    const p = this.provedor(), k = this.chave();
    if (!p || !Nat.on) return { ok: false, motivo: 'sem_chave' };
    try {
      const r = await this.pedir(p, k, 'Reply with the word ok.', 'ok?', null, 20);
      return { ok: r.ok, motivo: r.motivo, modelo: r.modelo };
    } catch (e) { return { ok: false, motivo: 'rede' }; }
  },
  async pedir(p, k, sistema, usuario, esquema, maxTok = 1800) {
    let modelo = await this.modelo(p, k), buscouWs = false, trocouModelo = false, semEsquema = false;
    for (let tent = 0; tent < 4; tent++) {
      let r;
      if (p === 'claude') {
        const corpo = { model: modelo, max_tokens: maxTok, system: sistema, messages: [{ role: 'user', content: usuario }] };
        if (esquema) { corpo.tools = [{ name: 'criar_mix', description: 'Return the mix.', input_schema: esquema }]; corpo.tool_choice = { type: 'tool', name: 'criar_mix' }; }
        r = await this.http('https://api.anthropic.com/v1/messages', this.cabClaude(k, true), corpo);
        if (r.status === 200) {
          const blocos = (r.json && r.json.content) || [];
          const uso = blocos.find(b => b.type === 'tool_use');
          const txt = blocos.filter(b => b.type === 'text').map(b => b.text).join('');
          LS.set('ia.modelo', modelo);
          return { ok: true, dados: uso ? uso.input : null, texto: txt, modelo };
        }
      } else {
        const texto = esquema && semEsquema ? `${usuario}\n\nReply with only one JSON object with these keys: ${Object.keys(esquema.properties).join(', ')}.` : usuario;
        const corpo = { systemInstruction: { parts: [{ text: sistema }] }, contents: [{ role: 'user', parts: [{ text: texto }] }], generationConfig: { maxOutputTokens: maxTok, temperature: 0.7 } };
        if (esquema) { corpo.generationConfig.responseMimeType = 'application/json'; if (!semEsquema) corpo.generationConfig.responseJsonSchema = esquema; }
        r = await this.http(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, { 'x-goog-api-key': k, 'content-type': 'application/json' }, corpo);
        if (r.status === 200) {
          const txt = (((((r.json || {}).candidates || [])[0] || {}).content || {}).parts || []).map(x => x.text || '').join('');
          let dados = null;
          if (esquema) { try { dados = JSON.parse(txt.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '')); } catch { dados = null; } }
          LS.set('ia.modelo', modelo);
          return { ok: true, dados, texto: txt, modelo };
        }
      }
      const msg = JSON.stringify(r.json || {});
      if (p === 'claude' && r.status === 400 && /workspace/i.test(msg)) {
        if (buscouWs) return { ok: false, motivo: 'workspace' };
        buscouWs = true;
        const ws = await this.descobrirWs(k);
        if (ws && ws !== LS.get('ia.ws', '')) { LS.set('ia.ws', ws); continue; }
        return { ok: false, motivo: 'workspace' };
      }
      if (r.status === 401 || r.status === 403 || (r.status === 400 && p === 'gemini' && /API key/i.test(msg))) return { ok: false, motivo: 'chave' };
      if (r.status === 429) return { ok: false, motivo: 'limite' };
      if (r.status === 402 || /credit|billing|balance/i.test(msg)) return { ok: false, motivo: 'credito' };
      /* o Gemini que não entende o esquema: pede só o JSON, sem ele */
      if (p === 'gemini' && r.status === 400 && esquema && !semEsquema && /schema|Unknown name/i.test(msg)) { semEsquema = true; continue; }
      if ((r.status === 404 || (r.status === 400 && /model/i.test(msg))) && !trocouModelo) {
        trocouModelo = true;
        const outro = await this.achar(p, k);
        if (outro && outro !== modelo) { modelo = outro; continue; }
      }
      return { ok: false, motivo: 'erro', status: r.status };
    }
    return { ok: false, motivo: 'erro' };
  },
};

/* o catálogo como a IA vê: códigos curtos, o que cada som é e como soa */
function codigoDe(v) {
  let m;
  if ((m = /^midia\/musicas\/(\w+)\.ogg$/.exec(v))) return m[1];
  if ((m = /^midia\/sons\/(\w+)\.ogg$/.exec(v))) return m[1];
  if ((m = /^midia\/ruidos\/(\w+)\.ogg$/.exec(v))) return 'ruido_' + m[1];
  if ((m = /^midia\/binaural\/(\w+)\.ogg$/.exec(v))) return 'bin_' + m[1];
  if ((m = /^midia\/nootropicos\/(\w+)\.ogg$/.exec(v))) return 'noo_' + m[1];
  if ((m = /^midia\/frequencias\/(\w+)\.ogg$/.exec(v))) return m[1];
  return v;
}
function catalogoIA() {
  const linhas = [];
  for (const f of FUNDOS) {
    if (!disponivel(f.v) || f.c === 'base' || f.c === 'reserva' || !f.v.startsWith('midia/')) continue;
    const fi = FICHA[f.v] || {}, p = PERFIL[f.v];
    const d = { id: codigoDe(f.v), nome: tr(f.n), tipo: ehMusicaV(f.v) ? 'musica' : ehTomV(f.v) ? (f.v.startsWith('midia/binaural/') ? 'tom_binaural_precisa_fone' : 'tom') : 'fundo', cat: f.c };
    if (p) { d.usos = Object.fromEntries(USOS.map((u, i) => [u, p[0][i]])); d.para_que = tr(p[1]); }
    if (fi.lufs != null) Object.assign(d, { lufs: fi.lufs, variacao_lu: fi.lra, brilho_hz: fi.brilho, oscilacao_db: fi.firme });
    if (fi.andamento) Object.assign(d, { andamento: fi.andamento, bpm: fi.bpm || undefined, marcacao: fi.marcacao || undefined, tom: fi.tom ? `${fi.tom.nota} ${fi.tom.modo}` : undefined });
    linhas.push(JSON.stringify(d));
  }
  return linhas.join('\n');
}
const ESQUEMA_MIX = {
  type: 'object',
  properties: {
    nome: { type: 'string', description: 'Mix name, max 40 characters, in the user language' },
    objetivo: { type: 'string', enum: ['relaxar', 'focar', 'acalmar', 'dormir'] },
    resumo: { type: 'string', description: 'One sentence on what the mix does, in the user language' },
    camadas: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          db: { type: 'number', description: 'Level in dB relative to the music (music = 0), or to the first layer if there is no music. -30 to 0.' },
          eq: { type: 'array', items: { type: 'number' }, description: '[lows, mids, highs] in dB, -9 to 6' },
          porque: { type: 'string', description: 'Why this layer, at this level and EQ, in the user language, max 220 characters' },
        },
        required: ['id', 'db', 'eq', 'porque'],
      },
    },
    notas: { type: 'array', items: { type: 'string' }, description: 'Keys of the research notes that support the choices' },
  },
  required: ['nome', 'objetivo', 'resumo', 'camadas', 'notas'],
};
function sistemaIA(fone) {
  const notas = Object.entries(CIENCIA).map(([k, [nivel, txt]]) => `${k} [${nivel}]: ${txt[0]}`).join('\n');
  return `You build sound mixes for For Now, a calm app for anxiety, sleep and focus. Use ONLY the catalog items, by id.
Rules:
- At most 1 item of type "musica" and at most 3 other items. Fewer is often better.
- Prefer what research supports: music and nature sounds over tones. Add binaural, nootropic tones or the frequencies (174, 285, ... Hz) only if the person asks for them.
- Items of type "tom_binaural_precisa_fone" only if headphones=${fone ? 'yes' : 'no'} is yes.
- Levels (db) are relative to the music (0) or, without music, to the first layer (0). Background sounds sit below the music: about -9 for sleep, -7 to soothe, -6 to relax, -5 to focus; tones about -12.
- EQ [lows, mids, highs] in dB: for sleep take highs down (-6, or -9 for bright sounds like crickets); to focus with music, take -3 from the mids of noise or rain so the melody stays clear; music usually flat or highs -2/-3 for sleep.
- For sleep pick slow, steady music with few swells (low variacao_lu, low brilho_hz); for focus, steady sounds (low oscilacao_db); water sounds for soothing.
- Write nome, resumo and porque in the language: ${LANG === 'pt' ? 'Brazilian Portuguese' : LANG === 'es' ? 'Spanish' : 'English'}. Plain words, warm, short.
- Be honest: never promise or guarantee an effect and make no medical or treatment claims. Do not tell the person how they should feel and do not reassure them about their safety. Say what research suggests, with its strength, using only the research notes below. "notas" lists the keys you relied on.
Research notes (key [strength]: text):
${notas}`;
}
/* confere e converte a resposta da IA no mesmo plano do celular; null se não servir */
const PROIBIDAS_RUN = [/you(?: a|')re safe/i, /calm down/i, /just anxiety/i, /\bcures?\b/i, /você está segur[oa]/i, /acalme-se/i, /se acalme/i, /fique calm[oa]/i, /é só ansiedade/i, /\bcura\b/i, /estás a salvo/i, /estás segur[oa]/i, /cálmate/i, /cálmese/i, /solo es ansiedad/i, /garant/i, /guarantee/i];
const textoOk = (s, max) => typeof s === 'string' && s.trim() && s.length <= max * 1.5 && !PROIBIDAS_RUN.some(re => re.test(s));
const limpar = (s, max) => String(s).replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
function validarIA(d, fone, texto) {
  if (!d || !Array.isArray(d.camadas)) return null;
  const porCodigo = {};
  for (const f of FUNDOS) if (disponivel(f.v) && f.v.startsWith('midia/')) porCodigo[codigoDe(f.v)] = f.v;
  const it = entender(texto);
  const pediuTom = it.tipos.length > 0 || it.freq.length > 0;
  const obj = USOS.includes(d.objetivo) ? d.objetivo : it.objetivo;
  let musica = null;
  const fundos = [], tons = [], dbDe = {}, eqDe = {}, porqueDe = {};
  for (const c of d.camadas) {
    const v = porCodigo[String(c && c.id)];
    if (!v || v === musica || fundos.includes(v) || tons.includes(v)) continue;
    if (v.startsWith('midia/binaural/') && !fone) continue;
    if (ehTomV(v) && !pediuTom) continue;
    if (ehMusicaV(v)) { if (musica) continue; musica = v; }
    else if (ehTomV(v)) tons.push(v); else fundos.push(v);
    /* um fundo abaixo de -18 dB some; um tom acima de -6 dB domina: dentro disso, o que a IA pediu */
    const db = Number(c.db) || 0;
    dbDe[v] = ehMusicaV(v) ? 0 : ehTomV(v) ? Math.max(-20, Math.min(-6, db)) : Math.max(-18, Math.min(0, db));
    const eq = Array.isArray(c.eq) && c.eq.length === 3 ? c.eq.map(x => Math.round(Math.max(-9, Math.min(6, Number(x) || 0)))) : null;
    eqDe[v] = ehTomV(v) ? null : eq;
    if (textoOk(c.porque, 220)) porqueDe[v] = limpar(c.porque, 260);
  }
  if (!musica && !fundos.length && !tons.length) return null;
  const o = { obj, modo: it.modo, fone, musica, fundos: fundos.slice(0, musica ? 3 : 4), tons: tons.slice(0, Math.max(0, (musica ? 3 : 4) - fundos.length)), avisos: [], it, pedido: texto, dbDe, eqDe, porqueDe };
  const plano = montarCamadas(o);
  plano.nomeIA = textoOk(d.nome, 40) ? limpar(d.nome, 40) : null;
  plano.resumoIA = textoOk(d.resumo, 200) ? limpar(d.resumo, 220) : null;
  plano.notasIA = (Array.isArray(d.notas) ? d.notas : []).filter(k => CIENCIA[k]);
  return plano;
}

const FALHA_IA = { chave: 'assist_ai_failed_chave', credito: 'assist_ai_failed_credito', limite: 'assist_ai_failed_limite', workspace: 'assist_ai_failed_workspace' };
const Assist = {
  ocupado: false,
  /* monta, salva em Mixes e devolve o mix; a IA online primeiro, se houver chave e internet */
  async criar(texto, opc = {}) {
    texto = String(texto || '').trim();
    if (!texto || this.ocupado) return null;
    this.ocupado = true;
    try {
      let fone = opc.fone;
      if (fone == null && Nat.on) { const r = await Nat.safe('fones'); fone = !!(r && r.fones); }
      let plano = null, origem = 'celular', falhou = '';
      if (IA.ligada() && !opc.soCelular) {
        try {
          const usuario = `Request: ${texto}\nHeadphones: ${fone ? 'yes' : 'no'}\nLocal time: ${new Date().getHours()}h\nCatalog (one JSON per line):\n${catalogoIA()}`;
          const r = await IA.pedir(IA.provedor(), IA.chave(), sistemaIA(fone), usuario, ESQUEMA_MIX);
          if (r.ok) { plano = validarIA(r.dados, !!fone, texto); if (plano) origem = IA.provedor(); else falhou = 'resposta'; }
          else falhou = r.motivo || 'erro';
        } catch (e) { falhou = 'rede'; }
      }
      if (!plano) plano = montarMix(texto, { fone: !!fone, modo: opc.modo });
      if (!plano.camadas.length) return null;
      plano.origem = origem;
      return this.salvar(plano, falhou);
    } finally { this.ocupado = false; }
  },
  salvar(plano, falhou) {
    const linhas = explicar(plano);
    const notas = [...new Set([...(plano.notasIA || []), ...notasDo(plano)])].filter(k => CIENCIA[k]);
    const avisos = [...plano.avisos];
    if (falhou) avisos.unshift(t(FALHA_IA[falhou] || 'assist_ai_failed_outro'));
    const m = {
      id: 'm' + uid(),
      nome: plano.nomeIA || nomeDoMix(plano),
      camadas: plano.camadas.map(c => { const x = { v: c.v, vol: c.vol }; if (c.eq) x.eq = c.eq; if (c.hz) x.hz = c.hz; if (c.so) x.so = true; return x; }),
      uso: plano.obj,
      porque: { pedido: plano.pedido, resumo: plano.resumoIA || resumoDo(plano), linhas, notas, avisos, origem: plano.origem, modelo: plano.origem !== 'celular' ? LS.get('ia.modelo', '') : '', em: agora(), lang: LANG, tonica: plano.tonica ? notaTxt(plano.tonica) : '' },
    };
    m.cat = Mix.usoFinal(m);
    const l = Mix.todos();
    l.push(m);
    LS.set('mixes', l);
    return m;
  },
};

/* ----- Treino: foco e ritmo, com o descanso entre as séries avisado pelo Android (funciona com a tela apagada) ----- */
const Treino = {
  descansoAte: 0,
  comecar() {
    const p = prefs().treino, totalS = p.min * 60;
    Mus.sessao(p.som, { tipo: 'treino', totalS, passos: [[t('workout_go'), totalS - 6, 300], [t('workout_done'), 6, 300]] });
  },
  descanso() {
    const s = prefs().treino.descanso;
    this.descansoAte = agora() + s * 1000;
    Guia.sync({ aviso: { em: this.descansoAte, texto: t('workout_next_set'), antesEm: s > 20 ? this.descansoAte - 10000 : 0, antes: t('workout_10s') } });
    render();
  },
  cancelar() { this.descansoAte = 0; Guia.sync({ aviso: { em: 0 } }); render(); },
};
/* ----- Estudo: blocos de foco e pausas curtas, com uma voz que avisa cada troca ----- */
const Estudo = {
  passos() {
    const p = prefs().estudo, passos = [], fases = [];
    for (let r = 0; r < p.rodadas; r++) {
      passos.push([r === 0 ? t('study_go', { n: p.foco }) : t('study_back', { n: p.foco }), p.foco * 60, 300]); fases.push('foco');
      if (r < p.rodadas - 1) { passos.push([t('study_break', { n: p.pausa }), p.pausa * 60, 300]); fases.push('pausa'); }
    }
    passos.push([t('study_done'), 6, 300]); fases.push('fim');
    return { passos, fases, totalS: passos.reduce((a, x) => a + x[1], 0) };
  },
  comecar() { const e = this.passos(); Mus.sessao(prefs().estudo.som, { tipo: 'estudo', totalS: e.totalS, passos: e.passos, fases: e.fases }); },
};
