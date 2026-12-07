#!/usr/bin/env node
/* Valida data/perguntas.json.  Uso:  node tools/validar.js */
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var raiz = path.join(__dirname, '..');
var erros = [], avisos = [];
var d;
try { d = JSON.parse(fs.readFileSync(path.join(raiz, 'data/perguntas.json'), 'utf8')); }
catch (e) { console.error('✕ O JSON tem um erro de sintaxe: ' + e.message); process.exit(1); }

// carrega a lista de sinais desenhados
var ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(raiz, 'js/sinais.js'), 'utf8'), ctx);
var sinais = ctx.window.Sinais.lista();

var temas = {};
(d.temas || []).forEach(function (t) { temas[t.id] = t; });
var ids = {}, porTema = {};
(d.perguntas || []).forEach(function (q, n) {
  var onde = q.id || ('pergunta nº ' + (n + 1));
  if (!q.id) erros.push(onde + ': falta "id"');
  else if (ids[q.id]) erros.push(onde + ': "id" repetido');
  ids[q.id] = 1;
  if (!temas[q.tema]) erros.push(onde + ': tema "' + q.tema + '" não existe na lista de temas');
  if (typeof q.pergunta !== 'string' || !q.pergunta.trim()) erros.push(onde + ': falta o texto da pergunta');
  if (!Array.isArray(q.opcoes) || q.opcoes.length < 3 || q.opcoes.length > 4) erros.push(onde + ': tem de ter 3 ou 4 opções');
  else {
    if (!(Number.isInteger(q.correta) && q.correta >= 0 && q.correta < q.opcoes.length)) erros.push(onde + ': "correta" tem de ser 0 a ' + (q.opcoes.length - 1));
    var vistas = {};
    q.opcoes.forEach(function (o) { if (vistas[o]) erros.push(onde + ': opção repetida "' + o + '"'); vistas[o] = 1; });
  }
  if (!q.explicacao) erros.push(onde + ': falta a explicação');
  if (!Number.isInteger(q.capitulo)) erros.push(onde + ': falta o capítulo (número)');
  if (q.sinal && sinais.indexOf(q.sinal) < 0) erros.push(onde + ': sinal "' + q.sinal + '" não existe em js/sinais.js');
  porTema[q.tema] = (porTema[q.tema] || 0) + 1;
});
var exame = (d.perguntas || []).filter(function (q) { return temas[q.tema] && !temas[q.tema].noExame; }).length;
if (exame < 30) erros.push('São precisas pelo menos 30 perguntas para o Modo Exame (há ' + exame + ').');

console.log('Perguntas: ' + d.perguntas.length + ' (' + exame + ' entram no Modo Exame)');
Object.keys(temas).forEach(function (t) { console.log('  ' + (temas[t].nome + ' ').padEnd(42, '.') + ' ' + (porTema[t] || 0)); });
avisos.forEach(function (a) { console.log('! ' + a); });
if (erros.length) { erros.forEach(function (e) { console.error('✕ ' + e); }); process.exit(1); }
console.log('✓ Tudo certo.');
