/* ---------- o guia: uma linha do tempo de frases, com voz e som ----------
   Modelo de tempo (o mesmo do lado Android): decorrido = (pausadoEm || agora) - ini - pausa.
   No celular, o serviço do Android é dono do relógio, da voz e do som, e continua com a tela
   bloqueada. A página só acompanha. No navegador, a própria página faz tudo (para testes). */
const Guia = {
  g: null,
  timer: null,
  aoMudar: null,     // (g, i) => a tela troca a frase
  aoTerminar: null,  // (g) => a sessão decide o que vem depois
  aoPrincipal: null, // (g) => a preparação acabou e começou a parte principal

  /* quanto dura cada frase: na respiração o tempo é exato; nas outras, pelo menos o tempo de ser dita com calma */
  duracoes(passos, exato) {
    return passos.map(([t, s]) => exato ? Math.max(300, s * 1000) : Math.max(1000, s * 1000, t ? (Math.ceil(t.length / 11) + 2) * 1000 : 0));
  },
  /* o fundo de uma configuração: um mix (salvo, ou sendo montado) toca em camadas; o resto é um som ou uma lista */
  fundoDe(c) {
    const mix = c.camadas ? null : Mix.de(c.som && c.som.startsWith('mix:') ? c.som : '');
    const camadas = c.camadas || (mix ? mix.camadas : null);
    const sons = camadas ? null : (c.sons || listaDoEstilo(c.som));
    return {
      som: c.camadas ? 'mix:' : somReal(c.som || 'silencio'),
      sons: sons ? sons.map(somReal).filter(x => x !== 'silencio') : null,
      camadas: camadas ? JSON.parse(JSON.stringify(camadas)) : null,
    };
  },

  /* cfg.antes: uma preparação (respiração ou meditação, de Antes.preparar) que vem antes das frases da
     sessão, no mesmo plano do Android (segue com a tela bloqueada). O som da sessão já toca por baixo
     dela, a não ser que cfg.fundoAntes dê outro (o treino): aí o da sessão entra quando ela acaba. */
  iniciar(cfg) {
    this.parar();
    const ant = cfg.antes || null;
    const principais = cfg.passos.filter(Boolean);
    const passos = ant ? [...ant.passos, ...principais] : principais;
    const durAntes = ant ? this.duracoes(ant.passos, ant.exato) : [];
    const dur = [...durAntes, ...this.duracoes(principais, cfg.exato)];
    const msAntes = durAntes.reduce((a, b) => a + b, 0);
    let total = dur.reduce((a, b) => a + b, 0);
    /* totalMs é o tempo da parte principal (depois da preparação) */
    if (cfg.totalMs && cfg.totalMs > total - msAntes) { dur[dur.length - 1] += cfg.totalMs - (total - msAntes); total = msAntes + cfg.totalMs; }
    const principal = this.fundoDe(cfg);
    const extras = (cfg.extras || []).filter(x => x && x.v && x.v !== 'silencio').map(x => ({ v: somReal(x.v), vol: x.vol }));
    const proprio = !!(ant && cfg.fundoAntes);
    const fundo = proprio ? this.fundoDe(cfg.fundoAntes) : principal;
    const nA = ant ? ant.passos.length : 0;
    const junta = (a, b, vazio) => (a || b) ? [...(a || Array(nA).fill(vazio)), ...(b || principais.map(() => vazio))] : null;
    const g = this.g = {
      id: uid(), tec: cfg.tec, passos, dur, total, ini: agora(), pausa: 0, pausadoEm: 0,
      voz: !!cfg.voz || !!(ant && ant.fala), som: fundo.som, fimFadeMs: cfg.fimFadeMs || 0, volume: cfg.volume || 1, idx: -1,
      sons: fundo.sons, faixa: 0, tipo: cfg.tipo || '', titulo: cfg.titulo || null,
      fases: ant ? junta(ant.fases, cfg.fases, null) : (cfg.fases || null),
      fk: ant ? (ant.fk ? [...ant.fk, ...principais.map((_, i) => 100000 + i)] : null) : (cfg.fk || null),
      camadas: fundo.camadas,
      extras: proprio ? [] : extras,
    };
    if (ant) {
      g.antes = {
        n: nA, ms: msAntes, tipo: ant.tipo, id: ant.id, min: ant.min, tec: ant.tec, titulo: ant.titulo, parte: ant.parte, principal: cfg.tec, feito: false,
        /* cada parte fala (ou não) conforme a voz dela */
        mudo: [!ant.fala, !cfg.voz],
        troca: proprio ? Object.assign({}, principal, { extras, volSom: cfg.volSom != null ? cfg.volSom : null }) : null,
      };
    }
    if (Nat.on) {
      const plano = {
        id: g.id, ini: g.ini, voz: g.voz, som: nativo(g.som), volume: g.volume, fimFade: g.fimFadeMs, rate: prefs().velocidade, lang: TTS_LANG[LANG],
        labels: { title: 'For Now', text: t('n_text'), paused: t('paused'), pause: t('pause'), resume: t('resume'), end: t('end'), channel: t('n_channel') },
        passos: passos.map((x, i) => this.mudo(g, i) ? { t: '', s: dur[i] / 1000, a: '', v: x[2] || 0 } : { t: x[0], s: dur[i] / 1000, a: clipe(x[0]), v: x[2] || 0 }),
      };
      if (g.sons) plano.sons = g.sons.map(nativo);
      if (g.camadas || g.extras.length) plano.camadas = this.camadasDe(g);
      const volSom = proprio ? cfg.fundoAntes.volSom : cfg.volSom;
      if (volSom != null) plano.volSom = volSom;
      /* o fundo misturado pelo app num só som (como os apps de música); "sistema" volta ao jeito antigo */
      plano.motor = prefs().motorSom === 'sistema' ? 'sistema' : 'app';
      /* junto com outros apps: o Android não pede ao Spotify (ou outro) que pare, e os dois tocam juntos */
      plano.junto = !!prefs().juntoApps;
      Nat.safe('guiaStart', plano);
    } else GuiaWeb.iniciar(g);
    this.salvar();
    this.tick();
    return g;
  },
  /* uma frase que não é dita: a da parte cuja voz está desligada (só aparece na tela) */
  mudo(g, i) { return !!(g && g.antes && g.antes.mudo && (i < g.antes.n ? g.antes.mudo[0] : g.antes.mudo[1])); },
  /* a preparação está acontecendo agora (e não a sessão em si) */
  naPreparacao(g = this.g) { return !!(g && g.antes && !g.antes.feito && this.indice(g) < g.antes.n); },
  /* a preparação acabou: no treino entra a música dele; a sessão anota e mostra a parte principal */
  entrarNaPrincipal(g) {
    if (!g || !g.antes || g.antes.feito) return;
    g.antes.feito = true;
    const x = g.antes.troca;
    if (x) {
      g.antes.troca = null;
      g.som = x.som; g.sons = x.sons; g.camadas = x.camadas; g.extras = x.extras || []; g.faixa = 0;
      if (Nat.on) { const o = { som: nativo(g.som), camadas: this.camadasDe(g) }; if (x.volSom != null) o.volSom = x.volSom; this.sync(o); }
      else GuiaWeb.som(g.som, g);
    }
    this.salvar();
    if (this.aoPrincipal) this.aoPrincipal(g);
  },
  salvar() { const g = this.g; if (!g) return; const { idx, ...resto } = g; LS.set('guia', resto); },
  decorrido(g = this.g) { return Math.max(0, (g.pausadoEm || agora()) - g.ini - g.pausa); },
  indice(g = this.g) {
    const e = this.decorrido(g);
    let i = 0, acc = 0;
    while (i < g.dur.length && e >= acc + g.dur[i]) { acc += g.dur[i]; i++; }
    return i;
  },
  /* a frase a mostrar: a do passo atual, ou a última dita antes de um silêncio */
  frase(g = this.g) {
    if (!g) return { texto: '', calado: true };
    const i = Math.min(Math.max(g.idx, 0), g.passos.length - 1);
    for (let k = i; k >= 0; k--) if (g.passos[k][0]) return { texto: g.passos[k][0], calado: k !== i };
    return { texto: '', calado: true };
  },
  tick() {
    clearTimeout(this.timer);
    const g = this.g;
    if (!g) return;
    const i = this.indice(g);
    if (i >= g.passos.length) { this.fim(); return; }
    if (g.antes && !g.antes.feito && i >= g.antes.n) this.entrarNaPrincipal(g);
    if (i !== g.idx) {
      g.idx = i;
      if (!Nat.on) GuiaWeb.passo(g, i);
      if (this.aoMudar) this.aoMudar(g, i);
    }
    if (this.aoTique) this.aoTique(g);
    this.timer = setTimeout(() => this.tick(), document.visibilityState === 'visible' ? 250 : 1000);
  },
  sync(o) { if (this.g && Nat.on) Nat.safe('guiaUpdate', Object.assign({ id: this.g.id }, o)); },
  pausar() {
    const g = this.g;
    if (!g || g.pausadoEm) return;
    g.pausadoEm = agora();
    this.sync({ pausadoEm: g.pausadoEm });
    if (!Nat.on) GuiaWeb.pausar(g);
    this.salvar();
  },
  continuar() {
    const g = this.g;
    if (!g || !g.pausadoEm) return;
    g.pausa += agora() - g.pausadoEm;
    g.pausadoEm = 0;
    this.sync({ pausa: g.pausa, pausadoEm: 0, refalar: true });
    if (!Nat.on) { GuiaWeb.continuar(g); GuiaWeb.passo(g, g.idx); }
    this.salvar();
    this.tick();
  },
  setVoz(v) {
    const g = this.g;
    if (!g) return;
    g.voz = !!v;
    this.sync({ voz: g.voz, refalar: g.voz });
    if (!Nat.on) { if (g.voz) GuiaWeb.passo(g, g.idx); else GuiaWeb.calar(); }
    this.salvar();
  },
  setSom(s) {
    const g = this.g;
    if (!g) return;
    g.som = somReal(s);
    const mix = Mix.de(g.som.startsWith('mix:') ? g.som : '');
    g.camadas = mix ? JSON.parse(JSON.stringify(mix.camadas)) : null;
    const l = mix ? null : listaDoEstilo(g.som);
    g.sons = l ? l.map(somReal) : null;
    g.faixa = 0;
    this.enviarSons();
    if (!Nat.on) GuiaWeb.som(g.som, g);
    this.salvar();
  },
  /* lista de músicas: a próxima agora, com uma transição curta */
  /* as camadas como vão ao Android (na versão 8D, se ligada; os tons como receita) */
  camadasPlano(camadas) {
    return Mix.plano(camadas).map(c => {
      return { sons: c.sons.map(s => nativo(s, c.hz)), vol: c.vol };
    });
  },
  /* tudo o que toca ao fundo, como camadas: o mix (ou o som / a lista) e os sons por baixo, cada um no seu volume */
  camadasDe(g) {
    const base = g.camadas ? this.camadasPlano(g.camadas)
      : g.som === 'silencio' ? [] : [{ sons: (g.sons || [g.som]).map(nativo), vol: 1 }];
    for (const x of extrasDe(g)) base.push({ sons: [nativo(x.v)], vol: Math.round(x.vol * 100) / 100 });
    return base;
  },
  /* manda ao Android o fundo atual: o que muda entra e sai devagar, sem cortar */
  enviarSons() {
    const g = this.g;
    if (!g || !Nat.on) return;
    this.sync({ som: nativo(g.som), camadas: this.camadasDe(g) });
  },
  /* os sons por baixo da música (até 4), cada um com o seu volume: o que entra ou sai muda ao vivo */
  setExtras(lista) {
    const g = this.g;
    if (!g) return;
    g.extras = (lista || []).filter(x => x && x.v && x.v !== 'silencio').slice(0, MAX_FUNDOS).map(x => ({ v: somReal(x.v), vol: x.vol }));
    delete g.extra;
    this.enviarSons();
    this.salvar();
  },
  /* o mix sendo montado mudou */
  setCamadas(camadas) {
    const g = this.g;
    if (!g) return;
    g.camadas = JSON.parse(JSON.stringify(camadas));
    this.enviarSons();
  },
  proxima() {
    const g = this.g;
    if (!g || !g.sons || g.sons.length < 2) return;
    g.faixa = (g.faixa + 1) % g.sons.length;
    this.sync({ proxima: true });
    this.salvar();
  },
  /* parar por escolha (Sair, Trocar): sem esperar o fim */
  parar() {
    clearTimeout(this.timer);
    if (this.g) {
      if (Nat.on) Nat.safe('guiaStop', { id: this.g.id });
      else GuiaWeb.parar();
    }
    this.g = null;
    LS.del('guia');
  },
  /* fim natural: o lado Android termina sozinho, com o som saindo devagar */
  fim() {
    clearTimeout(this.timer);
    const g = this.g;
    if (g && g.antes && !g.antes.feito) this.entrarNaPrincipal(g);
    this.g = null;
    LS.del('guia');
    if (!Nat.on) GuiaWeb.parar();
    if (g && this.aoTerminar) this.aoTerminar(g);
  },
  /* quando a página volta (o Android pode ter fechado o app enquanto o guia seguia) */
  async restaurar() {
    const s = LS.get('guia');
    if (!s) return 'nada';
    if (Nat.on) {
      const st = await Nat.safe('guiaState');
      if (st && st.id === s.id && st.running) {
        this.g = Object.assign(s, { ini: st.ini, pausa: st.pausa, pausadoEm: st.pausadoEm, idx: -1 });
        this.tick();
        return 'rodando';
      }
      LS.del('guia');
      return st && st.id === s.id && st.complete ? 'terminou' : 'parou';
    }
    const g = Object.assign(s, { idx: -1 });
    if (this.decorrido(g) >= g.total) { LS.del('guia'); return 'terminou'; }
    this.g = g;
    GuiaWeb.iniciar(g);
    this.tick();
    return 'rodando';
  },
  /* eventos do Android: pausa pela notificação, ligação, fone desconectado, Encerrar */
  evento(ev) {
    const g = this.g;
    if (!g || !ev || ev.id !== g.id) return;
    if (ev.type === 'state') {
      g.ini = ev.ini; g.pausa = ev.pausa; g.pausadoEm = ev.pausadoEm;
      if (typeof ev.faixa === 'number') g.faixa = ev.faixa;
      this.salvar();
      if (typeof atualizarEstadoSessao === 'function') atualizarEstadoSessao();
      this.tick();
    } else if (ev.type === 'stopped' && (ev.by === 'notification' || ev.by === 'alarme')) {
      clearTimeout(this.timer);
      this.g = null;
      LS.del('guia');
      Sessao.paradaPorFora();
    } else if (ev.type === 'done') {
      this.tick();
    }
  },
};

/* os sons por baixo de uma sessão (uma sessão salva por uma versão antiga tinha um só) */
const extrasDe = g => (g && (g.extras || (g.extra && g.extra.v ? [g.extra] : []))) || [];

/* no navegador (testes): voz do próprio navegador, se houver, e o som pela página */
/* a gravação de uma frase (em português ou inglês, na voz escolhida), se existir; senão lê a voz do celular */
function clipe(texto) {
  if (!texto || !temMidia()) return '';
  const tipo = prefs().vozTipo;
  if (tipo === 'android') return '';
  const vozes = LANG === 'pt' ? (typeof VOZ_PT !== 'undefined' && VOZ_PT) : LANG === 'en' ? (typeof VOZ_EN !== 'undefined' && VOZ_EN) : null;
  const m = (vozes && vozes[tipo === 'masculina' ? 'masculina' : 'feminina']) || {};
  return m[texto] || '';
}
/* o som que dá para tocar aqui: no app, as gravações (e as antigas chuva/ondas viram as gravadas);
   no navegador, os sons feitos em código */
function somReal(v) {
  if (!v) return 'silencio';
  if (SUBSTITUI[v]) v = SUBSTITUI[v];
  if (v.startsWith('midia/camadas/')) return 'silencio';
  if (v.startsWith('mix:')) return temMidia() && Mix.de(v) ? v : 'silencio';
  if (temMidia()) return v === 'chuva' ? 'midia/sons/N01.ogg' : v === 'ondas' ? 'midia/sons/N02.ogg' : v === 'grave' ? 'midia/ruidos/marrom.ogg' : v;
  if (v.startsWith('midia/')) return v === 'midia/sons/N02.ogg' ? 'ondas' : v.startsWith('midia/sons/') ? 'chuva' : v.startsWith('midia/ruidos/') ? 'grave' : 'silencio';
  return v;
}

const GuiaWeb = {
  audio: null,
  iniciar(g) { this.som(g.som, g); },
  som(id, g) {
    try {
      if (this.audio) { this.audio.pause(); this.audio = null; }
      if (id && id !== 'silencio' && !id.startsWith('mix:') && !id.startsWith('midia/')) {
        const a = new Audio('sons/' + id + '.ogg');
        a.loop = true;
        a.volume = Math.min(1, 0.6 * ((g && g.volume) || 1));
        a.play().catch(() => { /* sem permissão para tocar ainda */ });
        this.audio = a;
      }
    } catch { /* sem áudio */ }
  },
  passo(g, i) {
    const t = g && g.passos[i] && g.passos[i][0];
    if (!g || !g.voz || !t || g.pausadoEm || Guia.mudo(g, i) || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t);
      u.lang = TTS_LANG[LANG];
      u.rate = prefs().velocidade;
      speechSynthesis.speak(u);
    } catch { /* sem voz */ }
  },
  calar() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch { /* nada */ } },
  pausar() { this.calar(); if (this.audio) this.audio.pause(); },
  continuar() { if (this.audio) this.audio.play().catch(() => { /* nada */ }); },
  parar() { this.calar(); if (this.audio) { this.audio.pause(); this.audio = null; } },
};
