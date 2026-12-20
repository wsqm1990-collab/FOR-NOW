/* ---------- cada toque no app ---------- */
const ACT = {
  /* início */
  pico: () => Sessao.pico(),
  pazAbrir: () => { S.tela = 'paz'; render(); },
  paz: el => Sessao.paz(el.dataset.v),
  cochilo: () => Coch.abrir(),
  voltarCochilo: () => { S.tela = 'cochiloSessao'; render(); },
  madrugada: () => abrirMadrugada(),
  /* Treino e Estudo */
  treino: () => { S.tela = 'treino'; render(); },
  estudo: () => { S.tela = 'estudo'; render(); },
  treinoMin: el => { setPref('treino.min', Number(el.dataset.v)); render(); },
  treinoDesc: el => { setPref('treino.descanso', Number(el.dataset.v)); render(); },
  treinoSom: el => { if (Secao.alternar('treino', el.dataset.v)) { render(); if (!Secao.ouvindo('treino')) ouvirSom(Secao.tem('treino', el.dataset.v) ? el.dataset.v : 'silencio'); } },
  treinoComecar: () => { ouvirSom('silencio'); Treino.comecar(); },
  treinoDescanso: () => Treino.descanso(),
  treinoDescansoCancelar: () => Treino.cancelar(),
  estudoFoco: el => { setPref('estudo.foco', Number(el.dataset.v)); render(); },
  estudoPausa: el => { setPref('estudo.pausa', Number(el.dataset.v)); render(); },
  estudoRodadas: el => { setPref('estudo.rodadas', Number(el.dataset.v)); render(); },
  estudoSom: el => { if (Secao.alternar('estudo', el.dataset.v)) { render(); if (!Secao.ouvindo('estudo')) ouvirSom(Secao.tem('estudo', el.dataset.v) ? el.dataset.v : 'silencio'); } },
  estudoComecar: () => { ouvirSom('silencio'); Estudo.comecar(); },
  /* o assistente de mix */
  assistAbrir: el => {
    folhaAssistente((el && el.dataset && el.dataset.v) || '');
    if (Nat.on) Nat.safe('fones').then(r => { Assist.foneVisto = !!(r && r.fones); const cb = $('#assist-fone'); if (cb && Assist.foneVisto) cb.checked = true; });
  },
  assistEx: el => { const tx = $('#assist-txt'); if (tx) { tx.value = el.dataset.v; tx.focus(); } },
  assistCriar: async () => {
    const tx = $('#assist-txt'), cb = $('#assist-fone'), b = $('#assist-criar');
    const texto = tx ? tx.value.trim() : '';
    if (!texto) { aviso(t('assist_empty')); return; }
    if (b) { b.disabled = true; b.textContent = t('assist_making'); }
    const m = await Assist.criar(texto, { fone: cb ? cb.checked : false });
    fecharFolha();
    if (!m) { aviso(t('assist_empty')); return; }
    S.assistId = m.id;
    S.tela = 'assistente';
    render();
    window.scrollTo(0, 0);
  },
  assistVer: el => { S.assistId = el.dataset.id; S.tela = 'assistente'; render(); window.scrollTo(0, 0); },
  assistTocar: el => { if (Nat.on) Nat.safe('previaParar'); Mus.tocar('mix:' + el.dataset.id, false); },
  /* a chave da IA online */
  iaSalvar: () => {
    const i = $('#ia-chave'), e = $('#ia-estado');
    const k = i ? i.value.trim() : '';
    if (!IA.salvar(k)) { if (e) e.textContent = t('ai_bad_key'); return; }
    render();
    aviso(t('ai_saved'));
  },
  iaTestar: async () => {
    const e = $('#ia-estado');
    if (e) e.textContent = t('ai_testing');
    const r = await IA.testar();
    const el = $('#ia-estado');
    const falha = { chave: 'ai_test_fail_chave', credito: 'ai_test_fail_credito', limite: 'ai_test_fail_limite', workspace: 'ai_test_fail_workspace' };
    if (el) el.textContent = r.ok ? t('ai_test_ok', { m: r.modelo || IA.nome() }) : t(falha[r.motivo] || 'ai_test_fail');
  },
  iaApagar: () => { IA.apagar(); render(); aviso(t('ai_deleted')); },
  apoio: () => { S.tela = 'apoio'; render(); },
  historico: () => { S.tela = 'historico'; render(); },
  revisao: () => { S.tela = 'revisao'; render(); },
  ajustes: () => { S.tela = 'ajustes'; render(); carregarVoz(); },
  voltar: () => voltar(),
  baixarApk: () => abrirUrl(typeof S.precisaApk === 'string' ? S.precisaApk : `https://github.com/${REPO}/releases/latest`),

  /* sessão */
  sPausar: () => { Guia.pausar(); render(); },
  sContinuar: () => { Guia.continuar(); render(); },
  sTrocar: () => Sessao.trocar(),
  sSair: () => Sessao.sair(),
  sVoz: () => {
    const g = Guia.g;
    if (!g) return;
    const v = !g.voz, m = Sessao.modo;
    Guia.setVoz(v);
    if (m === 'cochilo') setPref('cochiloVoz', v); else if (m) setPref('voz.' + m, v);
    render();
  },
  /* o som de fundo: abre a lista (na sessão, troca ao vivo) */
  sSom: () => { const g = Guia.g; if (g) folhaSons(Sessao.modo || 'pico', g.som); },
  abrirSons: el => folhaSons(el.dataset.m, prefs().som[el.dataset.m]),
  /* as camadas de uma parte */
  camAdd: el => folhaCamada(el.dataset.m),
  camEscolher: el => {
    const m = el.dataset.m, v = el.dataset.v;
    if (!Secao.alternar(m, v)) return;
    folhaCamada(m);
    if (!Secao.ouvindo(m)) ouvirSom(Secao.tem(m, v) ? v : 'silencio');
  },
  camAddVoltar: () => folhaCamada(S.folhaCam),
  camFechar: () => {
    const m = S.folhaCam;
    S.folhaCam = null;
    if (Nat.on && !Secao.ouvindo()) Nat.safe('previaParar');
    if (S.folhaCamadas === m) abrirCamadasFolha(m);
    else { fecharFolha(); render(); }
  },
  camFolha: el => abrirCamadasFolha(el.dataset.m),
  diaUsar: el => {
    if (!Dia.usar(el.dataset.v)) return;
    aviso(t('day_used_toast'));
    if (S.folhaCamadas === el.dataset.v) abrirCamadasFolha(el.dataset.v); else render();
  },
  diaOuvir: el => Dia.ouvir(el.dataset.v),
  diaPorque: el => {
    const p = Dia.plano(el.dataset.v);
    if (!p) return;
    /* aberto de dentro da folha das camadas (Pico, Madrugada): ao fechar, ela volta */
    S.diaVoltar = S.folhaCamadas || null;
    S.folhaCamadas = null;
    abrirFolha(`<p class="pergunta">${esc(p.nome)}</p><p class="pequeno">${esc(t('day_pick_det'))}</p>${notasCiencia(p.notas)}${botao('diaFechar', t('done_word'), 'forte')}`);
  },
  diaFechar: () => { const m = S.diaVoltar; S.diaVoltar = null; fecharFolha(); if (m) abrirCamadasFolha(m); },
  /* meditação guiada */
  meditar: () => { S.tela = 'meditar'; render(); window.scrollTo(0, 0); },
  medAbrir: el => { S.medId = el.dataset.v; Medita.prepararSom(S.medId); S.tela = 'medita'; render(); window.scrollTo(0, 0); },
  medMin: el => { setPref('meditar.min.' + el.dataset.m, Number(el.dataset.v)); render(); },
  medComecar: el => { if (Nat.on) Nat.safe('previaParar'); Secao.parar(); Medita.comecar(el.dataset.v); },
  medPorque: el => {
    const m = Medita.de(el.dataset.v);
    if (m) abrirFolha(`<p class="pergunta">${esc(tr(m.nome))}</p><p class="sub centro">${esc(t('meditate_why_det'))}</p>${notasCiencia(m.notas)}<p class="pequeno">${esc(t('meditate_safe'))}</p>${botao('fecharFolha', t('done_word'), 'forte')}`);
  },
  camFolhaFechar: () => { S.folhaCamadas = null; S.folhaCam = null; Secao.parar(); fecharFolha(); render(); },
  camTirar: el => { Secao.tirar(el.dataset.m, el.dataset.v); redesenharCamadas(el.dataset.m); },
  camOuvir: el => { const m = el.dataset.m; if (Secao.ouvindo(m)) Secao.parar(); else Secao.ouvir(m); redesenharCamadas(m); },
  camRec: el => { Secao.aplicarRecomendado(el.dataset.m); redesenharCamadas(el.dataset.m); aviso(t('layers_rec_done')); },
  sobreSom: el => folhaSobre(el.dataset.v),
  sobreResp: el => folhaSobreResp(el.dataset.v),
  escolherSom: el => {
    const m = el.dataset.m, v = el.dataset.v;
    if (m && m !== 'musica') setPref('som.' + m, v);
    fecharFolha();
    if (Guia.g && Sessao.ativa && (Sessao.modo === m || !m)) Guia.setSom(v);
    else ouvirSom(v);
    render();
  },
  /* respirar */
  respirar: () => { S.tela = 'respirar'; render(); },
  respComecar: el => { if (Nat.on) Nat.safe('previaParar'); Resp.comecar(el.dataset.v); },
  respDeNovo: () => { const ex = Sessao.r && Sessao.r.extra.ex; Sessao.encerrar('fim'); Resp.comecar(ex); },
  respMin: el => { setPref('respirar.min', Number(el.dataset.v)); render(); },
  respVib: el => { setPref('respirar.vib', el.dataset.v === 'true'); render(); },
  respContar: el => { setPref('respirar.contar', el.dataset.v === 'true'); render(); },
  respLivre: el => { Resp.ajustarLivre(el.dataset.v, Number(el.dataset.d)); render(); },
  /* músicas e sono */
  musica: () => { S.tela = 'musica'; render(); },
  musTocar: el => { if (Nat.on) Nat.safe('previaParar'); Mus.tocar(el.dataset.v, false, 'mus-' + (S.musUso || prefs().musica.uso || 'relaxar')); },
  musDormir: () => { if (Nat.on) Nat.safe('previaParar'); Mus.dormir(); },
  musTimer: el => { setPref('musica.timer', Number(el.dataset.v)); render(); },
  musUso: el => { S.musUso = el.dataset.v; setPref('musica.uso', el.dataset.v); render(); },
  /* o som por baixo da música */
  extraEscolher: () => folhaExtra(),
  /* na lista: um som que não está por baixo entra (no volume do tipo dele), um que está sai */
  extraSom: el => {
    const v = el.dataset.v, l = extrasDe(Guia.g);
    let nova;
    if (v === 'silencio') nova = [];
    else if (l.some(x => x.v === v)) nova = l.filter(x => x.v !== v);
    else if (l.length >= MAX_FUNDOS) { aviso(t('bg_max')); return; }
    else nova = [...l, { v, vol: volFundo(v) }];
    Guia.setExtras(nova);
    salvarFundos(extrasDe(Guia.g));
    /* a lista continua aberta, no mesmo ponto: dá para pôr outro som logo abaixo */
    render();
    folhaExtra();
  },
  extraTirar: el => {
    Guia.setExtras(extrasDe(Guia.g).filter(x => x.v !== el.dataset.v));
    salvarFundos(extrasDe(Guia.g));
    render();
  },
  /* idioma do celular */
  idiomaSim: el => { setPref('lang', el.dataset.v); setIdioma(el.dataset.v); LS.set('idiomaSugerido', true); enviarRotulos(); render(); },
  idiomaNao: () => { LS.set('idiomaSugerido', true); render(); },
  musVoz: el => { setPref('musica.vozDormir', el.dataset.v === 'true'); render(); },
  musProxima: () => { Guia.proxima(); setTimeout(atualizarMusica, 300); },
  /* criar meu mix */
  mixNovo: () => { Mix.novo(); S.tela = 'mix'; render(); },
  mixEditar: el => { if (Mix.editar(el.dataset.id)) { S.tela = 'mix'; render(); Mix.ouvir(); } },
  mixCamada: el => { Mix.alternar(el.dataset.v); render(); },
  mixUso: el => { if (Mix.edit) { Mix.edit.uso = el.dataset.v; atualizarMixUso(); } },
  mixSalvar: () => {
    const m = Mix.salvar(($('#mix-nome') || {}).value || '');
    if (!m) return;
    Mix.pararDeOuvir();
    S.tela = 'musica';
    render();
    aviso(t('mix_saved_in', { u: tr(USO_NOME[m.cat]) }));
  },
  mixApagar: () => abrirFolha(`<p class="pergunta">${esc(t('mix_delete_q'))}</p>${botao('mixApagarSim', t('delete'), 'alerta')}${botao('fecharFolha', t('back_word'), 'discreto')}`),
  mixApagarSim: () => { if (Mix.edit && Mix.edit.id) Mix.apagar(Mix.edit.id); fecharFolha(); S.tela = 'musica'; render(); },
  /* 8D: vale para tudo; numa sessão muda na hora, fora dela toca uma amostra */
  togJunto: el => {
    const v = el.dataset.v != null ? el.dataset.v === 'true' : !prefs().juntoApps;
    setPref('juntoApps', v);
    Guia.sync({ junto: v });
    render();
  },
  tog8D: el => {
    const v = el.dataset.v != null ? el.dataset.v === 'true' : !prefs().oitoD;
    setPref('oitoD', v);
    const folha = !$('#folha').hidden && S.folhaSons;
    if (Guia.g) Guia.enviarSons();
    else if (folha && v) ouvirSom(folha.atual);
    else if (v && S.tela === 'musica') ouvirSom(caminhoMusica(prefs().musica.ultima || 'R03'));
    if (folha) folhaSons(folha.modo, folha.atual);
    render();
  },
  escolher: el => Sessao.escolher(el.dataset.v),
  irFim: () => Sessao.irParaFim(),
  continuarDia: () => Sessao.continuarDia(),
  maisMomento: () => Sessao.maisUmMomento(),
  falar: () => Sessao.falar(),
  responder: el => Sessao.responder(el.dataset.v),

  /* cochilo */
  cochiloMenos: () => Coch.ajustar(-1),
  cochiloMais: () => Coch.ajustar(1),
  cochiloDur: el => Coch.definir(el.dataset.v),
  cochiloComecar: () => Coch.comecar(),
  /* começar com uma respiração ou meditação: a escolha de cada parte, e Pular durante ela */
  antesTipo: el => { setPref(`antes.${el.dataset.p}.tipo`, el.dataset.v); render(); },
  antesResp: el => { setPref(`antes.${el.dataset.p}.resp`, el.dataset.v); render(); },
  antesRMin: el => { setPref(`antes.${el.dataset.p}.rmin`, Number(el.dataset.v)); render(); },
  antesMed: el => { setPref(`antes.${el.dataset.p}.med`, el.dataset.v); render(); },
  antesMMin: el => { setPref(`antes.${el.dataset.p}.mmin`, Number(el.dataset.v)); render(); },
  antesPular: () => Antes.pular(),
  cochiloAutorizar: () => Nat.safe('alarmePermitir'),
  cochiloNotif: async () => {
    const r = await Nat.safe('askNotif');
    if (!r || !r.granted) Nat.safe('openNotifSettings');
    setTimeout(() => Coch.checar(), 700);
  },
  cochiloRelogio: () => Coch.relogioAbrir(),
  cochiloRelogioConferir: () => Coch.relogioConferir(),
  cochiloRelogioConfiro: () => Coch.relogioConfiro(),
  cochiloSem: () => Coch.semDespertador(),
  cochiloCancelar: () => Coch.cancelar(),
  cochiloCancelarSim: () => Coch.cancelarSim(),
  cochiloTerminar: () => Coch.finalizar('acordou'),
  ajCochiloVoz: el => { setPref('cochiloVoz', el.dataset.v === 'true'); render(); },
  alarmeDesligar: () => {
    Nat.safe('alarmeDesligar');
    S.alarmeTocando = false;
    if (Sessao.r && Sessao.modo === 'cochilo') Coch.finalizar('acordou');
    else { S.tela = 'inicio'; render(); }
  },

  /* madrugada */
  madLado: () => madrugadaLado(),
  madSoltar: () => Sessao.madrugadaSoltar(),
  madDesperto: () => { if (Sessao.r) { Sessao.r.extra.via = 'desperto'; Hist.salvar(Sessao.r); } S.tela = 'madDesperto'; render(); },
  madEntendi: () => madrugadaFechar('levantar'),
  madEncerrar: () => madrugadaFechar('fim'),
  madVoltar: () => { Sessao.encerrar('saiu'); S.tela = 'inicio'; render(); },

  /* apoio de uma pessoa: o app só abre o discador ou a mensagem, nunca liga sozinho */
  ligar: el => { if (Nat.on) Nat.safe('discar', { numero: el.dataset.v }); else location.href = 'tel:' + el.dataset.v; },
  contatoLigar: () => { const c = prefs().contato; if (c) ACT.ligar({ dataset: { v: c.tel } }); },
  contatoMensagem: () => { const c = prefs().contato; if (c) Nat.safe('mensagem', { numero: c.tel }); },
  link: el => abrirUrl(el.dataset.v),
  contato: () => { S.de = S.tela; S.tela = 'contato'; render(); },
  contatoSalvar: () => salvarContato(),
  contatoApagar: () => { setPref('contato', null); S.tela = S.de || 'apoio'; S.de = null; render(); },

  /* sugestões e perguntas que esperaram você voltar */
  sugSim: () => {
    const s = S.sug;
    if (!s) return;
    if (s.tipo === 'ocultar') { Aprender.ocultar(s.modo, s.tec); aviso(t('saved_hidden')); }
    else { Aprender.fixar(s.modo, s.tec); aviso(t('saved_first', { m: nomeModo(s.modo), n: nomeTecnica(s.tec) })); }
    Aprender.dispensar(s);
    render();
  },
  sugNao: () => { if (S.sug) Aprender.dispensar(S.sug); render(); },
  pendResp: el => { const r = Hist.pegar(el.dataset.id); if (r) { r.resp = el.dataset.v; Hist.salvar(r); } Pend.tirar(el.dataset.id); render(); },
  pendFechar: el => { Pend.tirar(el.dataset.id); render(); },

  /* histórico */
  histFiltro: el => { S.filtro = el.dataset.v; render(); },
  histApagar: el => abrirFolha(`<p class="pergunta">${esc(t('delete_entry_q'))}</p>${botao('histApagarSim', t('delete'), 'forte', `data-id="${esc(el.dataset.id)}"`)}${botao('fecharFolha', t('back_word'), 'discreto')}`),
  histApagarSim: el => {
    const id = el.dataset.id;
    if (Sessao.r && Sessao.r.id === id) {
      if (Sessao.modo === 'cochilo' && Sessao.r.extra.alarme === 'proprio') Nat.safe('alarmeCancelar', { tipo: 'cochilo' });
      Sessao.encerrar('apagado');
    }
    Hist.apagar(id);
    Pend.tirar(id);
    fecharFolha();
    render();
  },
  histLimpar: () => abrirFolha(`<p class="pergunta">${esc(t('delete_history_q'))}</p><p class="sub centro">${esc(t('delete_history_note'))}</p>${botao('histLimparSim', t('delete'), 'forte')}${botao('fecharFolha', t('back_word'), 'discreto')}`),
  histLimparSim: () => {
    if (Sessao.ativa) {
      if (Sessao.modo === 'cochilo' && Sessao.r.extra.alarme === 'proprio') Nat.safe('alarmeCancelar', { tipo: 'cochilo' });
      Sessao.encerrar('apagado');
    }
    Hist.limpar();
    LS.del('pend');
    LS.del('sugVistas');
    fecharFolha();
    render();
  },
  fecharFolha: () => fecharFolha(),

  /* revisão */
  revDecidir: el => { const rev = LS.get('rev', {}) || {}; rev[el.dataset.m] = { v: el.dataset.v, em: agora() }; LS.set('rev', rev); render(); },
  revSemCelular: el => { const a = LS.get('semCelular', []) || []; a.push({ v: el.dataset.v, em: agora() }); LS.set('semCelular', a.slice(-60)); render(); },

  /* ajustes */
  ajLang: el => { setPref('lang', el.dataset.v); setIdioma(el.dataset.v); enviarRotulos(); render(); carregarVoz(); },
  ajRotulo: el => { setPref('rotulo', el.dataset.v); enviarRotulos(); render(); },
  ajVoz: el => { setPref('voz.' + el.dataset.m, el.dataset.v === 'true'); render(); },
  ajVel: el => { setPref('velocidade', Number(el.dataset.v)); render(); },
  ajTestarVoz: () => testarVoz(),
  ajSom: el => { setPref('som.' + el.dataset.m, el.dataset.v); ouvirSom(el.dataset.v); render(); },
  ajVozTipo: el => { setPref('vozTipo', el.dataset.v); render(); testarVoz(); },
  ajOuvir: el => ouvirSom(el.dataset.v),
  ajTema: el => { setPref('tema', el.dataset.v); render(); },
  ajTexto: el => { setPref('texto', Number(el.dataset.v)); render(); },
  ajAtualizar: el => { setPref('atualizar', el.dataset.v === 'true'); render(); },
  atualizarAgora: () => checarAgora(),
  tecnicas: () => { S.tela = 'tecnicas'; render(); },
  ficha: el => { S.ficha = el.dataset.v; S.de = S.tela; S.tela = 'ficha'; render(); },
  tecOcultar: el => { Aprender.ocultar(el.dataset.m, el.dataset.v); render(); },
  tecRestaurar: el => { Aprender.restaurar(el.dataset.m, el.dataset.v); render(); },
  tecFixar: el => { Aprender.fixar(el.dataset.m, el.dataset.v); render(); },
  tecSubir: el => { Aprender.mover(el.dataset.m, el.dataset.v, -1); render(); },
  preparar: () => { S.de = S.tela; S.tela = 'preparar'; render(); Coch.checar(); },
  prepOk: () => { LS.set('prep_ok', agora()); voltar(); },
  abrirTelaCheia: () => Nat.safe('abrirTelaCheia'),
  abrirAppAjustes: () => Nat.safe('openAppSettings'),
  abrirXiaomi: el => Nat.safe('abrirXiaomi', { tipo: el.dataset.v }),
  diagnostico: () => { S.tela = 'diagnostico'; render(); Diag.carregar(); },
  diagTeste: () => Diag.testar(),
  diagCompartilhar: () => Nat.safe('compartilharTexto', { texto: Diag.relatorio(), titulo: 'For Now · report' }),
  motorSom: el => { setPref('motorSom', el.dataset.v === 'sistema' ? 'sistema' : 'app'); render(); },
  acesso: () => { S.tela = 'acesso'; render(); },
  privacidade: () => { S.tela = 'privacidade'; render(); },
  creditos: () => { S.tela = 'creditos'; render(); },
  apagarTudo: () => abrirFolha(`<p class="pergunta">${esc(t('delete_all_q'))}</p><p class="sub centro">${esc(t('delete_all_note'))}</p>${botao('apagarTudoSim', t('delete_all'), 'forte')}${botao('fecharFolha', t('back_word'), 'discreto')}`),
  apagarTudoSim: () => apagarTudo(),
};
Object.assign(ACT, ACT_PRATICA);

function abrirUrl(url) { if (Nat.on) Nat.safe('abrirLink', { url }); else window.open(url, '_blank'); }
async function carregarVoz() {
  if (!Nat.on) return;
  Diag.voz = await Nat.safe('vozStatus', { lang: TTS_LANG[LANG] });
  if (S.tela === 'ajustes') render();
}

/* ---------- voltar (botão do app e botão do Android) ---------- */
function voltar() {
  if (!$('#folha').hidden) { fecharFolha(); return; }
  const tl = S.tela;
  if (tl === 'sessao') { Sessao.sair(); return; }
  if (tl === 'cochiloSessao') { S.tela = 'inicio'; render(); return; }      /* o cochilo continua */
  if (tl === 'alarme' || tl === 'madLado') return;
  if (tl === 'madrugada' || tl === 'madDesperto') { ACT.madVoltar(); return; }
  if (tl === 'inicio') { Nat.safe('minimizar'); return; }
  let dest = PAIS[tl] || 'inicio';
  if (['ficha', 'preparar', 'contato'].includes(tl) && S.de && S.de !== tl) { dest = S.de; S.de = null; }
  S.tela = dest;
  render();
  if (dest === 'cochilo') Coch.checar();
}

/* ---------- madrugada ---------- */
function abrirMadrugada() {
  Sessao.novo('madrugada', { via: null });
  S.tela = 'madrugada';
  render();
  if (Nat.on) Nat.safe('brilho', { nivel: 0.05 });
}
function madrugadaLado() {
  if (Sessao.r) Sessao.r.extra.via = 'lado';
  const r = Sessao.encerrar('celular_de_lado');
  if (r) Pend.add({ id: r.id, tipo: 'madrugada', em: agora() });
  S.tela = 'madLado';
  render();
  if (Nat.on) Nat.safe('brilho', { nivel: 0.05 });
  setTimeout(() => { if (S.tela === 'madLado') { Nat.safe('minimizar'); S.tela = 'inicio'; } }, 1500);
}
function madrugadaFechar(saida) {
  const r = Sessao.encerrar(saida);
  if (r) Pend.add({ id: r.id, tipo: r.modo === 'meditar' ? 'meditar' : 'madrugada', em: agora() });
  S.tela = 'inicio';
  if (Nat.on) Nat.safe('minimizar');
  render();
}

/* ---------- abrir direto (widget, bloco nas Configurações rápidas, atalhos, alarme) ---------- */
function executarAcao(acao) {
  if (!acao) return;
  if (acao === 'pico') { if (!(Sessao.ativa && Sessao.modo === 'pico')) Sessao.pico(); else { S.tela = 'sessao'; render(); } }
  else if (acao === 'paz') { if (!Sessao.ativa) { S.tela = 'paz'; render(); } }
  else if (acao === 'cochilo') { if (Sessao.ativa && Sessao.modo === 'cochilo') { S.tela = 'cochiloSessao'; render(); } else if (!Sessao.ativa) Coch.abrir(); }
  else if (acao === 'madrugada') { if (!Sessao.ativa) abrirMadrugada(); }
  else if (acao === 'alarme') {
    /* only if it is still ringing: the action may be picked up a little late */
    Promise.resolve(Nat.on ? Nat.safe('alarmeStatus') : { tocando: true }).then(st => {
      if (st && st.tocando) { S.alarmeTocando = true; S.tela = 'alarme'; render(); }
    });
  }
}

/* ---------- o Android avisa por eventos, mas um evento pode se perder (a página recarregando,
   o app em segundo plano). Por isso a página também pergunta o estado: ao abrir e sempre que
   volta para a frente. ---------- */
async function pegarAcao() {
  if (!Nat.on) return null;
  const r = await Nat.safe('launchAction');
  return (r && r.acao) || null;
}
async function sincronizarSessao() {
  const g = Guia.g;
  if (!Nat.on || !g) return;
  const st = await Nat.safe('guiaState');
  if (!st || st.id !== g.id || Guia.g !== g) return;
  if (st.running) Guia.evento(Object.assign({}, st, { type: 'state' }));
  else if (st.ended && !st.complete) Guia.evento({ type: 'stopped', id: g.id, by: 'notification' });
  else Guia.tick();
}
async function sincronizarAlarme() {
  if (!Nat.on) return;
  const st = await Nat.safe('alarmeStatus');
  if (!st) return;
  if (st.tocando && S.tela !== 'alarme') { S.alarmeTocando = true; S.tela = 'alarme'; render(); }
  else if (!st.tocando && S.alarmeTocando) Coch.evento({ type: 'parou', tipo: Sessao.ativa && Sessao.modo === 'cochilo' ? 'cochilo' : '' });
}
async function sincronizar() {
  if (!Nat.on) return;
  await Nat.garantirOuvintes();
  const acao = await pegarAcao();
  if (acao) { executarAcao(acao); return; }
  await sincronizarSessao();
  await sincronizarAlarme();
}

/* ---------- primeira vez ---------- */
async function primeiraVez() {
  if (LS.get('iniciado')) return;
  LS.set('iniciado', agora());
  const info = await Nat.safe('info');
  /* com o TalkBack ligado, a voz do app falaria por cima do leitor de tela */
  if (info && info.talkback) { for (const m of ['pico', 'paz', 'cochilo', 'madrugada']) setPref('voz.' + m, false); }
}

/* ---------- a cada 15 segundos ---------- */
function tique() {
  if (Nat.on && document.visibilityState === 'visible') Nat.garantirOuvintes();
  if (S.tela === 'cochilo') { const el = $('#cochilo-hora'); if (el) el.innerHTML = t('wake_at', { h: hhmm(Coch.alvo()) }); }
  if (Sessao.ativa && Sessao.modo === 'cochilo' && Sessao.r.extra.alarme !== 'proprio') Coch.conferirAoVoltar();
}

function onClick(e) {
  const el = e.target.closest('[data-a]');
  if (!el) { if (e.target && e.target.id === 'folha') fecharFolha(); return; }
  const fn = ACT[el.dataset.a];
  if (!fn) return;
  if (el.tagName === 'A') e.preventDefault();
  try {
    const r = fn(el, e);
    if (r && typeof r.catch === 'function') r.catch(err => { try { console.warn('ação ' + el.dataset.a, err); } catch { /* nada */ } });
  } catch (err) { console.error(err); }
}

document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible') return;
  await sincronizar();
  const escuroDeNoite = ['madrugada', 'madDesperto', 'madLado'].includes(S.tela) || (S.tela === 'sessao' && Sessao.modo === 'madrugada');
  if (Nat.on && !escuroDeNoite) Nat.safe('brilho', { nivel: -1 });
  if (S.tela === 'madLado') S.tela = 'inicio';
  if (S.tela === 'cochilo' && Coch.painel === 'relogioVolta') { await Coch.relogioConferir(); return; }
  if (Sessao.ativa && Sessao.modo === 'cochilo') await Coch.conferirAoVoltar();
  if (['cochilo', 'preparar'].includes(S.tela)) await Coch.checar();
  if (S.tela === 'diagnostico') await Diag.carregar();
  if (Guia.g) Guia.tick();
  render();
});

async function iniciar() {
  setIdioma(prefs().lang);
  Guia.aoMudar = () => { atualizarFrase(); atualizarCirculo(); };
  Guia.aoTique = () => { atualizarCirculo(); atualizarMusica(); };
  Guia.aoTerminar = () => Sessao.guiaTerminou();
  Guia.aoPrincipal = g => Antes.entrou(g);
  document.addEventListener('click', onClick);
  /* controles deslizantes e campos de texto: mudam o estado sem redesenhar a tela */
  document.addEventListener('input', e => {
    const el = e.target.closest && e.target.closest('[data-in]');
    if (!el) return;
    if (el.dataset.in === 'mixVol') { Mix.volume(el.dataset.v, Number(el.value) / 100); atualizarMixUso(); }
    else if (el.dataset.in === 'extraVol') extraVolume(el.dataset.v, Number(el.value) / 100);
    else if (el.dataset.in === 'musVol') musVolume(Number(el.value));
    else if (el.dataset.in === 'camVol') {
      Secao.volume(el.dataset.m, el.dataset.v, Number(el.value) / 100);
      const r = el.nextElementSibling;
      if (r && r.dataset.rec) r.classList.toggle('igual', Math.abs(Number(r.dataset.rec) - Number(el.value)) <= 5);
    }
    else if (el.dataset.in === 'mixNome' && Mix.edit) Mix.edit.nome = el.value;
  });
  render();
  Nat.listen('guia', ev => Guia.evento(ev));
  Nat.listen('alarme', ev => Coch.evento(ev));
  Nat.listen('launch', async () => executarAcao(await pegarAcao()));
  Nat.listen('backButton', () => voltar(), 'App');
  const restaurou = await Sessao.restaurar();
  /* um som que ficou tocando sem sessão (por exemplo, o mix que estava sendo montado) para aqui */
  if (!restaurou && Nat.on) { const st = await Nat.safe('guiaState'); if (st && st.running && !Sessao.ativa) Nat.safe('guiaStop', { id: st.id }); }
  const acao = Nat.on ? await pegarAcao() : ((location.hash || '').replace('#', '') || null);
  if (acao) executarAcao(acao);
  else if (restaurou) render();
  if (Sessao.ativa && Sessao.modo === 'cochilo') await Coch.conferirAoVoltar();
  await sincronizarAlarme();
  /* the listeners may have been dropped by a page start that ran late; check again shortly */
  if (Nat.on) { setTimeout(() => sincronizar(), 1500); setTimeout(() => sincronizar(), 5000); }
  window.__fnOk = true;
  confirmarVersao();
  if (Nat.on) { enviarRotulos(); primeiraVez(); Nat.safe('info').then(i => { if (i) { window.__fnMidia = !!i.midia; if (S.tela === 'musica' || S.tela === 'respirar') render(); } }); }
  setTimeout(() => checarAtualizacao(false), 10000);
  setInterval(tique, 15000);
}
iniciar();

/* o volume do For Now no tocador: muda ao vivo (no máximo a cada 150 ms) e fica guardado */
let volTimer = null, volUltimo = 0;
function musVolume(pct) {
  setPref('musica.vol', pct);
  clearTimeout(volTimer);
  const enviar = () => { volUltimo = Date.now(); Guia.sync({ volSom: volMusica() }); };
  const espera = 150 - (Date.now() - volUltimo);
  if (espera <= 0) enviar(); else volTimer = setTimeout(enviar, espera);
}

/* o volume do som por baixo: muda ao vivo (no máximo a cada 150 ms) e fica guardado */
let extraTimer = null, extraUltimo = 0;
function extraVolume(v, vol) {
  const g = Guia.g, x = extrasDe(g).find(c => c.v === v);
  if (!x) return;
  x.vol = vol;
  salvarFundos(extrasDe(g));
  clearTimeout(extraTimer);
  const enviar = () => { extraUltimo = Date.now(); Guia.enviarSons(); };
  const espera = 150 - (Date.now() - extraUltimo);
  if (espera <= 0) enviar(); else extraTimer = setTimeout(enviar, espera);
}
