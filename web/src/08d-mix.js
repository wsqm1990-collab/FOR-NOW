/* ---------- meus mixes ----------
   Um mix junta uma música (se quiser) com sons da natureza, ruídos, binaurais e nootrópicos, cada um no
   seu volume. Enquanto monta, você ouve ao vivo (pelo Android).
   Ao salvar, o app decide sozinho para que ele serve (relaxar, focar, acalmar ou dormir) somando
   o peso de cada som pelo volume dele no conjunto, e diz por quê. Dá para trocar, se discordar. */
const Mix = {
  edit: null,        // o mix sendo montado: { id, nome, camadas: [{ v, vol }], uso: 'auto' | um dos USOS }
  ultimoEnvio: 0,
  envioTimer: null,

  /* os mixes salvos; os de antes, com sons que saíram do app, trocam esses sons pelos novos */
  todos() {
    return (LS.get('mixes', []) || []).map(m => Object.assign({}, m, {
      camadas: (m.camadas || []).map(c => Object.assign({}, c, { v: SUBSTITUI[c.v] || c.v })).filter(c => !c.v.startsWith('midia/camadas/')),
    })).filter(m => m.camadas.length);
  },
  de(v) { const id = String(v || '').replace(/^mix:/, ''); return this.todos().find(m => m.id === id) || null; },

  /* para que serve um conjunto, e os dois sons que mais pesaram nisso */
  classificar(camadas) {
    const tot = [0, 0, 0, 0];
    for (const c of camadas) { const p = PERFIL[c.v]; if (p) p[0].forEach((w, i) => { tot[i] += w * c.vol; }); }
    if (!tot.some(x => x > 0)) return { uso: null, razoes: [] };
    const i = tot.indexOf(Math.max(...tot));
    const razoes = camadas.filter(c => PERFIL[c.v]).map(c => [c.v, PERFIL[c.v][0][i] * c.vol])
      .sort((a, b) => b[1] - a[1]).slice(0, 2).map(([v]) => `“${nomeSom(v)}”`);
    return { uso: USOS[i], razoes };
  },
  usoFinal(m) { return m.uso && m.uso !== 'auto' ? m.uso : (this.classificar(m.camadas).uso || 'relaxar'); },

  /* as camadas como o Android toca: uma música segue com as do mesmo estilo */
  plano(camadas) {
    return camadas.filter(c => c.vol > 0).map(c => {
      /* "so": só esta música (os tons foram afinados nela); hz: tom afinado.
         Nenhuma equalização vai ao Android, nem a de mixes antigos: no HyperOS (Xiaomi/Poco), o equalizador do
         Android preso a um som faz o fone Bluetooth chiar e cortar com a tela desligada (dez 2026). */
      const x = { sons: (c.so ? [c.v] : listaDoEstilo(c.v) || [c.v]).map(somReal), vol: Math.round(c.vol * 100) / 100 };
      if (c.hz) x.hz = c.hz;
      return x;
    });
  },
  descricao(m) { return m.camadas.map(c => nomeSom(c.v)).join(', '); },

  /* ----- montar ----- */
  novo() { this.edit = { id: null, nome: '', camadas: [], uso: 'auto' }; },
  editar(id) {
    const m = this.de(id);
    if (!m) return false;
    this.edit = JSON.parse(JSON.stringify({ id: m.id, nome: m.nome, camadas: m.camadas, uso: m.uso || 'auto' }));   /* eq, hz e so vão junto */
    return true;
  },
  tem(v) { return !!this.edit && this.edit.camadas.some(c => c.v === v); },
  temMusica() { return !!this.edit && this.edit.camadas.some(c => c.v.startsWith('midia/musicas/')); },
  alternar(v) {
    const e = this.edit;
    if (!e) return;
    const i = e.camadas.findIndex(c => c.v === v);
    if (i >= 0) e.camadas.splice(i, 1);
    else {
      const musica = v.startsWith('midia/musicas/');
      /* uma música de cada vez (duas músicas juntas desafinam); o resto vai por baixo */
      if (musica) e.camadas = e.camadas.filter(c => !c.v.startsWith('midia/musicas/'));
      if (e.camadas.length >= 5) e.camadas.splice(e.camadas.findIndex(c => !c.v.startsWith('midia/musicas/')), 1);
      e.camadas.push({ v, vol: musica ? 0.85 : v.startsWith('midia/binaural/') ? 0.35 : ehTom(v) ? 0.3 : 0.5 });
    }
    this.ouvir();
  },
  volume(v, vol) {
    const c = this.edit && this.edit.camadas.find(x => x.v === v);
    if (!c) return;
    c.vol = Math.max(0.05, Math.min(1, vol));
    this.ouvir();
  },
  nomeSugerido() {
    const e = this.edit;
    return (e && e.camadas.slice().sort((a, b) => b.vol - a.vol).slice(0, 2).map(c => nomeSom(c.v)).join(' + ')) || t('mix_word');
  },

  /* ----- ouvir enquanto monta: uma sessão sem histórico, que para ao sair da tela ----- */
  podeOuvir() { return temMidia() && !Sessao.ativa; },
  ouvindo() { return !!(Guia.g && Guia.g.tipo === 'mixPrevia'); },
  ouvir() {
    if (!this.podeOuvir() || !this.edit) return;
    if (!this.edit.camadas.length) { this.pararDeOuvir(); return; }
    if (!this.ouvindo()) {
      Guia.iniciar({ tec: 'mix', tipo: 'mixPrevia', passos: [['', 1]], camadas: this.edit.camadas, voz: false, totalMs: 60 * 60000, fimFadeMs: 4000, volSom: 0.7 });
      return;
    }
    /* mudanças ao vivo, no máximo a cada 150 ms (o Android desliza os volumes) */
    clearTimeout(this.envioTimer);
    const enviar = () => { this.ultimoEnvio = Date.now(); if (this.ouvindo() && this.edit) Guia.setCamadas(this.edit.camadas); };
    const espera = 150 - (Date.now() - this.ultimoEnvio);
    if (espera <= 0) enviar(); else this.envioTimer = setTimeout(enviar, espera);
  },
  pararDeOuvir() { clearTimeout(this.envioTimer); if (this.ouvindo()) Guia.parar(); },

  salvar(nome) {
    const e = this.edit;
    if (!e || !e.camadas.length) return null;
    const antes = e.id ? this.de(e.id) : null;
    const m = {
      id: e.id || 'm' + uid(),
      nome: (nome || '').trim().slice(0, 40) || this.nomeSugerido(),
      camadas: e.camadas.map(c => { const x = { v: c.v, vol: Math.round(c.vol * 100) / 100 }; if (c.hz) x.hz = c.hz; if (c.so) x.so = true; return x; }),
      uso: e.uso || 'auto',
    };
    /* um mix do assistente guarda a explicação; mexido depois, ela avisa que é da versão original */
    if (antes && antes.porque) {
      m.porque = Object.assign({}, antes.porque);
      if (JSON.stringify(antes.camadas.map(c => [c.v, c.vol])) !== JSON.stringify(m.camadas.map(c => [c.v, c.vol]))) m.porque.ajustado = true;
    }
    m.cat = this.usoFinal(m);
    const l = this.todos();
    const i = l.findIndex(x => x.id === m.id);
    if (i >= 0) l[i] = m; else l.push(m);
    LS.set('mixes', l);
    this.edit = null;
    return m;
  },
  apagar(id) {
    LS.set('mixes', this.todos().filter(m => m.id !== id));
    /* quem usava este mix como fundo volta ao silêncio */
    const p = prefs();
    for (const k of Object.keys(p.som)) if (p.som[k] === 'mix:' + id) setPref('som.' + k, 'silencio');
    if (fundosSalvos().some(x => x.v === 'mix:' + id)) salvarFundos(fundosSalvos().filter(x => x.v !== 'mix:' + id));
    this.edit = null;
  },
};

/* ---------- as camadas de cada parte do app ----------
   Cada parte (Pico, Paz, Cochilo, Madrugada, Respiração, Treino, Estudo) junta até 5 sons, cada um
   no seu volume, e eles valem só para aquela parte. Ficam guardados como um mix escondido
   ("sec-<parte>", que não aparece na lista de mixes), então toda sessão já sabe tocá-los. Um som
   sozinho escolhido antes vira a primeira camada. O volume recomendado vem do mesmo cálculo do
   assistente: o nível medido de cada arquivo e o objetivo daquela parte. */
const SECOES = ['pico', 'paz', 'cochilo', 'madrugada', 'respirar', 'treino', 'estudo'];
const OBJ_SECAO = { pico: 'acalmar', paz: 'relaxar', cochilo: 'dormir', madrugada: 'dormir', respirar: 'acalmar', treino: 'focar', estudo: 'focar' };
const MAX_CAMADAS = 5;
const volCamada = v => (v.startsWith('midia/musicas/') ? 0.85 : v.startsWith('midia/binaural/') ? 0.35 : ehTom(v) ? 0.3 : 0.5);
const Secao = {
  previa: null,
  timer: null,
  ultimo: 0,
  somDe(m) { const p = prefs(); return (m === 'treino' || m === 'estudo' ? p[m].som : p.som[m]) || 'silencio'; },
  definir(m, v) { if (m === 'treino' || m === 'estudo') setPref(m + '.som', v); else setPref('som.' + m, v); },
  camadas(m) {
    const s = SUBSTITUI[this.somDe(m)] || this.somDe(m);
    if (!s || s === 'silencio') return [];
    if (s.startsWith('mix:')) { const x = Mix.de(s); return x ? JSON.parse(JSON.stringify(x.camadas)) : []; }
    return existeSom(s) ? [{ v: s, vol: volCamada(s) }] : [];
  },
  salvar(m, camadas) {
    const outros = (LS.get('mixes', []) || []).filter(x => x.id !== 'sec-' + m);
    const cs = camadas.filter(c => c && c.v && c.v !== 'silencio').slice(0, MAX_CAMADAS).map(c => {
      const x = { v: c.v, vol: Math.round(Math.max(0.05, Math.min(1, c.vol)) * 100) / 100 };
      if (c.hz) x.hz = c.hz;
      if (c.so) x.so = true;
      return x;
    });
    if (!cs.length) { LS.set('mixes', outros); this.definir(m, 'silencio'); return cs; }
    outros.push({ id: 'sec-' + m, nome: cs.map(c => nomeSom(c.v)).join(' + ').slice(0, 60), camadas: cs, uso: OBJ_SECAO[m], cat: OBJ_SECAO[m], secao: m });
    LS.set('mixes', outros);
    this.definir(m, 'mix:sec-' + m);
    return cs;
  },
  tem(m, v) { return this.camadas(m).some(c => c.v === v); },
  /* tocar num som: entra (no volume do tipo dele) ou sai; uma música de cada vez */
  alternar(m, v) {
    let l = this.camadas(m);
    if (v === 'silencio') l = [];
    else if (l.some(c => c.v === v)) l = l.filter(c => c.v !== v);
    else {
      if (v.startsWith('midia/musicas/')) l = l.filter(c => !c.v.startsWith('midia/musicas/'));
      if (l.length >= MAX_CAMADAS) { aviso(t('layers_max', { n: MAX_CAMADAS })); return false; }
      l.push({ v, vol: volCamada(v) });
    }
    this.salvar(m, l);
    this.mudou(m);
    return true;
  },
  volume(m, v, vol) {
    const l = this.camadas(m), c = l.find(x => x.v === v);
    if (!c) return;
    c.vol = vol;
    this.salvar(m, l);
    this.mudou(m);
  },
  tirar(m, v) { this.salvar(m, this.camadas(m).filter(c => c.v !== v)); this.mudou(m); },
  /* o recomendado para o objetivo desta parte: o volume de cada camada, pelo nível medido */
  recomendado(m, camadas = this.camadas(m)) {
    if (!camadas.length) return null;
    const musica = (camadas.find(c => c.v.startsWith('midia/musicas/')) || {}).v || null;
    const fundos = camadas.filter(c => !c.v.startsWith('midia/musicas/') && !ehTomV(c.v)).map(c => c.v);
    const tons = camadas.filter(c => ehTomV(c.v)).map(c => c.v);
    return montarCamadas({ obj: OBJ_SECAO[m], modo: m === 'treino' || m === 'estudo' ? m : null, fone: true, musica, fundos, tons });
  },
  aplicarRecomendado(m) {
    const p = this.recomendado(m);
    if (!p) return;
    this.salvar(m, p.camadas);
    this.mudou(m);
  },
  /* ouvir enquanto monta: fora de uma sessão, até sair da tela */
  podeOuvir() { return temMidia() && !Sessao.ativa; },
  ouvindo(m) { return !!(Guia.g && Guia.g.tipo === 'secPrevia') && (!m || this.previa === m); },
  ouvir(m) {
    const l = this.camadas(m);
    if (!this.podeOuvir() || !l.length) return;
    this.previa = m;
    this.tela = S.tela;
    Guia.iniciar({ tec: 'mix', tipo: 'secPrevia', passos: [['', 1]], camadas: l, voz: false, totalMs: 30 * 60000, fimFadeMs: 3000, volSom: 0.7 });
  },
  parar() { clearTimeout(this.timer); if (this.ouvindo()) Guia.parar(); this.previa = null; },
  /* as mudanças vão ao vivo para o que está tocando, no máximo a cada 150 ms */
  mudou(m) {
    if (!this.ouvindo(m)) return;
    const l = this.camadas(m);
    if (!l.length) { this.parar(); return; }
    clearTimeout(this.timer);
    const enviar = () => { this.ultimo = Date.now(); if (this.ouvindo(m)) Guia.setCamadas(this.camadas(m)); };
    const espera = 150 - (Date.now() - this.ultimo);
    if (espera <= 0) enviar(); else this.timer = setTimeout(enviar, espera);
  },
};
