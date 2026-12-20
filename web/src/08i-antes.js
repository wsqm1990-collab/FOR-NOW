/* ---------- "Começar com": uma respiração ou uma meditação antes da sessão (pedido do Walter, dez 2026) ----------
   No cochilo, no treino, no estudo e na música (em cada uso, e no Dormir agora), dá para escolher começar
   com uma respiração ou uma meditação curta. Ela vai ao Android junto com a sessão, num plano só: as
   frases dela e depois as da sessão. Assim tudo segue com a tela bloqueada, e a sessão começa sozinha
   quando ela acaba. No cochilo e na música o som da sessão já toca por baixo dela; no treino ela usa o
   som próprio (o da respiração, ou o daquela meditação) e a música do treino entra quando ela acaba.
   O cochilo conta o tempo dele depois dela: o despertador já é marcado contando a preparação.
   "Pular" adianta o relógio até o começo da sessão, sem cortar o som (e adianta o despertador). */
const ANTES = {
  /* parte: as respirações e as meditações na ordem do que mais combina (a primeira é a sugerida);
     descanso: antes de cochilar ou dormir, a meditação termina sem mandar abrir os olhos */
  cochilo: { resps: ['longa', 'r478', 'coerente', 'suspiro', 'quadrada'], meds: ['tensao', 'sono', 'ansiedade', 'pensamentos', 'gentileza'], descanso: true },
  treino: { resps: ['quadrada', 'coerente', 'suspiro', 'longa', 'r478'], meds: ['foco', 'ansiedade', 'pensamentos', 'gentileza'] },
  estudo: { resps: ['quadrada', 'coerente', 'longa', 'suspiro', 'r478'], meds: ['foco', 'ansiedade', 'pensamentos', 'gentileza'] },
  'mus-relaxar': { resps: ['coerente', 'longa', 'suspiro', 'r478', 'quadrada'], meds: ['tensao', 'gentileza', 'ansiedade', 'pensamentos'] },
  'mus-focar': { resps: ['quadrada', 'coerente', 'longa', 'suspiro', 'r478'], meds: ['foco', 'ansiedade', 'pensamentos', 'gentileza'] },
  'mus-acalmar': { resps: ['longa', 'suspiro', 'coerente', 'r478', 'quadrada'], meds: ['ansiedade', 'pensamentos', 'tensao', 'gentileza'] },
  'mus-dormir': { resps: ['r478', 'longa', 'coerente', 'suspiro', 'quadrada'], meds: ['sono', 'tensao', 'ansiedade', 'pensamentos', 'gentileza'], descanso: true },
};
const ANTES_RMIN = [1, 3, 5];
const ANTES_MMIN = [5, 10];

const Antes = {
  /* o que está escolhido para uma parte (com os padrões) */
  de(parte) {
    const c = ANTES[parte];
    if (!c) return null;
    const a = Object.assign({ tipo: 'nada', resp: c.resps[0], rmin: 3, med: c.meds[0], mmin: 5 }, ((prefs().antes || {})[parte]) || {});
    if (!c.resps.includes(a.resp)) a.resp = c.resps[0];
    if (!c.meds.includes(a.med)) a.med = c.meds[0];
    if (!ANTES_RMIN.includes(Number(a.rmin))) a.rmin = 3;
    if (!ANTES_MMIN.includes(Number(a.mmin))) a.mmin = 5;
    a.rmin = Number(a.rmin); a.mmin = Number(a.mmin);
    if (!['nada', 'resp', 'med'].includes(a.tipo)) a.tipo = 'nada';
    return a;
  },
  /* a preparação para começar agora (ou null): as frases, quanto dura e se fala */
  preparar(parte) {
    const a = this.de(parte), c = ANTES[parte];
    if (!a || a.tipo === 'nada') return null;
    const p = prefs();
    let x;
    if (a.tipo === 'resp') {
      const r = p.respirar || {}, fala = p.voz.respirar !== false;
      const ps = Resp.passos(a.resp, a.rmin, r.vib !== false, fala && r.contar !== false);
      x = { tipo: 'resp', id: a.resp, min: a.rmin, tec: 'resp_' + a.resp, titulo: RESP[a.resp].nome, exato: true, fala,
        passos: ps.map(s => [s[0], s[1], s[2]]), fases: ps.map(s => s[3]), fk: ps.map(s => s[4]) };
    } else {
      const m = Medita.de(a.med);
      if (!m) return null;
      x = { tipo: 'med', id: a.med, min: a.mmin, tec: 'med_' + a.med, titulo: m.nome, exato: false, fala: p.voz.meditar !== false,
        passos: Medita.passos(a.med, a.mmin, { semFechar: !!c.descanso }) };
    }
    x.parte = parte;
    x.ms = Guia.duracoes(x.passos, x.exato).reduce((s, d) => s + d, 0);
    return x;
  },
  /* quanto dura a preparação escolhida (0 sem nenhuma) */
  ms(parte) { const x = this.preparar(parte); return x ? x.ms : 0; },
  /* o som próprio da preparação (o treino usa este; a música do treino entra depois) */
  fundo(x) {
    if (!x) return null;
    if (x.tipo === 'resp') return { som: Secao.somDe('respirar'), volSom: 0.4 };
    Medita.prepararSom(x.id);
    return { som: Secao.somDe(Medita.chave(x.id)) };
  },
  /* para o histórico: o que veio antes */
  resumo(x) { return x ? { tipo: x.tipo, id: x.id, min: x.min, ms: x.ms } : undefined; },
  /* a sessão começou: o primeiro passo do histórico é a preparação, se houver */
  passoInicial(tec, x) { Sessao.r.passos.push({ tec: x ? x.tec : tec, ini: agora(), fim: null }); },
  /* a preparação acabou (ou foi pulada): o histórico passa para a sessão, e a tela também */
  entrou(g) {
    const r = Sessao.r;
    if (r && !r.fim && g && g.antes) {
      const quando = Math.min(agora(), g.ini + g.pausa + g.antes.ms);
      const ult = r.passos[r.passos.length - 1];
      if (ult && !ult.fim && ult.tec === g.antes.tec) ult.fim = quando;
      r.passos.push({ tec: g.antes.principal || Sessao.tec, ini: quando, fim: null });
      Hist.salvar(r);
    }
    if (S.tela === 'sessao' || S.tela === 'cochiloSessao') render();
  },
  /* Pular: o relógio vai direto ao começo da sessão (o som continua); no cochilo, o despertador vem junto */
  async pular() {
    const g = Guia.g;
    if (!g || !g.antes || g.antes.feito) return;
    if (g.pausadoEm) Guia.continuar();                    /* pular é seguir: a sessão começa tocando */
    const feito = Math.round(Guia.decorrido(g)), falta = Math.round(g.antes.ms - feito);
    const r = Sessao.r;
    if (r && r.extra.antes) r.extra.antes.ms = feito;      /* quanto ela durou de verdade */
    if (falta > 0) { g.pausa -= falta; Guia.salvar(); Guia.sync({ pausa: g.pausa }); }
    Guia.tick();
    if (falta > 0) await this.adiantarAlarme(falta);
  },
  async adiantarAlarme(falta) {
    const r = Sessao.r;
    if (!Nat.on || !r || r.modo !== 'cochilo' || r.extra.alarme !== 'proprio' || !r.extra.alvo) return;
    const novo = r.extra.alvo - falta;
    const x = await Nat.safe('alarmeAgendar', { at: novo, tipo: 'cochilo' });
    if (x && x.ok && x.confirmado) { r.extra.alvo = x.at || novo; Hist.salvar(r); if (S.tela === 'cochiloSessao') render(); }
  },
  /* o que vem depois da preparação, para mostrar na tela dela */
  depois(g = Guia.g) {
    const r = Sessao.r;
    if (!r) return '';
    if (r.modo === 'cochilo') return `${t('nap')} · ${fmtDur(r.extra.min || 20)}`;
    if (r.extra.tipo === 'treino') return `${t('workout')} · ${t('min_x', { n: r.extra.min })}`;
    if (r.extra.tipo === 'estudo') return t('study');
    const v = g && g.antes && g.antes.troca ? (g.antes.troca.sons || [g.antes.troca.som])[0] : null;
    return v ? nomeSom(v) : Mus.nomeAtual(g);
  },
};
