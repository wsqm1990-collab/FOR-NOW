/* ---------- prática diária: o teste, as notas, o plano de cada dia ----------
   Tudo fica neste celular (LS 'pratica' e o teste em andamento em 'praticaRasc').
   Notas: WHO-5 (0 a 100, 50 ou menos = bem-estar baixo, 28 ou menos = muito baixo), GAD-7 (0 a 21: 5, 10, 15),
   crises do PHQ (padrão de pânico = 4 sins e 4+ sintomas), PTQ (0 a 60, comparado com as médias publicadas:
   28 sem transtorno, 36 ansiedade, 38 depressão) e SCS-SF (1 a 5: 2,5 e 3,5). */
const DIA_MS = 86400000;
const diaDe = (ts = agora()) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));
const ICONE_AREA = { panico: 'respirar', ansiedade: 'paz', pensamentos: 'onda', animo: 'treino', espirito: 'pratica' };

const Pratica = {
  dados() {
    const d = LS.get('pratica', null) || {};
    return Object.assign({ testes: [], feitos: [], diario: {}, adiadas: [], escada: [], ie: [], perdao: null, medico: false, pref: {}, hoje: null }, d);
  },
  salvar(d) { LS.set('pratica', d); },
  ultimo() { const t = this.dados().testes; return t.length ? t[t.length - 1] : null; },
  anterior() { const t = this.dados().testes; return t.length > 1 ? t[t.length - 2] : null; },
  diasDesde(ts) { return Math.floor((agora() - ts) / DIA_MS); },
  /* o que vale para escolher as práticas: as respostas "sobre você" do último teste, com os ajustes feitos depois */
  voce() { const t = this.ultimo(); return Object.assign({}, (t && t.r.voce) || {}, this.dados().pref); },

  /* ----- o teste ----- */
  rascunho() { return LS.get('praticaRasc', null); },
  comecarTeste(reteste) {
    const r = {};
    const pre = [];
    const ult = this.ultimo();
    if (reteste && ult && ult.r.voce) { r.voce = JSON.parse(JSON.stringify(Object.assign({}, ult.r.voce, this.dados().pref))); pre.push(...Object.keys(r.voce)); }
    LS.set('praticaRasc', { r, i: 0, ini: agora(), pre });
    S.tela = 'praticaTeste';
    render();
  },
  /* a lista de perguntas depende das respostas (as de pânico só aparecem para quem teve crise) */
  questoes(d) {
    const r = d.r, q = [], crise = !!(r.pan && r.pan[0] === 1);
    PARTES_TESTE.forEach((parte, pi) => {
      if (parte.id === 'voce') {
        for (const [k, s] of Object.entries(SOBRE_VOCE)) {
          if (s.soPanico && !crise) continue;
          if ((d.pre || []).includes(k)) continue;
          q.push({ parte: pi, chave: 'voce.' + k, tipo: s.multi ? 'multi' : 'unica', pergunta: s.pergunta, opcoes: s.opcoes });
        }
        return;
      }
      const T = TESTES[parte.id];
      T.itens.forEach((item, i) => {
        if (parte.id === 'pan' && i > 0 && !crise) return;
        q.push({ parte: pi, chave: parte.id + '.' + i, tipo: 'unica', pergunta: T.pergunta, item, opcoes: T.opcoes });
      });
      if (parte.id === 'pan' && crise) q.push({ parte: pi, chave: 'sint', tipo: 'multi', pergunta: T.sintomas.pergunta, opcoes: T.sintomas.itens });
    });
    return q;
  },
  questaoAtual() {
    const d = this.rascunho();
    if (!d) return null;
    const qs = this.questoes(d);
    if (!qs.length) return null;
    const i = Math.max(0, Math.min(d.i, qs.length - 1));
    return { d, qs, q: qs[i], i, n: qs.length };
  },
  parteAtual() { const a = this.questaoAtual(); return a ? a.q.parte : 0; },
  valor(r, chave) {
    const [a, b] = chave.split('.');
    if (a === 'voce') return r.voce ? r.voce[b] : undefined;
    if (a === 'sint') return r.sint;
    return r[a] ? r[a][Number(b)] : undefined;
  },
  definir(r, chave, v) {
    const [a, b] = chave.split('.');
    if (a === 'voce') { r.voce = r.voce || {}; r.voce[b] = v; return; }
    if (a === 'sint') { r.sint = v; return; }
    r[a] = r[a] || [];
    r[a][Number(b)] = v;
  },
  responder(v) {
    const a = this.questaoAtual();
    if (!a) return;
    const num = a.q.opcoes.some(([x]) => typeof x === 'number');
    this.definir(a.d.r, a.q.chave, num ? Number(v) : v);
    a.d.i = a.i + 1;
    this.seguir(a.d);
  },
  alternarMulti(v) {
    const a = this.questaoAtual();
    if (!a) return;
    const atual = this.valor(a.d.r, a.q.chave);
    const l = Array.isArray(atual) ? atual.slice() : [];
    const k = l.indexOf(v);
    if (k >= 0) l.splice(k, 1); else l.push(v);
    this.definir(a.d.r, a.q.chave, l);
    LS.set('praticaRasc', a.d);
    render();
  },
  avancar() {
    const a = this.questaoAtual();
    if (!a) return;
    if (!Array.isArray(this.valor(a.d.r, a.q.chave))) this.definir(a.d.r, a.q.chave, []);
    a.d.i = a.i + 1;
    this.seguir(a.d);
  },
  pularParte() {
    const a = this.questaoAtual();
    if (!a) return;
    let i = a.i;
    while (i < a.qs.length && a.qs[i].parte === a.q.parte) i++;
    a.d.i = i;
    this.seguir(a.d);
  },
  voltarQuestao() {
    const d = this.rascunho();
    if (!d || d.i <= 0) { S.tela = 'pratica'; render(); return; }
    d.i -= 1;
    LS.set('praticaRasc', d);
    render();
  },
  seguir(d) {
    LS.set('praticaRasc', d);
    if (d.i >= this.questoes(d).length) { this.concluirTeste(d); return; }
    render();
    window.scrollTo(0, 0);
  },
  concluirTeste(d) {
    const dados = this.dados();
    dados.testes.push({ id: uid(), em: agora(), r: d.r });
    if (dados.testes.length > 40) dados.testes = dados.testes.slice(-40);
    dados.hoje = null;
    /* depois do novo teste, as respostas "sobre você" dele voltam a valer (os ajustes antigos saem) */
    dados.pref = {};
    this.salvar(dados);
    LS.del('praticaRasc');
    S.tela = 'praticaPerfil';
    render();
    window.scrollTo(0, 0);
  },

  /* ----- as notas ----- */
  pontuar(r) {
    const soma = a => a.reduce((x, y) => x + y, 0);
    const completo = (a, n) => Array.isArray(a) && a.length >= n && a.slice(0, n).every(v => typeof v === 'number');
    const res = {};
    if (completo(r.who5, 5)) { const b = soma(r.who5.slice(0, 5)); res.who5 = { bruto: b, pct: b * 4 }; }
    if (completo(r.gad7, 7)) { const s = soma(r.gad7.slice(0, 7)); res.gad7 = { total: s, faixa: s >= 15 ? 'grave' : s >= 10 ? 'moderada' : s >= 5 ? 'leve' : 'minima' }; }
    if (r.pan && typeof r.pan[0] === 'number') {
      const crise = r.pan[0] === 1, sint = Array.isArray(r.sint) ? r.sint : [];
      res.pan = { crise, padrao: crise && [1, 2, 3].every(i => r.pan[i] === 1) && sint.length >= 4, sint };
    }
    if (completo(r.ptq, 15)) { const s = soma(r.ptq.slice(0, 15)); res.ptq = { total: s, faixa: s >= 36 ? 'alto' : s >= 28 ? 'medio' : 'baixo' }; }
    if (completo(r.scs, 12)) {
      const v = r.scs.slice(0, 12).map((x, i) => (TESTES.scs.inverter.includes(i) ? 6 - x : x));
      const subs = TESTES.scs.sub.map(([a, b]) => (v[a] + v[b]) / 2);
      const m = Math.round(soma(subs) / subs.length * 100) / 100;
      res.scs = { media: m, faixa: m < 2.5 ? 'baixa' : m < 3.5 ? 'media' : 'alta' };
    }
    return res;
  },
  /* as áreas do plano, da que mais pesa para a que menos pesa; paz interior sempre entra */
  areas(res, voce = {}) {
    const a = [];
    if (res.pan && res.pan.crise) a.push(['panico', res.pan.padrao ? 1 : 0.75]);
    if (res.gad7 && res.gad7.total >= 5) a.push(['ansiedade', res.gad7.total / 21]);
    if (res.ptq && res.ptq.total >= 28) a.push(['pensamentos', res.ptq.total / 60]);
    if (res.who5 && res.who5.pct <= 50) a.push(['animo', (100 - res.who5.pct) / 100]);
    /* paz interior entra todo dia, no fim (é o espaço da autocompaixão, do perdão, do sentido e da fé) */
    return [...a.sort((x, y) => y[1] - x[1]).map(x => x[0]), 'espirito'];
  },
  alertas(res) {
    const r = [];
    if (res.who5 && res.who5.pct <= 28) r.push('pr_r_who');
    if (res.gad7 && res.gad7.total >= 15) r.push('pr_r_gad_grave');
    else if (res.gad7 && res.gad7.total >= 10) r.push('pr_r_gad_mod');
    if (res.pan && res.pan.padrao) r.push('pr_r_panico');
    return r;
  },

  /* ----- o plano de cada dia ----- */
  diasPraticados(area) {
    const dias = new Set();
    for (const f of this.dados().feitos) {
      const P = PRATICAS[f.p];
      if (!P) continue;
      if (P.area === area || (f.p === 'adiar' && area === 'pensamentos')) dias.add(diaDe(f.em));
    }
    return dias.size;
  },
  vezes(id) { return this.dados().feitos.filter(f => f.p === id).length; },
  proxima(area, n, ctx) {
    const feito = id => this.vezes(id) > 0;
    const v = ctx.voce;
    switch (area) {
      case 'panico': if (!feito('entenderPanico')) return 'entenderPanico'; return v.evita === 'sim' && n % 3 === 2 ? 'escada' : 'sensacoes';
      case 'ansiedade': if (!feito('adiar')) return 'adiar'; return ['relaxar', 'adiar', 'relaxar', 'incerteza'][n % 4];
      case 'pensamentos': if (!feito('adiar') && !ctx.areas.includes('ansiedade')) return 'adiar'; return ['att', 'distante', 'att', 'concreto'][n % 4];
      case 'animo': return n % 3 === 2 ? 'mexer' : 'ativacao';
      default: {
        const peso = v.peso || [], l = [];
        const p = this.dados().perdao;
        if ((peso.includes('magoa') || peso.includes('culpa')) && !(p && p.passos.length >= 5)) l.push('perdao');
        l.push('autocompaixao');
        if (peso.includes('sentido') || peso.includes('sozinho')) l.push('valores');
        if (v.fe && v.fe !== 'nao') l.push('oracao');
        if (l.length < 2) l.push('valores');
        return l[n % l.length];
      }
    }
  },
  hoje() {
    const d = this.dados(), t0 = this.ultimo();
    if (!t0) return [];
    const dia = diaDe(), v = this.voce();
    const tempo = Number(v.tempo) || 10;
    if (d.hoje && d.hoje.dia === dia && d.hoje.teste === t0.id && d.hoje.tempo === tempo && d.hoje.fe === v.fe) return d.hoje.ids;
    const areas = this.areas(this.pontuar(t0.r), v);
    const ctx = { voce: v, areas };
    /* 5 min: a área que mais pesa; 10 min: ela e uma de paz interior; 20 min: as duas que mais pesam e uma de paz interior */
    const clinicas = areas.filter(a => a !== 'espirito');
    const ids = [];
    const por = id => { if (id && !ids.includes(id)) ids.push(id); };
    for (const a of clinicas.slice(0, tempo >= 20 ? 2 : 1)) por(this.proxima(a, this.diasPraticados(a), ctx));
    if (tempo > 5 || !clinicas.length) por(this.proxima('espirito', this.diasPraticados('espirito'), ctx));
    if (!clinicas.length && tempo > 5) por(new Date().getHours() >= 18 ? 'gratidao' : ids.includes('autocompaixao') ? 'gratidao' : 'autocompaixao');
    d.hoje = { dia, teste: t0.id, tempo, fe: v.fe, ids };
    this.salvar(d);
    return ids;
  },
  feitasHoje() { const dia = diaDe(); return new Set(this.dados().feitos.filter(f => diaDe(f.em) === dia).map(f => f.p)); },
  /* mexer o corpo também faz bem a quem está com ansiedade ou desanimado, se não mexeu nos últimos dois dias */
  extraHoje() {
    const t0 = this.ultimo();
    if (!t0) return null;
    const areas = this.areas(this.pontuar(t0.r), this.voce());
    if (!areas.includes('ansiedade') && !areas.includes('animo')) return null;
    if (this.hoje().includes('mexer')) return null;
    const ult = this.dados().feitos.filter(f => f.p === 'mexer').pop();
    return !ult || agora() - ult.em > 2 * DIA_MS ? 'mexer' : null;
  },
  registrar(id, extra = {}) {
    const d = this.dados();
    d.feitos.push(Object.assign({ p: id, em: agora() }, extra));
    if (d.feitos.length > 600) d.feitos = d.feitos.slice(-600);
    this.salvar(d);
  },
  ajustar(campo, v) {
    const d = this.dados();
    d.pref = Object.assign({}, d.pref, { [campo]: v });
    d.hoje = null;
    this.salvar(d);
  },
  apagarTudo() { LS.del('pratica'); LS.del('praticaRasc'); },

  /* ----- as práticas guiadas ----- */
  quando(cond, fe) {
    if (!cond) return true;
    if (cond === 'fe') return fe === 'religiao';
    if (cond === 'esp') return fe === 'espiritual';
    if (cond === 'crer') return fe === 'religiao' || fe === 'espiritual';
    return fe !== 'religiao' && fe !== 'espiritual';    /* 'sem' */
  },
  etapaRelax() {
    const n = this.vezes('relaxar');
    return Math.max(0, ETAPAS_RELAX.findIndex(e => n < e.ate));
  },
  passosDe(id) {
    const fe = this.voce().fe;
    const lista = id === 'relaxar' ? ETAPAS_RELAX[this.etapaRelax()].passos : PRATICAS[id].passos;
    const i = 1 + (LI[LANG] || 0);
    return lista.filter(p => this.quando(p[4], fe)).map(p => [p[i] || p[1] || '', p[0]]);
  },
  minutos(id) { return id === 'relaxar' ? ETAPAS_RELAX[this.etapaRelax()].min : PRATICAS[id].min; },
  gravada(id) {
    if (id !== 'relaxar' && !(PRATICAS[id] && PRATICAS[id].passos)) return true;
    const ps = this.passosDe(id);
    return ps.every(([txt]) => !txt || !!clipe(txt));
  },
  comecarGuiada(id, extra = {}, passos) {
    const P = PRATICAS[id], p = prefs();
    if (!P) return;
    Sessao.novo('pratica', Object.assign({ p: id }, extra));
    Sessao.tec = 'pr_' + id;
    Sessao.fase = 'guia';
    Sessao.r.passos.push({ tec: 'pr_' + id, ini: agora(), fim: null });
    Hist.salvar(Sessao.r);
    const cfg = {
      tec: 'pr_' + id, tipo: 'pratica', passos: passos || this.passosDe(id), titulo: extra.titulo || P.nome,
      voz: p.voz.pratica !== false, som: (p.som && p.som.pratica) || 'silencio', fimFadeMs: 6000, volSom: 0.35,
    };
    if (id === 'att') { cfg.camadas = ATT_SONS.map(([v]) => ({ v, vol: 0.5 })); delete cfg.som; }
    Guia.iniciar(cfg);
    Sessao.salvarEstado();
    S.tela = 'sessao';
    render();
  },
  /* a resposta do "ajudou?" no fim de uma prática guiada */
  concluida(id, resp) { if (PRATICAS[id]) this.registrar(id, { resp }); },

  /* ----- encarar as sensações ----- */
  exerciciosIE() {
    const d = this.dados(), v = this.voce(), t0 = this.ultimo();
    const sint = t0 ? (this.pontuar(t0.r).pan || {}).sint || [] : [];
    const saude = v.saude || [];
    return Object.entries(EXERCICIOS_IE).map(([id, e]) => {
      const hist = d.ie.filter(x => x.ex === id);
      const ult = hist[hist.length - 1] || null;
      const dominado = hist.length >= 2 && hist.slice(-2).every(x => x.medo <= 2);
      return { id, e, ult, dominado, bloqueado: !d.medico && e.evitar.some(x => saude.includes(x)), casa: e.sint.filter(s => sint.includes(s)).length };
    }).sort((a, b) => (a.bloqueado - b.bloqueado) || (a.dominado - b.dominado) || (b.casa - a.casa) || (a.e.seg - b.e.seg));
  },
  comecarIE(ex) {
    const e = EXERCICIOS_IE[ex];
    if (!e) return;
    const passos = [
      [tr(e.como), 10],
      [tr(['Start now.', 'Comece agora.', 'Empieza ahora.']), e.seg, 1],
      [tr(['Stop. Sit and notice the sensations, without doing anything to them.', 'Pare. Sente e perceba as sensações, sem fazer nada com elas.', 'Para. Siéntate y nota las sensaciones, sin hacer nada con ellas.']), 30, 1],
      [tr(['Notice how they change on their own.', 'Repare como elas mudam sozinhas.', 'Nota cómo cambian solas.']), 30],
    ];
    this.comecarGuiada('sensacoes', { ie: ex, titulo: e.nome }, passos);
  },
  notaIE(ex, medo, parecido) {
    const d = this.dados();
    d.ie.push({ ex, em: agora(), medo, parecido });
    if (d.ie.length > 300) d.ie = d.ie.slice(-300);
    this.salvar(d);
    this.registrar('sensacoes', { ex, medo });
  },

  /* ----- escrever ----- */
  entradaDeHoje(id) {
    const l = this.dados().diario[id] || [];
    const u = l[l.length - 1];
    return u && diaDe(u.em) === diaDe() ? u : null;
  },
  salvarEscrita(id, campos) {
    const d = this.dados();
    const l = d.diario[id] = d.diario[id] || [];
    const hoje = l.length && diaDe(l[l.length - 1].em) === diaDe() ? l[l.length - 1] : null;
    if (hoje) Object.assign(hoje.campos, campos);
    else l.push({ em: agora(), campos });
    if (l.length > 60) d.diario[id] = l.slice(-60);
    this.salvar(d);
    if (!hoje) this.registrar(id);
  },
  adiar(texto) {
    const d = this.dados();
    d.adiadas.push({ t: String(texto || '').slice(0, 280), em: agora() });
    if (d.adiadas.length > 100) d.adiadas = d.adiadas.slice(-100);
    this.salvar(d);
  },
  limparAdiadas() { const d = this.dados(); d.adiadas = []; this.salvar(d); },
  escadaAdd(texto, medo) {
    const d = this.dados();
    d.escada.push({ id: uid(), t: String(texto).slice(0, 200), medo: Number(medo) || 0, vezes: [] });
    d.escada.sort((a, b) => a.medo - b.medo);
    this.salvar(d);
  },
  escadaFeito(item, fim) {
    const d = this.dados();
    const x = d.escada.find(e => e.id === item);
    if (!x) return;
    x.vezes.push({ em: agora(), fim: Number(fim) });
    this.salvar(d);
    this.registrar('escada', { item, fim: Number(fim) });
  },
  escadaApagar(item) { const d = this.dados(); d.escada = d.escada.filter(e => e.id !== item); this.salvar(d); },
  perdaoAlvo(alvo) { const d = this.dados(); d.perdao = { alvo, passos: [] }; this.salvar(d); },
  perdaoSalvar(texto) {
    const d = this.dados();
    if (!d.perdao) return;
    if (d.perdao.passos.length >= PASSOS_PERDAO.length) d.perdao.passos = [];
    d.perdao.passos.push({ em: agora(), t: String(texto).slice(0, 2000) });
    this.salvar(d);
    this.registrar('perdao', { passo: d.perdao.passos.length });
  },
  setMedico(v) { const d = this.dados(); d.medico = !!v; this.salvar(d); },

  /* ----- o que mudou entre os dois últimos testes ----- */
  mudanca(chave, antes, agoraV) {
    if (antes == null || agoraV == null) return null;
    const dif = agoraV - antes;
    if (chave === 'gad7') {
      if (dif <= -6) return 'pr_ch_reliable';
      if (dif <= -4) return 'pr_ch_noticeable';
      if (dif >= 4) return 'pr_ch_worse';
      return dif === 0 ? 'pr_ch_same' : 'pr_ch_small';
    }
    if (chave === 'who5') {
      if (dif >= 10) return 'pr_ch_noticeable';
      if (dif <= -10) return 'pr_ch_worse';
      return dif === 0 ? 'pr_ch_same' : 'pr_ch_small';
    }
    return dif === 0 ? 'pr_ch_same' : dif > 0 ? 'pr_ch_up' : 'pr_ch_down';
  },
};
