/* ---------- a recomendação do dia ----------
   Cada parte do app (Paz, Cochilo, Respiração, Treino, Estudo, Pico, Madrugada) e cada uso da Música
   ganha, a cada dia, um mix montado para o objetivo dela, com o mesmo cálculo do assistente: as músicas
   e os sons gravados que mais combinam com aquele objetivo (pelo que foi medido em cada arquivo) e os
   volumes que a pesquisa usa. Só entra o que tem estudo por trás: música e sons gravados; binaural e
   frequências ficam de fora (a pesquisa sobre eles é pequena). Entre os melhores para o objetivo, a
   escolha muda de um dia para o outro e fica a mesma o dia todo. Pedido do Walter, dez 2026. */
const Dia = {
  cache: {},
  hoje() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; },
  semente(txt) {
    let h = 2166136261;
    for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  },
  /* o cálculo do assistente tem um pouco de acaso: aqui ele vem da data, para o dia inteiro dar o mesmo mix */
  comSemente(s, fn) {
    const r = Math.random;
    let x = s || 1;
    Math.random = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
    try { return fn(); } finally { Math.random = r; }
  },
  /* a chave: uma parte ("cochilo") ou um uso da música ("musica:dormir") */
  objetivo(chave) {
    if (chave.startsWith('musica:')) return { obj: chave.slice(7), modo: null };
    return { obj: OBJ_SECAO[chave] || 'relaxar', modo: chave === 'treino' || chave === 'estudo' ? chave : null };
  },
  plano(chave) {
    if (!temMidia()) return null;
    const dia = this.hoje(), k = dia + ':' + chave;
    if (this.cache[k] !== undefined) return this.cache[k];
    const s = this.semente(k);
    const r = this.comSemente(s, () => this.montar(chave, s));
    this.cache[k] = r;
    return r;
  },
  montar(chave, s) {
    const { obj, modo } = this.objetivo(chave);
    const it = entender('');
    const melhores = (l, n) => l.sort((a, b) => b[1] - a[1]).slice(0, n);
    /* a música: no Estudo, nenhuma (palavras e mudanças tiram a atenção); no Treino, só com batida */
    let musica = null;
    if (modo !== 'estudo') {
      let ids = MUSICAS.map(m => m[0]).filter(id => disponivel(caminhoMusica(id)));
      if (modo === 'treino') ids = ids.filter(id => (FICHA[caminhoMusica(id)] || {}).bpm >= 100);
      const c = melhores(ids.map(id => [id, pontuarMusica(id, obj, it, modo)]), 3);
      if (c.length) musica = caminhoMusica(c[s % c.length][0]);
    }
    /* o som por baixo (ou o principal, sem música): gravações da natureza e ruídos; no Treino com música, nenhum */
    const fundos = [];
    if (!(modo === 'treino' && musica)) {
      const c = melhores(FUNDOS.filter(f => (f.c === 'natureza' || f.c === 'ruido') && disponivel(f.v)).map(f => [f.v, pontuarFundo(f.v, obj, it, !!musica)]), 3);
      if (c.length) fundos.push(c[(s >>> 4) % c.length][0]);
    }
    if (!musica && !fundos.length) return null;
    const plano = montarCamadas({ obj, modo, fone: true, musica, fundos, tons: [], avisos: [], it, pedido: '', origem: 'dia' });
    if (!plano.camadas.length) return null;
    plano.nome = this.nome(plano);
    plano.notas = notasDo(plano).filter(k => CIENCIA[k]);
    return plano;
  },
  /* o nome, como o do assistente, sem número no fim */
  nome(plano) {
    const m = plano.camadas.find(c => ehMusicaV(c.v)), f = plano.camadas.find(c => !ehMusicaV(c.v));
    const curto = v => (NOME_CURTO[v] ? tr(NOME_CURTO[v]) : nomeSom(v).replace(/,.*$/, ''));
    const para = tr(OBJ_PARA[plano.modo === 'treino' || plano.modo === 'estudo' ? plano.modo : plano.obj]);
    let base = f && m ? `${curto(f.v)} ${t('and_short')} ${curto(m.v)}` : curto((f || m).v);
    base = base.charAt(0).toUpperCase() + base.slice(1);
    const nome = `${base} ${para}`;
    return nome.length > 48 ? `${curto((f || m).v)} ${para}` : nome;
  },
  /* as camadas como as partes guardam */
  camadas(plano) {
    return plano.camadas.map(c => { const x = { v: c.v, vol: c.vol }; if (c.hz) x.hz = c.hz; if (c.so) x.so = true; return x; });
  },
  emUso(chave) {
    const p = this.plano(chave);
    if (!p || chave.startsWith('musica:')) return false;
    const a = Secao.camadas(chave).map(c => c.v).sort().join('|'), b = p.camadas.map(c => c.v).sort().join('|');
    return a === b;
  },
  /* numa parte: o som dela passa a ser o mix de hoje (cada camada no volume recomendado) */
  usar(chave) {
    const p = this.plano(chave);
    if (!p) return false;
    Secao.salvar(chave, this.camadas(p));
    Secao.mudou(chave);
    return true;
  },
  /* na Música: toca o mix de hoje (guardado escondido, como os das partes) */
  ouvir(chave) {
    const p = this.plano(chave);
    if (!p) return;
    const id = 'dia-' + chave.slice(7);
    const outros = (LS.get('mixes', []) || []).filter(x => x.id !== id);
    outros.push({ id, nome: p.nome, camadas: this.camadas(p), uso: p.obj, cat: p.obj, secao: 'dia' });
    LS.set('mixes', outros);
    Mus.tocar('mix:' + id);
  },
};
