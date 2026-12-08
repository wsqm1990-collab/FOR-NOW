// Confere os textos do app antes de montar:
// 1) frases proibidas (garantir segurança, mandar a pessoa se acalmar, prometer cura, dizer "alarme pronto");
// 2) todo texto existe nos três idiomas (inglês, português, espanhol) e não está vazio;
// 3) todo som e toda música dizem para que servem (relaxar, focar, acalmar, dormir).
// Uso: node tools/verificar-textos.mjs   (sai com erro se algo falhar)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'web', 'src');
const erros = [];

const PROIBIDAS = [
  /you(?: a|')re safe/i, /calm down/i, /just anxiety/i, /\bcures?\b/i, /alarm is ready/i,
  /você está segur[oa]/i, /acalme-se/i, /se acalme/i, /fique calm[oa]/i, /é só ansiedade/i, /\bcura\b/i, /alarme pronto/i,
  /estás a salvo/i, /estás segur[oa]/i, /cálmate/i, /cálmese/i, /solo es ansiedad/i, /alarma lista/i,
];
/* procura só dentro de textos entre aspas, não nos comentários */
const textos = s => (s.match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g) || []);
for (const f of fs.readdirSync(src).filter(x => x.endsWith('.js') || x.endsWith('.html'))) {
  for (const t of textos(fs.readFileSync(path.join(src, f), 'utf8'))) {
    for (const re of PROIBIDAS) if (re.test(t)) erros.push(`${f}: frase proibida ${re} em ${t.slice(0, 80)}`);
  }
}

/* carrega o conteúdo num ambiente isolado e confere os três idiomas */
const ctx = { console, document: { documentElement: {}, querySelector: () => null }, localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 } };
vm.createContext(ctx);
for (const f of ['02-idioma.js', '04-dados.js', '05-conteudo.js', '05c-ciencia.js', '05d-sobre.js', '05e-pratica.js', '05f-praticas.js', '07-sessao.js']) vm.runInContext(fs.readFileSync(path.join(src, f), 'utf8') + '\n;globalThis.__ok = true;', ctx, { filename: f });
const trio = (a, onde) => {
  if (!Array.isArray(a) || a.length !== 3) { erros.push(`${onde}: precisa de [en, pt, es]`); return; }
  a.forEach((s, i) => { if (typeof s !== 'string' || !s.trim()) erros.push(`${onde}: texto vazio em ${['en', 'pt', 'es'][i]}`); });
};
const r = vm.runInContext(`({ STR, TEC, FICHAS_MODO, FONTES, SONS, MODOS, RESPOSTAS, MADRUGADA_DESPERTO, CONTEUDO_REVISAO, USOS, USO_NOME, USO_TITULO, USO_DET, PERFIL, CAMADAS, MUSICAS, CIENCIA, NIVEL, AVISO_MIX, NOME_CURTO, OBJ_PARA, NOTAS_MUSICAIS, SOBRE, SOBRE_TIPO, SOBRE_RESP, RESP })`, ctx);
/* as notas da pesquisa do assistente: três idiomas, uma força conhecida e uma fonte que existe */
for (const [k, [nivel, txt, fonte]] of Object.entries(r.CIENCIA)) {
  trio(txt, `CIENCIA.${k}`);
  if (!r.NIVEL[nivel]) erros.push(`CIENCIA.${k}: força desconhecida ${nivel}`);
  if (fonte && !r.FONTES[fonte]) erros.push(`CIENCIA.${k}: fonte ${fonte} não existe`);
}
for (const [k, v] of Object.entries(r.NIVEL)) trio(v, `NIVEL.${k}`);
/* para que serve e por que funciona: todo som, música e respiração diz os dois, com notas que existem */
const tipoDe = {};
for (const [v, , c] of r.SONS) tipoDe[v] = c;
const sobre = (o, onde) => {
  if (o.serve) trio(o.serve, `${onde}.serve`);
  if (o.porque) trio(o.porque, `${onde}.porque`);
  for (const k of o.notas || []) if (!r.CIENCIA[k]) erros.push(`${onde}: nota ${k} não existe em CIENCIA`);
};
for (const [k, o] of Object.entries(r.SOBRE_TIPO)) sobre(o, `SOBRE_TIPO.${k}`);
for (const [v, o] of Object.entries(r.SOBRE)) sobre(o, `SOBRE.${v}`);
for (const v of [...r.SONS.filter(x => !['base', 'reserva'].includes(x[2])).map(x => x[0]), ...r.MUSICAS.map(m => `midia/musicas/${m[0]}.ogg`)]) {
  const o = r.SOBRE[v] || {}, tp = r.SOBRE_TIPO[tipoDe[v]] || {};
  if (!(o.serve || tp.serve)) erros.push(`SOBRE: falta para que serve ${v}`);
  if (!(o.porque || tp.porque)) erros.push(`SOBRE: falta por que funciona ${v}`);
}
for (const ex of Object.keys(r.RESP)) { const o = r.SOBRE_RESP[ex]; if (!o) { erros.push(`SOBRE_RESP: falta ${ex}`); continue; } sobre(o, `SOBRE_RESP.${ex}`); if (!o.serve || !o.porque || !(o.notas || []).length) erros.push(`SOBRE_RESP.${ex}: precisa de serve, porque e notas`); }
trio(r.AVISO_MIX, 'AVISO_MIX');
for (const tab of ['NOME_CURTO', 'OBJ_PARA', 'NOTAS_MUSICAIS']) for (const [k, v] of Object.entries(r[tab])) trio(v, `${tab}.${k}`);
/* cada som e música diz para que serve, nos três idiomas, e tem um peso para cada uso */
for (const u of r.USOS) { trio(r.USO_NOME[u], `USO_NOME.${u}`); trio(r.USO_TITULO[u], `USO_TITULO.${u}`); trio(r.USO_DET[u], `USO_DET.${u}`); }
for (const [v, [pesos, txt]] of Object.entries(r.PERFIL)) {
  trio(txt, `PERFIL.${v}`);
  if (!Array.isArray(pesos) || pesos.length !== r.USOS.length) erros.push(`PERFIL.${v}: precisa de ${r.USOS.length} pesos`);
}
for (const [v] of [...r.SONS.filter(x => x[2] === 'natureza'), ...r.MUSICAS.map(m => [`midia/musicas/${m[0]}.ogg`]), ...r.CAMADAS]) if (!r.PERFIL[v]) erros.push(`PERFIL: falta ${v}`);
for (const [v, n] of r.CAMADAS) trio(n, `CAMADAS.${v}`);
for (const [k, v] of Object.entries(r.STR)) trio(v, `STR.${k}`);
for (const [id, t] of Object.entries(r.TEC)) {
  trio(t.nome, `TEC.${id}.nome`);
  if (t.escolha) trio(t.escolha, `TEC.${id}.escolha`);
  if (t.desc) trio(t.desc, `TEC.${id}.desc`);
  for (const [nome, lista] of [['passos', t.passos], ['volta', t.volta]]) {
    if (!lista) continue;
    lista.forEach((p, i) => {
      if (!Array.isArray(p) || p.length !== 4 || typeof p[0] !== 'number') { erros.push(`TEC.${id}.${nome}[${i}]: precisa de [segundos, en, pt, es]`); return; }
      const vazios = p.slice(1).filter(s => !s).length;
      if (vazios !== 0 && vazios !== 3) erros.push(`TEC.${id}.${nome}[${i}]: silêncio precisa ser vazio nos três idiomas`);
    });
  }
  if (t.ficha) for (const c of ['serve', 'adaptado', 'trocar', 'limite']) trio(t.ficha[c], `TEC.${id}.ficha.${c}`);
  if (t.ficha) for (const k of t.ficha.fontes) if (!r.FONTES[k]) erros.push(`TEC.${id}.ficha: fonte ${k} não existe`);
}
for (const [id, f] of Object.entries(r.FICHAS_MODO)) {
  for (const c of ['nome', 'serve', 'adaptado', 'trocar', 'limite']) trio(f[c], `FICHAS_MODO.${id}.${c}`);
  for (const k of f.fontes) if (!r.FONTES[k]) erros.push(`FICHAS_MODO.${id}: fonte ${k} não existe`);
}
for (const [k, f] of Object.entries(r.FONTES)) { trio(f.nome, `FONTES.${k}.nome`); if (!/^https:\/\//.test(f.url)) erros.push(`FONTES.${k}: link sem https`); }
for (const [v, n] of r.SONS) trio(n, `SONS.${v}`);
for (const [k, n] of Object.entries(r.MODOS)) trio(n, `MODOS.${k}`);
for (const [k, R] of Object.entries(r.RESPOSTAS)) { trio(R.pergunta, `RESPOSTAS.${k}.pergunta`); for (const [v, n] of R.op) trio(n, `RESPOSTAS.${k}.${v}`); }
r.MADRUGADA_DESPERTO.forEach((x, i) => trio(x, `MADRUGADA_DESPERTO[${i}]`));
trio(r.CONTEUDO_REVISAO, 'CONTEUDO_REVISAO');

/* prática diária: questionários, perguntas sobre a pessoa e práticas, sempre nos três idiomas e com fontes que existem */
const P = vm.runInContext('({ TESTES, SOBRE_VOCE, PARTES_TESTE, AREAS_PRATICA, PRATICAS, EXERCICIOS_IE, ETAPAS_RELAX, PASSOS_PERDAO, IDEIAS_ATIVIDADE, AREAS_VALOR, ATT_SONS, SINT_IRREAL })', ctx);
const passosOk = (lista, onde) => lista.forEach((p, i) => {
  if (!Array.isArray(p) || p.length < 4 || p.length > 5 || typeof p[0] !== 'number') { erros.push(`${onde}[${i}]: precisa de [segundos, en, pt, es, quando?]`); return; }
  const vazios = p.slice(1, 4).filter(s => !s).length;
  if (vazios !== 0 && vazios !== 3) erros.push(`${onde}[${i}]: silêncio precisa ser vazio nos três idiomas`);
  if (p[4] && !['fe', 'esp', 'sem', 'crer'].includes(p[4])) erros.push(`${onde}[${i}]: condição ${p[4]} desconhecida`);
});
for (const [k, T] of Object.entries(P.TESTES)) {
  trio(T.nome, `TESTES.${k}.nome`); trio(T.pergunta, `TESTES.${k}.pergunta`);
  T.itens.forEach((x, i) => trio(x, `TESTES.${k}.itens[${i}]`));
  T.opcoes.forEach(([, n], i) => trio(n, `TESTES.${k}.opcoes[${i}]`));
  for (const f of T.fontes) if (!r.FONTES[f]) erros.push(`TESTES.${k}: fonte ${f} não existe`);
  if (!Array.isArray(T.traducao) || T.traducao.length !== 3) erros.push(`TESTES.${k}.traducao: precisa de 3`);
}
const contagens = { who5: 5, gad7: 7, pan: 4, ptq: 15, scs: 12 };
for (const [k, n] of Object.entries(contagens)) if (P.TESTES[k].itens.length !== n) erros.push(`TESTES.${k}: precisa de ${n} itens (o questionário validado)`);
trio(P.TESTES.pan.sintomas.pergunta, 'TESTES.pan.sintomas.pergunta');
if (P.TESTES.pan.sintomas.itens.length !== 11) erros.push('TESTES.pan.sintomas: o PHQ tem 11 sintomas');
P.TESTES.pan.sintomas.itens.forEach(([, n], i) => trio(n, `TESTES.pan.sintomas[${i}]`));
for (const [k, s] of Object.entries(P.SOBRE_VOCE)) { trio(s.pergunta, `SOBRE_VOCE.${k}`); s.opcoes.forEach(([, n], i) => trio(n, `SOBRE_VOCE.${k}.opcoes[${i}]`)); }
P.PARTES_TESTE.forEach((x, i) => { trio(x.titulo, `PARTES_TESTE[${i}]`); if (x.id !== 'voce' && !P.TESTES[x.id]) erros.push(`PARTES_TESTE[${i}]: ${x.id} não existe`); });
for (const [k, v] of Object.entries(P.AREAS_PRATICA)) trio(v, `AREAS_PRATICA.${k}`);
for (const [id, x] of Object.entries(P.PRATICAS)) {
  for (const c of ['nome', 'serve', 'porque', 'limite']) trio(x[c], `PRATICAS.${id}.${c}`);
  if (!P.AREAS_PRATICA[x.area]) erros.push(`PRATICAS.${id}: área ${x.area} não existe`);
  if (!x.notas || !x.notas.length) erros.push(`PRATICAS.${id}: precisa de nota da pesquisa`);
  for (const k of x.notas || []) if (!r.CIENCIA[k]) erros.push(`PRATICAS.${id}: nota ${k} não existe em CIENCIA`);
  if (x.passos) passosOk(x.passos, `PRATICAS.${id}.passos`);
  if (x.tipo === 'guiada' && !(x.passos || []).length) erros.push(`PRATICAS.${id}: guiada sem passos`);
  if (x.tipo === 'escrita') (x.campos || []).forEach(([k, rot], i) => trio(rot, `PRATICAS.${id}.campos[${i}]`));
  (x.como || []).forEach((c, i) => trio(c, `PRATICAS.${id}.como[${i}]`));
  if (typeof x.min !== 'number') erros.push(`PRATICAS.${id}: falta min`);
}
for (const [id, e] of Object.entries(P.EXERCICIOS_IE)) { trio(e.nome, `EXERCICIOS_IE.${id}.nome`); trio(e.como, `EXERCICIOS_IE.${id}.como`); }
P.ETAPAS_RELAX.forEach((e, i) => { trio(e.nome, `ETAPAS_RELAX[${i}].nome`); passosOk(e.passos, `ETAPAS_RELAX[${i}].passos`); });
P.PASSOS_PERDAO.forEach((x, i) => { for (const c of ['nome', 'outro', 'eu']) trio(x[c], `PASSOS_PERDAO[${i}].${c}`); });
for (const tab of ['IDEIAS_ATIVIDADE', 'AREAS_VALOR']) P[tab].forEach((x, i) => trio(x, `${tab}[${i}]`));
P.ATT_SONS.forEach(([, a, b], i) => { trio(a, `ATT_SONS[${i}].nome`); trio(b, `ATT_SONS[${i}].curto`); });
trio(P.SINT_IRREAL, 'SINT_IRREAL');

/* toda chave usada com t('...') existe */
const usadas = new Set();
for (const f of fs.readdirSync(src).filter(x => x.endsWith('.js'))) for (const m of fs.readFileSync(path.join(src, f), 'utf8').matchAll(/\bt\('([a-z0-9_]+)'/g)) usadas.add(m[1]);
for (const k of usadas) if (!r.STR[k]) erros.push(`t('${k}') não existe em STR`);

if (erros.length) { console.error(erros.join('\n')); console.error(`\n${erros.length} problema(s) nos textos.`); process.exit(1); }
console.log(`textos ok: ${Object.keys(r.STR).length} frases da interface, ${Object.keys(r.TEC).length} técnicas, 3 idiomas, nenhuma frase proibida`);
