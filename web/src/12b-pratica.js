/* ---------- prática diária: as telas ---------- */

/* o que cada nota quer dizer, em palavras simples (com os números publicados) */
const SENTIDO_NOTA = {
  who5: r => (r.pct <= 28 ? ['Very low. In studies, scores this low often go with depression, which can be treated.', 'Muito baixo. Em estudos, notas tão baixas costumam andar junto com depressão, que tem tratamento.', 'Muy bajo. En estudios, puntuaciones tan bajas suelen ir junto con depresión, que tiene tratamiento.']
    : r.pct <= 50 ? ['Low. At 50 or below, the WHO-5 suggests checking your mood with a professional.', 'Baixo. Com 50 ou menos, o WHO-5 sugere avaliar o humor com um profissional.', 'Bajo. Con 50 o menos, el WHO-5 sugiere revisar el ánimo con un profesional.']
      : ['Within the usual range.', 'Dentro da faixa comum.', 'Dentro del rango habitual.']),
  gad7: r => ({
    minima: ['Minimal anxiety (0 to 4).', 'Ansiedade mínima (0 a 4).', 'Ansiedad mínima (0 a 4).'],
    leve: ['Mild anxiety (5 to 9).', 'Ansiedade leve (5 a 9).', 'Ansiedad leve (5 a 9).'],
    moderada: ['Moderate anxiety (10 to 14). From 10 up, doctors usually look further: in the original study, most people with generalized anxiety disorder scored 10 or more.', 'Ansiedade moderada (10 a 14). A partir de 10, os médicos costumam investigar mais: no estudo original, a maioria das pessoas com transtorno de ansiedade generalizada fez 10 ou mais.', 'Ansiedad moderada (10 a 14). Desde 10, los médicos suelen investigar más: en el estudio original, la mayoría de las personas con trastorno de ansiedad generalizada obtuvo 10 o más.'],
    grave: ['Severe anxiety (15 to 21). It is worth getting a professional evaluation.', 'Ansiedade grave (15 a 21). Vale fazer uma avaliação com um profissional.', 'Ansiedad grave (15 a 21). Vale la pena una evaluación profesional.'],
  })[r.faixa],
  pan: r => (!r.crise ? ['No anxiety attacks in the last 4 weeks.', 'Nenhuma crise de ansiedade nas últimas 4 semanas.', 'Ningún ataque de ansiedad en las últimas 4 semanas.']
    : r.padrao ? ['Your answers match the PHQ pattern for panic disorder: sudden attacks out of the blue, worry about the next one, and 4 or more body symptoms. Only a professional can confirm it, and panic is among the most treatable anxiety problems.', 'Suas respostas batem com o padrão do PHQ para transtorno de pânico: crises de repente, do nada, preocupação com a próxima e 4 ou mais sintomas no corpo. Só um profissional pode confirmar, e o pânico está entre os problemas de ansiedade que mais respondem a tratamento.', 'Tus respuestas coinciden con el patrón del PHQ para el trastorno de pánico: ataques repentinos, sin aviso, preocupación por el siguiente y 4 o más síntomas en el cuerpo. Solo un profesional puede confirmarlo, y el pánico está entre los problemas de ansiedad que mejor responden al tratamiento.']
      : ['You had anxiety attacks in the last 4 weeks.', 'Você teve crises de ansiedade nas últimas 4 semanas.', 'Tuviste ataques de ansiedad en las últimas 4 semanas.']),
  ptq: r => ({
    baixo: ['Below the average of people without an anxiety or mood disorder (28).', 'Abaixo da média de pessoas sem transtorno de ansiedade ou de humor (28).', 'Por debajo del promedio de personas sin trastorno de ansiedad o del ánimo (28).'],
    medio: ['Between the average of people without a disorder (28) and of people with anxiety (36) or depression (38).', 'Entre a média de pessoas sem transtorno (28) e a de pessoas com ansiedade (36) ou depressão (38).', 'Entre el promedio de personas sin trastorno (28) y el de personas con ansiedad (36) o depresión (38).'],
    alto: ['At or above the average of people with anxiety (36) or depression (38) in the original study.', 'Na média ou acima da média de pessoas com ansiedade (36) ou depressão (38) no estudo original.', 'En el promedio o por encima del de personas con ansiedad (36) o depresión (38) en el estudio original.'],
  })[r.faixa],
  scs: r => ({
    baixa: ['Low (1 to 2.4): in hard times you tend to be harsh with yourself.', 'Baixa (1 a 2,4): nos momentos difíceis você tende a ser duro/a consigo.', 'Baja (1 a 2,4): en los momentos difíciles tiendes a ser duro(a) contigo.'],
    media: ['Moderate (2.5 to 3.4).', 'Moderada (2,5 a 3,4).', 'Moderada (2,5 a 3,4).'],
    alta: ['High (3.5 to 5): in hard times you tend to treat yourself kindly.', 'Alta (3,5 a 5): nos momentos difíceis você tende a se tratar com gentileza.', 'Alta (3,5 a 5): en los momentos difíciles tiendes a tratarte con amabilidad.'],
  })[r.faixa],
};
const NOTA_TXT = {
  who5: r => t('pr_score_of', { n: r.pct, m: 100 }), gad7: r => t('pr_score_of', { n: r.total, m: 21 }), ptq: r => t('pr_score_of', { n: r.total, m: 60 }),
  scs: r => t('pr_score_of', { n: String(r.media).replace('.', LANG === 'en' ? '.' : ','), m: 5 }), pan: () => '',
};
const VALOR_NOTA = { who5: r => r.pct, gad7: r => r.total, ptq: r => r.total, scs: r => r.media };
/* por que cada área está no plano */
const AREA_PORQUE = {
  panico: ['You had anxiety attacks. Understanding panic and facing the body sensations are the parts of CBT most linked to improvement.', 'Você teve crises de ansiedade. Entender o pânico e encarar as sensações do corpo são as partes da TCC mais ligadas à melhora.', 'Tuviste ataques de ansiedad. Entender el pánico y enfrentar las sensaciones del cuerpo son las partes de la TCC más ligadas a la mejoría.'],
  ansiedade: ['Your worry score was {n} of 21. Worry time, applied relaxation and small experiments with uncertainty come from the treatments for generalized anxiety.', 'Sua nota de preocupação foi {n} de 21. A hora da preocupação, o relaxamento aplicado e pequenos experimentos com a incerteza vêm dos tratamentos para ansiedade generalizada.', 'Tu puntuación de preocupación fue {n} de 21. La hora de preocuparse, la relajación aplicada y pequeños experimentos con la incertidumbre vienen de los tratamientos para la ansiedad generalizada.'],
  pensamentos: ['Your repetitive-thinking score was {n} of 60. Attention training and watching thoughts pass come from metacognitive therapy; "from why to how" comes from rumination-focused CBT.', 'Sua nota de pensamento repetitivo foi {n} de 60. O treino da atenção e ver os pensamentos passarem vêm da terapia metacognitiva; "do por quê ao como" vem da TCC focada em ruminação.', 'Tu puntuación de pensamiento repetitivo fue {n} de 60. El entrenamiento atencional y ver pasar los pensamientos vienen de la terapia metacognitiva; "del por qué al cómo" viene de la TCC centrada en la rumiación.'],
  animo: ['Your well-being was {n} of 100. Small rewarding activities and moving your body are among the best-supported steps for low mood.', 'Seu bem-estar foi {n} de 100. Pequenas atividades que fazem bem e mexer o corpo estão entre os passos mais apoiados para o humor baixo.', 'Tu bienestar fue {n} de 100. Pequeñas actividades gratificantes y mover el cuerpo están entre los pasos con más apoyo para el ánimo bajo.'],
  espirito: ['Inner peace: a kind pause for self-criticism, plus forgiveness, meaning or silent prayer, depending on what you told us.', 'Paz interior: uma pausa gentil para a autocrítica, e perdão, sentido ou oração em silêncio, conforme o que você contou.', 'Paz interior: una pausa amable para la autocrítica, y perdón, sentido u oración en silencio, según lo que contaste.'],
};
const NUM_AREA = { ansiedade: r => r.gad7 && r.gad7.total, pensamentos: r => r.ptq && r.ptq.total, animo: r => r.who5 && r.who5.pct };

const nivelPratica = id => CIENCIA[PRATICAS[id].notas[0]][0];
const dataCurta = ts => new Date(ts).toLocaleDateString(LOCALE[LANG], { day: 'numeric', month: 'short' });
function linhaPratica(id, feitas) {
  const P = PRATICAS[id], ok = feitas && feitas.has(id);
  return `<button class="linha-item${ok ? ' marcado' : ''}" data-a="prVer" data-v="${id}">${icone(ICONE_AREA[P.area])}<span class="txt"><span class="t">${esc(tr(P.nome))}${ok ? ' ✓' : ''}</span>
    <span class="d">${esc(t('pr_minutes', { n: Pratica.minutos(id) }))} · ${esc(tr(NIVEL[nivelPratica(id)]))}${ok ? ' · ' + esc(t('pr_done_today')) : ''}</span></span></button>`;
}

/* ----- a tela principal ----- */
function viewPratica() {
  const t0 = Pratica.ultimo();
  if (!t0) {
    const rasc = Pratica.rascunho();
    return `<section class="tela">${topo(t('practice'))}
      <p class="sub">${esc(t('pr_intro'))}</p>
      ${rasc ? `<div class="cartao"><p>${esc(t('pr_stopped_at', { p: Pratica.parteAtual() + 1, n: PARTES_TESTE.length }))}</p>${botao('prContinuar', t('pr_continue'), 'forte')}${botao('prComecar', t('pr_start_over'), 'discreto')}</div>`
    : `<div class="cartao"><p><b>${esc(t('pr_test_title'))}</b></p><p>${esc(t('pr_test_det'))}</p><p class="pequeno">${esc(t('pr_not_diag'))}</p>
        ${botao('prComecar', t('pr_start'), 'forte')}${botao('prSobreTeste', t('pr_whats_in'), 'discreto')}</div>`}
    </section>`;
  }
  const res = Pratica.pontuar(t0.r), v = Pratica.voce();
  const hoje = Pratica.hoje(), feitas = Pratica.feitasHoje(), extra = Pratica.extraHoje();
  const alertas = Pratica.alertas(res);
  const areas = Pratica.areas(res, v);
  const todas = [...areas, ...Object.keys(AREAS_PRATICA).filter(a => !areas.includes(a))];
  const rasc = Pratica.rascunho();
  return `<section class="tela">${topo(t('practice'))}
    ${rasc ? `<div class="cartao suave"><p>${esc(t('pr_stopped_at', { p: Pratica.parteAtual() + 1, n: PARTES_TESTE.length }))}</p>${botao('prContinuar', t('pr_continue'), 'forte')}</div>`
    : Pratica.diasDesde(t0.em) >= 14 ? `<div class="cartao suave"><p>${esc(t('pr_retest_due'))}</p>${botao('prRefazer', t('pr_retest'), 'forte')}</div>` : ''}
    ${alertas.length ? cartaoAjuda(alertas) : ''}
    <div class="secao"><h2>${esc(t('pr_today'))}</h2><nav class="lista-inicio">${hoje.map(id => linhaPratica(id, feitas)).join('')}</nav>
      ${extra ? `<p class="pequeno">${esc(t('pr_also_good'))}</p><nav class="lista-inicio">${linhaPratica(extra, feitas)}</nav>` : ''}
      <p class="pequeno">${esc(t('pr_today_note'))}</p></div>
    ${botao('prPerfil', t('pr_profile'), 'esq')}
    <div class="secao"><h2>${esc(t('pr_all'))}</h2>
      ${todas.map(a => `<p class="pequeno pr-area">${esc(tr(AREAS_PRATICA[a]))}</p><nav class="lista-inicio">${Object.keys(PRATICAS).filter(id => PRATICAS[id].area === a).map(id => linhaPratica(id, feitas)).join('')}</nav>`).join('')}</div>
    <div class="secao"><h2>${esc(t('pr_time_day'))}</h2>${chips('prTempo', Number(v.tempo) || 10, [[5, '5 min'], [10, '10 min'], [20, '20 min']])}</div>
    <div class="secao"><h2>${esc(t('pr_faith'))}</h2>${chips('prFe', v.fe || 'nao', SOBRE_VOCE.fe.opcoes.map(([x, n]) => [x, tr(n)]))}</div>
    ${botao('prRefazer', t('pr_retest'), 'discreto')}${botao('prApagar', t('pr_delete'), 'discreto')}
  </section>`;
}
function cartaoAjuda(alertas) {
  const r = alertas.map(k => t(k)).join(t('pr_and'));
  return `<div class="cartao pr-ajuda"><p><b>${esc(t('pr_help_title'))}</b></p><p>${esc(t('pr_help_text', { r }))}</p>
    <p class="pequeno">${esc(t('pr_help_heavy'))}</p>${botao('apoio', t('support'), 'alerta')}</div>`;
}

/* ----- o teste: uma pergunta por tela ----- */
function viewPraticaTeste() {
  const a = Pratica.questaoAtual();
  if (!a) { S.tela = 'pratica'; return viewPratica(); }
  const { q, i, n, d } = a;
  const parte = PARTES_TESTE[q.parte];
  const val = Pratica.valor(d.r, q.chave);
  const pct = Math.round(i / n * 100);
  let corpo;
  if (q.tipo === 'multi') {
    const sel = Array.isArray(val) ? val : [];
    corpo = `<nav class="lista-inicio">${q.opcoes.map(([x, nome]) => `<button class="linha-item escolha" data-a="prMulti" data-v="${esc(x)}" aria-pressed="${sel.includes(x)}"><span class="txt"><span class="t">${esc(tr(nome))}</span></span></button>`).join('')}</nav>
      ${botao('prMultiOk', sel.length ? t('pr_next') : t('pr_none_apply'), 'forte')}`;
  } else {
    corpo = `<div class="escolhas">${q.opcoes.map(([x, nome]) => botao('prResp', tr(nome), String(val) === String(x) ? 'marcado' : '', `data-v="${esc(x)}"`)).join('')}</div>`;
  }
  return `<section class="tela teste">
    <div class="topo"><button class="icone" data-a="prTesteVoltar">${esc(t('back'))}</button><span class="marca">${esc(t('pr_part', { p: q.parte + 1, n: PARTES_TESTE.length }))}</span><button class="icone" data-a="prTesteSair">${esc(t('pr_test_close'))}</button></div>
    <div class="progresso" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
    <p class="pr-parte">${esc(tr(parte.titulo))}</p>
    <p class="sub">${esc(tr(q.pergunta))}</p>
    ${q.item ? `<p class="pr-item">${esc(tr(q.item))}</p>` : ''}
    ${corpo}
    ${parte.id !== 'voce' ? botao('prPularParte', t('pr_skip_part'), 'discreto') : ''}
  </section>`;
}

/* ----- resultados e plano ----- */
function viewPraticaPerfil() {
  const t0 = Pratica.ultimo();
  if (!t0) { S.tela = 'pratica'; return viewPratica(); }
  const res = Pratica.pontuar(t0.r), ant = Pratica.anterior(), resA = ant ? Pratica.pontuar(ant.r) : {};
  const v = Pratica.voce();
  const cartao = k => {
    const r = res[k];
    if (!r) return '';
    let comp = '';
    if (resA[k] && VALOR_NOTA[k]) {
      const a = VALOR_NOTA[k](resA[k]), b = VALOR_NOTA[k](r), m = Pratica.mudanca(k, a, b);
      comp = `<p class="pequeno">${esc(t('pr_compare_prev', { a, b }))}${m ? ' · ' + esc(t(m)) : ''}</p>`;
    }
    const sint = k === 'pan' && r.crise && r.sint.length ? `<p class="pequeno">${esc(r.sint.map(s => tr((TESTES.pan.sintomas.itens.find(x => x[0] === s) || [s, [s, s, s]])[1])).join(', '))}</p>` : '';
    return `<div class="cartao"><div class="linha" style="align-items:flex-start"><p style="flex:1"><b>${esc(tr(TESTES[k].nome))}</b></p>
      <button class="icone pr-info" data-a="prSobreMedida" data-v="${k}" aria-label="${esc(t('pr_how_measured'))}">${icone('info')}</button></div>
      ${NOTA_TXT[k](r) ? `<p class="pr-nota">${esc(NOTA_TXT[k](r))}</p>` : ''}<p>${esc(tr(SENTIDO_NOTA[k](r)))}</p>${sint}${comp}</div>`;
  };
  const areas = Pratica.areas(res, v);
  const alertas = Pratica.alertas(res);
  return `<section class="tela">${topo(t('pr_results'))}
    <p class="sub">${esc(t('pr_results_date', { d: dataCurta(t0.em) }))}</p>
    ${alertas.length ? cartaoAjuda(alertas) : ''}
    ${['who5', 'gad7', 'pan', 'ptq', 'scs'].map(cartao).join('')}
    <div class="secao"><h2>${esc(t('pr_plan'))}</h2><p class="pequeno">${esc(t('pr_plan_note'))}</p>
      ${areas.map((a, i) => `<div class="cartao suave"><p><b>${i + 1}. ${esc(tr(AREAS_PRATICA[a]))}</b></p><p>${esc(fmt(tr(AREA_PORQUE[a]), { n: NUM_AREA[a] ? NUM_AREA[a](res) : '' }))}</p></div>`).join('')}</div>
    <div class="secao"><h2>${esc(t('pr_apps_note'))}</h2>${notasCiencia(['prApps'])}</div>
    ${botao('pratica', t('pr_today'), 'forte')}${botao('prSobreTeste', t('pr_measures'), 'discreto')}
  </section>`;
}
function folhaMedida(k) {
  const T = TESTES[k];
  if (!T) return;
  const link = f => `<a href="#" data-a="link" data-v="${FONTES[f].url}">${esc(tr(FONTES[f].nome))}</a>`;
  const trad = tr(T.traducao);
  abrirFolha(`<p class="pergunta">${esc(tr(T.nome))}</p>
    <div class="cartao"><p class="pequeno">${esc(t('pr_measures_note'))}</p>${trad ? `<p class="pequeno"><b>${esc(t('pr_translation'))}:</b> ${esc(trad)}</p>` : ''}</div>
    <p class="pequeno fonte">${esc(t('sources'))}: ${T.fontes.map(link).join(' · ')}</p>
    ${botao('fecharFolha', t('back_word'), 'discreto')}`);
}
function folhaSobreTeste() {
  const link = f => `<a href="#" data-a="link" data-v="${FONTES[f].url}">${esc(tr(FONTES[f].nome))}</a>`;
  abrirFolha(`<p class="pergunta">${esc(t('pr_measures'))}</p>
    <p class="sub centro">${esc(t('pr_measures_note'))}</p>
    ${Object.values(TESTES).map(T => `<div class="cartao"><p><b>${esc(tr(T.nome))}</b> · ${T.itens.length}</p><p class="pequeno fonte">${T.fontes.map(link).join(' · ')}</p></div>`).join('')}
    ${botao('fecharFolha', t('back_word'), 'discreto')}`);
}
function folhaSobrePratica(id) {
  const P = PRATICAS[id];
  if (!P) return;
  abrirFolha(`<p class="pergunta">${esc(tr(P.nome))}</p>
    <div class="cartao"><p><b>${esc(t('what_for'))}</b></p><p>${esc(tr(P.serve))}</p></div>
    <div class="cartao"><p><b>${esc(t('why_works'))}</b></p><p>${esc(tr(P.porque))}</p></div>
    <div class="cartao"><p><b>${esc(t('pr_limits'))}</b></p><p>${esc(tr(P.limite))}</p></div>
    <div class="secao"><h2>${esc(t('what_research_says'))}</h2>${notasCiencia(P.notas)}</div>
    ${botao('fecharFolha', t('back_word'), 'discreto')}`);
}

/* ----- uma prática ----- */
function viewPraticaVer() {
  const id = S.prId, P = PRATICAS[id];
  if (!P) { S.tela = 'pratica'; return viewPratica(); }
  const cab = `${topo(tr(P.nome))}<p class="sub">${esc(tr(P.serve))}</p>
    <div class="linha pr-meta"><span class="pequeno">${esc(t('pr_minutes', { n: Pratica.minutos(id) }))} · ${esc(tr(NIVEL[nivelPratica(id)]))}</span>
      <button class="chip" data-a="prSobre" data-v="${id}">${icone('info')} ${esc(t('why_works'))}</button></div>`;
  const como = P.como ? `<div class="cartao"><p><b>${esc(t('pr_how'))}</b></p>${P.como.map(c => `<p>${esc(tr(c))}</p>`).join('')}</div>` : '';
  const avisoVoz = prefs().voz.pratica !== false && !Pratica.gravada(id) ? `<p class="pequeno">${esc(t('pr_voice_phone'))}</p>` : '';
  let corpo = '';
  if (P.tipo === 'guiada') corpo = `${avisoVoz}${botao('prGuiada', t('pr_start_practice'), 'forte', `data-v="${id}"`)}`;
  else if (P.tipo === 'relaxar') {
    const e = ETAPAS_RELAX[Pratica.etapaRelax()];
    corpo = `<div class="cartao suave"><p>${esc(t('pr_stage', { n: Pratica.etapaRelax() + 1, s: tr(e.nome) }))}</p></div>${avisoVoz}${botao('prGuiada', t('pr_start_practice'), 'forte', `data-v="${id}"`)}`;
  } else if (P.tipo === 'ie') corpo = viewIE();
  else if (P.tipo === 'escada') corpo = como + viewEscada();
  else if (P.tipo === 'adiar') corpo = como + viewAdiar();
  else if (P.tipo === 'escrita') corpo = viewEscrita(id);
  else if (P.tipo === 'perdao') corpo = viewPerdao();
  else if (P.tipo === 'link') corpo = `${como}${botao('prLink', t('pr_open'), 'forte', `data-v="${P.destino}"`)}${botao('prFeito', t('pr_mark_done'), '', `data-v="${id}"`)}`;
  return `<section class="tela">${cab}${P.tipo === 'ie' ? como : ''}${corpo}</section>`;
}
function viewIE() {
  const d = Pratica.dados(), v = Pratica.voce();
  const lista = Pratica.exerciciosIE();
  const temBloqueio = lista.some(x => x.bloqueado) || (d.medico && (v.saude || []).length);
  const nomeSint = s => (s === 'irreal' ? tr(SINT_IRREAL) : tr((TESTES.pan.sintomas.itens.find(x => x[0] === s) || [s, [s, s, s]])[1]));
  const linhas = lista.map(x => `<div class="cartao${x.bloqueado ? ' pr-bloq' : ''}"><p><b>${esc(tr(x.e.nome))}</b> · ${x.e.seg} s</p><p class="pequeno">${esc(tr(x.e.como))}</p>
    <p class="pequeno">${esc(t('pr_ie_matches', { s: x.e.sint.map(nomeSint).join(' · ') }))}</p>
    ${x.ult ? `<p class="pequeno">${esc(t('pr_ie_last', { m: x.ult.medo }))}${x.dominado ? ' · ' + esc(t('pr_ie_done_low')) : ''}</p>` : ''}
    ${x.bloqueado ? `<p class="pequeno aviso">${esc(t('pr_ie_locked'))}</p>` : botao('prIE', t('pr_ie_do'), x === lista[0] ? 'forte' : '', `data-v="${x.id}"`)}</div>`).join('');
  return `<p class="pequeno">${esc(t('pr_ie_next'))}</p>${linhas}
    ${temBloqueio ? `<div class="grupo"><button class="chip" data-a="prMedico" aria-pressed="${!!d.medico}">${esc(t('pr_ie_doctor_ok'))}</button></div>` : ''}
    <p class="pequeno aviso">${esc(t('pr_ie_stop'))}</p>`;
}
/* a nota depois de um exercício de sensação (dentro da sessão) */
function viewIENota() {
  const ex = Sessao.r && Sessao.r.extra.ie, e = EXERCICIOS_IE[ex];
  const n = S.prNota || {};
  const escala = (campo, atual) => `<div class="grupo pr-escala">${Array.from({ length: 11 }, (_, i) => `<button class="chip" data-a="prNota" data-c="${campo}" data-v="${i}" aria-pressed="${atual === i}">${i}</button>`).join('')}</div>`;
  return `<section class="sessao"><div class="topo"><span class="marca">${esc(e ? tr(e.nome) : t('practice'))}</span></div>
    <div class="tela" style="min-height:auto;padding-top:0">
      <p class="pergunta">${esc(t('pr_fear_0_10'))}</p>${escala('medo', n.medo)}
      <p class="sub centro">${esc(t('pr_like_panic'))}</p>${escala('par', n.par)}
      ${n.medo != null ? botao('prNotaSalvar', t('pr_save'), 'forte') : ''}
      ${botao('sSair', t('leave'), 'discreto')}</div></section>`;
}
function viewEscada() {
  const d = Pratica.dados(), sel = S.prEscada || {};
  const itens = d.escada.map(x => `<div class="cartao"><div class="linha" style="align-items:flex-start"><p style="flex:1"><b>${esc(x.t)}</b> · ${x.medo}/10</p>
      <button class="icone" data-a="prEscadaApagar" data-v="${x.id}" aria-label="${esc(t('delete_entry'))}">✕</button></div>
    ${x.vezes.length ? `<p class="pequeno">${x.vezes.slice(-4).map(w => `${dataCurta(w.em)}: ${w.fim}/10`).join(' · ')}</p>` : ''}
    ${sel.item === x.id ? `<p class="sub">${esc(t('pr_ladder_end'))}</p><div class="grupo pr-escala">${Array.from({ length: 11 }, (_, i) => `<button class="chip" data-a="prEscadaFim" data-v="${i}">${i}</button>`).join('')}</div>`
    : botao('prEscadaFiz', t('pr_ladder_did'), '', `data-v="${x.id}"`)}</div>`).join('');
  return `${itens || `<p class="sub">${esc(t('pr_ladder_empty'))}</p>`}
    <div class="cartao"><label>${esc(t('pr_ladder_add'))}<input type="text" id="pr-escada" maxlength="200" autocomplete="off" placeholder="${esc(t('pr_ladder_ph'))}"></label>
      <p class="pequeno">${esc(t('pr_ladder_fear'))}</p><div class="grupo pr-escala">${Array.from({ length: 11 }, (_, i) => `<button class="chip" data-a="prEscadaMedo" data-v="${i}" aria-pressed="${sel.medo === i}">${i}</button>`).join('')}</div>
      ${botao('prEscadaAdd', t('pr_save'), 'forte')}</div>`;
}
function viewAdiar() {
  const l = Pratica.dados().adiadas;
  return `<div class="cartao"><label>${esc(t('pr_worry_add'))}<input type="text" id="pr-adiar" maxlength="280" autocomplete="off" placeholder="${esc(t('pr_worry_ph'))}"></label>
      ${botao('prAdiarAdd', t('pr_worry_add'), 'forte')}</div>
    <div class="secao"><h2>${esc(t('pr_worry_list'))}</h2>${l.length ? `<ul class="pr-lista">${l.map(x => `<li>${esc(x.t || t('pr_worry_unnamed'))} <span class="pequeno">${hhmm(x.em)}</span></li>`).join('')}</ul>` : `<p class="pequeno">${esc(t('pr_worry_none'))}</p>`}</div>
    ${botao('prGuiada', t('pr_worry_start'), '', 'data-v="adiar"')}${l.length ? botao('prAdiarLimpar', t('pr_worry_clear'), 'discreto') : ''}`;
}
function viewEscrita(id) {
  const P = PRATICAS[id], hoje = Pratica.entradaDeHoje(id), c = (hoje && hoje.campos) || {};
  const extra = P.ideias ? `<p class="pequeno">${esc(t('pr_activity_ideas'))}</p><div class="grupo">${IDEIAS_ATIVIDADE.map((x, i) => `<button class="chip" data-a="prIdeia" data-v="${i}">${esc(tr(x))}</button>`).join('')}</div>`
    : P.valores ? `<div class="grupo">${AREAS_VALOR.map((x, i) => `<button class="chip" data-a="prValorArea" data-v="${i}" aria-pressed="${String(c.area) === String(i) || String(S.prValor) === String(i)}">${esc(tr(x))}</button>`).join('')}</div>` : '';
  const campos = P.campos.map(([k, rot, linhas]) => `<label>${esc(tr(rot))}<textarea id="pr-c-${k}" rows="${linhas}" maxlength="1500">${esc(c[k] || '')}</textarea></label>`).join('');
  const antes = (Pratica.dados().diario[id] || []).filter(e => e !== hoje).slice(-3).reverse();
  return `<div class="cartao">${extra}${campos}${botao('prSalvar', t('pr_save'), 'forte', `data-v="${id}"`)}</div>
    ${antes.length ? `<div class="secao"><h2>${esc(t('pr_past'))}</h2>${antes.map(e => `<details class="cartao"><summary>${esc(dataCurta(e.em))}</summary>${P.campos.map(([k, rot]) => (e.campos[k] ? `<p class="pequeno"><b>${esc(tr(rot))}</b> ${esc(e.campos[k])}</p>` : '')).join('')}</details>`).join('')}</div>` : ''}`;
}
function viewPerdao() {
  const p = Pratica.dados().perdao;
  if (!p) return `<div class="cartao"><p><b>${esc(t('pr_forgive_who'))}</b></p>${botao('prPerdaoAlvo', t('pr_forgive_other'), '', 'data-v="outro"')}${botao('prPerdaoAlvo', t('pr_forgive_self'), '', 'data-v="eu"')}</div>`;
  const k = p.passos.length;
  if (k >= PASSOS_PERDAO.length) {
    return `<div class="cartao suave"><p>${esc(t('pr_forgive_done'))}</p></div>
      <div class="cartao"><p><b>${esc(tr(PASSOS_PERDAO[4].nome))}</b></p><p>${esc(p.passos[4].t)}</p></div>
      ${botao('prPerdaoAlvo', t('pr_start_over'), 'discreto', `data-v="${p.alvo}"`)}`;
  }
  const passo = PASSOS_PERDAO[k];
  const feitoHoje = p.passos.length && diaDe(p.passos[k - 1].em) === diaDe();
  return `<div class="cartao"><p class="pequeno">${esc(t('pr_step_x', { n: k + 1, m: PASSOS_PERDAO.length }))} · ${esc(tr(passo.nome))}</p>
      <p>${esc(tr(p.alvo === 'eu' ? passo.eu : passo.outro))}</p>
      ${feitoHoje ? `<p class="pequeno">${esc(t('pr_saved'))}</p>` : `<textarea id="pr-perdao" rows="4" maxlength="2000"></textarea>${botao('prPerdaoSalvar', t('pr_save'), 'forte')}`}</div>
    ${k ? `<div class="secao"><h2>${esc(t('pr_past'))}</h2>${p.passos.map((x, i) => `<details class="cartao"><summary>${esc(tr(PASSOS_PERDAO[i].nome))} · ${esc(dataCurta(x.em))}</summary><p class="pequeno">${esc(x.t)}</p></details>`).join('')}</div>` : ''}`;
}

/* ----- os toques ----- */
const ACT_PRATICA = {
  pratica: () => { S.tela = 'pratica'; render(); window.scrollTo(0, 0); },
  prComecar: () => Pratica.comecarTeste(false),
  prRefazer: () => { if (Sessao.ativa) Sessao.encerrar('saiu'); Pratica.comecarTeste(true); },
  prContinuar: () => { S.tela = 'praticaTeste'; render(); },
  prSobreTeste: () => folhaSobreTeste(),
  prSobreMedida: el => folhaMedida(el.dataset.v),
  prResp: el => Pratica.responder(el.dataset.v),
  prMulti: el => Pratica.alternarMulti(el.dataset.v),
  prMultiOk: () => Pratica.avancar(),
  prTesteVoltar: () => Pratica.voltarQuestao(),
  prTesteSair: () => { S.tela = 'pratica'; render(); },
  prPularParte: () => Pratica.pularParte(),
  prPerfil: () => { S.tela = 'praticaPerfil'; render(); window.scrollTo(0, 0); },
  prVer: el => { S.prId = el.dataset.v; S.prEscada = null; S.prValor = null; S.tela = 'praticaVer'; render(); window.scrollTo(0, 0); },
  prSobre: el => folhaSobrePratica(el.dataset.v),
  prGuiada: el => Pratica.comecarGuiada(el.dataset.v),
  prIE: el => { S.prNota = {}; Pratica.comecarIE(el.dataset.v); },
  prNota: el => { S.prNota = Object.assign({}, S.prNota, { [el.dataset.c]: Number(el.dataset.v) }); render(); },
  prNotaSalvar: () => {
    const ex = Sessao.r && Sessao.r.extra.ie, n = S.prNota || {};
    if (ex && n.medo != null) Pratica.notaIE(ex, n.medo, n.par);
    S.prNota = null;
    Sessao.encerrar('fim');
    S.prId = 'sensacoes'; S.tela = 'praticaVer'; render();
    aviso(n.medo != null && n.medo <= 2 ? t('pr_ie_done_low') : t('pr_saved'));
  },
  prMedico: () => { Pratica.setMedico(!Pratica.dados().medico); render(); },
  prAdiarAdd: () => { const el = $('#pr-adiar'); Pratica.adiar(el ? el.value.trim() : ''); render(); aviso(t('pr_worry_parked')); },
  prAdiarLimpar: () => { Pratica.limparAdiadas(); render(); },
  prEscadaMedo: el => { S.prEscada = Object.assign({}, S.prEscada, { medo: Number(el.dataset.v) }); const txt = $('#pr-escada'); const v = txt ? txt.value : ''; render(); const n = $('#pr-escada'); if (n) n.value = v; },
  prEscadaAdd: () => {
    const el = $('#pr-escada'), txt = el ? el.value.trim() : '';
    if (!txt) { if (el) el.focus(); return; }
    Pratica.escadaAdd(txt, (S.prEscada && S.prEscada.medo) || 0);
    S.prEscada = null; render();
  },
  prEscadaFiz: el => { S.prEscada = { item: el.dataset.v }; render(); },
  prEscadaFim: el => { Pratica.escadaFeito(S.prEscada && S.prEscada.item, el.dataset.v); S.prEscada = null; render(); aviso(t('pr_saved')); },
  prEscadaApagar: el => { Pratica.escadaApagar(el.dataset.v); render(); },
  prIdeia: el => { const c = $('#pr-c-atividade'); if (c) { c.value = tr(IDEIAS_ATIVIDADE[Number(el.dataset.v)]); c.focus(); } },
  prValorArea: el => {
    const vals = {};
    for (const [k] of PRATICAS.valores.campos) { const c = $('#pr-c-' + k); if (c) vals[k] = c.value; }
    S.prValor = Number(el.dataset.v); render();
    for (const [k, v] of Object.entries(vals)) { const c = $('#pr-c-' + k); if (c) c.value = v; }
  },
  prSalvar: el => {
    const id = el.dataset.v, P = PRATICAS[id];
    const campos = {};
    for (const [k] of P.campos) { const c = $('#pr-c-' + k); if (c && c.value.trim()) campos[k] = c.value.trim().slice(0, 1500); }
    if (P.valores && S.prValor != null) campos.area = S.prValor;
    if (!Object.keys(campos).length) return;
    Pratica.salvarEscrita(id, campos);
    render(); aviso(t('pr_saved'));
  },
  prPerdaoAlvo: el => { Pratica.perdaoAlvo(el.dataset.v); render(); },
  prPerdaoSalvar: () => { const c = $('#pr-perdao'); if (!c || !c.value.trim()) return; Pratica.perdaoSalvar(c.value.trim()); render(); aviso(t('pr_saved')); },
  prLink: el => { S.tela = el.dataset.v; render(); window.scrollTo(0, 0); },
  prFeito: el => { if (!Pratica.feitasHoje().has(el.dataset.v)) Pratica.registrar(el.dataset.v); render(); aviso(t('pr_saved')); },
  prTempo: el => { Pratica.ajustar('tempo', Number(el.dataset.v)); render(); },
  prFe: el => { Pratica.ajustar('fe', el.dataset.v); render(); },
  prApagar: () => abrirFolha(`<p class="pergunta">${esc(t('pr_delete_confirm'))}</p>${botao('prApagarSim', t('delete'), 'forte')}${botao('fecharFolha', t('back_word'), 'discreto')}`),
  prApagarSim: () => { Pratica.apagarTudo(); fecharFolha(); S.tela = 'pratica'; render(); aviso(t('pr_deleted')); },
};
