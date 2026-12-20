# Drives the built page in Chrome with a fake Android side and checks the main paths.
# Usage: python3 test/run-local.py ROOT OUT
import os, sys, json, asyncio
from playwright.async_api import async_playwright

ROOT = sys.argv[1]
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)
page_html = open(ROOT + '/web/www/index.html', encoding='utf-8').read()
mock = open(ROOT + '/test/mock-capacitor.js').read()
html = page_html.replace('<body>\n', '<body>\n<script>' + mock + '</script>\n', 1)
resultados = []


def check(nome, ok, info=None):
    resultados.append((nome, bool(ok)))
    print(('PASS ' if ok else 'FAIL ') + nome + ('' if info is None else ' — ' + json.dumps(info, ensure_ascii=False)[:300]))


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='en-US')
        page = await ctx.new_page()
        errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        page.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        page.on('response', lambda r: errs.append('HTTP 404 ' + r.url) if r.status == 404 and not r.url.endswith('favicon.ico') else None)
        await page.route('**/capacitor.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))

        async def site(route):
            url = route.request.url
            if url.endswith('/index.html'):
                await route.fulfill(status=200, content_type='text/html', body=html)
            elif url.endswith('/capacitor.js'):
                await route.fulfill(status=200, content_type='application/javascript', body='')
            elif '/fonts/' in url:
                f = os.path.join(ROOT, 'web', 'www', 'fonts', url.split('/fonts/', 1)[1])
                await route.fulfill(status=200, content_type='font/ttf', body=open(f, 'rb').read()) if os.path.exists(f) else await route.fulfill(status=404, body='')
            elif '/sons/' in url:
                f = os.path.join(ROOT, 'web', 'www', 'sons', url.split('/sons/', 1)[1])
                await route.fulfill(status=200, content_type='audio/ogg', body=open(f, 'rb').read()) if os.path.exists(f) else await route.fulfill(status=404, body='')
            else:
                await route.fulfill(status=404, body='')
        await page.route('https://fornow.test/**', site)
        await page.goto('https://fornow.test/index.html')
        A = lambda a, extra='': f'[data-a="{a}"]{extra}'

        async def tap(sel, espera=150):
            await page.locator(sel).first.click(timeout=5000)
            await page.wait_for_timeout(espera)

        calls = lambda: page.evaluate('window.__calls')

        def achar(cs, m, pred=lambda o: True):
            return [c for c in cs if c[0] == 'ForNow' and c[1] == m and pred(c[2])]

        async def fim_do_guia():
            await page.evaluate('(() => { const g = Guia.g; if (g) { g.ini -= g.total + 2000; Guia.tick(); } })()')
            await page.wait_for_timeout(200)

        await page.wait_for_selector(A('pico'))
        check('home in English by default', (await page.locator(A('pico')).inner_text()).strip() == "It's hard right now", await page.locator(A('pico')).inner_text())
        await page.screenshot(path=OUT + '/01-home.png')
        check('no sideways scroll', await page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))

        # ---- pico: first sentence right away, Switch without a menu
        await tap(A('pico'), 400)
        txt = await page.locator('#instr').inner_text()
        check('pico shows the first sentence at once', txt.strip() == 'Feel where your feet meet the floor.', txt)
        cs = await calls()
        g = achar(cs, 'guiaStart')
        check('pico hands the timeline to Android (English voice)', g and g[-1][2]['lang'] == 'en-US' and g[-1][2]['passos'][0]['t'].startswith('Feel'), g[-1][2]['lang'] if g else None)
        check('no permission or question before help', not achar(cs, 'askNotif') and not achar(cs, 'alarmeStatus', lambda o: False))
        await page.screenshot(path=OUT + '/02-pico.png')
        await tap(A('sTrocar'), 300)
        check('Switch from the surroundings goes to breathing', await page.evaluate('Sessao.tec') == 'respiracao', await page.evaluate('Sessao.tec'))
        await tap(A('sTrocar'), 300)
        txt = await page.locator('#instr').inner_text()
        check('Switch from breathing goes straight back to the surroundings', await page.evaluate('Sessao.tec') == 'ambiente' and txt.startswith("That's okay"), txt)
        cs = await calls()
        check('Android was told to stop the old timeline on each switch', len(achar(cs, 'guiaStop')) >= 2)
        await tap(A('sPausar'))
        cs = await calls()
        check('pause reaches Android', bool(achar(cs, 'guiaUpdate', lambda o: o.get('pausadoEm', 0) > 0)))
        check('screen shows Paused', 'Paused' in await page.locator('#estado').inner_text())
        await tap(A('sContinuar'))
        await fim_do_guia()
        check('after more than one technique, the end choices appear', await page.evaluate('Sessao.fase') == 'fim')
        await page.screenshot(path=OUT + '/03-pico-fim.png')
        await tap(A('continuarDia'))
        await page.screenshot(path=OUT + '/04-pico-resposta.png')
        await tap(A('responder', '[data-v="sim"]'))
        h = await page.evaluate("Hist.todos()")
        check('history records the session with the answer and the switches', len(h) == 1 and h[0]['resp'] == 'sim' and sum(1 for x in h[0]['passos'] if x.get('trocou')) == 2, [(x['tec'], x.get('trocou')) for x in h[0]['passos']])

        # ---- pico again: opener ends → choice screen, then sound technique
        await tap(A('pico'), 300)
        await fim_do_guia()
        check('after the opener, the choice screen appears', await page.evaluate('Sessao.fase') == 'escolha')
        await page.screenshot(path=OUT + '/05-pico-escolha.png')
        await tap(A('escolher', '[data-v="som"]'), 300)
        cs = await calls()
        check('the sound technique plays the recorded rain', achar(cs, 'guiaStart')[-1][2]['som'] == 'midia/sons/N01.ogg', achar(cs, 'guiaStart')[-1][2]['som'])
        await tap(A('sSom'), 300)
        check('the sound chip opens the list by category', await page.locator('#folha ' + A('escolherSom')).count() >= 10)
        await page.screenshot(path=OUT + '/05b-lista-sons.png')
        await tap('#folha ' + A('escolherSom', '[data-v="midia/sons/N02.ogg"]'), 300)
        cs = await calls()
        check('choosing the sea changes the sound live', bool(achar(cs, 'guiaUpdate', lambda o: o.get('som') == 'midia/sons/N02.ogg')) and await page.evaluate("$('#folha').hidden"))
        await tap(A('sSair'), 200)
        h = await page.evaluate("Hist.todos()")
        check('leaving records "left before the end" and no answer', h[-1]['saida'] == 'saiu' and h[-1]['resp'] is None)

        # ---- peace
        await tap(A('pazAbrir'))
        await page.screenshot(path=OUT + '/06-paz.png')
        await tap(A('paz', '[data-v="musculos"]'), 300)
        g = achar(await calls(), 'guiaStart')[-1][2]
        total = sum(x['s'] for x in g['passos'])
        check('5-minute peace lasts 5 minutes, voice leaves early', abs(total - 300) < 1 and g['passos'][-1]['s'] > 100, total)
        await page.screenshot(path=OUT + '/07-paz-sessao.png')
        await fim_do_guia()
        check('peace ends with one optional question', await page.evaluate('Sessao.fase') == 'resposta')
        await tap(A('responder', '[data-v="pular"]'))
        h = await page.evaluate("Hist.todos()")
        check('skipping is recorded as skipped, not as "no"', h[-1].get('pulou') is True and h[-1]['resp'] is None)

        # ---- nap: not guaranteed → never claims the alarm
        await page.evaluate('window.__mock.exato = false')
        await tap(A('cochilo'), 400)
        check('nap without exact-alarm permission says it is not guaranteed', await page.locator(A('cochiloAutorizar')).count() == 1 and await page.locator(A('cochiloComecar')).count() == 0)
        await page.screenshot(path=OUT + '/08-cochilo-nao-garantido.png', full_page=True)
        # plan B: the phone's Clock
        await tap(A('cochiloRelogio'), 300)
        cs = await calls()
        rel = achar(cs, 'abrirRelogio')
        check('Clock opens with the time filled in', bool(rel) and 'hora' in rel[-1][2] and 'minuto' in rel[-1][2], rel[-1][2] if rel else None)
        await page.evaluate("(() => { const r = LS.get('relogio'); window.__mock.proximo = Math.floor(r.alvo / 60000) * 60000; })()")
        await tap(A('cochiloRelogioConferir'), 400)
        check('Clock alarm confirmed through Android', await page.evaluate("S.tela") == 'cochiloSessao' and await page.evaluate("Sessao.r.extra.alarme") == 'relogio')
        await page.screenshot(path=OUT + '/09-cochilo-relogio.png')
        await tap(A('cochiloCancelar'))
        await tap('#folha ' + A('cochiloCancelarSim'), 300)
        # own alarm
        await page.evaluate('window.__mock.exato = true; window.__mock.proximo = 0')
        await tap(A('cochilo'), 400)
        check('with permission, Start appears', await page.locator(A('cochiloComecar')).count() == 1)
        await page.screenshot(path=OUT + '/10-cochilo-pronto.png', full_page=True)
        await tap(A('cochiloComecar'), 500)
        cs = await calls()
        ag = achar(cs, 'alarmeAgendar', lambda o: o.get('tipo') == 'cochilo')
        primeira = achar(cs, 'guiaStart')[-1][2]['passos'][0]['t']
        check('the voice only says the alarm is set after Android confirmed it (recorded: without the time)', bool(ag) and primeira == 'Your alarm is set.', primeira)
        await page.screenshot(path=OUT + '/11-cochilo-sessao.png')
        await page.evaluate('window.__mock.tocando = true; __emit("ForNow", "alarme", { type: "tocando", tipo: "cochilo" })')
        await page.wait_for_timeout(200)
        check('ringing shows the Turn off screen', await page.evaluate('S.tela') == 'alarme')
        await page.screenshot(path=OUT + '/12-alarme.png')
        await tap(A('alarmeDesligar'), 300)
        check('after the nap, the question waits on the home screen', await page.locator(A('pendResp')).count() >= 3)
        await page.screenshot(path=OUT + '/13-pergunta-cochilo.png')
        await tap(A('pendResp', '[data-v="disposto"]'))
        h = [x for x in await page.evaluate("Hist.todos()") if x['modo'] == 'cochilo']
        check('nap answer saved', h[-1]['resp'] == 'disposto')

        # ---- Start with: a breathing exercise or a meditation before the nap, workout, study and music
        await tap(A('cochilo'), 400)
        check('the nap page offers "Start with", off by default', await page.locator('.comecar-com ' + A('antesTipo', '[data-v="nada"][aria-pressed="true"]')).count() == 1)
        alvo0 = await page.evaluate('Coch.alvo()')
        await tap(A('antesTipo', '[data-v="resp"]'), 200)
        ops = await page.locator('.comecar-com ' + A('antesResp')).all_inner_texts()
        pre_ms = await page.evaluate("Antes.ms('cochilo')")
        alvo1 = await page.evaluate('Coch.alvo()')
        check('Breathing suggests Long exhale first for a nap, 3 min, and the wake-up time counts it', ops[:2] == ['Long exhale', '4-7-8 breathing']
              and await page.locator('.comecar-com ' + A('antesRMin', '[data-v="3"][aria-pressed="true"]')).count() == 1
              and 150000 < pre_ms < 240000 and abs((alvo1 - alvo0) - pre_ms) < 3000, [ops[:2], pre_ms, alvo1 - alvo0])
        await page.screenshot(path=OUT + '/16b-cochilo-comecar-com.png', full_page=True)
        await tap(A('cochiloComecar'), 500)
        cs = await calls()
        ag = achar(cs, 'alarmeAgendar', lambda o: o.get('tipo') == 'cochilo')[-1][2]
        g = achar(cs, 'guiaStart')[-1][2]
        ts = [x['t'] for x in g['passos']]
        agora_ = await page.evaluate('Date.now()')
        check('the nap starts with the breathing: its steps first, then the nap voice, all in one plan for Android', ts[0].startswith('Long exhale.')
              and ts.index('Your alarm is set.') > 10 and ts.index('Your alarm is set.') == await page.evaluate('Guia.g.antes.n'), ts[:2])
        check('the alarm is set for the breathing plus the 20 min nap', abs(ag['at'] - (agora_ + pre_ms + 20 * 60000)) < 6000, (ag['at'] - agora_) / 60000)
        check('the screen shows the breathing circle, what comes next and Skip', await page.locator('#circulo').count() == 1
              and (await page.locator('.antes-depois').inner_text()).strip() == 'Then: Nap · 20 min' and await page.locator(A('antesPular')).count() == 1)
        await page.screenshot(path=OUT + '/16c-cochilo-respirando.png')
        await tap(A('antesPular'), 400)
        cs = await calls()
        up = achar(cs, 'guiaUpdate', lambda o: 'pausa' in o)[-1][2]
        ag2 = achar(cs, 'alarmeAgendar', lambda o: o.get('tipo') == 'cochilo')[-1][2]
        check('Skip jumps the clock to the nap (the sound goes on) and brings the alarm earlier', up['pausa'] < -100000 and 100000 < ag['at'] - ag2['at'] < pre_ms + 1000
              and await page.locator('#circulo').count() == 0 and (await page.locator('#instr').inner_text()).strip() == 'Your alarm is set.', [up['pausa'], ag['at'] - ag2['at']])
        check('history: the breathing, then the nap', await page.evaluate("Sessao.r.passos.map(p => p.tec)") == ['resp_longa', 'cochilo'])
        await tap(A('cochiloCancelar'))
        await tap('#folha ' + A('cochiloCancelarSim'), 300)
        # a meditation before the nap ends without telling you to open your eyes
        await page.evaluate("(() => { setPref('antes.cochilo', { tipo: 'med', med: 'ansiedade', mmin: 5 }); Coch.iniciarSessao('sem', null); })()")
        await page.wait_for_timeout(300)
        ts = [x['t'] for x in achar(await calls(), 'guiaStart')[-1][2]['passos']]
        check('a meditation before the nap ends without "open your eyes", then the nap voice follows', ts[0].startswith('Find a comfortable position') and not any('open your eyes' in x for x in ts)
              and 'This rest has no alarm.' in ts, ts[-4:])
        await page.evaluate("(() => { Sessao.encerrar('saiu'); setPref('cochiloVoz', false); Coch.iniciarSessao('sem', null); })()")
        await page.wait_for_timeout(200)
        g = achar(await calls(), 'guiaStart')[-1][2]
        n_antes = await page.evaluate('Guia.g.antes.n')
        check('with the nap voice off, the meditation still speaks and the nap lines only show on screen', g['voz'] is True and g['passos'][0]['t'] != ''
              and all(x['t'] == '' and x['a'] == '' for x in g['passos'][n_antes:]) and await page.evaluate('Guia.g.passos[Guia.g.antes.n][0]') == 'This rest has no alarm.')
        await page.evaluate("(() => { Sessao.encerrar('saiu'); setPref('cochiloVoz', true); setPref('antes.cochilo', { tipo: 'nada' }); S.tela = 'inicio'; render(); })()")

        # workout: a meditation first, with its own sound; the workout music comes in when it ends
        await page.evaluate("(() => { S.tela = 'treino'; render(); })()")
        await tap(A('antesTipo', '[data-v="med"]'), 200)
        meds = await page.locator('.comecar-com ' + A('antesMed')).all_inner_texts()
        check('before a workout the meditations start with Focus, and "Fall asleep" is not offered', meds[0] == 'Focus' and 'Fall asleep' not in meds, meds)
        await tap(A('treinoComecar'), 500)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('the workout starts with the Focus meditation and its own sound, not the workout music', g['passos'][0]['t'].startswith('Sit up straight')
              and not any('midia/musicas/T' in json.dumps(x) for x in [g.get('sons'), g.get('camadas'), g.get('som')]), [g.get('som'), g.get('camadas')])
        check('then: the workout', (await page.locator('.antes-depois').inner_text()).strip() == 'Then: Workout · 60 min')
        await page.screenshot(path=OUT + '/16d-treino-meditando.png')
        await page.evaluate("(() => { const g = Guia.g; g.ini -= g.antes.ms + 500; Guia.tick(); })()")
        await page.wait_for_timeout(300)
        up = [c[2] for c in achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)]
        check('when the meditation ends, the workout music comes in (at its own volume) and the workout screen shows', bool(up) and 'midia/musicas/T0' in json.dumps(up[-1]['camadas'])
              and up[-1].get('volSom') == 0.6 and await page.locator('#descanso').count() == 1 and await page.evaluate("Sessao.r.passos.map(p => p.tec)") == ['med_foco', 'musica'], up[-1] if up else None)
        # starting the Focus meditation saved its sound for the first time (a hidden mix): undo it, so the later checks start clean
        await page.evaluate("(() => { Sessao.encerrar('saiu'); setPref('antes.treino', { tipo: 'nada' }); LS.set('mixes', (LS.get('mixes', []) || []).filter(m => m.id !== 'sec-med-foco')); const p = LS.get('prefs', {}); if (p.som) delete p.som['med-foco']; LS.set('prefs', p); })()")

        # study: box breathing, then the focus blocks (the block on screen counts from after it)
        await page.evaluate("(() => { setPref('antes.estudo', { tipo: 'resp', resp: 'quadrada', rmin: 1 }); Estudo.comecar(); })()")
        await page.wait_for_timeout(300)
        g = achar(await calls(), 'guiaStart')[-1][2]
        n_antes = await page.evaluate('Guia.g.antes.n')
        check('study starts with box breathing, then the first focus block', g['passos'][0]['t'].startswith('Box breathing.') and g['passos'][n_antes]['t'].startswith('Time to focus:'), g['passos'][n_antes]['t'])
        await page.evaluate("(() => { const g = Guia.g; g.ini -= g.antes.ms + 60000; Guia.tick(); })()")
        await page.wait_for_timeout(200)
        fase = await page.locator('#mus-fase').inner_text()
        foco = await page.evaluate('prefs().estudo.foco')
        check('after the breathing, the study screen counts the focus block from its own start', fase.startswith('Focus 1 of ') and fase.endswith(f'{foco - 1} min left'), fase)
        await page.evaluate("(() => { Sessao.encerrar('saiu'); setPref('antes.estudo', { tipo: 'nada' }); })()")

        # sleep now: 4-7-8 breathing first, in place of the voice guiding at the start
        await page.evaluate("(() => { S.tela = 'musica'; S.musUso = 'dormir'; render(); })()")
        await tap(A('antesTipo', '[data-v="resp"]'), 200)
        check('for sleep, 4-7-8 comes first and the Sleep now button says it', (await page.locator('.comecar-com ' + A('antesResp')).first.inner_text()) == '4-7-8 breathing'
              and '4-7-8 breathing first' in await page.locator(A('musDormir')).inner_text())
        await page.screenshot(path=OUT + '/16e-musica-dormir-comecar-com.png', full_page=True)
        await tap(A('musDormir'), 500)
        g = achar(await calls(), 'guiaStart')[-1][2]
        ts = [x['t'] for x in g['passos']]
        check('Sleep now: the breathing first, with the sleep music already underneath, and no second guiding voice', ts[0].startswith('Four, seven, eight breathing')
              and not any(x.startswith('Lie down in the way') for x in ts) and (g.get('sons') or [''])[0].startswith('midia/musicas/'), ts[0])
        await page.screenshot(path=OUT + '/16f-dormir-respirando.png')
        await page.evaluate("(() => { Sessao.encerrar('saiu'); setPref('antes.mus-dormir', { tipo: 'nada' }); S.musUso = null; S.tela = 'inicio'; render(); })()")

        # ---- night
        await tap(A('madrugada'), 300)
        check('night screen is dark and dim', await page.evaluate("document.documentElement.dataset.noite") == '1' and bool(achar(await calls(), 'brilho', lambda o: o.get('nivel') == 0.05)))
        await page.screenshot(path=OUT + '/14-madrugada.png')
        await tap(A('madSoltar'), 300)
        await page.screenshot(path=OUT + '/15-madrugada-soltar.png')
        await fim_do_guia()
        check('night session ends with no question', await page.evaluate('Sessao.fase') == 'quieto' and await page.locator(A('responder')).count() == 0)
        await tap(A('madEncerrar'), 300)

        # ---- support
        await tap(A('apoio'))
        await page.screenshot(path=OUT + '/16-apoio.png', full_page=True)
        await tap(A('ligar', '[data-v="188"]'))
        check('CVV only opens the dialer with 188', bool(achar(await calls(), 'discar', lambda o: o.get('numero') == '188')))
        await tap(A('voltar'))

        # ---- languages
        await tap(A('ajustes'), 300)
        await page.screenshot(path=OUT + '/17-ajustes.png', full_page=True)
        await tap(A('ajLang', '[data-v="pt"]'), 300)
        await tap(A('voltar'), 200)
        check('Portuguese home', (await page.locator(A('pico')).inner_text()).strip() == 'Está difícil agora')
        await page.screenshot(path=OUT + '/18-inicio-pt.png')
        await tap(A('pico'), 300)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('Portuguese voice and text', g['lang'] == 'pt-BR' and g['passos'][0]['t'] == 'Sinta onde os pés encontram o chão.')
        await tap(A('sSair'))
        await tap(A('ajustes'), 300)
        await tap(A('ajLang', '[data-v="es"]'), 300)
        await tap(A('voltar'), 200)
        check('Spanish home', (await page.locator(A('pico')).inner_text()).strip() == 'Está difícil ahora')
        await page.screenshot(path=OUT + '/19-inicio-es.png')
        labels = achar(await calls(), 'setLabels')
        check('widget and shortcut labels follow the language', bool(labels) and labels[-1][2]['widget'] == 'Está difícil ahora')
        await tap(A('ajustes'), 300)
        await tap(A('ajLang', '[data-v="en"]'), 300)
        await tap(A('voltar'), 200)

        # ---- techniques: hide breathing → Switch never offers it
        await tap(A('ajustes'), 300)
        await tap(A('tecnicas'), 200)
        await page.screenshot(path=OUT + '/20-tecnicas.png', full_page=True)
        await tap(A('tecOcultar', '[data-v="respiracao"]'), 200)
        await tap(A('voltar'))
        await tap(A('voltar'))
        await tap(A('pico'), 300)
        await tap(A('sTrocar'), 300)
        check('hidden breathing is skipped by Switch', await page.evaluate('Sessao.tec') == 'som', await page.evaluate('Sessao.tec'))
        await tap(A('sSair'))

        # ---- learning card: three good answers for the sound technique, in the afternoon
        await page.evaluate("""(() => {
          const h = Hist.todos(); const base = Date.now() - 6 * 3600000;
          for (let i = 0; i < 3; i++) h.push({ id: 'x' + i, modo: 'pico', ini: base - i * 86400000, fim: base - i * 86400000 + 60000,
            passos: [{ tec: 'ambiente', ini: 0, fim: 1 }, { tec: 'som', ini: 1, fim: 2 }], saida: 'continuar', resp: 'sim', extra: {} });
          h.forEach(r => { if (r.modo === 'pico') { r.ini = Math.min(r.ini, Date.now() - 5 * 3600000); r.fim = r.ini + 60000; } });
          LS.set('hist', h); Date.prototype.getHours = function () { return 14; }; render(); })()""")
        await page.wait_for_timeout(200)
        card = await page.locator('.cartao').all_inner_texts()
        check('a suggestion shows the real count and the mixed results', any('helped' in c and 'of' in c for c in card), card)
        await page.screenshot(path=OUT + '/21-sugestao.png')

        await tap(A('historico'))
        await page.screenshot(path=OUT + '/22-historico.png', full_page=True)
        await tap(A('voltar'))
        await tap(A('revisao'))
        await page.screenshot(path=OUT + '/23-revisao.png', full_page=True)
        await tap(A('voltar'))

        # ---- launch from the widget / tile: straight into the session
        await page.evaluate("executarAcao('pico')")
        await page.wait_for_timeout(200)
        check('opening from the widget starts the session', await page.evaluate("S.tela") == 'sessao' and await page.evaluate("Sessao.modo") == 'pico')
        await tap(A('sSair'))

        # ---- Android's events can be lost; the page notices and asks for the state itself
        await page.evaluate("__resetListeners()")
        todos = await page.evaluate("Nat.garantirOuvintes()")
        n = await page.evaluate("__nListeners()")
        check('listeners dropped by Android are added back, once each', todos is False and n.get('ForNow:guia') == 1 and n.get('ForNow:alarme') == 1 and n.get('ForNow:launch') == 1 and n.get('App:backButton') == 1, n)
        check('nothing is added twice when the listeners are there', await page.evaluate("Nat.garantirOuvintes()") is True and (await page.evaluate("__nListeners()")) == n)
        await page.evaluate("(() => { window.__mock.acao = 'pico'; __emit('ForNow', 'launch', { pendente: true }); })()")
        await page.wait_for_timeout(300)
        check('the widget poke starts the session (the page takes the action itself)', await page.evaluate("S.tela") == 'sessao' and await page.evaluate("Sessao.modo") == 'pico')
        await tap(A('sSair'))
        await page.evaluate("(() => { window.__mock.acao = 'madrugada'; document.dispatchEvent(new Event('visibilitychange')); })()")
        await page.wait_for_timeout(400)
        check('an action whose event was lost is taken when the app comes back', await page.evaluate("S.tela") == 'madrugada', await page.evaluate("S.tela"))
        await tap(A('madVoltar'))
        await page.evaluate("Sessao.pico()")
        await page.wait_for_timeout(200)
        await page.evaluate("(() => { const g = __guia(); g.running = false; g.ended = true; g.complete = false; document.dispatchEvent(new Event('visibilitychange')); })()")
        await page.wait_for_timeout(400)
        check('a session ended from the notification while the page missed it ends on the page too', not await page.evaluate("Sessao.ativa") and await page.evaluate("Guia.g") is None, await page.evaluate("S.tela"))
        await page.evaluate("(() => { S.tela = 'inicio'; render(); })()")
        await page.evaluate("(() => { window.__mock.tocando = false; S.alarmeTocando = true; S.tela = 'alarme'; render(); document.dispatchEvent(new Event('visibilitychange')); })()")
        await page.wait_for_timeout(400)
        check('an alarm turned off while the page missed it leaves the alarm screen', await page.evaluate("S.tela") != 'alarme' and await page.evaluate("S.alarmeTocando") is False, await page.evaluate("S.tela"))
        await page.evaluate("(() => { S.tela = 'inicio'; render(); })()")

        # ---- breathing: list, custom times, a session with exact times, the circle and the end
        await page.evaluate("(() => { S.tela = 'inicio'; render(); })()")
        await tap(A('respirar'), 300)
        check('breathing lists six exercises', await page.locator(A('respComecar')).count() == 6)
        await page.screenshot(path=OUT + '/24-respirar.png', full_page=True)
        await tap(A('respLivre', '[data-v="out"][data-d="1"]'), 200)
        check('custom times can be changed', await page.evaluate("prefs().respirar.livre.out") == 7)
        await tap(A('respMin', '[data-v="1"]'), 200)
        await tap(A('respComecar', '[data-v="quadrada"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        ps = g['passos']
        ciclo = [x for x in ps if x.get('v') == 35]
        primeira = [x['t'] for x in ps[2:6]]
        check('box breathing: the voice says only each phase ("Breathe in", "Breathe out"), with no counting',
              primeira == ['Breathe in.', 'Hold.', 'Breathe out.', 'Pause.'] and all(abs(x['s'] - 4) < 0.001 for x in ps[2:6])
              and not any(x['t'] in ('Two.', 'Three.', 'Four.') for x in ps), primeira)
        check('each phase vibrates at its start and says its word, in every round', len(ciclo) >= 12 and all(x['t'] in ('Breathe in.', 'Hold.', 'Breathe out.', 'Pause.') for x in ciclo)
              and sum(1 for x in ps if x['t'] == 'Breathe in.') == len(ciclo) // 4, [x['t'] for x in ciclo[:6]])
        check('every phase word plays the recorded voice, not the phone voice', all(x.get('a') for x in ps if x['t'] in ('Breathe in.', 'Hold.', 'Breathe out.', 'Pause.')),
              [x['t'] for x in ps if x['t'] and not x.get('a')][:5])
        check('breathing plays its own background quietly (real sea waves)', g['som'] == 'midia/sons/N02.ogg' and g.get('volSom') == 0.4, (g['som'], g.get('volSom')))
        check('the circle is on screen', await page.locator('#circulo').count() == 1)
        await page.evaluate("(() => { const g = Guia.g; const e = g.dur.slice(0, 2).reduce((a, b) => a + b, 0) + 1000; g.ini = Date.now() - e; atualizarCirculo(true); })()")
        check('the circle shows the phase and the seconds left', (await page.locator('#resp-rotulo').inner_text()).strip() == 'Breathe in' and (await page.locator('#resp-seg').inner_text()).strip() == '3',
              [await page.locator('#resp-rotulo').inner_text(), await page.locator('#resp-seg').inner_text()])
        check('the circle grows while breathing in', 'scale(1)' in await page.evaluate("$('#circulo').style.transform"), await page.evaluate("$('#circulo').style.transform"))
        await page.screenshot(path=OUT + '/25-respirar-sessao.png')
        await fim_do_guia()
        check('breathing ends with Again / Finish', await page.locator(A('respDeNovo')).count() == 1)
        await tap(A('respDeNovo'), 400)
        check('Again starts the same exercise', await page.evaluate("Sessao.r.extra.ex") == 'quadrada' and await page.evaluate("Sessao.fase") == 'guia')
        await tap(A('sSair'), 300)
        h = [x for x in await page.evaluate("Hist.todos()") if x['modo'] == 'respirar']
        check('breathing sessions go to the history', len(h) >= 2)
        sus = await page.evaluate("Resp.passos('suspiro', 1, true, true).slice(3, 17).map(x => [x[0], x[1]])")
        check('double sigh: "Breathe in" for 2.5 s, "More air" for 1.2 s, "Breathe out" for 6 s, then a pause',
              sus[:4] == [['Breathe in.', 2.5], ['More air.', 1.2], ['Breathe out.', 6], ['Pause.', 3]], sus)
        sem = await page.evaluate("Resp.passos('quadrada', 1, true, false).filter(x => x[2] === 35).map(x => x[0])")
        check('with counting off, the voice guides only the first two rounds (as before)', sum(1 for x in sem if x) == 8 and len(sem) > 8, sem[:10])
        falta = await page.evaluate("""(() => { const out = []; for (const [mapa, l] of [[VOZ_PT, 1], [VOZ_EN, 0]]) for (const voz of ['feminina', 'masculina']) {
            const ws = Object.values(RESP_CONTA).map(x => x[l]);
            for (const w of ws) if (!mapa[voz][w]) out.push(voz + ' ' + w); } return out; })()""")
        check('each phase word ("Inspire", "Expire"...) is recorded in both voices, in English and Portuguese', not falta, falta)
        web = await page.evaluate("[VOZ_PT.feminina['Expire.'], VOZ_PT.masculina['Expire.']]")
        check('"Expire" comes with the page (sons/), so it arrives with the automatic update', web == ['voz-pt/feminina/7419b8f8ae01', 'voz-pt/masculina/7419b8f8ae01'], web)

        # ---- music: a playlist starting from the chosen song, next track, timer
        await page.evaluate("(() => { S.tela = 'inicio'; render(); })()")
        await tap(A('musica'), 300)
        check('music starts with four purposes to choose from', await page.locator(A('musUso')).count() == 4)
        await tap(A('musUso', '[data-v="acalmar"]'), 300)
        nomes = [x.split('\n')[0].strip().replace('\xa0', ' ') for x in await page.locator(A('musTocar')).all_inner_texts()]
        check('choosing "soothe" lists only what is made for it', nomes == ['Chopin: Nocturne Op. 9 No. 1', 'Chopin: Nocturne Op. 62 No. 2', 'Strings, adagio', 'Sea', 'Binaural theta, 6 Hz', 'Binaural Schumann, 7.83 Hz', '396 Hz', '528 Hz'], nomes)
        await page.screenshot(path=OUT + '/26-musicas.png', full_page=True)
        await tap(A('musTocar', '[data-v="M03"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('the chosen song plays first, then the others made for the same thing', g['sons'] == ['midia/musicas/M03.ogg', 'midia/musicas/R02.ogg', 'midia/musicas/R05.ogg'] and abs(sum(x['s'] for x in g['passos']) - 1800) < 1, (g['sons'], sum(x['s'] for x in g['passos'])))
        check('the music screen shows the song and the time left', (await page.locator('#mus-nome').inner_text()).strip() == 'Strings, adagio' and await page.locator('#mus-resta').count() == 1)
        await page.screenshot(path=OUT + '/27-musica-tocando.png')
        await tap(A('musProxima'), 300)
        check('Next track asks Android for the next song', bool(achar(await calls(), 'guiaUpdate', lambda o: o.get('proxima'))))
        await tap(A('sSair'), 300)
        # ---- sleep now: voice that relaxes the body, dark screen, then quiet
        await tap(A('musDormir'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('sleep now: dark screen, dim light, the sleep voice', await page.evaluate("document.documentElement.dataset.noite") == '1' and bool(achar(await calls(), 'brilho', lambda o: o.get('nivel') == 0.05)) and len([x for x in g['passos'] if x['t']]) == 20)
        await page.screenshot(path=OUT + '/28-dormir.png')
        await fim_do_guia()
        check('after the music ends, sleep stays quiet', await page.evaluate("Sessao.fase") == 'quieto' and await page.locator(A('responder')).count() == 0)
        await tap(A('sSair'), 300)

        # ---- long nap: up to 3 hours, the sound lasts until the alarm, a song goes on with the same style
        await page.evaluate("(() => { S.tela = 'inicio'; render(); window.__mock.exato = true; window.__mock.proximo = 0; })()")
        await tap(A('cochilo'), 400)
        await tap(A('cochiloDur', '[data-v="120"]'), 200)
        check('a 2-hour nap can be chosen', await page.evaluate('Coch.min') == 120 and (await page.locator('.grande').first.inner_text()).strip() == '2 h')
        await tap(A('cochiloMais'), 200)
        check('above 1 hour the steps are 15 minutes', await page.evaluate('Coch.min') == 135 and (await page.locator('.grande').first.inner_text()).strip() == '2 h 15')
        for _ in range(6):
            await tap(A('cochiloMais'), 80)
        check('the nap stops at 3 hours', await page.evaluate('Coch.min') == 180)
        await tap(A('cochiloDur', '[data-v="120"]'), 200)
        await page.screenshot(path=OUT + '/29-cochilo-2h.png', full_page=True)
        await page.evaluate("setPref('som.cochilo', 'midia/sons/N01.ogg')")
        await tap(A('cochiloComecar'), 500)
        g = achar(await calls(), 'guiaStart')[-1][2]
        ag = achar(await calls(), 'alarmeAgendar', lambda o: o.get('tipo') == 'cochilo')[-1][2]
        dur_s = sum(x['s'] for x in g['passos'])
        falta_s = (ag['at'] - await page.evaluate('Date.now()')) / 1000
        check('the rain plays through the whole 2-hour nap, past the alarm time', g['som'] == 'midia/sons/N01.ogg' and falta_s > 7100 and dur_s >= falta_s + 60, (round(dur_s), round(falta_s)))
        await page.evaluate("(() => { fecharFolha(); if (Sessao.ativa) Sessao.encerrar('saiu'); S.tela = 'inicio'; render(); })()")
        await page.evaluate("setPref('som.cochilo', 'midia/musicas/M04.ogg')")
        await page.evaluate("Coch.min = 90; Coch.iniciarSessao('proprio', Date.now() + 90 * 60000)")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('a song in the nap goes on with the other song of the same style', g.get('sons') == ['midia/musicas/M04.ogg', 'midia/musicas/M07.ogg'], g.get('sons'))
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); S.tela = 'inicio'; render(); setPref('som.cochilo', 'silencio'); })()")

        # ---- 8D: the same sounds, circling around; only what goes to Android changes
        await page.evaluate("(() => { S.tela = 'musica'; render(); })()")
        check('the music screen has the 8D switch', await page.locator(A('tog8D')).count() == 2)
        await tap(A('tog8D', '[data-v="true"]'), 300)
        check('turning 8D on plays a sample in 8D', bool(achar(await calls(), 'previa', lambda o: o.get('nome', '').startswith('midia/8d/musicas/'))))
        await tap(A('musTocar', '[data-v="R02"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('with 8D on, every song goes to Android in 8D', all(x.startswith('midia/8d/musicas/') for x in g['sons']) and g['som'] == 'midia/8d/musicas/R02.ogg', g['sons'][:2])
        check('the screen still shows the song name', (await page.locator('#mus-nome').inner_text()).strip() == 'Chopin: Nocturne Op. 9 No. 1')
        await page.screenshot(path=OUT + '/30-musica-8d.png')
        await tap(A('tog8D'), 300)
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        check('turning 8D off during the music switches back at once (a smooth crossfade of layers)', len(u['camadas']) == 1 and all(x.startswith('midia/musicas/') for x in u['camadas'][0]['sons']), u['camadas'])
        await tap(A('sSair'), 300)
        await page.evaluate("setPref('oitoD', true)")
        await page.evaluate("(() => { S.tela = 'inicio'; render(); })()")
        await tap(A('pazAbrir'), 300)
        await tap(A('paz', '[data-v="somLongo"]'), 300)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('a nature sound goes in 8D too', g['som'] == 'midia/8d/sons/N01.ogg', g['som'])
        await tap(A('sSom'), 300)
        check('the sound list has the 8D switch on top', await page.locator('#folha ' + A('tog8D')).count() == 2)
        await page.screenshot(path=OUT + '/31-lista-8d.png')
        await page.evaluate("fecharFolha()")
        await tap(A('sSair'), 300)
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('oitoD', false); S.tela = 'inicio'; render(); })()")
        faltam8d = [v for v in await page.evaluate("FUNDOS.map(f => f.v).filter(tem8D).map(v => (setPref('oitoD', true), daPagina(com8D(v))))")
                    if not os.path.exists(os.path.join(ROOT, 'native', v) if v.startswith('midia/') else os.path.join(ROOT, 'web', 'www', 'sons', v + '.ogg'))]
        await page.evaluate("setPref('oitoD', false)")
        check('every 8D file the app can ask for exists (in the APK or with the page)', not faltam8d, faltam8d)

        # ---- the ambient jazz songs come with the page (no new APK): Android gets the page's file names
        mw = await page.evaluate("MUSICA_WEB")
        check('the three ambient jazz songs come with the page, each with its 8D version', mw == ['M14', 'M15', 'M16']
              and all(os.path.exists(os.path.join(ROOT, 'web', 'www', 'sons', d, i + '.ogg')) for i in mw for d in ('musicas', '8d/musicas'))
              and await page.evaluate("MUSICA_WEB.every(id => (MUSICAS.find(m => m[0] === id) || [])[2] === 'jazz' && !!FICHA[caminhoMusica(id)])"), mw)
        await page.evaluate("Mus.tocar('M14')")
        await page.wait_for_timeout(300)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('playing "Onde a Luz Fica" sends the page file to Android, then the other songs for relaxing (the other jazz one next)',
              g['sons'][:2] == ['musicas/M14', 'musicas/M16'] and any(x.startswith('midia/musicas/') for x in g['sons']) and g['som'] == 'musicas/M14', g['sons'][:4])
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('oitoD', true); })()")
        await page.evaluate("Mus.tocar('M15', true)")
        await page.wait_for_timeout(300)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('to sleep, the jazz plays only jazz, in 8D from the page when 8D is on', g['sons'] == ['8d/musicas/M15', '8d/musicas/M16', '8d/musicas/M14'], g['sons'])
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('oitoD', false); ouvirSom('midia/musicas/M16.ogg'); })()")
        await page.wait_for_timeout(200)
        check('the preview of a song that came with the page plays through Android', bool(achar(await calls(), 'previa', lambda o: o.get('nome') == 'musicas/M16')))
        await page.evaluate("(() => { S.tela = 'musica'; S.musUso = 'relaxar'; render(); })()")
        relax = await page.locator('section.tela').inner_text()
        await page.evaluate("(() => { S.musUso = 'dormir'; render(); })()")
        dorme = await page.locator('section.tela').inner_text()
        check('Music: "Onde a Luz Fica" and "Smoke and Velvet" are under Relax, "When the House Sleeps" under Sleep, each saying what it is like',
              'Onde a Luz Fica' in relax and 'Slow ambient jazz with no beat and no words' in relax and 'Smoke and Velvet' in relax and 'When the House Sleeps' not in relax
              and 'When the House Sleeps' in dorme and 'Muffled piano and a slow bass' in dorme)
        await page.evaluate("(() => { S.musUso = null; S.tela = 'inicio'; render(); })()")

        # ---- every sound says what it is for; the music screen is organized by that
        await page.evaluate("(() => { S.tela = 'musica'; render(); })()")
        tiles = [x.strip() for x in await page.locator(A('musUso')).all_inner_texts()]
        check('the music screen asks what it is for: relax, focus, soothe, sleep', tiles == ['Relax', 'Focus', 'Soothe', 'Sleep'], tiles)
        await tap(A('musUso', '[data-v="dormir"]'), 300)
        sono = (await page.locator('section').first.inner_text()).replace('\xa0', ' ')
        check('each sound and song says why (real rain and Satie, under Sleep)', 'Forest rain' in sono and 'Real rain in a tropical forest, recorded in 3D: best with headphones' in sono and 'Satie: Gymnopédie No. 1' in sono and 'Binaural delta, 2 Hz' in sono, sono[:300])
        grupos = [x.strip() for x in await page.locator('section .secao h2').all_inner_texts()]
        check('inside a purpose, "Start with" comes first, then songs, real nature, tones and frequencies apart', grupos[:5] == ['Start with', 'Music', 'Nature, recorded live', 'Noise and binaural tones', 'Frequencies'], grupos)
        check('the frequencies say what tradition uses them for, and that it is tradition', '174 Hz' in sono and 'Traditionally: safety and relief' in sono and 'not from studies' in sono, sono[-400:])
        await page.screenshot(path=OUT + '/32-musicas-por-uso.png', full_page=True)

        # ---- create my mix: a song with sounds underneath, listen while building, the app decides what it is for
        await tap(A('mixNovo'), 300)
        check('Create my mix opens', await page.evaluate("S.tela") == 'mix')
        antes = len(achar(await calls(), 'guiaStart'))
        await tap(A('mixCamada', '[data-v="midia/musicas/R03.ogg"]'), 300)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('the song starts playing at once (in layers, with its same-style list)', len(achar(await calls(), 'guiaStart')) == antes + 1 and g.get('camadas', [{}])[0].get('sons', [''])[0] == 'midia/musicas/R03.ogg' and len(g['camadas'][0]['sons']) == 8, g.get('camadas'))
        await tap(A('mixCamada', '[data-v="midia/sons/N01.ogg"]'), 300)
        await tap(A('mixCamada', '[data-v="midia/binaural/delta.ogg"]'), 400)
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        check('adding sounds underneath changes it live, nothing restarts (a binaural goes as a tone recipe)', len(achar(await calls(), 'guiaStart')) == antes + 1 and [c['sons'][0] for c in u['camadas']] == ['midia/musicas/R03.ogg', 'midia/sons/N01.ogg', 'tom:149:151:0.04311:0.1'], u['camadas'])
        await page.evaluate("(() => { const el = document.querySelector('[data-in=\"mixVol\"][data-v=\"midia/sons/N01.ogg\"]'); el.value = 25; el.dispatchEvent(new Event('input', { bubbles: true })); })()")
        await page.wait_for_timeout(400)
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        check('the volume slider sets how loud the rain is underneath', [c['vol'] for c in u['camadas']] == [0.85, 0.25, 0.35], u['camadas'])
        uso = (await page.locator('#mix-uso').inner_text())
        check('the app decides by itself what the mix is for, and says why (names as written)', 'This mix is for: Sleep' in uso and '“Chopin: Nocturne Op. 27 No. 2”' in uso, uso)
        await page.screenshot(path=OUT + '/33-criar-mix.png', full_page=True)
        await tap(A('mixCamada', '[data-v="midia/musicas/R06.ogg"]'), 400)
        e = await page.evaluate("Mix.edit.camadas.map(c => c.v)")
        check('one song at a time: a new song replaces the other, the sounds stay', e == ['midia/sons/N01.ogg', 'midia/binaural/delta.ogg', 'midia/musicas/R06.ogg'], e)
        await tap(A('mixUso', '[data-v="acalmar"]'), 200)
        check('the category can be changed by hand', 'You chose it' in await page.locator('#mix-uso').inner_text())
        await page.fill('#mix-nome', 'Noturno com chuva')
        await tap(A('mixSalvar'), 400)
        mixes = await page.evaluate("Mix.todos().filter(m => !m.secao)")   # the sounds of each part (a meditation's, the nap's) are kept as hidden mixes
        check('the mix is saved with its category', len(mixes) == 1 and mixes[0]['nome'] == 'Noturno com chuva' and mixes[0]['cat'] == 'acalmar' and [c['v'] for c in mixes[0]['camadas']] == ['midia/sons/N01.ogg', 'midia/binaural/delta.ogg', 'midia/musicas/R06.ogg'], mixes)
        check('leaving the mixer stops its sound', bool(achar(await calls(), 'guiaStop')) and await page.evaluate("Guia.g") is None)
        await tap(A('musUso', '[data-v="acalmar"]'), 300)
        calma = await page.locator('.lista-inicio').first.inner_text() + await page.locator('section').first.inner_text()
        check('the saved mix shows up under its purpose', 'Noturno com chuva' in calma and 'My mix' in calma, calma[:200])
        mid = mixes[0]['id']
        await tap(A('musTocar', f'[data-v="mix:{mid}"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('playing the mix sends its layers', [c['sons'][0] for c in g.get('camadas', [])] == ['midia/sons/N01.ogg', 'tom:149:151:0.04311:0.1', 'midia/musicas/R06.ogg'] and (await page.locator('#mus-nome').inner_text()).strip() == 'Noturno com chuva', g.get('camadas'))
        await tap(A('sSair'), 300)
        await page.evaluate("(() => { setPref('som.cochilo', 'mix:" + mid + "'); setPref('oitoD', true); Coch.min = 120; Coch.iniciarSessao('proprio', Date.now() + 120 * 60000); })()")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('a mix works as the nap sound; 8D goes to sounds and songs, never to binaural', [c['sons'][0] for c in g.get('camadas', [])] == ['midia/8d/sons/N01.ogg', 'tom:149:151:0.04311:0.1', 'midia/8d/musicas/R06.ogg'], g.get('camadas'))
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('oitoD', false); S.tela = 'musica'; render(); })()")
        await tap(A('mixEditar', f'[data-id="{mid}"]'), 300)
        check('a saved mix can be edited (and plays while editing)', await page.evaluate("S.tela") == 'mix' and await page.evaluate("Mix.ouvindo()"))
        await tap(A('mixApagar'), 200)
        await tap('#folha ' + A('mixApagarSim'), 300)
        check('a mix can be deleted, and the nap goes back to silence', await page.evaluate("Mix.todos().filter(m => !m.secao).length") == 0 and await page.evaluate("prefs().som.cochilo") == 'silencio')
        # an old mix with the instruments that left the app keeps its other sounds
        await page.evaluate("LS.set('mixes', [{ id: 'velho', nome: 'Antigo', cat: 'dormir', camadas: [{ v: 'midia/camadas/pad.ogg', vol: 0.6 }, { v: 'midia/musicas/M02.ogg', vol: 0.8 }, { v: 'midia/sons/N01.ogg', vol: 0.5 }] }])")
        check('old mixes drop the removed instruments and get the new songs', [c['v'] for c in await page.evaluate("Mix.de('mix:velho').camadas")] == ['midia/musicas/R03.ogg', 'midia/sons/N01.ogg'])
        await page.evaluate("(() => { LS.set('mixes', []); S.tela = 'inicio'; render(); })()")

        # ---- the music player: a sound underneath, at the chosen volume
        await page.evaluate("(() => { S.tela = 'musica'; S.musUso = 'dormir'; render(); })()")
        await tap(A('musTocar', '[data-v="R08"]'), 400)
        check('the player offers a sound underneath', await page.locator(A('extraEscolher')).count() == 1)
        await tap(A('extraEscolher'), 300)
        await tap('#folha ' + A('extraSom', '[data-v="midia/sons/N06.ogg"]'), 400)
        if not await page.locator('#folha').is_hidden(): await tap('#folha ' + A('fecharFolha'), 200)  # the list stays open for more; close it
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        check('choosing rain puts it under the music, live', [c['sons'][0] for c in u['camadas']] == ['midia/musicas/R08.ogg', 'midia/sons/N06.ogg'], u['camadas'])
        await page.evaluate("(() => { const el = document.querySelector('[data-in=\"extraVol\"]'); el.value = 20; el.dispatchEvent(new Event('input', { bubbles: true })); })()")
        await page.wait_for_timeout(400)
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        check('the slider sets how loud the rain is under the music', u['camadas'][1]['vol'] == 0.2 and u['camadas'][0]['vol'] == 1, u['camadas'])
        await page.screenshot(path=OUT + '/34-tocador-chuva.png')
        await tap(A('sSair'), 300)
        await tap(A('musTocar', '[data-v="R03"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('the next song starts with the same sound underneath, at the same volume', [(c['sons'][0], c['vol']) for c in g.get('camadas', [])] == [('midia/musicas/R03.ogg', 1), ('midia/sons/N06.ogg', 0.2)], g.get('camadas'))
        await tap(A('sSair'), 300)
        await page.evaluate("(() => { setPref('musica.fundos', []); S.tela = 'inicio'; render(); })()")

        # ---- the 12 frequencies: under a song, alone, in a mix; tones go to Android as recipes
        await page.evaluate("(() => { S.tela = 'musica'; S.musUso = 'dormir'; render(); })()")
        await tap(A('musTocar', '[data-v="R08"]'), 400)
        await tap(A('extraEscolher'), 300)
        chips = [x.strip().replace('\xa0', ' ') for x in await page.locator('#folha .secao').last.locator(A('extraSom')).all_inner_texts()]
        check('the sound-underneath sheet has the 12 frequencies, grouped by what they are for', chips == ['417 Hz', '432 Hz', '639 Hz', '40 Hz', '741 Hz', '852 Hz', '963 Hz', '7.83 Hz', '396 Hz', '528 Hz', '174 Hz', '285 Hz'], chips)
        rotulos = [x.strip() for x in await page.locator('#folha .freqs .rotulo-uso').all_inner_texts()]
        check('each group of frequencies says what it is for', rotulos == ['To relax', 'To focus', 'To soothe', 'To sleep'], rotulos)
        nota = (await page.locator('#folha .secao').last.inner_text()).replace('\xa0', ' ')
        check('the sheet says a tone can sound out of tune under some songs', 'out of tune' in nota, nota[:200])
        await page.evaluate("document.querySelectorAll('#folha, #folha *').forEach(el => { if (el.scrollHeight > el.clientHeight + 4) el.scrollTop = el.scrollHeight; })")
        await page.wait_for_timeout(150)
        await page.screenshot(path=OUT + '/36-frequencias-folha.png')
        await tap('#folha ' + A('extraSom', '[data-v="midia/frequencias/f528.ogg"]'), 400)
        if not await page.locator('#folha').is_hidden(): await tap('#folha ' + A('fecharFolha'), 200)  # the list stays open for more; close it
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        tom = u['camadas'][1]['sons'][0]
        check('528 Hz goes under the song as a steady tone made on the phone', u['camadas'][0]['sons'][0] == 'midia/musicas/R08.ogg' and tom.startswith('tom:528:528:') and tom.endswith(':0'), u['camadas'])
        check('a frequency starts lower than other sounds underneath', 0.25 <= u['camadas'][1]['vol'] <= 0.4, u['camadas'])
        extra = (await page.locator('.extra').inner_text()).replace('\xa0', ' ')
        check('the player says what the frequency underneath is for', '528 Hz' in extra and 'love frequency' in extra, extra)
        nivel = float(tom.split(':')[3])
        check('the tone level is quiet and never clips (peak about -29 dBFS)', 0.03 < nivel < 0.05, nivel)
        await page.screenshot(path=OUT + '/37-tocador-528.png')
        await tap(A('sSair'), 300)
        await page.evaluate("setPref('musica.fundos', [])")
        # alone, with 8D on: a tone never goes 8D
        await page.evaluate("(() => { setPref('oitoD', true); S.tela = 'musica'; S.musUso = 'dormir'; render(); })()")
        await tap(A('musTocar', '[data-v="midia/frequencias/f174.ogg"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('174 Hz plays alone, as a tone recipe even with 8D on', g['som'].startswith('tom:174:174:') and (await page.locator('#mus-nome').inner_text()).strip().replace('\xa0', ' ') == '174 Hz', g.get('som'))
        baixo, alto = float(g['som'].split(':')[3]), float(nivel)
        check('the deep 174 Hz gets more level than 528 Hz, so both sound about as loud', baixo > alto * 1.5, (baixo, alto))
        await tap(A('sSair'), 300)
        await page.evaluate("setPref('oitoD', false)")
        # a quick listen while choosing goes to Android as a tone too
        await page.evaluate("(() => { S.tela = 'inicio'; render(); folhaSons('paz', 'silencio'); })()")
        await tap('#folha ' + A('escolherSom', '[data-v="midia/frequencias/f396.ogg"]'), 300)
        check('choosing 396 Hz plays a short sample of the tone', bool(achar(await calls(), 'previa', lambda o: o.get('nome', '').startswith('tom:396:396:'))))
        await page.evaluate("(() => { fecharFolha(); setPref('som.paz', 'midia/sons/N01.ogg'); })()")
        # the Schumann resonance is a binaural beat of 7.83 per second
        await page.evaluate("(() => { Mix.novo(); S.tela = 'mix'; render(); })()")
        freqs = await page.locator('.secao', has_text='Frequencies').locator(A('mixCamada')).count()
        check('the mixer has the 12 frequencies too', freqs == 12, freqs)
        await tap('.secao:has-text("Frequencies") ' + A('mixCamada', '[data-v="midia/binaural/schumann.ogg"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        e, d = [float(x) for x in g['camadas'][0]['sons'][0].split(':')[1:3]]
        check('7.83 Hz is a binaural beat: each ear its own tone, 7.83 Hz apart', abs((d - e) - 7.83) < 0.001 and g['camadas'][0]['vol'] == 0.35, g['camadas'])
        uso = await page.locator('#mix-uso').inner_text()
        check('a mix with just 7.83 Hz is for soothing', 'This mix is for: Soothe' in uso, uso)
        await page.evaluate("(() => { Mix.pararDeOuvir && Mix.pararDeOuvir(); Mix.edit = null; S.tela = 'inicio'; render(); })()")

        # ---- several sounds underneath, each at its own volume: Chopin + waves + binaural + 528 Hz
        await page.evaluate("(() => { setPref('musica.fundos', []); S.tela = 'musica'; S.musUso = 'dormir'; render(); })()")
        await tap(A('musTocar', '[data-v="R03"]'), 400)
        for v in ['midia/sons/N02.ogg', 'midia/binaural/delta.ogg', 'midia/frequencias/f528.ogg']:
            await tap(A('extraEscolher'), 300)
            await tap('#folha ' + A('extraSom', f'[data-v="{v}"]'), 400)
            if not await page.locator('#folha').is_hidden(): await tap('#folha ' + A('fecharFolha'), 200)  # the list stays open for more; close it
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        nomes = [c['sons'][0] for c in u['camadas']]
        check('Chopin with waves, a binaural beat and 528 Hz underneath: 4 layers at once', len(nomes) == 4 and nomes[0] == 'midia/musicas/R03.ogg' and nomes[1] == 'midia/sons/N02.ogg' and nomes[2].startswith('tom:149:151:') and nomes[3].startswith('tom:528:528:'), nomes)
        check('each layer starts at the volume of its kind', [c['vol'] for c in u['camadas']] == [1, 0.45, 0.3, 0.3], [c['vol'] for c in u['camadas']])
        check('the player shows each layer with its own slider', await page.locator('.extra-camada').count() == 3 and await page.locator('[data-in="extraVol"]').count() == 3)
        await page.evaluate("(() => { const el = document.querySelector('[data-in=\"extraVol\"][data-v=\"midia/sons/N02.ogg\"]'); el.value = 70; el.dispatchEvent(new Event('input', { bubbles: true })); })()")
        await page.wait_for_timeout(400)
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        check('moving the waves slider changes only the waves', [c['vol'] for c in u['camadas']] == [1, 0.7, 0.3, 0.3], [c['vol'] for c in u['camadas']])
        await page.screenshot(path=OUT + '/38-camadas.png', full_page=True)
        await tap(A('extraEscolher'), 300)
        await tap('#folha ' + A('extraSom', '[data-v="midia/ruidos/rosa.ogg"]'), 400)
        if not await page.locator('#folha').is_hidden(): await tap('#folha ' + A('fecharFolha'), 200)  # the list stays open for more; close it
        check('a fourth sound underneath fits; then the add button gives way to a note', await page.locator('.extra-camada').count() == 4 and await page.locator(A('extraEscolher')).count() == 0 and 'Up to 4' in await page.locator('.extra').inner_text())
        await page.evaluate("folhaExtra()")
        await tap('#folha ' + A('extraSom', '[data-v="midia/ruidos/marrom.ogg"]'), 400)
        if not await page.locator('#folha').is_hidden(): await tap('#folha ' + A('fecharFolha'), 200)  # the list stays open for more; close it
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        check('no fifth sound underneath', len(u['camadas']) == 5 and all(c['sons'][0] != 'midia/ruidos/marrom.ogg' for c in u['camadas']), [c['sons'][0] for c in u['camadas']])
        await page.evaluate("fecharFolha()")
        await tap(A('extraTirar', '[data-v="midia/binaural/delta.ogg"]'), 400)
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        check('the ✕ takes one layer out, live; the others keep playing', [c['sons'][0][:12] for c in u['camadas']] == ['midia/musica', 'midia/sons/N', 'tom:528:528:', 'midia/ruidos'], u['camadas'])
        await tap(A('sSair'), 300)
        await tap(A('musTocar', '[data-v="R06"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('the next song starts with the same layers, at the same volumes', [(c['sons'][0][:12], c['vol']) for c in g.get('camadas', [])] == [('midia/musica', 1), ('midia/sons/N', 0.7), ('tom:528:528:', 0.3), ('midia/ruidos', 0.45)], g.get('camadas'))
        await tap(A('sSair'), 300)
        await page.evaluate("(() => { setPref('musica.fundos', []); S.tela = 'inicio'; render(); })()")
        # ---- nootropic sounds, and what each binaural and nootropic sound is for
        await page.evaluate("(() => { setPref('musica.fundos', []); S.tela = 'musica'; S.musUso = 'focar'; render(); })()")
        txt = (await page.locator('section').first.inner_text()).replace('\xa0', ' ')
        check('the Focus list has nootropic sounds, with an honest note', 'Nootropic sounds' in txt and 'Research is small' in txt and 'Calm focus, 14 Hz' in txt and 'Attention noise, 16 Hz' in txt, txt[:300])
        det = lambda v: page.locator(A('musTocar', f'[data-v="{v}"]') + ' .d').first.inner_text()
        check('the binaural beta says first what it is for', (await det('midia/binaural/beta.ogg')).startswith('To focus and stay alert'), await det('midia/binaural/beta.ogg'))
        check('the attention noise says what it is for, and for whom it may get in the way', (await det('midia/nootropicos/ruido16.ogg')).startswith('For attention') and 'get in the way' in await det('midia/nootropicos/ruido16.ogg'))
        await page.screenshot(path=OUT + '/39-focar-nootropicos.png', full_page=True)
        await page.evaluate("(() => { S.musUso = 'dormir'; render(); })()")
        check('the binaural delta says it is for falling asleep', (await det('midia/binaural/delta.ogg')).startswith('To fall asleep'), await det('midia/binaural/delta.ogg'))
        await tap(A('musTocar', '[data-v="R08"]'), 400)
        await tap(A('extraEscolher'), 300)
        rot = [x.strip() for x in await page.locator('#folha .secao', has_text='Binaural tones').locator('.rotulo-uso').all_inner_texts()]
        check('in the sheet, the binaural tones are grouped by what they are for', rot == ['To relax', 'To focus', 'To soothe', 'To sleep'], rot)
        noo = page.locator('#folha .secao', has_text='Nootropic sounds')
        rot = [x.strip() for x in await noo.locator('.rotulo-uso').all_inner_texts()]
        chips = [x.strip().replace('\xa0', ' ') for x in await noo.locator(A('extraSom')).all_inner_texts()]
        check('the sheet has the 5 nootropic sounds, grouped by what they are for', rot == ['To relax', 'To focus'] and chips == ['Relax awake, 10 Hz', 'Calm focus, 14 Hz', 'Active focus, 18 Hz', 'Memory, 40 Hz', 'Attention noise, 16 Hz'], [rot, chips])
        await noo.scroll_into_view_if_needed()
        await page.screenshot(path=OUT + '/40-folha-nootropicos.png')
        await tap('#folha ' + A('extraSom', '[data-v="midia/nootropicos/smr14.ogg"]'), 400)
        if not await page.locator('#folha').is_hidden(): await tap('#folha ' + A('fecharFolha'), 200)  # the list stays open for more; close it
        await tap(A('extraEscolher'), 300)
        await tap('#folha ' + A('extraSom', '[data-v="midia/nootropicos/ruido16.ogg"]'), 400)
        if not await page.locator('#folha').is_hidden(): await tap('#folha ' + A('fecharFolha'), 200)  # the list stays open for more; close it
        u = achar(await calls(), 'guiaUpdate', lambda o: 'camadas' in o)[-1][2]
        iso, ruido = u['camadas'][1], u['camadas'][2]
        check('calm focus goes under the song as a pulsing tone made on the phone (220 Hz, 14 pulses a second)', iso['sons'][0].startswith('iso:220:14:') and iso['vol'] == 0.3, iso)
        check('the attention noise goes as pink noise pulsing 16 times a second, at the volume of a noise', ruido['sons'][0].startswith('ruido:rosa:16:0.5:') and ruido['vol'] == 0.45, ruido)
        a_iso, a_ru = float(iso['sons'][0].split(':')[3]), float(ruido['sons'][0].split(':')[4])
        check('their levels are quiet and never clip', 0.05 < a_iso < 0.12 and 0.03 < a_ru < 0.06, (a_iso, a_ru))
        extra = (await page.locator('.extra').inner_text()).replace('\xa0', ' ')
        check('the player says what each nootropic layer is for, in one sentence, with no headphones note', 'For calm focus' in extra and 'For attention' in extra and 'get in the way' not in extra and 'headphones' not in extra.lower(), extra[:300])
        await tap(A('extraEscolher'), 300)
        await tap('#folha ' + A('extraSom', '[data-v="midia/binaural/beta.ogg"]'), 400)
        if not await page.locator('#folha').is_hidden(): await tap('#folha ' + A('fecharFolha'), 200)  # the list stays open for more; close it
        extra = (await page.locator('.extra').inner_text()).replace('\xa0', ' ')
        check('the player says what the binaural layer is for, and asks for headphones', 'To focus and stay alert' in extra and 'Binaural: use headphones.' in extra, extra[-300:])
        await page.screenshot(path=OUT + '/41-tocador-nootropicos.png', full_page=True)
        await tap(A('sSair'), 300)
        await page.evaluate("(() => { setPref('musica.fundos', []); S.tela = 'musica'; S.musUso = 'focar'; render(); })()")
        await tap(A('musTocar', '[data-v="midia/nootropicos/gama40.ogg"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('Memory, 40 Hz plays alone, as a tone pulsing 40 times a second', g['som'].startswith('iso:329.63:40:') and (await page.locator('#mus-nome').inner_text()).strip().replace('\xa0', ' ') == 'Memory, 40 Hz', g.get('som'))
        await tap(A('sSair'), 300)
        await page.evaluate("(() => { S.tela = 'inicio'; render(); folhaSons('paz', 'silencio'); })()")
        await tap('#folha ' + A('escolherSom', '[data-v="midia/nootropicos/ruido16.ogg"]'), 300)
        check('choosing the attention noise plays a short sample of it', bool(achar(await calls(), 'previa', lambda o: o.get('nome', '').startswith('ruido:rosa:16:'))))
        await page.evaluate("(() => { fecharFolha(); setPref('som.paz', 'midia/sons/N01.ogg'); Mix.novo(); S.tela = 'mix'; render(); })()")
        n = await page.locator('.secao', has_text='Nootropic sounds').locator(A('mixCamada')).count()
        check('the mixer has the 5 nootropic sounds', n == 5, n)
        await tap('.secao:has-text("Nootropic sounds") ' + A('mixCamada', '[data-v="midia/nootropicos/beta18.ogg"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('in a mix, a nootropic tone goes as a recipe, at a tone volume', g['camadas'][0]['sons'][0].startswith('iso:261.63:18:') and g['camadas'][0]['vol'] == 0.3, g['camadas'])
        uso = await page.locator('#mix-uso').inner_text()
        check('a mix with active focus is for focusing', 'This mix is for: Focus' in uso, uso)
        await page.evaluate("(() => { Mix.pararDeOuvir && Mix.pararDeOuvir(); Mix.edit = null; S.tela = 'inicio'; render(); })()")
        # ---- the mix assistant (on the phone, then the online AI faked), Workout and Study
        await page.evaluate("(() => { setPref('musica.fundos', []); LS.del('ia.chave'); window.__mock.fones = false; window.__mock.ia = null; S.tela = 'inicio'; render(); })()")
        home = (await page.locator('nav.lista-inicio').inner_text()).replace('\n', ' ')
        check('the home screen has Workout and Study, right after Nap', 'Workout' in home and 'Study' in home and home.index('Nap') < home.index('Workout') < home.index('Study'), home)
        await tap(A('musica'), 300)
        await tap(A('assistAbrir'), 400)
        check('the assistant asks what you want, with 4 examples and a headphones box', await page.locator('#assist-txt').count() == 1 and await page.locator('#folha ' + A('assistEx')).count() == 4 and await page.locator('#assist-fone').count() == 1)
        check('without a key it says the phone assistant understands words', 'No online AI' in await page.locator('#folha').inner_text())
        await page.screenshot(path=OUT + '/42-assistente-pedido.png')
        await page.fill('#assist-txt', "I'm anxious and want to sleep with rain")
        await tap(A('assistCriar'), 900)
        m = (await page.evaluate("Mix.todos()"))[-1]
        check('the assistant saved a sleep mix with a name, a song and the rain', m['cat'] == 'dormir' and any(c['v'] == 'midia/sons/N01.ogg' for c in m['camadas']) and any(c['v'].startswith('midia/musicas/') for c in m['camadas']) and m['nome'].endswith('to sleep'), m['nome'])
        chuva = next(c for c in m['camadas'] if c['v'] == 'midia/sons/N01.ogg')
        check('the rain sits below the song, with no equalizer (on HyperOS it made Bluetooth crackle with the screen off)', chuva['vol'] < 0.6 and not chuva.get('eq'), chuva)
        tela = await page.locator('section.tela').inner_text()
        check('the result explains each layer and what research says, with how strong it is', all(x in tela for x in ['Why each layer', 'What research says', 'Strong evidence', 'below the music', "doesn't guarantee", 'Made on the phone']), tela[:400])
        check('each research note links to its source', await page.locator('.nota-ciencia ' + A('link')).count() >= 2)
        await page.screenshot(path=OUT + '/43-assistente-resultado.png', full_page=True)
        await tap(A('assistTocar'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('playing it sends every layer to Android, none with an equalizer', len(g['camadas']) == len(m['camadas']) and not any(c.get('eq') for c in g['camadas']), g['camadas'])
        p_ = await page.evaluate("() => Mix.plano([{ v: 'midia/sons/N01.ogg', vol: 0.5, eq: [0, 0, -6] }, { v: 'midia/musicas/R01.ogg', vol: 0.8, eq: [0, 0, -3] }])")
        check('a mix saved before still plays, without its old equalizer', len(p_) == 2 and not any('eq' in c for c in p_), p_)
        await tap(A('sSair'), 300)
        p_ = await page.evaluate("() => { const p = montarMix('binaural to sleep', { fone: true }); return { c: p.camadas, plano: Guia.camadasPlano(p.camadas) }; }")
        b_ = next(c for c in p_['c'] if c['v'] == 'midia/binaural/delta.ogg')
        rec = next(x for x in p_['plano'] if x['sons'][0].startswith('tom:'))['sons'][0]
        e_, d_ = float(rec.split(':')[1]), float(rec.split(':')[2])
        musp = next(x for x in p_['plano'] if x['sons'][0].startswith(('midia/musicas/', 'musicas/')))   # a song in the APK or with the page
        check('with headphones the binaural is tuned to the song (a 2 Hz beat around its key note) and that song plays alone', b_.get('hz') and abs((e_ + d_) / 2 - b_['hz']) < 0.02 and abs(d_ - e_ - 2) < 0.02 and len(musp['sons']) == 1, [b_, rec])
        p_ = await page.evaluate("() => { const p = montarMix('binaural to sleep', { fone: false }); return { c: p.camadas.map(c => c.v), a: p.avisos }; }")
        check('without headphones there is no binaural, and it says why', not any(v.startswith('midia/binaural/') for v in p_['c']) and any('headphones' in a for a in p_['a']), p_)
        p_ = await page.evaluate("() => montarMix('focar para estudar sem música', {}).camadas.map(c => c.v)")
        check('to study it picks a steady sound, no song, and not the harsh white noise', p_ and not any(v.startswith('midia/musicas/') for v in p_) and 'midia/ruidos/branco.ogg' not in p_, p_)
        p_ = await page.evaluate("() => montarMix('quero dormir sem chuva', {}).camadas.map(c => c.v)")
        check('"without rain" leaves the rain out', p_ and not any(v in ('midia/sons/N01.ogg', 'midia/sons/N06.ogg') for v in p_), p_)
        check('anxious and wanting to sleep makes a sleep mix (the activity decides)', await page.evaluate("montarMix('estou ansioso e quero dormir', {}).obj") == 'dormir')
        p_ = await page.evaluate("() => { const p = montarMix('quero malhar ouvindo metal', {}); return { c: p.camadas.map(c => c.v), n: notasDo(p) }; }")
        check('a workout with metal picks the metal + electronic song and brings the research on heavy music', 'midia/musicas/T05.ogg' in p_['c'] and 'musicaPesada' in p_['n'], p_)
        p_ = await page.evaluate("() => montarMix('treino com rave ácida', {}).camadas.map(c => c.v)")
        check('a workout with acid rave picks one of the rave songs', any(v in ('midia/musicas/T03.ogg', 'midia/musicas/T04.ogg') for v in p_), p_)
        p_ = await page.evaluate("() => montarMix('music like the Blade blood rave to train', {}).camadas.map(c => c.v)")
        check('asking for the Blade rave picks the acid rave', 'midia/musicas/T03.ogg' in p_, p_)
        p_ = await page.evaluate("() => [montarMix('algo tipo Enya para dormir', {}), montarMix('relaxar com uma música parecida com a Aurora', {})].map(p => p.camadas.map(c => c.v))")
        check('asking for something like Enya or Aurora picks the matching song with wordless voices', 'midia/musicas/M13.ogg' in p_[0] and 'midia/musicas/M12.ogg' in p_[1], p_)
        # the online AI, faked: Claude
        r = await page.evaluate("""async () => {
          LS.set('ia.chave', 'sk-ant-api03-TESTE'); LS.del('ia.modelo');
          const pedidos = [];
          window.__mock.ia = o => { pedidos.push(o); return { status: 200, text: JSON.stringify({ content: [{ type: 'tool_use', name: 'criar_mix', input: {
            nome: 'Cabin in the rain', objetivo: 'dormir', resumo: 'Slow piano with rain on the roof.',
            camadas: [ { id: 'R08', db: 0, eq: [0, 0, -3], porque: 'Slow and predictable.' },
                       { id: 'N06', db: -40, eq: [0, 0, -20], porque: 'Steady rain; this will guarantee your sleep.' },
                       { id: 'bin_delta', db: -12, eq: [0, 0, 0], porque: 'Deep sleep rhythm.' },
                       { id: 'XYZ', db: -5, eq: [0, 0, 0], porque: 'made up' } ],
            notas: ['musicaSono', 'naoexiste', 'natureza'] } }] }) }; };
          const m = await Assist.criar('sleep in a cabin with rain', { fone: false });
          return { p: pedidos.map(x => ({ url: x.url, h: x.headers, corpo: JSON.parse(x.body) })), m };
        }""")
        req = r['p'][0]
        check('with a Claude key the request goes to Anthropic, key in the header, with the catalog and a forced mix tool', req['url'] == 'https://api.anthropic.com/v1/messages' and req['h'].get('x-api-key') == 'sk-ant-api03-TESTE' and req['corpo']['tool_choice']['name'] == 'criar_mix' and 'Catalog' in req['corpo']['messages'][0]['content'], req['url'])
        mm = r['m']
        check('the app keeps only real sounds, and drops the binaural without headphones', [c['v'] for c in mm['camadas']] == ['midia/musicas/R08.ogg', 'midia/sons/N06.ogg'], [c['v'] for c in mm['camadas']])
        check('levels asked by the AI are held to sensible limits, and an EQ it sends is not used', not mm['camadas'][1].get('eq') and mm['camadas'][1]['vol'] > 0.1, mm['camadas'][1])
        check("a line that promises is replaced by the app's own, with the measured level", not any('guarantee' in l for l in mm['porque']['linhas']) and '18' in mm['porque']['linhas'][1] and 'below the music' in mm['porque']['linhas'][1], mm['porque']['linhas'])
        check('it records that Claude made it, and keeps only known research notes', mm['porque']['origem'] == 'claude' and 'naoexiste' not in mm['porque']['notas'] and mm['nome'] == 'Cabin in the rain', mm['porque']['notas'])
        r = await page.evaluate("""async () => {
          LS.set('ia.chave', 'sk-ant-api03-SEMWS'); LS.del('ia.modelo'); LS.del('ia.ws');
          const pedidos = [];
          window.__mock.ia = o => {
            pedidos.push(o);
            if (o.url.includes('/organizations/workspaces')) return { status: 200, text: JSON.stringify({ data: [{ id: 'wrkspc_outro', name: 'Projetos' }, { id: 'wrkspc_padrao', name: 'Default' }] }) };
            if (!(o.headers || {})['anthropic-workspace-id']) return { status: 400, text: JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'This API key is not tied to a workspace: send anthropic-workspace-id.' } }) };
            return { status: 200, text: JSON.stringify({ content: [{ type: 'tool_use', name: 'criar_mix', input: { nome: 'Sea', objetivo: 'relaxar', resumo: 'The sea.', camadas: [{ id: 'N02', db: 0, eq: [0, 0, 0], porque: 'Water sounds.' }], notas: ['natureza'] } }] }) };
          };
          const m = await Assist.criar('relax with the sea', { fone: false });
          return { m, ws: LS.get('ia.ws', ''), cab: pedidos.map(x => (x.headers || {})['anthropic-workspace-id'] || '') };
        }""")
        check('a key tied to no workspace: the app finds the Default one and asks again with it (as in Swordbell)', r['ws'] == 'wrkspc_padrao' and r['cab'][-1] == 'wrkspc_padrao' and r['m']['porque']['origem'] == 'claude', [r['ws'], r['cab']])
        await page.evaluate("(() => { LS.set('ia.chave', 'sk-ant-api03-TESTE'); LS.del('ia.ws'); })()")
        r = await page.evaluate("""async () => { window.__mock.ia = o => ({ status: 401, text: '{"type":"error","error":{"type":"authentication_error"}}' }); return await Assist.criar('relax with the sea', { fone: false }); }""")
        check('when the AI refuses the key, the phone makes the mix and says to check the key', r['porque']['origem'] == 'celular' and any('key' in a for a in r['porque']['avisos']) and any(c['v'] == 'midia/sons/N02.ogg' for c in r['camadas']), r['porque']['avisos'])
        r = await page.evaluate("""async () => { window.__mock.ia = o => ({ erro: 'no network' }); return await Assist.criar('focus with a stream', { fone: false }); }""")
        check('with no internet, the phone makes the mix', r['porque']['origem'] == 'celular' and any(c['v'] == 'midia/sons/N04.ogg' for c in r['camadas']), r['porque'])
        r = await page.evaluate("""async () => {
          LS.set('ia.chave', 'AIzaTESTE123'); LS.del('ia.modelo');
          const pedidos = [];
          window.__mock.ia = o => { pedidos.push(o); return { status: 200, text: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ nome: 'Stream focus', objetivo: 'focar', resumo: 'A steady stream.', camadas: [{ id: 'N04', db: 0, eq: [0, 0, 0], porque: 'Steady water covers noise.' }], notas: ['mascara'] }) }] } }] }) }; };
          const m = await Assist.criar('focus with a stream', { fone: false });
          return { p: pedidos.map(x => ({ url: x.url, h: x.headers, corpo: JSON.parse(x.body) })), m };
        }""")
        req = r['p'][0]
        check('with a Gemini key the request goes to Google, key in the header, asking for JSON', 'generativelanguage.googleapis.com' in req['url'] and req['h'].get('x-goog-api-key') == 'AIzaTESTE123' and req['corpo']['generationConfig'].get('responseMimeType') == 'application/json', req['url'])
        check('and the mix is saved as made by Gemini', r['m']['porque']['origem'] == 'gemini' and r['m']['nome'] == 'Stream focus', r['m']['nome'])
        # editing an assistant mix: the explanation says it is from the original
        r = await page.evaluate("""() => { const m = Mix.todos().find(x => x.porque); Mix.editar(m.id); Mix.volume(Mix.edit.camadas[Mix.edit.camadas.length - 1].v, 0.2); Mix.pararDeOuvir(); const s = Mix.salvar(m.nome); return { eq: s.camadas.map(c => c.eq || null), aj: !!(s.porque && s.porque.ajustado) }; }""")
        check('editing an assistant mix notes the explanation is from the original, and saves no equalizer', not any(r['eq']) and r['aj'], r)
        await page.evaluate("(() => { Sessao.ativa && Sessao.sair(); S.tela = 'musica'; S.musUso = 'dormir'; render(); })()")
        check('assistant mixes have a "why" button in My mixes', await page.locator(A('assistVer')).count() >= 1)
        # the key in Settings
        await page.evaluate("(() => { LS.del('ia.chave'); window.__mock.ia = null; S.tela = 'ajustes'; render(); })()")
        aj = await page.locator('section.tela').inner_text()
        check('Settings has the online AI, its privacy note and links to create a key', 'Online AI for the mix assistant' in aj and 'Off (no key)' in aj and 'stays only on this phone' in aj and 'Create a Gemini key' in aj, aj[:200])
        await page.fill('#ia-chave', 'not-a-key')
        await tap(A('iaSalvar'), 200)
        check('a wrong key is refused with a clear message', "doesn't look like" in await page.locator('#ia-estado').inner_text())
        await page.fill('#ia-chave', 'sk-ant-api03-OUTRA')
        await tap(A('iaSalvar'), 300)
        aj = await page.locator('section.tela').inner_text()
        check('a Claude key is saved and shown only in part', 'Using: Claude' in aj and 'sk-ant-…' in aj and 'api03-OUTRA' not in aj, aj[:300])
        await page.evaluate("window.__mock.ia = o => ({ status: 200, text: JSON.stringify({ content: [{ type: 'text', text: 'ok' }] }) })")
        await tap(A('iaTestar'), 700)
        check('testing the key says it works', 'It works' in await page.locator('#ia-estado').inner_text(), await page.locator('#ia-estado').inner_text())
        await page.screenshot(path=OUT + '/44-ajustes-ia.png', full_page=True)
        await tap(A('iaApagar'), 300)
        check('the key can be deleted', await page.evaluate("IA.chave()") == '')
        # Workout
        await page.evaluate("(() => { window.__mock.ia = null; setPref('treino.som', 'midia/musicas/T02.ogg'); S.tela = 'treino'; render(); })()")
        tr_ = await page.locator('section.tela').inner_text()
        check('Workout has duration, rest, sounds grouped by what they are for, and the research', all(x in tr_ for x in ['Duration', 'Rest between sets', 'To focus on the movement', 'To cover gym noise', 'What research says']), tr_[:300])
        check('Workout offers the acid rave, the industrial rave and metal + electronic, and no funk', all(x in tr_ for x in ['acid rave', 'industrial rave', 'metal + electronic']) and 'funk' not in tr_.lower(), tr_[:700])
        check('someone who had picked the funk-pop sees the acid rave picked in its place', await page.locator(A('treinoSom', '[data-v="midia/musicas/T03.ogg"]') + '[aria-pressed="true"]').count() == 1)
        await page.screenshot(path=OUT + '/45-treino.png', full_page=True)
        await tap(A('treinoDesc', '[data-v="60"]'), 200)
        await tap(A('treinoComecar'), 500)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('the workout starts with the acid rave in place of the funk-pop, then the other workout songs, and a spoken start', g['passos'][0]['t'].startswith('Workout started') and g['som'] == 'midia/musicas/T03.ogg', [g['som'], g.get('sons'), g['passos'][0]['t']])
        await tap(A('treinoDescanso'), 300)
        u = achar(await calls(), 'guiaUpdate', lambda o: 'aviso' in o)[-1][2]['aviso']
        ag = await page.evaluate('Date.now()')
        check('the rest asks Android to say "Next set" in 60 s, with a 10 s warning (works with the screen off)', u['texto'] == 'Next set.' and 58000 < u['em'] - ag <= 60500 and u['antesEm'] == u['em'] - 10000 and u['antes'] == 'Ten seconds.', u)
        import re as _re
        check('the screen counts the rest down', bool(_re.search(r'Rest: (1:00|0:5\d)', await page.locator('#descanso').inner_text())), await page.locator('#descanso').inner_text())
        await page.screenshot(path=OUT + '/46-treino-descanso.png', full_page=True)
        await tap(A('treinoDescansoCancelar'), 300)
        u = achar(await calls(), 'guiaUpdate', lambda o: 'aviso' in o)[-1][2]['aviso']
        check('cancelling the rest cancels the cue', u.get('em') == 0, u)
        await tap(A('sSair'), 300)
        # Study
        await page.evaluate("(() => { S.tela = 'estudo'; render(); })()")
        await tap(A('estudoRodadas', '[data-v="2"]'), 200)
        await tap(A('estudoSom', '[data-v="midia/sons/N04.ogg"]'), 200)
        await page.screenshot(path=OUT + '/47-estudo.png', full_page=True)
        await tap(A('estudoComecar'), 500)
        g = achar(await calls(), 'guiaStart')[-1][2]
        ps = [(x['t'], x['s']) for x in g['passos']]
        check('study: focus, break, focus again and the end, with exact times and spoken cues', [x[1] for x in ps] == [1500, 300, 1500, 6] and ps[0][0] == 'Time to focus: 25 minutes.' and ps[1][0].startswith('Break: 5 minutes') and ps[2][0] == 'Back to focus: 25 minutes.', ps)
        sons_estudo = [x for c in (g.get('camadas') or []) for x in c['sons']]
        check('study plays its layers: the default rain on the tent plus the stream that was tapped', any('N04' in x for x in sons_estudo) and any('N06' in x for x in sons_estudo), g.get('camadas'))
        fase = await page.locator('#mus-fase').inner_text()
        check('the screen says which block it is and how long is left', fase.startswith('Focus 1 of 2') and '25 min left' in fase, fase)
        await page.screenshot(path=OUT + '/48-estudo-sessao.png', full_page=True)
        await tap(A('sSair'), 300)
        await page.evaluate("(() => { S.tela = 'inicio'; render(); })()")
        # a saved choice from the version with one sound underneath still works
        await page.evaluate("(() => { setPref('musica.fundos', []); setPref('musica.fundo', { v: 'midia/sons/N01.ogg', vol: 0.4 }); })()")
        check('the old single sound underneath becomes the first layer', await page.evaluate("JSON.stringify(fundosSalvos())") == '[{"v":"midia/sons/N01.ogg","vol":0.4}]', await page.evaluate("JSON.stringify(fundosSalvos())"))
        await page.evaluate("(() => { setPref('musica.fundo', null); setPref('musica.fundos', []); })()")

        # ---- layers in a part of the app (Nap): add, see what each is for, recommended volumes
        await page.evaluate("(() => { S.tela = 'cochilo'; render(); })()")
        await page.wait_for_timeout(300)
        check('Nap shows its layers block, empty (silence) at first', await page.locator('#camadas-cochilo').count() == 1 and await page.locator('#camadas-cochilo .camada.vazia').count() == 1)
        await tap(A('camAdd', '[data-m="cochilo"]'), 300)
        folha = await page.locator('#folha').inner_text()
        check('the add sheet lists sounds by type, each saying what it is for, with the good ones for sleep marked', 'Nature, recorded live' in folha and 'Noise' in folha and 'good here' in folha and 'Slow your breathing down and relax.' in folha, folha[:300])
        await page.screenshot(path=OUT + '/49-camadas-escolher.png', full_page=True)
        await tap(A('camEscolher', '[data-v="midia/sons/N02.ogg"]'), 200)
        await tap(A('camEscolher', '[data-v="midia/ruidos/marrom.ogg"]'), 200)
        check('a tap adds a layer and marks it in the sheet', await page.locator(A('camEscolher', '[data-v="midia/sons/N02.ogg"]') + '[aria-pressed="true"]').count() == 1)
        await tap(A('sobreSom', '[data-v="midia/ruidos/marrom.ogg"]'), 300)
        sob = await page.locator('#folha').inner_text()
        check('the ⓘ sheet says what it is for, why it works and what the research says, with how strong the evidence is', "What it's for" in sob and 'Why it works' in sob and 'What the research says' in sob and 'Brown noise has more lows' in sob and await page.locator('#folha .nota-ciencia .nivel').count() >= 2, sob[:300])
        await page.screenshot(path=OUT + '/50-sobre-som.png', full_page=True)
        await tap(A('camAddVoltar'), 200)
        await tap(A('camFechar'), 300)
        cam = await page.evaluate("Secao.camadas('cochilo')")
        check('Nap now keeps two layers of its own (sea and brown noise), saved only for Nap', [c['v'] for c in cam] == ['midia/sons/N02.ogg', 'midia/ruidos/marrom.ogg'] and await page.evaluate("prefs().som.cochilo") == 'mix:sec-cochilo', cam)
        check('the hidden Nap mix is not listed among the saved mixes', await page.evaluate("fundosPorUso().every(([, l]) => l.every(x => !String(x.v).startsWith('mix:sec-')))"))
        check('each layer has its own volume and a recommended volume with the reason', await page.locator('#camadas-cochilo input[data-in="camVol"]').count() == 2 and await page.locator('#camadas-cochilo .recomendado').count() == 2, await page.locator('#camadas-cochilo').inner_text())
        await page.screenshot(path=OUT + '/51-camadas-cochilo.png', full_page=True)
        rec = await page.evaluate("Secao.recomendado('cochilo').camadas.map(c => [c.v, c.vol, c.eq || null])")
        await tap(A('camRec', '[data-m="cochilo"]'), 300)
        cam = await page.evaluate("Secao.camadas('cochilo').map(c => [c.v, c.vol, c.eq || null])")
        check('“Use recommended volumes” sets each layer as the science-based recommendation for sleep (second layer below the first, no equalizer)',
              [x[0] for x in cam] == [x[0] for x in rec] and all(abs(a[1] - b[1]) < 0.011 for a, b in zip(cam, rec)) and cam[1][1] < cam[0][1] and not any(x[2] for x in cam), [cam, rec])
        await page.evaluate("(() => { const r = document.querySelector('#camadas-cochilo input[data-in=\"camVol\"]'); r.value = '30'; r.dispatchEvent(new Event('input', { bubbles: true })); })()")
        check('moving a slider changes only that layer, right away', abs(await page.evaluate("Secao.camadas('cochilo')[0].vol") - 0.3) < 0.001)
        await tap(A('camTirar', '[data-v="midia/ruidos/marrom.ogg"]'), 300)
        check('✕ takes a layer out', [c['v'] for c in await page.evaluate("Secao.camadas('cochilo')")] == ['midia/sons/N02.ogg'])
        # Settings: Spike and Night have no screen of their own, so their layers open in a sheet
        await page.evaluate("(() => { S.tela = 'ajustes'; render(); })()")
        await tap(A('camFolha', '[data-m="pico"]'), 300)
        check('Settings opens the layers of Spike in a sheet', await page.locator('#folha #camadas-pico').count() == 1)
        await tap(A('camFolhaFechar'), 200)
        # Breathing: each exercise says what it is for, and ⓘ says why it works
        await page.evaluate("(() => { S.tela = 'respirar'; render(); })()")
        rtxt = await page.locator('section').first.inner_text()
        check('each breathing exercise says what it is for', 'Ease stress in a few minutes.' in rtxt and 'Slow down before sleep.' in rtxt, rtxt[:300])
        await tap(A('sobreResp', '[data-v="suspiro"]'), 300)
        st = await page.locator('#folha').inner_text()
        check('ⓘ on the double sigh says why it works, with the one-month study and how strong it is', 'Why it works' in st and 'one-month' in st and await page.locator('#folha .nota-ciencia').count() >= 1, st[:300])
        await page.screenshot(path=OUT + '/52-sobre-respiracao.png', full_page=True)
        await page.evaluate("fecharFolha()")
        await page.evaluate("(() => { setPref('som.cochilo', 'silencio'); S.tela = 'inicio'; render(); })()")

        # ---- a phone set to Portuguese is offered the app in Portuguese, once, in Portuguese
        await page.evaluate("(() => { Object.defineProperty(navigator, 'languages', { configurable: true, get: () => ['pt-BR', 'en'] }); LS.set('idiomaSugerido', false); S.tela = 'inicio'; render(); })()")
        txt = await page.locator('section').first.inner_text()
        check('a phone in Portuguese is offered the app in Portuguese (asked in Portuguese)', await page.locator(A('idiomaSim')).count() == 1 and 'Seu celular está em português' in txt, txt[:160])
        await page.screenshot(path=OUT + '/35-idioma.png')
        await tap(A('idiomaNao'), 300)
        await page.evaluate("render()")
        check('"Not now" hides the offer for good, and the app stays in English', await page.locator(A('idiomaSim')).count() == 0 and await page.evaluate("LANG") == 'en')
        await page.evaluate("delete navigator.languages")

        # ---- credits of the real recordings
        await page.evaluate("(() => { S.tela = 'ajustes'; render(); })()")
        await tap(A('creditos'), 300)
        cred = (await page.locator('section').first.inner_text()).replace('\xa0', ' ')   # licence names keep their spaces unbroken
        check('settings lists who recorded the real sounds and their free licence', 'BigSoundBank' in cred and 'Forest rain' in cred and 'Satie' in cred and 'CC0' in cred and 'public domain' in cred.lower(), cred[:200])
        n_pagina = await page.locator('[data-a="link"][data-v="https://freesound.org/s/183162/"]').count()
        n_licenca = await page.locator('[data-a="link"][data-v="https://creativecommons.org/licenses/by/4.0/"]').count()
        n_arquivo = await page.locator('[data-a="link"][data-v$=".flac"]').count()
        check('the CC BY recordings name their author, link the recording and the licence, and say what was changed', 'tim.kahn' in cred and 'kevp888' in cred and 'juskiddink' in cred and 'CC BY 4.0' in cred and 'trimmed, looped and leveled' in cred
              and n_pagina == 1 and n_licenca == 3 and n_arquivo == 0, (n_pagina, n_licenca, n_arquivo, cred[:300]))
        await page.evaluate("(() => { S.tela = 'inicio'; render(); })()")

        # ---- every sentence the app can say in English has a recording, in both voices (calm human voices)
        faltam_en = await page.evaluate("""(() => {
          const antes = LANG, tipo = prefs().vozTipo; setIdioma('en');
          const frases = new Set();
          for (const id of Object.keys(TEC)) for (const v of [false, true]) passosDe(id, v).forEach(([t]) => t && frases.add(t));
          for (const tipoC of ['proprio', 'relogio', 'nenhum']) roteiroCochilo(tipoC, 0).forEach(([t]) => t && frases.add(t));
          for (const ex of Object.keys(RESP)) { frases.add(tr(RESP[ex].intro)); }
          frases.add(tr(RESP_AVISO)); RESP_FIM.forEach(f => frases.add(tr(f)));
          for (const f of Object.keys(RESP_FALA)) RESP_FALA[f].forEach(x => frases.add(tr(x)));
          DORMIR.forEach(f => frases.add(tr(f)));
          frases.add(t('voice_test_text'));
          const falta = [];
          for (const v of ['feminina', 'masculina']) { setPref('vozTipo', v); for (const f of frases) if (!clipe(f)) falta.push(v + ': ' + f); }
          setPref('vozTipo', tipo); setIdioma(antes);
          return { n: frases.size, falta };
        })()""")
        check('every English sentence has a recording in both voices', not faltam_en['falta'], faltam_en['falta'][:8] or faltam_en['n'])
        await page.evaluate("(() => { setPref('lang', 'en'); setIdioma('en'); setPref('vozTipo', 'feminina'); S.tela = 'inicio'; render(); })()")
        await page.evaluate("Sessao.pico()")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('English uses the recorded female voice', g['passos'][0].get('a', '').startswith('midia/voz-en/feminina/'), g['passos'][0])
        await page.evaluate("Sessao.sair()")
        await page.evaluate("(() => { setPref('vozTipo', 'masculina'); })()")
        await page.evaluate("Sessao.pico()")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('English uses the recorded male voice when chosen', g['passos'][0].get('a', '').startswith('midia/voz-en/masculina/'), g['passos'][0])
        await page.evaluate("Sessao.sair()")
        await page.evaluate("(() => { setPref('vozTipo', 'android'); })()")
        await page.evaluate("Sessao.pico()")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check("with the phone's voice chosen, English has no clips", not g['passos'][0].get('a'), g['passos'][0])
        await page.evaluate("(() => { Sessao.sair(); setPref('vozTipo', 'feminina'); })()")

        # ---- every sentence the app can say in Portuguese has a recording, in both voices
        faltam = await page.evaluate("""(() => {
          const antes = LANG, tipo = prefs().vozTipo; setIdioma('pt');
          const frases = new Set();
          for (const id of Object.keys(TEC)) for (const v of [false, true]) passosDe(id, v).forEach(([t]) => t && frases.add(t));
          for (const tipoC of ['proprio', 'relogio', 'nenhum']) roteiroCochilo(tipoC, 0).forEach(([t]) => t && frases.add(t));
          for (const ex of Object.keys(RESP)) { frases.add(tr(RESP[ex].intro)); }
          frases.add(tr(RESP_AVISO)); RESP_FIM.forEach(f => frases.add(tr(f)));
          for (const f of Object.keys(RESP_FALA)) RESP_FALA[f].forEach(x => frases.add(tr(x)));
          DORMIR.forEach(f => frases.add(tr(f)));
          frases.add('Esta é a voz que vai te acompanhar aqui.');
          const falta = [];
          for (const v of ['feminina', 'masculina']) { setPref('vozTipo', v); for (const f of frases) if (!clipe(f)) falta.push(v + ': ' + f); }
          setPref('vozTipo', tipo); setIdioma(antes);
          return { n: frases.size, falta };
        })()""")
        check('every Portuguese sentence has a recording in both voices', not faltam['falta'], faltam['falta'][:8] or faltam['n'])

        # ---- recorded voices (Portuguese): female, male, or the phone's own voice
        await page.evaluate("(() => { setPref('lang', 'pt'); setIdioma('pt'); S.tela = 'inicio'; render(); })()")
        await page.wait_for_timeout(200)
        await page.evaluate("Sessao.pico()")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('Portuguese uses the recorded female voice', g['passos'][0].get('a', '').startswith('midia/voz/feminina/'), g['passos'][0])
        await page.evaluate("Sessao.sair()")
        await page.evaluate("(() => { S.tela = 'ajustes'; render(); })()")
        await tap(A('ajVozTipo', '[data-v="masculina"]'), 300)
        check('choosing the male voice plays a sample of it', bool(achar(await calls(), 'previa', lambda o: o.get('nome', '').startswith('midia/voz/masculina/'))))
        await page.evaluate("Sessao.pico()")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('and the sessions use it', g['passos'][0].get('a', '').startswith('midia/voz/masculina/'), g['passos'][0])
        await page.evaluate("Sessao.sair()")
        await page.evaluate("(() => { setPref('vozTipo', 'android'); })()")
        await page.evaluate("Sessao.pico()")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check("the phone's voice can still be chosen", not g['passos'][0].get('a'), g['passos'][0])
        await page.evaluate("Sessao.sair()")
        await page.evaluate("(() => { setPref('vozTipo', 'feminina'); setPref('lang', 'en'); setIdioma('en'); S.tela = 'inicio'; render(); })()")
        await page.evaluate("Sessao.pico()")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('back in English, the recorded English voice', g['passos'][0].get('a', '').startswith('midia/voz-en/feminina/'), g['passos'][0])
        await page.evaluate("Sessao.sair()")
        # ---- an app without the recordings falls back to the sounds made in code
        await page.evaluate("window.__fnMidia = false")
        await page.evaluate("Sessao.pico()")
        await page.evaluate("Sessao.escolher && (Sessao.fase = 'escolha')")
        await page.evaluate("Sessao.escolher('som')")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('without recordings, the chosen sea falls back to the sea made in code', g['som'] == 'ondas', g['som'])
        await page.evaluate("Sessao.sair()")
        await page.evaluate("window.__fnMidia = true")

        # ---- update never applies during a session
        await page.evaluate("Sessao.pico()")
        await page.evaluate("LS.set('staged', { build: 999, path: '/data/bundles/999' })")
        await page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        check('update not applied with a session running', await page.evaluate("window.__switched") is None)
        await page.evaluate("Sessao.sair()")

        # ---- an update made for other native files asks for the new APK and is never loaded
        await page.evaluate("(() => { window.FN_BUILD = 5; LS.del('staged'); S.precisaApk = false; window.__mock.novoShell = 'zzz999'; })()")
        antes = len(achar(await calls(), 'fetchBundle'))
        r = await page.evaluate("checarAtualizacao(true)")
        check('an update for other native files asks for the APK instead', r == 'apk' and len(achar(await calls(), 'fetchBundle')) == antes and await page.evaluate("LS.get('staged')") is None, r)
        await page.evaluate("(() => { S.tela = 'inicio'; render(); })()")
        check('home shows the install-the-new-version card', await page.locator(A('baixarApk')).count() == 1)
        await page.evaluate("(() => { window.__mock.novoShell = null; S.precisaApk = false; })()")
        r = await page.evaluate("checarAtualizacao(true)")
        check('same native files: the page update is downloaded', r in ('staged', 'applied') and len(achar(await calls(), 'fetchBundle')) == antes + 1, r)
        await page.evaluate("(() => { window.FN_BUILD = 0; LS.del('staged'); LS.del('trying'); LS.del('trying_path'); })()")

        # ---- daily practice: validated questionnaires, the profile, the plan and the practices
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); LS.del('pratica'); LS.del('praticaRasc'); setIdioma('en'); setPref('lang', 'en'); S.tela = 'inicio'; render(); })()")
        check('home lists the daily practice', await page.locator(A('pratica')).count() == 1)
        await tap(A('pratica'))
        check('first visit explains the test before starting', await page.locator(A('prComecar')).count() == 1 and await page.locator(A('prSobreTeste')).count() == 1)
        await tap(A('prComecar'))
        respostas = {'who5': [2, 2, 1, 1, 2], 'gad7': [2, 2, 2, 1, 1, 2, 2], 'pan': [1, 1, 1, 1], 'ptq': [3, 3, 3, 2, 2, 3, 3, 3, 3, 2, 3, 2, 3, 3, 2], 'scs': [4, 2, 2, 4, 2, 2, 3, 4, 4, 2, 4, 4]}
        n_perg = 0
        while n_perg < 90:
            q = await page.evaluate("(() => { const a = Pratica.questaoAtual(); return a ? { chave: a.q.chave, tipo: a.q.tipo } : null })()")
            if not q:
                break
            n_perg += 1
            k = q['chave']
            if q['tipo'] == 'multi':
                marcar = {'sint': ['ar', 'coracao', 'tontura', 'formigamento'], 'voce.peso': ['magoa'], 'voce.saude': ['pulmao']}.get(k, [])
                for x in marcar:
                    await page.locator(f'[data-a="prMulti"][data-v="{x}"]').click()
                await page.locator(A('prMultiOk')).click()
            else:
                a, b2 = k.split('.')
                v = {'fe': 'religiao', 'tempo': '10', 'evita': 'sim'}[b2] if a == 'voce' else str(respostas[a][int(b2)])
                await page.locator(f'[data-a="prResp"][data-v="{v}"]').first.click()
            await page.wait_for_timeout(40)
        check('the test asks every item of WHO-5, GAD-7, the PHQ attack questions, PTQ and SCS-SF, then about you', n_perg == 5 + 7 + 4 + 1 + 15 + 12 + 5, n_perg)
        sc = await page.evaluate("Pratica.pontuar(Pratica.ultimo().r)")
        check('WHO-5 as a percentage (raw x 4)', sc['who5']['pct'] == 32, sc['who5'])
        check('GAD-7 total and band (10 to 14 is moderate)', sc['gad7']['total'] == 12 and sc['gad7']['faixa'] == 'moderada', sc['gad7'])
        check('PTQ total out of 60', sc['ptq']['total'] == 40 and sc['ptq']['faixa'] == 'alto', sc['ptq'])
        check('SCS-SF: six items reversed, mean of the six subscales', abs(sc['scs']['media'] - 2.08) < 0.01 and sc['scs']['faixa'] == 'baixa', sc['scs'])
        check('panic pattern: four yes answers and 4 or more symptoms', sc['pan']['padrao'] is True, sc['pan'])
        check('results screen suggests a professional and opens Support', await page.evaluate("S.tela") == 'praticaPerfil' and await page.locator('.pr-ajuda ' + A('apoio')).count() >= 1)
        hoje = await page.evaluate("Pratica.hoje()")
        check('day one for panic: how panic works, plus one inner-peace practice', hoje == ['entenderPanico', 'perdao'], hoje)
        await page.evaluate("Pratica.comecarGuiada('entenderPanico')")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('a guided practice plays through the Android side, with voice', g['voz'] is True and g['passos'][0]['t'].startswith("Let's look at how a panic attack works"), g['passos'][0])
        await fim_do_guia()
        check('at the end it asks if it helped', await page.locator(A('responder', '[data-v="sim"]')).count() == 1)
        await tap(A('responder', '[data-v="sim"]'))
        check('the answer counts the practice as done today and returns to it', await page.evaluate("Pratica.feitasHoje().has('entenderPanico') && S.tela === 'praticaVer' && S.prId === 'entenderPanico'"))
        ie = await page.evaluate("Pratica.exerciciosIE().map(x => [x.id, x.bloqueado])")
        bloq = [i for i, b in ie if b]
        check('with a lung problem, overbreathing, straw and breath-holding wait for the doctor', set(['hiper', 'canudo', 'prender']) <= set(bloq) and ie[0][0] == 'correr', ie)
        await page.evaluate("Pratica.comecarIE('correr')")
        await fim_do_guia()
        await tap(A('prNota', '[data-c="medo"][data-v="5"]'))
        await tap(A('prNotaSalvar'))
        check('after a sensation exercise the fear rating is saved', await page.evaluate("Pratica.dados().ie.length === 1 && Pratica.dados().ie[0].medo === 5 && S.tela === 'praticaVer'"))
        await page.evaluate("(() => { S.prId = 'concreto'; S.tela = 'praticaVer'; render(); })()")
        await page.fill('#pr-c-fato', 'A talk at lunch')
        await tap(A('prSalvar'))
        check('writing practices save on the phone and count for today', await page.evaluate("Pratica.dados().diario.concreto.length === 1 && Pratica.feitasHoje().has('concreto')"))
        await page.evaluate("Pratica.comecarGuiada('att')")
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('attention training plays five sounds together under the voice', len(g.get('camadas') or []) == 5, g.get('camadas'))
        await page.evaluate("Sessao.sair()")
        await page.evaluate("ACT.prRefazer()")
        check('retaking the test keeps the about-you answers (only the scored questions again)', await page.evaluate("Pratica.questaoAtual().n") == 5 + 7 + 1 + 15 + 12)
        await page.evaluate("(() => { LS.del('praticaRasc'); Pratica.apagarTudo(); S.tela = 'inicio'; render(); })()")

        # ---- today's pick: one mix per option, built for its purpose, the same all day
        await page.evaluate("(() => { S.tela = 'inicio'; render(); })()")
        dia = await page.evaluate("""(() => { const out = {}; for (const k of ['paz','cochilo','respirar','treino','estudo','pico','madrugada','musica:relaxar','musica:focar','musica:acalmar','musica:dormir']) {
            const p = Dia.plano(k); out[k] = p ? { nome: p.nome, vs: p.camadas.map(c => c.v), notas: p.notas } : null; } return out; })()""")
        check("every option and every music purpose has today's pick, each with the studies behind it", all(v and v['vs'] and v['notas'] for v in dia.values()), {k: v and v['nome'] for k, v in dia.items()})
        fora = [v for x in dia.values() if x for v in x['vs'] if not v.startswith(('midia/musicas/', 'midia/sons/', 'midia/ruidos/'))]
        check("today's picks use only recorded music and sounds, no binaural beats or frequencies", not fora, fora)
        bpm = await page.evaluate("(vs) => vs.filter(v => v.startsWith('midia/musicas/')).map(v => (FICHA[v] || {}).bpm || 0)", dia['treino']['vs'])
        check('study gets no music; training music has a beat (100+ bpm)', not [v for v in dia['estudo']['vs'] if v.startswith('midia/musicas/')] and all(x >= 100 for x in bpm), [dia['estudo']['vs'], bpm])
        mesmo = await page.evaluate("(() => { const a = Dia.plano('cochilo').nome; Dia.cache = {}; return a === Dia.plano('cochilo').nome; })()")
        semana = await page.evaluate("(() => { const h = Dia.hoje, out = []; for (let d = 1; d <= 7; d++) { Dia.hoje = () => '2026-12-' + d; Dia.cache = {}; out.push(Dia.plano('cochilo').nome); } Dia.hoje = h; Dia.cache = {}; return out; })()")
        check('the pick stays the same all day and changes over the week', mesmo and len(set(semana)) >= 3, semana)
        await page.evaluate("(() => { S.tela = 'cochilo'; render(); })()")
        check("the Nap screen shows today's pick", await page.locator('.cartao.dia').count() == 1)
        await page.locator('.cartao.dia').scroll_into_view_if_needed()
        await page.screenshot(path=OUT + '/60-dia-cochilo.png')
        await tap(A('diaUsar', '[data-v="cochilo"]'), 300)
        usado = await page.evaluate("[Secao.camadas('cochilo').map(c => c.v).sort(), Dia.plano('cochilo').camadas.map(c => c.v).sort()]")
        check('"Use today" makes the pick the nap sound, and the card then says it is in use', usado[0] == usado[1] and await page.locator('.cartao.dia .em-uso').count() == 1, usado)
        await tap(A('diaPorque', '[data-v="cochilo"]'), 300)
        folha = await page.locator('#folha').inner_text()
        check('"Why it works" shows how strong the evidence is for each part', not await page.locator('#folha').is_hidden() and await page.locator('#folha .nota-ciencia').count() == len(dia['cochilo']['notas']), folha[:160])
        await page.screenshot(path=OUT + '/61-dia-porque.png')
        await tap(A('diaFechar'), 200)
        await page.evaluate("(() => { S.tela = 'musica'; render(); })()")
        await tap(A('musUso', '[data-v="dormir"]'), 300)
        check("each music purpose shows its own pick", await page.locator(A('diaOuvir', '[data-v="musica:dormir"]')).count() == 1)
        await tap(A('diaOuvir', '[data-v="musica:dormir"]'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        tocou = [c['sons'][0].rsplit('/', 1)[-1].split('.')[0] for c in (g.get('camadas') or [])]
        quer = [v.rsplit('/', 1)[-1].split('.')[0] for v in dia['musica:dormir']['vs']]
        check('"Listen" plays the pick with all its layers together', sorted(tocou) == sorted(quer), [tocou, quer])
        await tap(A('sSair'), 300)
        check("the pick's hidden mix is not listed among saved mixes", not await page.evaluate("fundosPorUso().some(([u, l]) => l.some(x => String(x.v).includes('dia-')))"))
        await page.evaluate("(() => { S.tela = 'ajustes'; render(); abrirCamadasFolha('pico'); })()")
        check("Pico's sound sheet (in Settings) shows its pick too", await page.locator('#folha .cartao.dia').count() == 1)
        await tap(A('diaPorque', '[data-v="pico"]'), 300)
        await tap(A('diaFechar'), 300)
        check('closing "Why it works" goes back to the sound sheet', await page.locator('#folha .cartao.dia').count() == 1 and await page.evaluate("S.folhaCamadas") == 'pico')
        await tap(A('camFolhaFechar'), 200)
        await page.evaluate("(() => { S.tela = 'inicio'; render(); })()")

        # ---- playing along with other apps (Spotify...): a switch in Settings and in the music settings
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('juntoApps', false); S.tela = 'ajustes'; render(); })()")
        await page.wait_for_timeout(200)
        check('Settings > Sounds has "Play with other apps", off unless turned on', await page.locator(A('togJunto', '[data-v="false"][aria-pressed="true"]')).count() == 1)
        await page.locator('.junto-apps').scroll_into_view_if_needed()
        await page.screenshot(path=OUT + '/62-junto-ajustes.png')
        await page.evaluate("(() => { S.tela = 'musica'; render(); })()")
        check('the music settings have the same switch', await page.locator(A('togJunto')).count() == 2)
        await tap(A('togJunto', '[data-v="true"]'), 300)
        check('turning it on is kept', await page.evaluate("prefs().juntoApps") is True)
        await page.evaluate("Mus.tocar('R03')")
        await page.wait_for_timeout(500)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('a sound started with it on goes to Android set to play along (no audio focus)', g.get('junto') is True and abs(g.get('volSom', 0) - 0.6) < 1e-6, [g.get('junto'), g.get('volSom')])
        check('the music player has a For Now volume slider', await page.locator('[data-in="musVol"]').count() == 1)
        await page.screenshot(path=OUT + '/63-junto-tocador.png')
        await page.evaluate("""(() => { const r = document.querySelector('[data-in="musVol"]'); r.value = '35'; r.dispatchEvent(new Event('input', { bubbles: true })); })()""")
        await page.wait_for_timeout(400)
        up = [c[2] for c in achar(await calls(), 'guiaUpdate')]
        check('moving it changes the sound at once and is kept for next time', any(abs((u.get('volSom') or 0) - 0.35) < 1e-6 for u in up) and await page.evaluate("prefs().musica.vol") == 35, up[-3:])
        await page.evaluate("(() => { S.tela = 'ajustes'; render(); })()")
        await tap(A('togJunto', '[data-v="false"]'), 300)
        up = [c[2] for c in achar(await calls(), 'guiaUpdate')]
        check('turning it off while a sound plays tells Android at once', any(u.get('junto') is False for u in up), up[-2:])
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('musica.vol', 60); S.tela = 'inicio'; render(); })()")
        await page.evaluate("Mus.tocar('R03')")
        await page.wait_for_timeout(400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        check('with it off, a sound goes as before (Android pauses the other app)', g.get('junto') is False, g.get('junto'))
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); S.tela = 'inicio'; render(); })()")

        # ---- adding sounds from a list keeps the list where it was (it used to jump back to the top)
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); S.tela = 'cochilo'; render(); folhaCamada('cochilo'); })()")
        await page.wait_for_timeout(300)
        alvo = page.locator('#folha [data-a="camEscolher"][aria-pressed="false"]').nth(8)
        await alvo.scroll_into_view_if_needed()
        antes = await page.locator('#folha .painel').evaluate("p => p.scrollTop")
        await alvo.click()
        await page.wait_for_timeout(300)
        depois = await page.locator('#folha .painel').evaluate("p => p.scrollTop")
        check('choosing a layer keeps the list where it was', antes > 200 and abs(depois - antes) < 2, [antes, depois])
        await page.evaluate("fecharFolha()")
        await page.evaluate("Mus.tocar('R03')")
        await page.wait_for_timeout(400)
        await page.evaluate("folhaExtra()")
        await page.wait_for_timeout(300)
        alvo = page.locator('#folha [data-a="extraSom"][aria-pressed="false"]').nth(10)
        await alvo.scroll_into_view_if_needed()
        antes = await page.locator('#folha .painel').evaluate("p => p.scrollTop")
        await alvo.click()
        await page.wait_for_timeout(300)
        aberta = await page.evaluate("!$('#folha').hidden")
        depois = await page.locator('#folha .painel').evaluate("p => p.scrollTop") if aberta else -1
        check('a sound put under the music keeps the list open, in the same place, for the next one', aberta and antes > 200 and abs(depois - antes) < 2 and await page.evaluate("extrasDe(Guia.g).length") == 1, [aberta, antes, depois])
        await page.evaluate("(() => { fecharFolha(); if (Sessao.ativa) Sessao.encerrar('saiu'); salvarFundos([]); S.tela = 'inicio'; render(); })()")

        # ---- guided meditation: a list, a page per goal with its own sounds, and a voice-guided session
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); setPref('vozTipo', 'feminina'); S.tela = 'inicio'; render(); })()")
        check('the home screen has Meditate', await page.locator(A('meditar')).count() == 1)
        await tap(A('meditar'), 300)
        check('six guided meditations, each saying what it is for', await page.locator(A('medAbrir')).count() == 6 and await page.locator('.pilha .det').count() >= 6)
        await page.screenshot(path=OUT + '/64-meditar.png', full_page=True)
        await tap(A('medAbrir', '[data-v="ansiedade"]'), 300)
        cam = await page.evaluate("Secao.camadas('med-ansiedade').map(c => c.v)")
        dia = await page.evaluate("Dia.plano('med-ansiedade').camadas.map(c => c.v)")
        check("a meditation starts with today's pick for its goal as its sound", len(cam) >= 1 and cam == dia, [cam, dia])
        tem = await page.evaluate("['medMin', 'medComecar', 'medPorque', 'camAdd', 'ajVoz'].map(a => document.querySelectorAll('[data-a=\"' + a + '\"]').length)")
        check('its page has the length, Start, the research, its own layers and the voice switch', all(n >= 1 for n in tem) and await page.locator('.cartao.dia').count() == 1, tem)
        await page.screenshot(path=OUT + '/65-meditacao.png', full_page=True)
        tempos = await page.evaluate("MEDITACOES.flatMap(m => m.duracoes.map(min => { const p = Medita.passos(m.id, min); return [m.id, min, p.reduce((a, x) => a + x[1], 0)]; }))")
        check('every meditation fills each of its lengths (within 20 s)', all(abs(x[2] - x[1] * 60) <= 20 for x in tempos), [x for x in tempos if abs(x[2] - x[1] * 60) > 20])
        semClipe = await page.evaluate("""(() => { const falta = []; for (const L of ['pt', 'en']) { setIdioma(L); for (const m of MEDITACOES) for (const s of m.roteiro) { const f = Medita.frase(s[1]); if (!clipe(f)) falta.push(L + ': ' + f); } } setIdioma('en'); return falta; })()""")
        check('every meditation line has a recorded voice (female, Portuguese and English)', not semClipe, semClipe[:4])
        foco = await page.evaluate("(() => { Medita.prepararSom('foco'); return Secao.camadas('med-foco').map(c => c.v); })()")
        check('Focus gets no music (it pulls attention away)', foco and not [v for v in foco if v.startswith('midia/musicas/')], foco)
        await tap(A('medMin', '[data-v="7"]'), 200)
        check('the chosen length is kept', await page.evaluate("Medita.minutos('ansiedade')") == 7)
        await tap(A('medComecar'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        total = sum(x['s'] for x in g.get('passos', []))
        check('Start plays the recorded voice over its own layers, for the chosen length', abs(total - 420) <= 20 and all(x.get('a') for x in g['passos']) and len(g.get('camadas', [])) == len(cam), [round(total), len(g.get('camadas', []))])
        check('the session shows the meditation name', 'Ease anxiety' in await page.locator('.topo .marca').first.inner_text())
        await page.evaluate("Sessao.guiaTerminou()")
        await page.wait_for_timeout(200)
        check('at the end it asks if it helped, and goes back to the meditation', await page.evaluate("Sessao.fase") == 'resposta')
        await tap(A('responder', '[data-v="sim"]'), 300)
        check('...and returns to its page', await page.evaluate("[S.tela, S.medId]") == ['medita', 'ansiedade'])
        await tap(A('voltar'), 200)
        await tap(A('medAbrir', '[data-v="sono"]'), 300)
        await tap(A('medComecar'), 400)
        g = achar(await calls(), 'guiaStart')[-1][2]
        total = sum(x['s'] for x in g.get('passos', []))
        check('Fall asleep keeps the sound on for 30 minutes after the voice, fading slowly, in the dark theme', total >= (15 + 30) * 60 - 20 and g.get('fimFade') == 180000 and await page.evaluate("document.documentElement.dataset.tema + ':' + document.documentElement.dataset.noite") == 'escuro:1', [round(total / 60), g.get('fimFade')])
        await page.evaluate("(() => { if (Sessao.ativa) Sessao.encerrar('saiu'); S.tela = 'inicio'; render(); })()")

        check('no page errors', not errs, errs[:5])
        await b.close()
    falhas = [n for n, ok in resultados if not ok]
    print(f'\n{len(resultados) - len(falhas)}/{len(resultados)} checks passed')
    sys.exit(1 if falhas else 0)

asyncio.run(main())
