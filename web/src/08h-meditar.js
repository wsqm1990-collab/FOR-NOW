/* ---------- meditação guiada: a sessão, o tempo de cada frase e o som de cada meditação ----------
   Cada meditação é uma "parte" com som próprio (camadas "med-<id>", como Paz ou Cochilo): o objetivo
   dela decide a recomendação do dia, os volumes e quais sons aparecem primeiro na lista. */
for (const m of MEDITACOES) OBJ_SECAO['med-' + m.id] = m.obj;
/* a parte que usa o cálculo do Estudo (o Foco: sem música, que tira a atenção) */
const MODO_SECAO = {};
for (const m of MEDITACOES) if (m.modo) MODO_SECAO['med-' + m.id] = m.modo;
const modoDaSecao = k => (k === 'treino' || k === 'estudo' ? k : MODO_SECAO[k] || null);

const Medita = {
  de(id) { return MEDITACOES.find(m => m.id === id) || null; },
  daChave(k) { return k && k.startsWith('med-') ? this.de(k.slice(4)) : null; },
  chave(id) { return 'med-' + id; },
  frase(f) { return tr(typeof f === 'string' ? FRASES_MED[f] : f); },
  minutos(id) {
    const m = this.de(id), v = Number(((prefs().meditar || {}).min || {})[id]);
    return m && m.duracoes.includes(v) ? v : m ? m.padrao : 10;
  },
  /* quanto a voz leva numa frase: a duração da gravação, se houver; senão uma estimativa com folga
     (as vozes gravadas dizem umas 12 letras por segundo; na meditação, mais devagar) */
  leitura(txt) {
    const c = clipe(txt), d = c && typeof DUR_VOZ !== 'undefined' ? DUR_VOZ[c] : 0;
    return d ? Math.ceil(d + 1.5) : Math.ceil(txt.length / 9) + 2;
  },
  /* as frases e quanto dura cada uma: as pausas crescem ou encolhem para caber nos minutos escolhidos.
     semFechar: antes de um cochilo ou de dormir, sem as frases que mandam abrir os olhos e voltar */
  passos(id, min, opts = {}) {
    const m = this.de(id);
    const segs = m.roteiro.filter(s => (!(s[2] || '').includes('longo') || min > m.duracoes[0]) && !(opts.semFechar && /^fechar/.test(typeof s[1] === 'string' ? s[1] : '')));
    const txt = segs.map(s => this.frase(s[1]));
    const fixo = segs.map(s => (s[2] || '').includes('fixo'));
    const ler = txt.map(x => this.leitura(x));
    const ocupado = ler.reduce((a, b) => a + b, 0) + segs.reduce((a, s, i) => a + (fixo[i] ? s[0] : 0), 0);
    const pesos = segs.reduce((a, s, i) => a + (fixo[i] ? 0 : s[0]), 0) || 1;
    const k = Math.max(0.3, (min * 60 - ocupado) / pesos);
    return segs.map((s, i) => [txt[i], ler[i] + (fixo[i] ? s[0] : Math.max(3, Math.round(s[0] * k)))]);
  },
  /* o som: as camadas desta meditação (na primeira vez, a recomendação do dia para o objetivo dela) */
  prepararSom(id) {
    const k = this.chave(id), p = prefs();
    if (p.som && p.som[k] !== undefined) return;
    const d = Dia.plano(k);
    if (d) Secao.salvar(k, Dia.camadas(d));
    else Secao.definir(k, 'silencio');
  },
  comecar(id) {
    const m = this.de(id);
    if (!m) return;
    this.prepararSom(id);
    const p = prefs(), min = this.minutos(id), k = this.chave(id);
    Sessao.novo('meditar', { med: id, min, dormir: !!m.dormir });
    Sessao.tec = 'med_' + id;
    Sessao.fase = 'guia';
    Sessao.r.passos.push({ tec: 'med_' + id, ini: agora(), fim: null });
    Hist.salvar(Sessao.r);
    const camadas = Secao.camadas(k);
    const cfg = {
      tec: 'med_' + id, tipo: 'meditar', titulo: m.nome, passos: this.passos(id, min), voz: p.voz.meditar !== false,
      /* para dormir, o som continua meia hora depois da voz e some devagar (3 min) */
      totalMs: (min + (m.dormir ? 30 : 0)) * 60000, fimFadeMs: m.dormir ? 180000 : 12000, volume: m.dormir ? 0.8 : 1,
    };
    if (camadas.length) cfg.camadas = camadas; else cfg.som = 'silencio';
    Guia.iniciar(cfg);
    Sessao.salvarEstado();
    S.tela = 'sessao';
    render();
  },
};
