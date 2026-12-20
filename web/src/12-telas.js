/* ---------- telas ---------- */
const S = { tela: 'inicio', de: null, ficha: null, filtro: 'todos', alarmeTocando: false, precisaApk: false, sug: null };

const PAIS = {
  paz: 'inicio', cochilo: 'inicio', respirar: 'inicio', musica: 'inicio', mix: 'musica', treino: 'inicio', estudo: 'inicio', assistente: 'musica', creditos: 'ajustes', apoio: 'inicio', historico: 'inicio', revisao: 'inicio', ajustes: 'inicio',
  tecnicas: 'ajustes', diagnostico: 'ajustes', privacidade: 'ajustes', acesso: 'ajustes', preparar: 'ajustes',
  contato: 'apoio', ficha: 'tecnicas',
  pratica: 'inicio', praticaTeste: 'pratica', praticaPerfil: 'pratica', praticaVer: 'pratica',
  meditar: 'inicio', medita: 'meditar',
};
const voltarBtn = () => `<button class="icone" data-a="voltar">${esc(t('back'))}</button>`;
const topo = (titulo, extra = '') => `<div class="topo">${voltarBtn()}<span class="marca">${esc(titulo)}</span>${extra || '<span style="min-width:3rem"></span>'}</div>`;
const chips = (acao, atual, lista, extra = '') => `<div class="grupo">${lista.map(([v, n]) => `<button class="chip" data-a="${acao}" data-v="${esc(v)}" ${extra} aria-pressed="${String(v) === String(atual)}">${esc(n)}</button>`).join('')}</div>`;
const botao = (acao, rotulo, cls = '', extra = '') => `<button class="btn ${cls}" data-a="${acao}" ${extra}>${esc(rotulo)}</button>`;

function render() {
  aplicarTema();
  const app = $('#app');
  let html;
  switch (S.tela) {
    case 'sessao': html = viewSessao(); break;
    case 'paz': html = viewPaz(); break;
    case 'respirar': html = viewRespirar(); break;
    case 'musica': html = viewMusica(); break;
    case 'mix': html = viewMix(); break;
    case 'treino': html = viewTreino(); break;
    case 'estudo': html = viewEstudo(); break;
    case 'assistente': html = viewAssistente(); break;
    case 'creditos': html = viewCreditos(); break;
    case 'cochilo': html = viewCochilo(); break;
    case 'cochiloSessao': html = viewCochiloSessao(); break;
    case 'alarme': html = viewAlarme(); break;
    case 'madrugada': html = viewMadrugada(); break;
    case 'madDesperto': html = viewMadDesperto(); break;
    case 'madLado': html = `<section class="sessao"><div class="instr-caixa"><p class="instr calado">${esc(t('good_night'))}</p></div></section>`; break;
    case 'apoio': html = viewApoio(); break;
    case 'contato': html = viewContato(); break;
    case 'historico': html = viewHistorico(); break;
    case 'revisao': html = viewRevisao(); break;
    case 'ajustes': html = viewAjustes(); break;
    case 'tecnicas': html = viewTecnicas(); break;
    case 'ficha': html = viewFicha(); break;
    case 'preparar': html = viewPreparar(); break;
    case 'diagnostico': html = viewDiagnostico(); break;
    case 'privacidade': html = viewPrivacidade(); break;
    case 'acesso': html = viewAcesso(); break;
    case 'pratica': html = viewPratica(); break;
    case 'praticaTeste': html = viewPraticaTeste(); break;
    case 'praticaPerfil': html = viewPraticaPerfil(); break;
    case 'praticaVer': html = viewPraticaVer(); break;
    case 'meditar': html = viewMeditar(); break;
    case 'medita': html = viewMedita(); break;
    default: S.tela = 'inicio'; html = viewInicio();
  }
  app.innerHTML = html;
  if ($('#circulo')) requestAnimationFrame(() => atualizarCirculo(true));
  /* o som do mix sendo montado só toca enquanto se está na tela dele */
  if (S.tela !== 'mix' && Mix.ouvindo()) Mix.pararDeOuvir();
  if (Secao.ouvindo() && S.tela !== Secao.tela) Secao.parar();
}

/* ----- início ----- */
function viewInicio() {
  const cartoes = [];
  if (Sessao.ativa && Sessao.modo === 'cochilo') {
    const fim = Coch.quandoTermina();
    cartoes.push(`<div class="cartao suave"><p><b>${esc(t('nap_running'))}</b>${fim ? esc(t('until', { h: hhmm(fim) })) : ''}</p>${botao('voltarCochilo', t('back_to_nap'))}</div>`);
  }
  if (S.precisaApk) cartoes.push(`<div class="cartao"><p>${esc(t('need_apk'))}</p>${botao('baixarApk', t('get_apk'))}</div>`);
  const sug = idiomaSugerido();
  if (sug) {
    const antes = LANG; setIdioma(sug);
    const txt = sug === 'pt' ? t('lang_suggest_pt') : t('lang_suggest_es');
    const sim = sug === 'pt' ? t('lang_use_pt') : t('lang_use_es'), nao = t('not_now');
    setIdioma(antes);
    cartoes.push(`<div class="cartao suave"><p>${esc(txt)}</p><div class="linha">${botao('idiomaSim', sim, 'forte', `data-v="${sug}"`)}${botao('idiomaNao', nao, 'discreto')}</div></div>`);
  }
  const pend = pendenteParaMostrar();
  S.sug = null;
  if (pend) {
    cartoes.push(`<div class="cartao"><div class="linha" style="align-items:flex-start"><p style="flex:1"><b>${esc(perguntaDe(pend.tipo))}</b></p><button class="icone" data-a="pendFechar" data-id="${pend.id}" aria-label="${esc(t('not_now'))}">✕</button></div>
      <div class="grupo">${opcoesDe(pend.tipo).map(([v, n]) => `<button class="chip" data-a="pendResp" data-id="${pend.id}" data-v="${v}">${esc(n)}</button>`).join('')}</div></div>`);
  } else {
    const sug = Aprender.sugestao();
    if (sug) { S.sug = sug; cartoes.push(viewSugestao(sug)); }
  }
  const item = (acao, ic, titulo, det, cls = '') => `<button class="linha-item ${cls}" data-a="${acao}">${icone(ic)}<span class="txt"><span class="t">${esc(titulo)}</span>${det ? `<span class="d">${esc(det)}</span>` : ''}</span></button>`;
  return `<section class="tela">
    <div class="topo inicio-topo"><span class="marca">For Now</span><button class="icone" data-a="ajustes">${esc(t('settings'))}</button></div>
    <div class="pedra"><button class="btn pico" data-a="pico">${esc(rotuloPrincipal())}</button></div>
    ${cartoes.join('')}
    <nav class="lista-inicio">
      ${item('pratica', 'pratica', t('practice'), detPratica())}
      ${item('respirar', 'respirar', t('breathe'), t('breathe_det'))}
      ${item('meditar', 'meditar', t('meditate'), t('meditate_det'))}
      ${item('pazAbrir', 'paz', t('peace'), t('peace_det'))}
      ${item('musica', 'musica', t('music'), t('music_det'))}
      ${item('cochilo', 'cochilo', t('nap'), t('nap_det'))}
      ${item('treino', 'treino', t('workout'), t('workout_det'))}
      ${item('estudo', 'estudo', t('study'), t('study_det'))}
      ${item('madrugada', 'noite', t('night'), t('night_det'))}
      ${item('apoio', 'apoio', t('support'), '', 'apoio')}
    </nav>
    <div class="rodape-links">${botao('historico', t('history'), 'discreto', 'style="width:auto"')}${botao('revisao', t('review'), 'discreto', 'style="width:auto"')}</div>
  </section>`;
}
/* a linha da prática diária no início: depois do teste, quantas de hoje já foram feitas */
function detPratica() {
  if (!Pratica.ultimo()) return t('practice_det');
  const h = Pratica.hoje(), f = Pratica.feitasHoje();
  return t('practice_det_today', { f: h.filter(id => f.has(id)).length, n: h.length });
}
function viewSugestao(sug) {
  const s = sug.s, m = nomeModo(sug.modo), n = nomeTecnica(sug.tec);
  if (sug.tipo === 'ocultar') {
    return `<div class="cartao"><p>${esc(t('sug_hide', { m, n, t: s.trocas, u: s.usos }))}</p><p class="pequeno">${esc(t('sug_hide_note'))}</p>
      <div class="linha">${botao('sugSim', t('sug_hide_yes'))}${botao('sugNao', t('keep'), 'discreto')}</div></div>`;
  }
  return `<div class="cartao"><p>${esc(t('sug_pin', { m, n, s: s.sim, a: s.aval }))}</p><p class="pequeno">${esc(t('sug_pin_mixed', { meio: s.meio, nao: s.nao, sem: s.sem }))}</p>
    <div class="linha">${botao('sugSim', t('sug_pin_yes'))}${botao('sugNao', t('not_now'), 'discreto')}</div></div>`;
}
function pendenteParaMostrar() {
  const hr = new Date().getHours();
  for (const p of Pend.todas()) {
    if (p.tipo === 'cochilo') return p;
    if (p.tipo === 'madrugada' && hr >= 7 && hr < 20 && agora() - p.em > 3 * 3600000) return p;
  }
  return null;
}

/* ----- sessão (pico, paz, madrugada) ----- */
function viewSessao() {
  const m = Sessao.modo, f = Sessao.fase;
  if (!Sessao.r) { S.tela = 'inicio'; return viewInicio(); }
  if (m === 'respirar') return viewRespSessao(Guia.g);
  if (m === 'musica') return viewMusSessao(Guia.g);
  if (m === 'pratica' && f === 'ieNota') return viewIENota();
  const titulo = m === 'pico' ? t('title_pico') : m === 'paz' ? t('peace') : m === 'pratica' ? (Guia.g && Guia.g.titulo ? tr(Guia.g.titulo) : t('practice'))
    : m === 'meditar' ? (Guia.g && Guia.g.titulo ? tr(Guia.g.titulo) : t('meditate')) : '';
  const cab = `<div class="topo"><span class="marca">${esc(titulo)}</span></div>`;
  if (f === 'escolha') {
    return `<section class="sessao">${cab}
      <div class="instr-caixa"><div class="centro"><p class="pergunta">${esc(t('how_continue'))}</p><p class="sub">${esc(t('or_stay'))}</p></div></div>
      <div class="escolhas">${Sessao.ordem('pico').map(x => botao('escolher', tr(TEC[x].escolha), '', `data-v="${x}"`)).join('')}
      ${botao('irFim', t('end'), 'discreto')}</div></section>`;
  }
  if (f === 'fim') {
    return `<section class="sessao">${cab}<div class="instr-caixa"><p class="pergunta">${esc(t('what_now'))}</p></div>
      <div class="escolhas">${botao('continuarDia', t('go_on_day'), 'forte')}${botao('maisMomento', t('one_more'))}${botao('falar', t('talk_someone'))}</div></section>`;
  }
  if (f === 'resposta') {
    return `<section class="sessao">${cab}<div class="instr-caixa"><p class="pergunta">${esc(perguntaDe(m))}</p></div>
      <div class="escolhas">${opcoesDe(m).map(([v, n]) => botao('responder', n, '', `data-v="${v}"`)).join('')}
      ${botao('responder', t('skip'), 'discreto', 'data-v="pular"')}
      <p class="pequeno centro">${esc(t('optional_answer'))}</p></div></section>`;
  }
  if (f === 'quieto') {
    return `<section class="sessao"><div class="instr-caixa"><p class="instr calado">…</p></div>
      <div class="barra">${botao('madEncerrar', t('end'), 'discreto')}</div></section>`;
  }
  const g = Guia.g, fr = Guia.frase(g), p = prefs();
  const pausado = !!(g && g.pausadoEm);
  const tec = TEC[Sessao.tec] || {};
  const mostraSom = m === 'paz' || tec.usaSom;
  const voz = g ? g.voz : p.voz[m] !== false;
  const somAtual = g ? g.som : Sessao.somPara(m, Sessao.tec);
  const podeTrocar = m === 'pico' || m === 'paz';
  return `<section class="sessao">
    <div class="topo"><span class="marca">${esc(titulo)}</span><div class="grupo" style="justify-content:flex-end">
      ${mostraSom ? `<button class="chip chip-som" data-a="sSom" aria-label="${esc(t('sound_aria', { s: nomeSom(somAtual) }))}">${icone('musica')}${esc(nomeSom(somAtual))}</button>` : ''}
      <button class="chip" data-a="sVoz" aria-pressed="${voz}">${esc(voz ? t('voice_on') : t('text_only'))}</button></div></div>
    <div class="instr-caixa"><p id="instr" class="instr${fr.calado ? ' calado' : ''}" aria-live="polite">${esc(fr.texto)}</p></div>
    <p class="estado" id="estado">${pausado ? esc(t('paused')) : ''}</p>
    <div class="barra">
      ${pausado ? botao('sContinuar', t('resume')) : botao('sPausar', t('pause'))}
      ${podeTrocar ? botao('sTrocar', t('switch')) : ''}
      ${botao('sSair', t('leave'))}
    </div></section>`;
}
/* troca só a frase, sem refazer a tela inteira */
function atualizarFrase() {
  const el = $('#instr');
  if (!el) { if (S.tela === 'sessao' || S.tela === 'cochiloSessao') render(); return; }
  const fr = Guia.frase();
  if (el.textContent === fr.texto) { el.classList.toggle('calado', fr.calado); return; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fr.texto; el.classList.toggle('calado', fr.calado); return; }
  el.classList.add('sai');
  setTimeout(() => { el.textContent = fr.texto; el.classList.toggle('calado', fr.calado); el.classList.remove('sai'); }, 350);
}
function atualizarEstadoSessao() { if (S.tela === 'sessao' || S.tela === 'cochiloSessao') render(); }

/* ----- começar com uma respiração ou meditação (cochilo, treino, estudo, música) ----- */
/* a escolha numa página: nada, uma respiração ou uma meditação, e quanto tempo */
function secaoAntes(parte, det) {
  const a = Antes.de(parte), c = ANTES[parte];
  if (!a) return '';
  const ex = `data-p="${parte}"`;
  let mais = '';
  if (a.tipo === 'resp') {
    mais = `${chips('antesResp', a.resp, c.resps.map(x => [x, tr(RESP[x].nome)]), ex)}
      <p class="rotulo-uso">${esc(t('duration'))}</p>${chips('antesRMin', String(a.rmin), ANTES_RMIN.map(n => [String(n), t('min_x', { n })]), ex)}`;
  } else if (a.tipo === 'med') {
    mais = `${chips('antesMed', a.med, c.meds.map(x => [x, tr(Medita.de(x).nome)]), ex)}
      <p class="rotulo-uso">${esc(t('duration'))}</p>${chips('antesMMin', String(a.mmin), ANTES_MMIN.map(n => [String(n), t('min_x', { n })]), ex)}`;
  }
  return `<div class="secao comecar-com"><h2>${esc(t('start_with'))}</h2>
    <p class="pequeno">${esc(det)}</p>
    ${chips('antesTipo', a.tipo, [['nada', t('sw_nothing')], ['resp', t('sw_breath')], ['med', t('sw_med')]], ex)}${mais}</div>`;
}
/* a preparação acontecendo: o círculo da respiração (ou a frase da meditação) e o que vem depois */
function viewAntes(g) {
  const a = g.antes, pausado = !!g.pausadoEm, fr = Guia.frase(g), resp = a.tipo === 'resp';
  const sair = Sessao.modo === 'cochilo' ? botao('cochiloCancelar', t('cancel_nap_btn')) : botao('sSair', t('leave'));
  const meio = resp
    ? `<div class="resp-caixa"><div class="circulo-halo" aria-hidden="true"></div><div class="circulo" id="circulo"></div><div class="resp-texto"><span id="resp-rotulo"></span><span id="resp-seg"></span></div></div>
    <p id="instr" class="instr pequena${fr.calado ? ' calado' : ''}" aria-live="polite">${esc(fr.texto)}</p>`
    : `<div class="instr-caixa"><p id="instr" class="instr${fr.calado ? ' calado' : ''}" aria-live="polite">${esc(fr.texto)}</p></div>`;
  return `<section class="sessao antes${resp ? ' resp' : ''}">
    <div class="topo"><span class="marca">${esc(tr(a.titulo))}</span><button class="chip" data-a="sVoz" aria-pressed="${g.voz}">${esc(g.voz ? t('voice_on') : t('text_only'))}</button></div>
    ${meio}
    <p class="antes-depois">${esc(t('then_x', { x: Antes.depois(g) }))}</p>
    <p class="estado" id="estado">${pausado ? esc(t('paused')) : ''}</p>
    <div class="barra">${pausado ? botao('sContinuar', t('resume')) : botao('sPausar', t('pause'))}${botao('antesPular', t('skip'))}${sair}</div>
  </section>`;
}

/* ----- meditação guiada: a lista e a página de cada uma (duração, som próprio, voz) ----- */
function viewMeditar() {
  return `<section class="tela">${topo(t('meditate'))}
    <p class="sub">${esc(t('meditate_intro'))}</p>
    <div class="pilha">${MEDITACOES.map(m => `<button class="btn esq" data-a="medAbrir" data-v="${m.id}"><span><span>${esc(tr(m.nome))}</span><span class="det">${esc(tr(m.serve))}</span></span></button>`).join('')}</div>
    <p class="pequeno">${esc(t('meditate_safe'))}</p>
  </section>`;
}
function viewMedita() {
  const m = Medita.de(S.medId);
  if (!m) { S.tela = 'meditar'; return viewMeditar(); }
  const k = Medita.chave(m.id), p = prefs(), min = Medita.minutos(m.id);
  return `<section class="tela">${topo(tr(m.nome))}
    <p class="sub">${esc(tr(m.serve))}</p>
    <div class="secao"><h2>${esc(t('duration'))}</h2>${chips('medMin', String(min), m.duracoes.map(n => [String(n), t('min_x', { n })]), `data-m="${m.id}"`)}</div>
    <div class="pilha">${botao('medComecar', t('start'), 'forte', `data-v="${m.id}"`)}${botao('medPorque', t('what_research_says'), 'discreto', `data-v="${m.id}"`)}</div>
    ${cartaoDia(k)}
    <div class="secao"><h2>${esc(t('sound'))}</h2><p class="pequeno">${esc(t('meditate_sound_det'))}</p>${camadasSecao(k)}</div>
    <div class="secao"><h2>${esc(t('voice'))}</h2>${chips('ajVoz', String(p.voz.meditar !== false), [['true', t('voice_on')], ['false', t('text_only')]], 'data-m="meditar"')}</div>
  </section>`;
}

/* ----- paz ----- */
function viewPaz() {
  const p = prefs();
  return `<section class="tela">${topo(t('peace'))}
    <p class="sub">${esc(t('peace_intro'))}</p>
    <div class="pilha">${Sessao.ordem('paz').map(x => `<button class="btn esq" data-a="paz" data-v="${x}"><span><span>${esc(tr(TEC[x].escolha))}</span><span class="det">${esc(tr(TEC[x].desc || ''))}</span></span></button>`).join('')}</div>
    ${cartaoDia('paz')}
    <div class="secao"><h2>${esc(t('sound'))}</h2>${camadasSecao('paz')}</div>
    <div class="secao"><h2>${esc(t('voice'))}</h2>${chips('ajVoz', String(p.voz.paz !== false), [['true', t('voice_on')], ['false', t('text_only')]], 'data-m="paz"')}</div>
  </section>`;
}

/* ----- cochilo ----- */
function viewCochilo() {
  const p = prefs(), st = Coch.st, alvo = Coch.alvo();
  let painel = '';
  if (Coch.painel === 'relogioVolta') {
    painel = `<div class="cartao"><p><b>${esc(t('clock_come_back'))}</b></p><p class="sub">${esc(t('clock_check_explain'))}</p>
      ${botao('cochiloRelogioConferir', t('check_now'), 'forte')}${botao('cochiloSem', t('rest_no_alarm'), 'discreto')}</div>`;
  } else if (Coch.painel === 'relogioNao') {
    painel = `<div class="cartao"><p><b>${esc(t('clock_not_confirmed'))}</b></p><p>${esc(Coch.motivo)}</p><p class="sub">${esc(t('check_clock_before'))}</p>
      ${botao('cochiloRelogioConfiro', t('clock_ok_manual'))}${botao('cochiloRelogio', t('open_clock_again'))}${botao('cochiloSem', t('rest_no_alarm'), 'discreto')}</div>`;
  } else if (Coch.painel === 'falhou' || (st && !Coch.pronto()) || !Nat.on) {
    painel = `<div class="cartao"><p><b>${esc(t('not_guaranteed'))}</b></p>
      ${Coch.motivo ? `<p>${esc(Coch.motivo)}</p>` : ''}${Coch.problemas().map(x => `<p>${esc(x)}</p>`).join('')}
      ${st && !st.exato ? botao('cochiloAutorizar', t('allow_alarms'), 'forte') : ''}
      ${st && !st.notif ? botao('cochiloNotif', t('allow_notif'), 'forte') : ''}
      ${Nat.on ? botao('cochiloRelogio', t('use_clock')) : ''}
      ${botao('cochiloSem', t('rest_no_alarm'))}</div>`;
  } else if (!st) {
    painel = `<p class="sub centro">${esc(t('checking_alarm'))}</p>`;
  } else {
    const av = Coch.avisos();
    painel = `${botao('cochiloComecar', t('start'), 'forte')}
      ${av.length ? `<div class="cartao">${av.map(x => `<p class="pequeno aviso">${esc(x)}</p>`).join('')}${botao('preparar', t('prep_alarm'), 'discreto')}</div>` : ''}`;
  }
  return `<section class="tela">${topo(t('nap'))}
    <p class="grande">${esc(fmtDur(Coch.min))}</p>
    <p class="centro sub" id="cochilo-hora">${t('wake_at', { h: hhmm(alvo) })}</p>
    <div class="linha"><button class="btn" data-a="cochiloMenos" aria-label="${esc(t('less_n', { n: Coch.passo(-1) }))}">− ${Coch.passo(-1)} min</button><button class="btn" data-a="cochiloMais" aria-label="${esc(t('more_n', { n: Coch.passo(1) }))}">+ ${Coch.passo(1)} min</button></div>
    <div class="grupo atalhos">${[20, 45, 60, 90, 120].map(m => `<button class="chip" data-a="cochiloDur" data-v="${m}" aria-pressed="${Coch.min === m}">${esc(fmtDur(m))}</button>`).join('')}</div>
    ${secaoAntes('cochilo', t('sw_det_nap'))}
    ${painel}
    ${cartaoDia('cochilo')}
    <div class="secao"><h2>${esc(t('sound_while_resting'))}</h2>${camadasSecao('cochilo')}</div>
    <div class="secao"><h2>${esc(t('short_voice_start'))}</h2>${chips('ajCochiloVoz', String(!!p.cochiloVoz), [['true', t('with_voice')], ['false', t('no_voice')]])}</div>
    <div class="rodape-links">${botao('ficha', t('why'), 'discreto', 'style="width:auto" data-v="cochilo"')}${botao('preparar', t('prep_alarm'), 'discreto', 'style="width:auto"')}</div>
  </section>`;
}
function viewCochiloSessao() {
  const r = Sessao.r;
  if (!r || r.modo !== 'cochilo') { S.tela = 'inicio'; return viewInicio(); }
  if (Guia.naPreparacao()) return viewAntes(Guia.g);
  const tipo = r.extra.alarme, fim = Coch.quandoTermina();
  const rot = tipo === 'proprio' ? t('alarm_confirmed') : tipo === 'relogio' ? t('alarm_in_clock') : t('no_alarm');
  const hora = tipo === 'proprio' ? hhmm(fim) : (tipo === 'relogio' && r.extra.alvo ? hhmm(r.extra.alvo) : '');
  const g = Guia.g, fr = Guia.frase(g);
  return `<section class="sessao">
    <div class="topo"><span class="marca">${esc(t('nap'))}</span>${g ? `<button class="chip" data-a="sVoz" aria-pressed="${g.voz}">${esc(g.voz ? t('voice_on') : t('text_only'))}</button>` : ''}</div>
    <div class="instr-caixa"><div class="centro pilha">
      <p class="sub">${esc(rot)}</p>${hora ? `<p class="grande">${hora}</p>` : ''}
      <p id="instr" class="instr${fr.calado ? ' calado' : ''}" style="font-size:1.25rem" aria-live="polite">${esc(g ? fr.texto : t('phone_aside'))}</p>
    </div></div>
    <div class="barra">${tipo !== 'proprio' ? botao('cochiloTerminar', t('woke_up')) : ''}${botao('cochiloCancelar', t('cancel_nap_btn'))}</div></section>`;
}
function viewAlarme() {
  return `<section class="sessao"><div class="instr-caixa"><div class="centro pilha"><p class="sub">${esc(t('time_to_wake'))}</p><p class="grande">${hhmm(agora())}</p></div></div>
    <button class="btn forte" style="min-height:6rem;font-size:1.45rem" data-a="alarmeDesligar">${esc(t('turn_off'))}</button></section>`;
}

/* ----- madrugada ----- */
function viewMadrugada() {
  return `<section class="tela"><div class="topo"><span class="marca"></span></div>
    <p class="titulo">${esc(t('night'))}</p>
    <div class="pilha">${botao('madLado', t('put_phone_down'), 'forte')}${botao('madSoltar', t('help_release'))}${botao('madDesperto', t('wide_awake'))}</div>
    <div class="rodape-links">${botao('madVoltar', t('back_word'), 'discreto', 'style="width:auto"')}</div></section>`;
}
function viewMadDesperto() {
  return `<section class="tela"><div class="topo"><span class="marca"></span></div>
    <div class="pilha" style="margin-top:2rem">${MADRUGADA_DESPERTO.map(x => `<p class="instr" style="font-size:1.35rem;text-align:left">${esc(tr(x))}</p>`).join('')}</div>
    <div style="margin-top:auto">${botao('madEntendi', t('got_it'), 'forte')}</div></section>`;
}

/* ----- apoio de uma pessoa ----- */
function viewApoio() {
  const c = prefs().contato;
  const link = k => `<a href="#" data-a="link" data-v="${FONTES[k].url}">${esc(tr(FONTES[k].nome))}</a>`;
  return `<section class="tela">${topo(t('talk_title'))}
    <p class="sub">${esc(t('nothing_dialed'))}</p>
    <div class="cartao"><p><b>${esc(t('trusted'))}</b></p>
      ${c ? `<p>${esc(c.nome)}</p>${botao('contatoLigar', t('call_x', { n: c.nome }), 'forte')}${botao('contatoMensagem', t('message'))}${botao('contato', t('change_contact'), 'discreto')}`
    : `<p class="sub">${esc(t('pick_someone'))}</p>${botao('contato', t('choose_contact'))}`}</div>
    <div class="cartao"><p><b>${esc(t('cvv_title'))}</b></p><p class="sub">${esc(t('cvv_text'))}</p>
      ${botao('ligar', t('call_188'), '', 'data-v="188"')}${botao('link', t('cvv_chat'), 'discreto', 'data-v="https://cvv.org.br/chat/"')}</div>
    <div class="cartao"><p><b>${esc(t('need_care'))}</b></p><p class="sub">${esc(t('need_care_text'))}</p>
      ${botao('ligar', t('call_192'), 'alerta', 'data-v="192"')}</div>
    <div class="cartao suave"><p><b>${esc(t('ubs_title'))}</b></p><p>${esc(t('ubs_text'))}</p>
      <p class="pequeno fonte">${esc(t('sources'))}: ${link('samu')} · ${link('ubs')}</p></div>
  </section>`;
}
function viewContato() {
  const c = prefs().contato || {};
  return `<section class="tela">${topo(t('contact_title'))}
    <label>${esc(t('name'))}<input type="text" id="ct-nome" autocomplete="off" value="${esc(c.nome || '')}"></label>
    <label>${esc(t('phone'))}<input type="tel" id="ct-tel" autocomplete="off" value="${esc(c.tel || '')}"></label>
    ${botao('contatoSalvar', t('save'), 'forte')}${c.nome ? botao('contatoApagar', t('delete_contact'), 'discreto') : ''}
    <p class="pequeno">${esc(t('contact_note'))}</p></section>`;
}

/* ----- histórico ----- */
const SAIDAS = {
  continuar: ['Went on with the day', 'Continuou o dia', 'Siguió con el día'], falar: ['Went to talk to someone', 'Foi falar com alguém', 'Fue a hablar con alguien'],
  saiu: ['Left before the end', 'Saiu antes do fim', 'Salió antes del final'], notificacao: ['Ended from the notification', 'Encerrado pela notificação', 'Terminado desde la notificación'],
  interrompida: ['Interrupted', 'Interrompido', 'Interrumpido'], acordou: ['Woke up', 'Acordou', 'Despertó'], cancelou: ['Nap cancelled', 'Cochilo cancelado', 'Siesta cancelada'],
  celular_de_lado: ['Put the phone down', 'Deixou o celular de lado', 'Dejó el teléfono'], levantar: ['Got up for a while', 'Levantou um pouco', 'Se levantó un rato'],
  fim: ['To the end', 'Até o fim', 'Hasta el final'], substituida: ['Changed moment', 'Trocou de momento', 'Cambió de momento'],
};
function nomeTecHist(tec, r) {
  if (tec !== 'cochilo') return nomeTecnica(tec);
  const a = r && r.extra && r.extra.alarme;
  return t('nap') + (a === 'proprio' ? t('nap_own') : a === 'relogio' ? t('nap_clock') : a === 'sem' ? t('nap_none') : '');
}
function viewHistorico() {
  const f = S.filtro;
  const h = Hist.todos().filter(r => f === 'todos' || r.modo === f).slice().reverse();
  const dia = ts => {
    const d = new Date(ts), hoje = new Date(), ontem = new Date(agora() - 86400000);
    if (d.toDateString() === hoje.toDateString()) return t('today');
    if (d.toDateString() === ontem.toDateString()) return t('yesterday');
    return d.toLocaleDateString(LOCALE[LANG], { weekday: 'short', day: 'numeric', month: 'short' });
  };
  let ult = '', itens = '';
  for (const r of h) {
    const d = dia(r.ini);
    if (d !== ult) { itens += `<h2 style="font-size:0.95rem;color:var(--muted);margin:1rem 0 0">${esc(d)}</h2>`; ult = d; }
    const seq = (r.passos || []).map(p => esc(nomeTecHist(p.tec, r)) + (p.trocou ? esc(t('switched')) : '')).join(' → ') || '—';
    const resp = r.resp != null ? `${esc(perguntaDe(r.modo).replace(/[?¿]/g, ''))}: ${esc(nomeResp(r.modo, r.resp) || r.resp)}`
      : esc(r.pulou ? t('skipped') : r.fim ? t('no_answer') : t('in_progress'));
    const saida = SAIDAS[r.saida] ? ' · ' + esc(tr(SAIDAS[r.saida])) : '';
    itens += `<div class="item"><div class="txt"><b>${hhmm(r.ini)} · ${esc(nomeModo(r.modo))}</b><div class="pequeno">${seq}</div>
      <div class="pequeno">${resp}${saida}</div></div>
      <button class="icone" data-a="histApagar" data-id="${r.id}" aria-label="${esc(t('delete_entry'))}">✕</button></div>`;
  }
  return `<section class="tela">${topo(t('history'))}
    ${chips('histFiltro', f, [['todos', t('all')], ...['pico', 'paz', 'cochilo', 'madrugada'].map(m => [m, nomeModo(m)])])}
    <div>${itens || `<p class="sub">${esc(t('nothing_yet'))}</p>`}</div>
    ${h.length ? botao('histLimpar', t('delete_history'), 'discreto') : ''}</section>`;
}

/* ----- revisão ----- */
function viewRevisao() {
  const rev = LS.get('rev', {}) || {};
  const blocos = Aprender.revisao().map(d => {
    const resp = opcoesDe(d.modo).map(([v, n]) => `${n} ${d.resp[v] || 0}`).join(' · ') + ' · ' + t('no_answer_n', { n: d.sem });
    const atual = rev[d.modo] && rev[d.modo].v;
    return `<div class="cartao"><p><b>${esc(nomeModo(d.modo))}</b> · ${esc(d.n === 1 ? t('time1') : t('times', { n: d.n }))}</p>
      <p class="pequeno">${esc(perguntaDe(d.modo))} ${esc(resp)}</p>
      ${d.trocas ? `<p class="pequeno">${esc(t('switches', { n: d.trocas }))}</p>` : ''}${d.saiu ? `<p class="pequeno">${esc(t('left_early', { n: d.saiu }))}</p>` : ''}
      <p class="pequeno">${esc(t('this_moment'))}</p>${chips('revDecidir', atual, [['manter', t('r_keep')], ['simplificar', t('r_simplify')], ['tirar', t('r_remove')]], `data-m="${d.modo}"`)}</div>`;
  }).join('');
  const sc = (LS.get('semCelular', []) || []).slice(-1)[0];
  return `<section class="tela">${topo(t('review'))}
    <p class="sub">${esc(t('review_intro'))}</p>
    ${blocos || `<p class="sub">${esc(t('no_records_2w'))}</p>`}
    <div class="cartao"><p><b>${esc(t('used_without_phone'))}</b></p>
      ${chips('revSemCelular', sc && agora() - sc.em < 7 * 86400000 ? sc.v : '', [['sim', t('yes')], ['ainda_nao', t('not_yet')]])}</div>
  </section>`;
}

/* ----- ajustes ----- */
function viewAjustes() {
  const p = prefs();
  const modos = ['pico', 'paz', 'cochilo', 'madrugada'];
  const v = Diag.voz;
  return `<section class="tela">${topo(t('settings'))}
    <div class="secao"><h2>${esc(t('language'))}</h2>${chips('ajLang', LANG, LANGS)}</div>
    <div class="secao"><h2>${esc(t('main_button'))}</h2>${chips('ajRotulo', p.rotulo, [['dificil', t('btn_dificil')], ['pico', t('btn_pico')]])}</div>
    <div class="secao"><h2>${esc(t('voice_type'))}</h2>
      ${chips('ajVozTipo', p.vozTipo, [['feminina', t('voice_female')], ['masculina', t('voice_male')], ['android', t('voice_phone')]])}
      <p class="pequeno">${esc(t('voice_rec_note'))}</p></div>
    <div class="secao"><h2>${esc(t('voice'))}</h2>
      ${modos.map(m => `<div class="item"><div class="txt">${esc(nomeModo(m))}</div>${chips('ajVoz', String(p.voz[m] !== false), [['true', t('on')], ['false', t('text_only')]], `data-m="${m}"`)}</div>`).join('')}
      <div class="item"><div class="txt">${esc(t('speed'))}</div>${chips('ajVel', String(p.velocidade), [['0.8', t('slower')], ['0.9', t('calm')], ['1', t('normal')]])}</div>
      ${botao('ajTestarVoz', t('test_voice'))}
      ${v && v.status === 'falta' ? `<p class="pequeno aviso">${esc(t('voice_missing'))}</p>` : ''}
      <p class="pequeno">${esc(t('voice_note'))}</p></div>
    <div class="secao"><h2>${esc(t('sounds'))}</h2>
      ${[['pico', t('pico_sound')], ['paz', nomeModo('paz')], ['cochilo', nomeModo('cochilo')], ['madrugada', nomeModo('madrugada')], ['respirar', t('breathe')]].map(([m, n]) => `<div class="item"><div class="txt">${esc(n)}</div>${botaoSom(m)}</div>`).join('')}
      ${temMidia() ? linha8D() : ''}${linhaJunto()}</div>
    ${Nat.on ? secaoIA() : ''}
    <div class="secao"><h2>${esc(t('look'))}</h2>
      ${chips('ajTema', p.tema, [['auto', t('theme_auto')], ['claro', t('light')], ['escuro', t('dark')]])}
      ${chips('ajTexto', String(p.texto), [['1', t('text_normal')], ['1.15', t('text_big')], ['1.3', t('text_bigger')]])}</div>
    <div class="secao"><h2>${esc(t('more'))}</h2>
      ${botao('tecnicas', t('techniques_why'), 'esq')}${botao('contato', t('contact_title'), 'esq')}${botao('preparar', t('prep_alarm'), 'esq')}
      ${botao('diagnostico', t('diag_test'), 'esq')}${botao('acesso', t('quick_access'), 'esq')}${botao('privacidade', t('your_data'), 'esq')}${botao('creditos', t('credits'), 'esq')}</div>
    <div class="secao"><h2>${esc(t('updates'))}</h2>
      <p class="pequeno">${esc(t('updates_note', { v: versaoTexto() }))}</p>
      ${chips('ajAtualizar', String(p.atualizar !== false), [['true', t('auto_update')], ['false', t('only_when_ask')]])}
      ${botao('atualizarAgora', t('check_update'))}</div>
  </section>`;
}
/* a chave da IA online do assistente: só neste celular */
function secaoIA() {
  const k = IA.chave(), p = IA.provedor();
  const mascara = k ? `${k.slice(0, 7)}…${k.slice(-4)}` : '';
  return `<div class="secao"><h2>${esc(t('ai_title'))}</h2>
      <p class="pequeno">${esc(t('ai_det'))}</p>
      <p><b>${esc(p ? t('ai_using', { p: IA.nome(p) }) : t('ai_off'))}</b>${mascara ? ` <span class="pequeno">${esc(mascara)}</span>` : ''}</p>
      <label class="pequeno" for="ia-chave">${esc(t('ai_key_label'))}</label>
      <input id="ia-chave" class="ia-chave" type="password" autocomplete="off" spellcheck="false" autocapitalize="off">
      <div class="linha">${botao('iaSalvar', t('ai_save'))}${k ? botao('iaTestar', t('ai_test'), 'discreto') : ''}</div>
      <p class="pequeno" id="ia-estado" aria-live="polite"></p>
      ${k ? botao('iaApagar', t('ai_delete'), 'discreto') : ''}
      <p class="pequeno">${esc(t('ai_privacy'))}</p>
      <p class="fonte"><a href="#" data-a="link" data-v="https://platform.claude.com/settings/keys">${esc(t('ai_get_claude'))}</a></p>
      <p class="fonte"><a href="#" data-a="link" data-v="https://aistudio.google.com/apikey">${esc(t('ai_get_gemini'))}</a></p></div>`;
}
function viewTecnicas() {
  const p = prefs();
  const bloco = modo => `<div class="secao"><h2>${esc(nomeModo(modo))}</h2>${(p.ordem[modo] || []).filter(x => TEC[x]).map((x, i) => {
    const oculta = (p.ocultas[modo] || []).includes(x), fixa = !oculta && Sessao.primeiraDe(modo) === x;
    const nome = nomeTecnica(x);
    return `<div class="item"><div class="txt"><b>${esc(nome)}</b>${oculta ? ` <span class="pequeno">${esc(t('hidden'))}</span>` : fixa ? ` <span class="pequeno">${esc(t('starts_with'))}</span>` : ''}
      <div class="grupo" style="margin-top:0.4rem">
        <button class="chip" data-a="ficha" data-v="${x}">${esc(t('why'))}</button>
        ${oculta ? `<button class="chip" data-a="tecRestaurar" data-m="${modo}" data-v="${x}">${esc(t('bring_back'))}</button>` : `<button class="chip" data-a="tecOcultar" data-m="${modo}" data-v="${x}">${esc(t('hide'))}</button>`}
        ${!oculta && !fixa ? `<button class="chip" data-a="tecFixar" data-m="${modo}" data-v="${x}">${esc(t('start_with'))}</button>` : ''}
        ${i > 0 ? `<button class="chip" data-a="tecSubir" data-m="${modo}" data-v="${x}" aria-label="${esc(t('move_up', { n: nome }))}">↑</button>` : ''}
      </div></div></div>`;
  }).join('')}</div>`;
  return `<section class="tela">${topo(t('techniques'))}
    <p class="sub">${esc(t('tech_intro'))}</p>
    ${bloco('pico')}${bloco('paz')}
    <div class="secao"><h2>${esc(t('other_moments'))}</h2>
      ${botao('ficha', nomeModo('cochilo') + ' · ' + t('why'), 'esq', 'data-v="cochilo"')}${botao('ficha', nomeModo('madrugada') + ' · ' + t('why'), 'esq', 'data-v="madrugada"')}</div>
  </section>`;
}
function viewFicha() {
  const id = S.ficha, f = TEC[id] ? TEC[id].ficha : FICHAS_MODO[id];
  if (!f) { S.tela = 'tecnicas'; return viewTecnicas(); }
  const nome = TEC[id] ? nomeTecnica(id) : tr(FICHAS_MODO[id].nome);
  const bloco = (titulo, txt, cls = '') => `<div class="cartao ${cls}"><p><b>${esc(t(titulo))}</b></p><p>${esc(tr(txt))}</p></div>`;
  return `<section class="tela">${topo(t('why'))}
    <p class="titulo">${esc(nome)}</p>
    ${bloco('what_for', f.serve)}
    <div class="cartao"><p><b>${esc(t('where_from'))}</b></p>${f.fontes.map(k => `<p class="fonte"><a href="#" data-a="link" data-v="${FONTES[k].url}">${esc(tr(FONTES[k].nome))}</a></p>`).join('')}</div>
    ${bloco('adapted', f.adaptado)}${bloco('when_switch', f.trocar)}${bloco('limit', f.limite, 'suave')}
    <p class="pequeno">${esc(t('ficha_note', { v: CONTEUDO_VERSAO, r: tr(CONTEUDO_REVISAO) }))}</p>
  </section>`;
}
function viewPreparar() {
  const st = Coch.st;
  if (!Nat.on) return `<section class="tela">${topo(t('prep_alarm'))}<p class="sub">${esc(t('prep_only_app'))}</p></section>`;
  if (!st) return `<section class="tela">${topo(t('prep_alarm'))}<p class="sub">${esc(t('checking'))}</p></section>`;
  const it = (ok, titulo, txt, acao, rotulo, extra = '') => `<div class="item"><div class="status"><span class="m ${ok === true ? 'ok' : 'aviso'}">${ok === true ? '✓' : ok === false ? '!' : '?'}</span>
    <div class="txt"><b>${esc(titulo)}</b>${txt ? `<div class="pequeno">${esc(txt)}</div>` : ''}${acao ? `<button class="btn" data-a="${acao}" ${extra} style="margin-top:0.5rem">${esc(rotulo)}</button>` : ''}</div></div></div>`;
  const x = ehXiaomi(st);
  return `<section class="tela">${topo(t('prep_alarm'))}
    <p class="sub">${esc(t('prep_intro'))}</p>
    ${it(st.exato, t('exact_title'), st.exato ? t('allowed') : t('missing'), st.exato ? '' : 'cochiloAutorizar', t('allow'))}
    ${it(st.notif, t('notif_title'), st.notif ? t('allowed') : t('notif_why'), st.notif ? '' : 'cochiloNotif', t('allow'))}
    ${it(st.telaCheia !== false, t('fs_title'), st.telaCheia === false ? t('fs_blocked') : t('allowed'), st.telaCheia === false ? 'abrirTelaCheia' : '', t('open_setting'))}
    ${it(st.bateria, t('bat_title'), st.bateria ? t('bat_ok') : t('bat_how'), st.bateria ? '' : 'abrirAppAjustes', t('open_app_settings'))}
    ${x ? it(null, t('x_autostart'), t('x_autostart_txt'), 'abrirXiaomi', t('open'), 'data-v="autostart"') : ''}
    ${x ? it(null, t('x_perm'), t('x_perm_txt'), 'abrirXiaomi', t('open'), 'data-v="permissoes"') : ''}
    ${x ? it(null, t('x_lock'), t('x_lock_txt')) : ''}
    ${it(st.volumeAlarme > 0, t('alarm_volume'), st.volumeAlarme != null ? t('alarm_volume_txt', { a: st.volumeAlarme, b: st.volumeAlarmeMax }) : '')}
    ${botao('diagTeste', t('test_1min'), 'forte')}${botao('prepOk', t('checked_all'), 'discreto')}
  </section>`;
}
function viewDiagnostico() {
  const d = Diag;
  return `<section class="tela">${topo(t('diag'))}
    <p class="sub">${esc(t('diag_intro'))}</p>
    ${botao('diagTeste', t('test_alarm_1min'), 'forte')}
    ${d.teste && d.teste > agora() ? `<p class="centro">${t('test_set_for', { h: hhmm(d.teste) })}</p>` : ''}
    <div class="secao"><h2>${esc(t('logged_alarms'))}</h2>${d.log.length ? d.log.slice(-12).reverse().map(x => `<p class="pequeno">${esc(linhaLog(x))}</p>`).join('') : `<p class="pequeno">${esc(t('none_yet'))}</p>`}</div>
    <div class="secao"><h2>${esc(t('sound_engine'))}</h2><p class="pequeno">${esc(t('engine_det'))}</p>
      ${chips('motorSom', prefs().motorSom === 'sistema' ? 'sistema' : 'app', [['app', t('engine_app')], ['sistema', t('engine_system')]])}</div>
    <div class="secao"><h2>${esc(t('sound_log'))}</h2><p class="pequeno">${esc(t('sound_log_det'))}</p>${d.som.length ? d.som.slice(-15).reverse().map(x => `<p class="pequeno">${esc(linhaSom(x))}</p>`).join('') : `<p class="pequeno">${esc(t('none_yet'))}</p>`}</div>
    <div class="secao"><h2>${esc(t('report'))}</h2><div class="relatorio" id="relatorio">${esc(Nat.on ? d.relatorio() : t('only_app'))}</div>
      ${botao('diagCompartilhar', t('share_report'))}</div>
  </section>`;
}
/* ----- a recomendação do dia (Dia): o mix de hoje para esta parte ou este uso da música ----- */
function cartaoDia(chave) {
  const p = Dia.plano(chave);
  if (!p) return '';
  const musica = chave.startsWith('musica:');
  const acao = musica ? botao('diaOuvir', t('day_listen'), 'forte', `data-v="${esc(chave)}"`)
    : Dia.emUso(chave) ? `<p class="em-uso"><span aria-hidden="true">✓</span><span>${esc(t('day_in_use'))}</span></p>` : botao('diaUsar', t('day_use'), 'forte', `data-v="${esc(chave)}"`);
  return `<div class="cartao dia"><p class="rotulo-dia">${esc(t('day_pick'))}</p>
    <p class="nome-dia">${esc(p.nome)}</p>
    <p class="pequeno">${esc(resumoDo(p))}</p>
    ${acao}${botao('diaPorque', t('day_why'), 'discreto', `data-v="${esc(chave)}"`)}</div>`;
}
function viewPrivacidade() {
  return `<section class="tela">${topo(t('your_data'))}
    <div class="cartao"><p>${esc(t('priv1'))}</p><p>${esc(t('priv2'))}</p><p>${esc(t('priv3'))}</p></div>
    ${botao('historico', t('see_delete'))}${botao('apagarTudo', t('delete_all'), 'alerta')}
    <p class="pequeno">${esc(t('delete_all_note'))}</p>
  </section>`;
}
function viewAcesso() {
  return `<section class="tela">${topo(t('quick_access'))}
    <p class="sub">${esc(t('qa_intro', { b: rotuloPrincipal() }))}</p>
    <div class="cartao"><p><b>${esc(t('qa_widget'))}</b></p><p>${esc(t('qa_widget_txt'))}</p></div>
    <div class="cartao"><p><b>${esc(t('qa_tile'))}</b></p><p>${esc(t('qa_tile_txt'))}</p></div>
    <div class="cartao"><p><b>${esc(t('qa_shortcuts'))}</b></p><p>${esc(t('qa_shortcuts_txt'))}</p></div>
  </section>`;
}

/* ----- som de fundo: um botão que abre a lista, por categoria ----- */
function botaoSom(modo) {
  const l = Secao.camadas(modo);
  const nome = l.length ? l.map(c => nomeSom(c.v)).join(' + ') : tr(SONS[0][1]);
  return `<button class="btn esq som-escolha" data-a="camFolha" data-m="${modo}"><span><span>${esc(nome)}</span></span><span aria-hidden="true">›</span></button>`;
}
/* as camadas de uma parte numa folha (nos Ajustes: Pico e Madrugada não têm tela própria) */
function abrirCamadasFolha(m) {
  S.folhaCamadas = m;
  S.folhaCam = null;
  abrirFolha(`<p class="pergunta">${esc(t('layers_of', { s: nomeSecao(m) }))}</p>${cartaoDia(m)}${camadasSecao(m)}${botao('camFolhaFechar', t('done_word'), 'forte')}`, 'camadas:' + m);
}
/* depois de mexer numa camada: redesenha a folha aberta ou a tela */
function redesenharCamadas(m) {
  if (S.folhaCam) folhaCamada(S.folhaCam);
  else if (S.folhaCamadas === m) abrirCamadasFolha(m);
  else render();
}
/* tudo o que pode tocar ao fundo, por uso: sons, músicas e os mixes salvos */
function fundosPorUso() {
  const base = FUNDOS.filter(f => f.c !== 'base' && f.c !== 'reserva' && (temMidia() || !f.v.startsWith('midia/')));
  const mixes = temMidia() ? Mix.todos().filter(m => !m.secao) : [];
  return USOS.map(u => [u, [
    ...mixes.filter(m => m.cat === u).map(m => ({ v: 'mix:' + m.id, nome: m.nome, mix: m })),
    ...base.filter(f => usoDe(f.v) === u).map(f => ({ v: f.v, nome: tr(f.n), musica: f.musica, c: f.c })),
  ]]).filter(([, l]) => l.length);
}
function folhaSons(modo, atual) {
  atual = somReal(atual || 'silencio');
  const chip = (v, nome) => `<button class="chip" data-a="escolherSom" data-m="${modo}" data-v="${esc(v)}" aria-pressed="${v === atual}">${esc(nome)}</button>`;
  S.folhaSons = { modo, atual };
  abrirFolha(`<p class="pergunta">${esc(t('choose_sound'))}</p>
    ${temMidia() ? linha8D() : ''}
    <div class="grupo">${chip('silencio', tr(SONS[0][1]))}</div>
    ${fundosPorUso().map(([u, l]) => `<div class="secao"><h2>${esc(tr(USO_TITULO[u]))}</h2><p class="pequeno">${esc(tr(USO_DET[u]))}</p>
      <div class="grupo">${l.map(x => chip(x.v, x.nome)).join('')}</div></div>`).join('')}
    <button class="btn discreto" data-a="fecharFolha">${esc(t('back_word'))}</button>`);
}

/* ----- as camadas de uma parte: até 5 sons, cada um no seu volume, valendo só ali ----- */
const nomeSecao = m => Medita.daChave(m) ? tr(Medita.daChave(m).nome) : m === 'treino' ? t('workout') : m === 'estudo' ? t('study') : m === 'respirar' ? t('breathe') : m === 'pico' ? t('pico_sound') : nomeModo(m);
/* onde a camada fica em relação às outras, como o recomendado pede */
function motivoNivel(plano, c, i) {
  if (c.v.startsWith('midia/musicas/')) return t('layer_main_music');
  const temM = plano.camadas.some(x => x.v.startsWith('midia/musicas/'));
  const onde = temM ? t('assist_below_music', { n: dbTxt(c.db) }) : i === 0 ? t('assist_main_sound') : t('assist_below_main', { n: dbTxt(c.db) });
  return onde;
}
function camadasSecao(m) {
  const l = Secao.camadas(m);
  const rec = Secao.recomendado(m);
  const linha = c => {
    const s = sobreDe(c.v);
    const i = rec ? rec.camadas.findIndex(x => x.v === c.v) : -1, r = i >= 0 ? rec.camadas[i] : null;
    const pct = r ? Math.round(r.vol * 100) : null, agora = Math.round(c.vol * 100);
    return `<div class="camada">
      <div class="camada-topo">${iconeFundo(c.v)}<span class="txt"><span class="t">${esc(nomeSom(c.v))}</span>${s.serve ? `<span class="d">${esc(tr(s.serve))}</span>` : ''}</span>
        <button class="icone" data-a="sobreSom" data-v="${esc(c.v)}" aria-label="${esc(t('why_works_x', { s: nomeSom(c.v) }))}">${icone('info')}</button>
        <button class="icone" data-a="camTirar" data-m="${m}" data-v="${esc(c.v)}" aria-label="${esc(t('remove_x', { s: nomeSom(c.v) }))}">✕</button></div>
      <input type="range" min="5" max="100" step="5" value="${agora}" data-in="camVol" data-m="${m}" data-v="${esc(c.v)}" aria-label="${esc(t('volume_of', { s: nomeSom(c.v) }))}">
      ${pct != null ? `<p class="pequeno recomendado${Math.abs(pct - agora) <= 5 ? ' igual' : ''}" data-rec="${pct}">${esc(t('layer_rec', { n: pct }))} · ${esc(motivoNivel(rec, r, i))}</p>` : ''}
    </div>`;
  };
  const ouvindo = Secao.ouvindo(m);
  const obj = OBJ_SECAO[m];
  return `<div class="camadas" id="camadas-${m}">
    <p class="pequeno">${esc(t('layers_det', { n: MAX_CAMADAS }))}</p>
    ${l.length ? l.map(linha).join('') : `<div class="camada vazia">${icone('silencio')}<span class="txt"><span class="t">${esc(tr(SONS[0][1]))}</span><span class="d">${esc(t('layers_empty'))}</span></span></div>`}
    <div class="camadas-acoes">
      ${l.length < MAX_CAMADAS ? `<button class="btn" data-a="camAdd" data-m="${m}">${icone('mais')} ${esc(t('layers_add'))}</button>` : ''}
      ${l.length && Secao.podeOuvir() ? `<button class="btn" data-a="camOuvir" data-m="${m}" aria-pressed="${ouvindo}">${esc(ouvindo ? t('layers_stop') : t('layers_listen'))}</button>` : ''}
      ${l.length ? `<button class="btn" data-a="camRec" data-m="${m}">${esc(t('layers_use_rec'))}</button>` : ''}
    </div>
    ${l.length ? `<details class="por-que-nivel"><summary>${esc(t('layers_why_levels'))}</summary>
      <p class="pequeno">${esc(t('layers_why_levels_det', { o: tr(USO_NOME[obj]) }))}</p>
      ${notasCiencia(['nivel', obj === 'dormir' ? 'volume' : 'mascara', 'espaco', 'agudos'])}</details>` : ''}
  </div>`;
}
/* escolher um som para pôr como camada: por tipo, cada um dizendo para que serve; os indicados para esta parte primeiro */
function folhaCamada(m) {
  S.folhaCam = m;
  const k = USOS.indexOf(OBJ_SECAO[m]);
  const indicado = v => !!(PERFIL[v] && PERFIL[v][0][k] >= 0.45);
  const linha = f => {
    const s = sobreDe(f.v);
    return `<div class="linha-mix"><button class="linha-item escolha" data-a="camEscolher" data-m="${m}" data-v="${esc(f.v)}" aria-pressed="${Secao.tem(m, f.v)}">${iconeFundo(f.v)}<span class="txt"><span class="t">${esc(tr(f.n))}</span>${indicado(f.v) ? `<span class="indicado">${esc(t('good_here'))}</span>` : ''}${s.serve ? `<span class="d">${esc(tr(s.serve))}</span>` : ''}</span></button>
      <button class="icone editar" data-a="sobreSom" data-v="${esc(f.v)}" aria-label="${esc(t('why_works_x', { s: tr(f.n) }))}">${icone('info')}</button></div>`;
  };
  const grupos = [['music_nature', 'natureza'], ['music_noise', 'ruido'], ['mix_song', 'musica'], ['music_binaural', 'binaural'], ['music_nootropics', 'nootropico'], ['music_freqs', 'frequencia']];
  const de = c => FUNDOS.filter(f => (c === 'musica' ? !!f.musica : f.c === c) && disponivel(f.v)).sort((a, b) => indicado(b.v) - indicado(a.v));
  abrirFolha(`<p class="pergunta">${esc(t('layers_add_q', { s: nomeSecao(m) }))}</p>
    <p class="sub centro">${esc(t('layers_add_det', { n: MAX_CAMADAS }))}</p>
    ${grupos.map(([tit, c]) => { const l = de(c); return l.length ? `<div class="secao"><h2>${esc(t(tit))}</h2>${c === 'binaural' ? `<p class="pequeno">${esc(t('binaural_det'))}</p>` : c === 'musica' ? `<p class="pequeno">${esc(t('layers_one_song'))}</p>` : ''}<div class="lista-inicio">${l.map(linha).join('')}</div></div>` : ''; }).join('')}
    ${botao('camFechar', t('done_word'), 'forte')}`, 'camada:' + m);
}
/* para que serve e por que funciona: um som */
function folhaSobre(v) {
  const s = sobreDe(v), o = porQue(v);
  abrirFolha(`<p class="pergunta">${esc(nomeSom(v))}</p>
    ${o ? `<p class="sub centro">${esc(o)}</p>` : ''}
    ${s.serve ? `<div class="cartao"><p><b>${esc(t('what_for'))}</b></p><p>${esc(tr(s.serve))}</p></div>` : ''}
    ${s.porque ? `<div class="cartao"><p><b>${esc(t('why_works'))}</b></p><p>${esc(tr(s.porque))}</p></div>` : ''}
    ${s.notas.length ? `<div class="secao"><h2>${esc(t('what_research_says'))}</h2>${notasCiencia(s.notas)}</div>` : ''}
    ${botao(S.folhaCam ? 'camAddVoltar' : 'fecharFolha', t('back_word'), 'discreto')}`);
}
/* para que serve e por que funciona: uma respiração */
function folhaSobreResp(ex) {
  const s = SOBRE_RESP[ex];
  if (!s) return;
  abrirFolha(`<p class="pergunta">${esc(tr(RESP[ex].nome))}</p>
    <p class="sub centro">${esc(ex === 'livre' ? t('your_times') : tr(RESP[ex].det))}</p>
    <div class="cartao"><p><b>${esc(t('what_for'))}</b></p><p>${esc(tr(s.serve))}</p></div>
    <div class="cartao"><p><b>${esc(t('why_works'))}</b></p><p>${esc(tr(s.porque))}</p></div>
    <div class="secao"><h2>${esc(t('what_research_says'))}</h2>${notasCiencia(s.notas)}</div>
    ${RESP[ex].aviso ? `<p class="pequeno aviso">${esc(tr(RESP_AVISO))}</p>` : ''}
    ${botao('fecharFolha', t('back_word'), 'discreto')}`);
}

/* ----- respirar ----- */
function viewRespirar() {
  const p = prefs(), r = p.respirar;
  const det = ex => ex === 'livre' ? Resp.fasesDe('livre').map(([f, s]) => `${tr(RESP_ROTULO[f])} ${s}`).join(', ') : tr(RESP[ex].det);
  const item = ex => `<div class="linha-mix"><button class="linha-item${r.ex === ex ? ' marcado' : ''}" data-a="respComecar" data-v="${ex}"><span class="txt"><span class="t">${esc(tr(RESP[ex].nome))}</span><span class="d">${esc(det(ex))}</span>${SOBRE_RESP[ex] ? `<span class="d serve">${esc(tr(SOBRE_RESP[ex].serve))}</span>` : ''}</span><span class="ic-play" aria-hidden="true">▶</span></button>
    <button class="icone editar" data-a="sobreResp" data-v="${ex}" aria-label="${esc(t('why_works_x', { s: tr(RESP[ex].nome) }))}">${icone('info')}</button></div>`;
  const passo = campo => `<div class="item"><div class="txt">${esc(tr(RESP_ROTULO[campo]))}</div><div class="grupo passo">
      <button class="chip" data-a="respLivre" data-v="${campo}" data-d="-1" aria-label="${esc(t('less'))}">−</button>
      <span class="valor">${esc(t('sec_x', { n: r.livre[campo] }))}</span>
      <button class="chip" data-a="respLivre" data-v="${campo}" data-d="1" aria-label="${esc(t('more_btn'))}">+</button></div></div>`;
  return `<section class="tela">${topo(t('breathe'))}
    <p class="sub">${esc(t('breathe_intro'))}</p>
    <div class="lista-inicio">${Object.keys(RESP).map(item).join('')}</div>
    <div class="secao"><h2>${esc(t('your_times'))}</h2>${['in', 'hold', 'out', 'pausa'].map(passo).join('')}</div>
    <div class="secao"><h2>${esc(t('duration'))}</h2>${chips('respMin', String(r.min), [1, 3, 5, 10].map(n => [String(n), t('min_x', { n })]))}</div>
    <div class="secao"><h2>${esc(t('voice'))}</h2>${chips('ajVoz', String(p.voz.respirar !== false), [['true', t('voice_on')], ['false', t('text_only')]], 'data-m="respirar"')}
      ${p.voz.respirar !== false ? `<p class="pequeno">${esc(t('count_seconds_det'))}</p>${chips('respContar', String(r.contar !== false), [['true', t('count_seconds')], ['false', t('count_phases_only')]])}` : ''}</div>
    <div class="secao"><h2>${esc(t('vibration'))}</h2>${chips('respVib', String(r.vib !== false), [['true', t('on')], ['false', t('off')]])}</div>
    ${cartaoDia('respirar')}
    <div class="secao"><h2>${esc(t('background'))}</h2>${camadasSecao('respirar')}</div>
  </section>`;
}
function viewRespSessao(g) {
  const nome = g && g.titulo ? tr(g.titulo) : t('breathe');
  if (Sessao.fase === 'respFim' || !g) {
    return `<section class="sessao resp"><div class="topo"><span class="marca">${esc(nome)}</span></div>
      <div class="instr-caixa"><p class="pergunta">${esc(t('breathe_done'))}</p></div>
      <div class="escolhas">${botao('respDeNovo', t('again'), 'forte')}${botao('sSair', t('finish'))}</div></section>`;
  }
  const pausado = !!g.pausadoEm, fr = Guia.frase(g);
  return `<section class="sessao resp">
    <div class="topo">
      <button class="chip chip-som" data-a="sSom" aria-label="${esc(t('sound_aria', { s: nomeSom(g.som) }))}">${icone('musica')}${esc(nomeSom(g.som))}</button>
      <button class="chip" data-a="sVoz" aria-pressed="${g.voz}">${esc(g.voz ? t('voice_on') : t('text_only'))}</button></div>
    <p class="resp-nome">${esc(nome)}</p>
    <div class="resp-caixa"><div class="circulo-halo" aria-hidden="true"></div><div class="circulo" id="circulo"></div><div class="resp-texto"><span id="resp-rotulo"></span><span id="resp-seg"></span></div></div>
    <p id="instr" class="instr pequena${fr.calado ? ' calado' : ''}" aria-live="polite">${esc(fr.texto)}</p>
    <p class="estado" id="estado">${pausado ? esc(t('paused')) : ''}</p>
    <div class="barra">${pausado ? botao('sContinuar', t('resume')) : botao('sPausar', t('pause'))}${botao('sSair', t('leave'))}</div>
  </section>`;
}

/* ----- músicas e sono ----- */
/* uma linha da lista: ícone, nome e para quê; um mix tem o lápis para editar */
function linhaFundo(x) {
  const ic = x.mix ? icone('mix') : x.musica ? icone('musica') : x.c === 'binaural' ? icone('binaural') : x.c === 'nootropico' ? icone('nootropico') : x.c === 'frequencia' ? icone('onda') : x.c === 'ruido' ? icone('ruido') : icone('natureza');
  const det = x.mix ? `${t('my_mix')}: ${Mix.descricao(x.mix)}` : porQue(x.v);
  const tocar = `<button class="linha-item" data-a="musTocar" data-v="${esc(x.musica || x.v)}">${ic}<span class="txt"><span class="t">${esc(x.nome)}</span><span class="d">${esc(det)}</span></span></button>`;
  const porque = x.mix && x.mix.porque ? `<button class="icone editar" data-a="assistVer" data-id="${esc(x.mix.id)}" aria-label="${esc(t('assist_why_btn'))}: ${esc(x.nome)}">${icone('assistente')}</button>` : '';
  return x.mix ? `<div class="linha-mix">${tocar}${porque}<button class="icone editar" data-a="mixEditar" data-id="${esc(x.mix.id)}" aria-label="${esc(t('edit_x', { s: x.nome }))}">${icone('lapis')}</button></div>` : tocar;
}
function viewMusica() {
  const m = prefs().musica, uso = S.musUso || m.uso || 'relaxar';
  const lista = (fundosPorUso().find(([u]) => u === uso) || [uso, []])[1];
  const grupos = [
    ['music_songs', lista.filter(x => x.musica)],
    ['music_nature', lista.filter(x => x.c === 'natureza')],
    ['music_tones', lista.filter(x => x.c === 'ruido' || x.c === 'binaural')],
    ['music_nootropics', lista.filter(x => x.c === 'nootropico'), 'nootropic_det'],
    ['music_freqs', lista.filter(x => x.c === 'frequencia'), 'freq_det'],
    ['my_mixes', lista.filter(x => x.mix)],
  ].filter(([, l]) => l.length);
  const tile = u => `<button class="uso-tile uso-${u}" data-a="musUso" data-v="${u}" aria-pressed="${uso === u}">${icone('uso_' + u)}<span class="t">${esc(tr(USO_NOME[u]))}</span></button>`;
  const ad = Antes.de('mus-dormir');
  const antesDormir = ad.tipo === 'resp' ? tr(RESP[ad.resp].nome) : ad.tipo === 'med' ? tr(Medita.de(ad.med).nome) : '';
  return `<section class="tela">${topo(t('music'))}
    <button class="btn dormir-agora" data-a="musDormir"><span>${esc(t('sleep_now'))}</span><small>${esc(antesDormir ? t('sleep_det_first', { x: antesDormir }) : t('sleep_det'))}</small></button>
    ${temMidia() ? `<button class="linha-item assist-cta" data-a="assistAbrir">${icone('assistente')}<span class="txt"><span class="t">${esc(t('assist_cta'))}</span><span class="d">${esc(t('assist_cta_det'))}</span></span><span aria-hidden="true">›</span></button>` : ''}
    <p class="pergunta-uso">${esc(t('music_what_for'))}</p>
    <div class="usos">${USOS.map(tile).join('')}</div>
    <p class="sub centro uso-det">${esc(tr(USO_DET[uso]))}</p>
    ${secaoAntes('mus-' + uso, uso === 'dormir' ? t('sw_det_sleep') : t('sw_det_music'))}
    ${cartaoDia('musica:' + uso)}
    ${grupos.map(([k, l, d]) => `<div class="secao"><h2>${esc(t(k))}</h2>${d ? `<p class="pequeno">${esc(t(d))}</p>` : ''}<div class="lista-inicio">${l.map(linhaFundo).join('')}</div></div>`).join('')}
    ${temMidia() ? `<button class="linha-item criar-mix" data-a="mixNovo">${icone('mix')}<span class="txt"><span class="t">${esc(t('mix_create'))}</span><span class="d">${esc(t('mix_create_det'))}</span></span></button>` : ''}
    <div class="secao ajustes-musica"><h2>${esc(t('music_settings'))}</h2>
      <div class="item"><div class="txt">${esc(t('plays_for'))}</div></div>
      ${chips('musTimer', String(m.timer), [['15', t('min_x', { n: 15 })], ['30', t('min_x', { n: 30 })], ['45', t('min_x', { n: 45 })], ['60', t('min_x', { n: 60 })], ['0', t('no_end')]])}
      <div class="item"><div class="txt">${esc(t('sleep_voice'))}</div>${chips('musVoz', String(m.vozDormir !== false), [['true', t('on')], ['false', t('off')]])}</div>
      ${temMidia() ? linha8D() : ''}${linhaJunto()}
    </div>
  </section>`;
}

/* ----- criar meu mix ----- */
function viewMix() {
  const e = Mix.edit;
  if (!e) { S.tela = 'musica'; return viewMusica(); }
  const chipMix = (v, nome) => `<button class="chip" data-a="mixCamada" data-v="${esc(v)}" aria-pressed="${Mix.tem(v)}">${esc(nome)}</button>`;
  const de = c => FUNDOS.filter(f => f.c === c && (temMidia() || !f.v.startsWith('midia/')));
  const natureza = de('natureza'), ruidos = de('ruido');
  const musicas = FUNDOS.filter(f => f.musica);
  const vol = c => `<div class="item mix-vol"><div class="txt">${esc(nomeSom(c.v))}</div>
      <input type="range" min="5" max="100" step="5" value="${Math.round(c.vol * 100)}" data-in="mixVol" data-v="${esc(c.v)}" aria-label="${esc(t('volume_of', { s: nomeSom(c.v) }))}">
      <button class="icone" data-a="mixCamada" data-v="${esc(c.v)}" aria-label="${esc(t('remove_x', { s: nomeSom(c.v) }))}">✕</button></div>`;
  const aviso = !temMidia() ? t('mix_only_app') : Sessao.ativa ? t('mix_no_preview') : '';
  return `<section class="tela">${topo(e.id ? t('mix_edit') : t('mix_create'))}
    <p class="sub">${esc(t('mix_intro'))}</p>
    ${aviso ? `<p class="pequeno aviso">${esc(aviso)}</p>` : ''}
    <div class="secao"><h2>${esc(t('mix_song'))}</h2><p class="pequeno">${esc(t('mix_song_det'))}</p>
      <div class="grupo">${musicas.map(f => chipMix(f.v, tr(f.n))).join('')}</div></div>
    <div class="secao"><h2>${esc(t('mix_nature'))}</h2><div class="grupo">${natureza.map(f => chipMix(f.v, tr(f.n))).join('')}</div></div>
    <div class="secao"><h2>${esc(t('music_noise'))}</h2><div class="grupo">${ruidos.map(f => chipMix(f.v, tr(f.n))).join('')}</div></div>
    <div class="secao por-uso"><h2>${esc(t('music_binaural'))}</h2><p class="pequeno">${esc(t('binaural_det'))}</p>${porUso(daCategoria('binaural'), chipMix)}</div>
    ${temMidia() ? `<div class="secao por-uso"><h2>${esc(t('music_nootropics'))}</h2><p class="pequeno">${esc(t('nootropic_det'))}</p>${porUso(daCategoria('nootropico'), chipMix)}</div>
    <div class="secao freqs por-uso"><h2>${esc(t('music_freqs'))}</h2><p class="pequeno">${esc(t('freq_det'))}</p>${freqPorUso(chipMix)}</div>` : ''}
    <div class="secao"><h2>${esc(t('mix_volumes'))}</h2>${e.camadas.length ? e.camadas.map(vol).join('') : `<p class="pequeno">${esc(t('mix_empty'))}</p>`}</div>
    ${temMidia() ? `<div class="secao">${linha8D()}</div>` : ''}
    <div class="cartao mix-uso" id="mix-uso">${mixUsoHtml()}</div>
    <label>${esc(t('mix_name'))}<input type="text" id="mix-nome" data-in="mixNome" maxlength="40" value="${esc(e.nome || '')}" placeholder="${esc(Mix.nomeSugerido())}"></label>
    <div class="pilha">${e.camadas.length ? botao('mixSalvar', t('save'), 'forte') : ''}${e.id ? botao('mixApagar', t('mix_delete'), 'discreto') : ''}</div>
  </section>`;
}
/* para que o mix serve, decidido pelo app (e a escolha manual, se quiser) */
function mixUsoHtml() {
  const e = Mix.edit;
  if (!e || !e.camadas.length) return `<p class="pequeno">${esc(t('mix_use_empty'))}</p>`;
  const c = Mix.classificar(e.camadas);
  const uso = e.uso && e.uso !== 'auto' ? e.uso : c.uso;
  const porque = e.uso && e.uso !== 'auto' ? esc(t('mix_use_manual')) : esc(t('mix_because', { r: c.razoes.join(t('and_word')) }));
  return `<p>${esc(t('mix_for'))} <b>${esc(tr(USO_NOME[uso]))}</b>. ${porque}</p>
    <p class="pequeno">${esc(t('mix_change_use'))}</p>
    ${chips('mixUso', e.uso || 'auto', [['auto', t('mix_auto')], ...USOS.map(u => [u, tr(USO_NOME[u])])])}`;
}
function atualizarMixUso() { const el = $('#mix-uso'); if (el) el.innerHTML = mixUsoHtml(); }
function viewMusSessao(g) {
  const dormir = !!(Sessao.r && Sessao.r.extra.dormir), tipo = Sessao.r && Sessao.r.extra.tipo;
  if (Sessao.fase === 'quieto' || !g) {
    return `<section class="sessao"><div class="instr-caixa"><p class="instr calado">…</p></div>
      <div class="barra">${botao('sSair', t('end'), 'discreto')}</div></section>`;
  }
  if (Guia.naPreparacao(g)) return viewAntes(g);
  const pausado = !!g.pausadoEm, fr = Guia.frase(g), varias = !!(g.sons && g.sons.length > 1);
  const timer = Sessao.r.extra.min;
  return `<section class="sessao musica${dormir ? ' noturna' : ''}">
    <div class="topo"><span class="marca">${esc(dormir ? t('sleep_now') : tipo === 'treino' ? t('workout') : tipo === 'estudo' ? t('study') : t('music'))}</span><div class="grupo" style="justify-content:flex-end">${temMidia() ? `<button class="chip" data-a="tog8D" aria-pressed="${!!prefs().oitoD}">8D</button>` : ''}${dormir ? `<button class="chip" data-a="sVoz" aria-pressed="${g.voz}">${esc(g.voz ? t('voice_on') : t('text_only'))}</button>` : ''}</div></div>
    <div class="musica-agora">
      <div class="disco${pausado ? ' parado' : ''}" aria-hidden="true"><span></span></div>
      <p class="pequeno">${esc(t('now_playing'))}</p>
      <p class="titulo-faixa" id="mus-nome">${esc(Mus.nomeAtual(g))}</p>
      ${!dormir && timer ? `<p class="sub" id="mus-resta">${esc(t('ends_in', { n: Mus.restaMin(g) }))}</p>` : ''}
      ${tipo === 'estudo' ? `<p class="fase" id="mus-fase">${esc(faseEstudo(g))}</p>` : ''}
    </div>
    ${tipo === 'treino' ? `<div class="descanso" id="descanso">${descansoHtml()}</div>` : ''}
    <p id="instr" class="instr pequena${fr.calado ? ' calado' : ''}" aria-live="polite">${esc(fr.texto)}</p>
    ${Nat.on ? `<div class="vol-fn"><span class="pequeno">${esc(t('fn_volume'))}</span><input type="range" min="5" max="100" step="5" value="${Math.round(volMusica() * 100)}" data-in="musVol" aria-label="${esc(t('fn_volume'))}"></div>` : ''}
    ${temMidia() ? blocoExtra(g) : ''}
    <p class="estado" id="estado">${pausado ? esc(t('paused')) : ''}</p>
    <div class="barra">${pausado ? botao('sContinuar', t('resume')) : botao('sPausar', t('pause'))}${varias ? botao('musProxima', t('next_track')) : ''}${botao('sSair', t('stop'))}</div>
  </section>`;
}
/* "sons por baixo": até 4 camadas (natureza, ruído, binaural, nootrópico, frequência) tocando junto com
   a música, cada uma no volume que quiser */
const iconeFundo = v => icone(v.startsWith('midia/musicas/') ? 'musica' : v.startsWith('midia/binaural/') ? 'binaural' : v.startsWith('midia/nootropicos/') ? 'nootropico' : v.startsWith('midia/frequencias/') ? 'onda' : v.startsWith('midia/ruidos/') ? 'ruido' : 'natureza');
/* binaurais, nootrópicos e frequências dizem para que servem também no tocador (o nome não diz tudo).
   Ali vai só a primeira frase dos binaurais e nootrópicos; a lista de músicas mostra tudo, com a pesquisa. */
const dizPraQue = v => /^midia\/(binaural|nootropicos|frequencias)\//.test(v);
const praQueCurto = v => (v.startsWith('midia/frequencias/') ? porQue(v) : porQue(v).replace(/\.\s[\s\S]*$/, '.'));
function blocoExtra(g) {
  const l = extrasDe(g);
  const linha = x => `<div class="extra-camada">
      <div class="extra-nome">${iconeFundo(x.v)}<span class="txt"><span class="t">${esc(nomeSom(x.v))}</span>${dizPraQue(x.v) ? `<span class="d">${esc(praQueCurto(x.v))}</span>` : ''}</span>
        <button class="icone" data-a="extraTirar" data-v="${esc(x.v)}" aria-label="${esc(t('remove_x', { s: nomeSom(x.v) }))}">✕</button></div>
      <input type="range" min="5" max="100" step="5" value="${Math.round(x.vol * 100)}" data-in="extraVol" data-v="${esc(x.v)}" aria-label="${esc(t('volume_of', { s: nomeSom(x.v) }))}">
    </div>`;
  const pode = l.length < MAX_FUNDOS;
  return `<div class="extra">
    ${l.length ? `<p class="extra-titulo">${esc(t('bg_under_n'))}</p>${l.map(linha).join('')}` : ''}
    ${pode ? `<button class="extra-escolha" data-a="extraEscolher">${icone('mais')}<span class="txt"><span class="t">${esc(l.length ? t('bg_add_more') : t('bg_add'))}</span>${l.length ? '' : `<span class="d">${esc(t('bg_add_det'))}</span>`}</span><span aria-hidden="true">›</span></button>` : `<p class="pequeno centro">${esc(t('bg_max'))}</p>`}
    ${l.some(x => x.v.startsWith('midia/binaural/')) ? `<p class="pequeno centro">${esc(t('binaural_phones'))}</p>` : ''}
  </div>`;
}
/* sons separados pelo que cada um costuma fazer: "Para relaxar", "Para focar"... ([valor, nomes]) */
function porUso(lista, chip) {
  return USOS.map(u => [u, lista.filter(([v]) => usoDe(v) === u)]).filter(([, l]) => l.length)
    .map(([u, l]) => `<p class="rotulo-uso">${esc(tr(USO_TITULO[u]))}</p><div class="grupo">${l.map(([v, n]) => chip(v, tr(n))).join('')}</div>`).join('');
}
const daCategoria = c => FUNDOS.filter(f => f.c === c).map(f => [f.v, f.n]);
/* as 12 frequências (do grave ao agudo em cada uso) */
const freqPorUso = chip => porUso(FREQUENCIAS, chip);
function folhaExtra() {
  const l = extrasDe(Guia.g);
  const tem = v => l.some(x => x.v === v);
  const chip = (v, nome) => `<button class="chip" data-a="extraSom" data-v="${esc(v)}" aria-pressed="${tem(v)}">${esc(nome)}</button>`;
  const de = c => FUNDOS.filter(f => f.c === c && f.v.startsWith('midia/'));
  abrirFolha(`<p class="pergunta">${esc(t('bg_choose'))}</p><p class="sub centro">${esc(t('bg_choose_det'))}</p>
    <div class="grupo">${l.length ? chip('silencio', t('bg_clear')) : `<button class="chip" disabled>${esc(t('bg_clear'))}</button>`}</div>
    <div class="secao"><h2>${esc(t('mix_nature'))}</h2><div class="grupo">${de('natureza').map(f => chip(f.v, tr(f.n))).join('')}</div></div>
    <div class="secao"><h2>${esc(t('music_noise'))}</h2><div class="grupo">${de('ruido').map(f => chip(f.v, tr(f.n))).join('')}</div></div>
    <div class="secao por-uso"><h2>${esc(t('music_binaural'))}</h2><p class="pequeno">${esc(t('binaural_det'))}</p>${porUso(daCategoria('binaural'), chip)}</div>
    <div class="secao por-uso"><h2>${esc(t('music_nootropics'))}</h2><p class="pequeno">${esc(t('nootropic_det'))}</p>${porUso(daCategoria('nootropico'), chip)}</div>
    <div class="secao freqs por-uso"><h2>${esc(t('music_freqs'))}</h2><p class="pequeno">${esc(t('freq_det'))} ${esc(t('freq_under'))}</p>${freqPorUso(chip)}</div>
    ${botao('fecharFolha', t('done_word'), 'forte')}`, 'extra');
}
function atualizarMusica() {
  const g = Guia.g;
  if (!g || Sessao.modo !== 'musica') return;
  const n = $('#mus-nome'), r = $('#mus-resta'), f = $('#mus-fase'), d = $('#descanso');
  if (n) { const v = Mus.nomeAtual(g); if (n.textContent !== v) n.textContent = v; }
  if (r) { const v = t('ends_in', { n: Mus.restaMin(g) }); if (r.textContent !== v) r.textContent = v; }
  if (f) { const v = faseEstudo(g); if (f.textContent !== v) f.textContent = v; }
  if (d && (Treino.descansoAte || d.dataset.ativo === '1')) { const h = descansoHtml(); if (d.innerHTML !== h) d.innerHTML = h; }
}
/* estudo: em que bloco está e quanto falta nele */
function faseEstudo(g) {
  if (!g || !g.fases) return '';
  const i = Math.min(Guia.indice(g), g.fases.length - 1), f = g.fases[i];
  let fim = 0;
  for (let k = 0; k <= i; k++) fim += g.dur[k];
  const m = Math.max(1, Math.ceil((fim - Guia.decorrido(g)) / 60000));
  if (f === 'fim') return '';
  const n = g.fases.filter(x => x === 'foco').length, j = g.fases.slice(0, i + 1).filter(x => x === 'foco').length;
  return `${f === 'foco' ? t('phase_focus', { i: j, n }) : t('phase_break')} · ${t('phase_left', { m })}`;
}
/* treino: o cronômetro de descanso entre as séries */
function descansoHtml() {
  const resta = Treino.descansoAte ? Math.max(0, Math.ceil((Treino.descansoAte - agora()) / 1000)) : 0;
  if (resta > 0) {
    const mmss = `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`;
    return `<p class="descanso-conta" data-ativo="1">${esc(t('rest_left', { s: mmss }))}</p>${botao('treinoDescansoCancelar', t('rest_cancel'), 'discreto')}`;
  }
  if (Treino.descansoAte) Treino.descansoAte = 0;
  return botao('treinoDescanso', t('rest_btn', { s: `${prefs().treino.descanso} s` }), 'forte');
}

/* ----- o assistente de mix ----- */
function folhaAssistente(texto) {
  if (!temMidia()) { aviso(t('assist_only_app')); return; }
  const ex = ['assist_ex1', 'assist_ex2', 'assist_ex3', 'assist_ex4'].map(k => `<button class="chip" data-a="assistEx" data-v="${esc(t(k))}">${esc(t(k))}</button>`).join('');
  const ia = IA.ligada() ? t('assist_ai_on', { p: IA.nome() }) : t('assist_ai_off');
  abrirFolha(`<p class="pergunta">${esc(t('assist_title'))}</p><p class="sub centro">${esc(t('assist_intro'))}</p>
    <textarea id="assist-txt" class="assist-txt" rows="3" maxlength="400" placeholder="${esc(t('assist_placeholder'))}">${esc(texto || '')}</textarea>
    <div class="grupo">${ex}</div>
    <label class="assist-fone"><input type="checkbox" id="assist-fone"${Assist.foneVisto ? ' checked' : ''}> ${esc(t('assist_phones'))}</label>
    ${botao('assistCriar', t('assist_make'), 'forte', 'id="assist-criar"')}
    <p class="pequeno centro">${esc(ia)}</p>
    ${botao('fecharFolha', t('back_word'), 'discreto')}`);
}
function viewAssistente() {
  const m = Mix.de(S.assistId || '');
  if (!m || !m.porque) { S.tela = 'musica'; return viewMusica(); }
  const p = m.porque;
  const notas = (p.notas || []).filter(k => CIENCIA[k]).map(k => {
    const [nivel, txt, fonte] = CIENCIA[k];
    return `<div class="nota-ciencia"><span class="nivel nivel-${nivel}">${esc(tr(NIVEL[nivel]))}</span><p>${esc(tr(txt))}</p>${fonte && FONTES[fonte] ? `<p class="fonte"><a href="#" data-a="link" data-v="${FONTES[fonte].url}">${esc(tr(FONTES[fonte].nome))}</a></p>` : ''}</div>`;
  }).join('');
  const camadas = m.camadas.map((c, i) => `<div class="assist-camada">${iconeFundo(c.v)}<p>${esc((p.linhas || [])[i] || nomeSom(c.v))}</p></div>`).join('');
  const origem = p.origem && p.origem !== 'celular' ? t('assist_by_ai', { p: p.origem === 'claude' ? 'Claude' : 'Gemini' }) : t('assist_by_phone');
  return `<section class="tela">${topo(t('assist_title'))}
    <div class="cartao assist-topo"><p class="assist-nome">${esc(m.nome)}</p>
      <p><b>${esc(t('mix_for'))}</b> ${esc(tr(USO_NOME[m.cat] || USO_NOME.relaxar))}</p>
      <p>${esc(p.resumo || '')}</p>
      ${p.pedido ? `<p class="pequeno">${esc(t('assist_asked', { s: p.pedido }))}</p>` : ''}
      ${(p.avisos || []).map(a => `<p class="pequeno aviso-assist">${esc(a)}</p>`).join('')}
      ${p.ajustado ? `<p class="pequeno aviso-assist">${esc(t('assist_adjusted'))}</p>` : ''}
    </div>
    ${botao('assistTocar', t('assist_play'), 'forte', `data-id="${esc(m.id)}"`)}
    <div class="secao"><h2>${esc(t('assist_layers'))}</h2>${camadas}</div>
    <div class="secao"><h2>${esc(t('assist_science'))}</h2>${notas}</div>
    <p class="pequeno">${esc(tr(AVISO_MIX))}</p>
    <p class="pequeno">${esc(origem)} ${esc(t('assist_saved'))}</p>
    <div class="linha">${botao('mixEditar', t('assist_adjust'), '', `data-id="${esc(m.id)}"`)}${botao('assistAbrir', t('assist_again'), 'discreto')}</div>
  </section>`;
}

/* ----- Treino e Estudo: o som de cada um, em grupos que dizem para que servem ----- */
function listaSecao(grupos, acao, atual) {
  const marcado = typeof atual === 'function' ? atual : v => v === atual;
  return grupos.map(([k, ids]) => {
    const l = ids.filter(v => v === 'silencio' || disponivel(v));
    if (!l.length) return '';
    return `<p class="rotulo-uso">${esc(t(k))}</p><div class="lista-inicio">${l.map(v => {
      const det = v === 'silencio' ? t('estudo_silencio_det') : praQueCurto(v) || porQue(v);
      return `<button class="linha-item escolha" data-a="${acao}" data-v="${esc(v)}" aria-pressed="${marcado(v)}">${v === 'silencio' ? icone('silencio') : iconeFundo(v)}<span class="txt"><span class="t">${esc(nomeSom(v))}</span>${det ? `<span class="d">${esc(det)}</span>` : ''}</span></button>`;
    }).join('')}</div>`;
  }).join('');
}
function notasCiencia(keys) {
  return keys.filter(k => CIENCIA[k]).map(k => {
    const [nivel, txt, fonte] = CIENCIA[k];
    return `<div class="nota-ciencia"><span class="nivel nivel-${nivel}">${esc(tr(NIVEL[nivel]))}</span><p>${esc(tr(txt))}</p>${fonte && FONTES[fonte] ? `<p class="fonte"><a href="#" data-a="link" data-v="${FONTES[fonte].url}">${esc(tr(FONTES[fonte].nome))}</a></p>` : ''}</div>`;
  }).join('');
}
function viewTreino() {
  const p = prefs().treino;
  const temAnimada = TREINO_SONS[0][1].some(v => v.startsWith('midia/musicas/T') && disponivel(v));
  return `<section class="tela">${topo(t('workout'))}
    <p class="sub">${esc(t('workout_intro'))}</p>
    <div class="secao"><h2>${esc(t('duration'))}</h2>${chips('treinoMin', String(p.min), [30, 45, 60, 90].map(n => [String(n), t('min_x', { n })]))}</div>
    <div class="secao"><h2>${esc(t('rest_between'))}</h2>${chips('treinoDesc', String(p.descanso), [60, 90, 120, 180].map(n => [String(n), `${n} s`]))}</div>
    <div class="secao por-uso"><h2>${esc(t('sound'))}</h2><p class="pequeno">${esc(t('layers_quick'))}</p>${temAnimada ? '' : `<p class="pequeno">${esc(t('workout_no_music'))}</p>`}${listaSecao(TREINO_SONS, 'treinoSom', v => Secao.tem('treino', v))}</div>
    ${cartaoDia('treino')}
    <div class="secao"><h2>${esc(t('layers_title'))}</h2>${camadasSecao('treino')}</div>
    ${secaoAntes('treino', t('sw_det_workout'))}
    ${botao('treinoComecar', t('workout_start'), 'forte')}
    ${temMidia() ? botao('assistAbrir', t('workout_assist'), 'discreto', `data-v="${esc(t('workout_ask'))}"`) : ''}
    <div class="secao"><h2>${esc(t('assist_science'))}</h2>${notasCiencia(['musicaTreino', 'focoExterno', 'musicaPesada'])}</div>
  </section>`;
}
function viewEstudo() {
  const p = prefs().estudo;
  return `<section class="tela">${topo(t('study'))}
    <p class="sub">${esc(t('study_intro'))}</p>
    <div class="secao"><h2>${esc(t('focus_block'))}</h2>${chips('estudoFoco', String(p.foco), [25, 50].map(n => [String(n), t('min_x', { n })]))}</div>
    <div class="secao"><h2>${esc(t('break_block'))}</h2>${chips('estudoPausa', String(p.pausa), [5, 10].map(n => [String(n), t('min_x', { n })]))}</div>
    <div class="secao"><h2>${esc(t('rounds'))}</h2>${chips('estudoRodadas', String(p.rodadas), [1, 2, 3, 4].map(n => [String(n), String(n)]))}</div>
    <div class="secao por-uso"><h2>${esc(t('sound'))}</h2><p class="pequeno">${esc(t('study_tip'))} ${esc(t('layers_quick'))}</p>${listaSecao(ESTUDO_SONS, 'estudoSom', v => v === 'silencio' ? !Secao.camadas('estudo').length : Secao.tem('estudo', v))}</div>
    ${cartaoDia('estudo')}
    <div class="secao"><h2>${esc(t('layers_title'))}</h2>${camadasSecao('estudo')}</div>
    ${secaoAntes('estudo', t('sw_det_study'))}
    ${botao('estudoComecar', t('study_start'), 'forte')}
    ${temMidia() ? botao('assistAbrir', t('study_assist'), 'discreto', `data-v="${esc(t('study_ask'))}"`) : ''}
    <div class="secao"><h2>${esc(t('assist_science'))}</h2>${notasCiencia(['mascara', 'musicaLeitura', 'ruidoFoco', 'pausas'])}</div>
  </section>`;
}

/* ícones de traço fino, na cor do texto de destaque */
const ICONES = {
  pratica: '<path d="M12 20.5v-8.2"/><path d="M12 12.3c0-3.9 2.7-6.6 6.8-6.8-0.1 4-2.8 6.7-6.8 6.8z"/><path d="M12 15c0-3-2.2-5.1-5.4-5.2 0 3.1 2.2 5.2 5.4 5.2z"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4"/><circle cx="12" cy="7.9" r="0.95" fill="currentColor" stroke="none"/>',
  respirar: '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7.6" opacity=".55"/>',
  uso_relaxar: '<path d="M5 19c0-8.2 5-13.2 14-14-0.8 9-5.8 14-14 14z"/><path d="M5 19l7.5-7.5"/>',
  uso_focar: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.8" fill="currentColor"/>',
  uso_acalmar: '<path d="M3 13c2.2-2 4.4-2 6.6 0s4.4 2 6.6 0 3.3-1.5 4.8-.6"/><path d="M5 17.5c1.8-1.3 3.6-1.3 5.4 0s3.6 1.3 5.4 0 2.6-1 3.2-.5" opacity=".6"/>',
  uso_dormir: '<path d="M19.2 14.6A7.6 7.6 0 1 1 9.4 4.8a6.1 6.1 0 0 0 9.8 9.8z"/>',
  binaural: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  ruido: '<path d="M3 12h2l1.5-4 2 8 2-10 2 12 2-9 2 6 1.5-3H21"/>',
  silencio: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  treino: '<path d="M6.5 7.5v9M4 9.5v5M17.5 7.5v9M20 9.5v5M6.5 12h11"/>',
  estudo: '<path d="M4 5.5c2.6-.9 5.3-.6 8 1.2 2.7-1.8 5.4-2.1 8-1.2v12.6c-2.6-.9-5.3-.6-8 1.2-2.7-1.8-5.4-2.1-8-1.2z"/><path d="M12 6.7v12.6"/>',
  assistente: '<path d="M12 3.5l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z"/><path d="M18.5 14.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  nootropico: '<path d="M9.2 17.5h5.6M10 20.5h4"/><path d="M12 3.5a6 6 0 0 0-3.7 10.7c.6.5.9 1.2.9 1.9v1.4h5.6v-1.4c0-.7.3-1.4.9-1.9A6 6 0 0 0 12 3.5z"/>',
  onda: '<path d="M2 12c1.7-4.7 3.3-7 5-7s3.3 2.3 5 7 3.3 7 5 7 3.3-2.3 5-7"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  natureza: '<path d="M3 15c2.2-2 4.4-2 6.6 0s4.4 2 6.6 0 3.3-1.5 4.8-.6"/><path d="M3 10c2.2-2 4.4-2 6.6 0s4.4 2 6.6 0 3.3-1.5 4.8-.6"/>',
  mix: '<path d="M6 4v16M12 4v16M18 4v16"/><circle cx="6" cy="14" r="2" fill="currentColor"/><circle cx="12" cy="8" r="2" fill="currentColor"/><circle cx="18" cy="12" r="2" fill="currentColor"/>',
  lapis: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14 7l3 3"/>',
  paz: '<path d="M5 19c0-8.2 5-13.2 14-14-0.8 9-5.8 14-14 14z"/><path d="M5 19l7.5-7.5"/>',
  meditar: '<path d="M12 17.8c-2.3-1.6-3.4-3.9-3.2-6.9 1.9 1 3 2.6 3.2 4.6.2-2 1.3-3.6 3.2-4.6.2 3-.9 5.3-3.2 6.9z"/><path d="M11.9 17.6c-2.6.4-5.4-.5-7.4-2.6 2-.7 4.2-.4 6 .9"/><path d="M12.1 17.6c2.6.4 5.4-.5 7.4-2.6-2-.7-4.2-.4-6 .9"/><path d="M6 20.2h12" opacity=".55"/>',
  musica: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.6" cy="17.6" r="2.4"/><circle cx="16.6" cy="15.6" r="2.4"/>',
  cochilo: '<circle cx="12" cy="13" r="7"/><path d="M12 9.6V13l2.4 1.8"/><path d="M4.6 6.2l2.3-1.8M19.4 6.2l-2.3-1.8"/>',
  noite: '<path d="M19.2 14.6A7.6 7.6 0 1 1 9.4 4.8a6.1 6.1 0 0 0 9.8 9.8z"/>',
  apoio: '<path d="M6.7 4.6h2.5l1.3 3.6-1.8 1.3a10.2 10.2 0 0 0 5.8 5.8l1.3-1.8 3.6 1.3v2.5a1.6 1.6 0 0 1-1.7 1.6A15.4 15.4 0 0 1 5.1 6.3a1.6 1.6 0 0 1 1.6-1.7z"/>',
};
const icone = nome => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome] || ''}</svg>`;

/* som 8D: liga e desliga para todos os sons e músicas */
/* tocar junto com outros apps (Spotify, YouTube…): só no app, onde o Android pausaria o outro */
function linhaJunto() {
  if (!Nat.on) return '';
  return `<div class="item junto-apps"><div class="txt"><b>${esc(t('with_apps'))}</b><div class="pequeno">${esc(t('with_apps_det'))}</div></div>${chips('togJunto', String(!!prefs().juntoApps), [['false', t('off')], ['true', t('on')]])}</div>`;
}
function linha8D() {
  return `<div class="item oito-d"><div class="txt"><b>${esc(t('eight_d'))}</b><div class="pequeno">${esc(t('eight_d_det'))}</div></div>${chips('tog8D', String(!!prefs().oitoD), [['false', t('off')], ['true', t('on')]])}</div>`;
}

/* o celular está em português (ou espanhol) e o app em inglês: sugere uma vez */
function idiomaSugerido() {
  if (LS.get('idiomaSugerido') || LANG !== 'en') return null;
  const l = String((navigator.languages && navigator.languages[0]) || navigator.language || '').slice(0, 2).toLowerCase();
  return l === 'pt' || l === 'es' ? l : null;
}

/* créditos dos sons (gravações reais livres) */
const LICENCAS = { 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/', CC0: 'https://creativecommons.org/publicdomain/zero/1.0/' };
function viewCreditos() {
  const linhas = (typeof CREDITOS !== 'undefined' ? CREDITOS : []).map(c => {
    const nome = nomeSom(c.id.startsWith('N') ? `midia/sons/${c.id}.ogg` : `midia/musicas/${c.id}.ogg`);
    /* CC BY asks for the author, a link to the recording and to the licence: the page opens in the browser.
       Links straight to an audio file stay plain text (tapping them would only download it). */
    const pagina = c.url && !/\.(flac|mp3|ogg|wav)$/i.test(c.url);
    const fonte = pagina ? `<a href="#" data-a="link" data-v="${esc(c.url)}">${esc(c.fonte)}</a>` : esc(c.fonte);
    const lic = LICENCAS[c.licenca] ? `<a href="#" data-a="link" data-v="${LICENCAS[c.licenca]}">${esc(c.licenca).replace(/ /g, '&nbsp;')}</a>` : esc(c.licenca);
    return `<div class="item"><div class="txt"><b>${esc(nome)}</b><div class="pequeno">${esc(c.titulo)}${c.autor ? ', ' + esc(c.autor) : ''}. ${fonte}, ${lic}.</div></div></div>`;
  }).join('');
  return `<section class="tela">${topo(t('credits'))}<p class="sub">${esc(t('credits_det'))}</p><div class="pilha">${linhas}</div></section>`;
}
