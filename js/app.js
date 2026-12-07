/*
 * Carta à Primeira · Simulador do exame de código
 * JavaScript simples, sem dependências. Os dados ficam no próprio dispositivo (localStorage).
 */
(function () {
  'use strict';

  /* ================= configuração ================= */
  var EXAME_PERGUNTAS = 30;
  var EXAME_MINUTOS = 30;
  var EXAME_MAX_ERROS = 3;
  var TREINO_MISTO = 20;
  var CHAVE = 'cartaPrimeira.v1';
  var CAPITULOS_EXTRA = { 3: 'Como é o exame de código', 14: 'Simulado final', 15: 'O exame de condução', 17: 'Comportamento e cabeça', 18: 'Perguntas e respostas' };
  var LETRAS = ['A', 'B', 'C', 'D'];

  /* ================= estado ================= */
  var DADOS = null;     // conteúdo do JSON
  var PERG = {};        // id -> pergunta
  var TEMAS = {};       // id -> tema
  var CAPS = {};        // nº capítulo -> nome
  var app = document.getElementById('app');
  var timerId = null;
  var sessao = null;    // treino / revisão em curso
  var teclas = null;    // função de atalhos de teclado da vista atual
  var pedidoInstalar = null;
  var filtroResultado = 'erradas';

  var store = carregar();

  function carregar() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { s = null; }
    s = s && typeof s === 'object' ? s : {};
    s.respostas = s.respostas || {};
    s.erros = s.erros || {};
    s.exames = s.exames || [];
    return s;
  }
  function guardar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(store)); } catch (e) { /* armazenamento cheio ou bloqueado */ }
  }

  function registarResposta(id, certo) {
    var r = store.respostas[id] || { c: 0, e: 0 };
    if (certo) { r.c++; delete store.erros[id]; } else { r.e++; store.erros[id] = Date.now(); }
    r.u = Date.now();
    store.respostas[id] = r;
    guardar();
    atualizarBadge();
  }

  /* ================= utilitários ================= */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function baralhar(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function preparar(q) {
    var idx = q.opcoes.map(function (_, i) { return i; });
    return { id: q.id, ordem: baralhar(idx) };
  }
  function mmss(seg) {
    seg = Math.max(0, Math.round(seg));
    var m = Math.floor(seg / 60), s = seg % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function duracaoTexto(seg) {
    var m = Math.floor(seg / 60), s = Math.round(seg % 60);
    return m + ' min ' + (s < 10 ? '0' : '') + s + ' s';
  }
  function dataTexto(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' +
      d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  }
  function pct(c, t) { return t ? Math.round(c / t * 100) : 0; }
  function nivel(p, t) { if (!t) return ''; return p >= 90 ? 'bom' : (p >= 70 ? 'medio' : 'fraco'); }
  function nivelTexto(p, t) {
    if (!t) return '<span class="estado muted">Ainda sem respostas</span>';
    if (p >= 90) return '<span class="estado bom">✓ Objetivo atingido</span>';
    if (p >= 70) return '<span class="estado medio">▲ Quase lá</span>';
    return '<span class="estado fraco">✕ A rever</span>';
  }
  function capTexto(n) { return 'Capítulo ' + n + (CAPS[n] ? ' · ' + CAPS[n] : ''); }
  function perguntasExame() {
    return DADOS.perguntas.filter(function (q) { return TEMAS[q.tema] && !TEMAS[q.tema].noExame; });
  }
  function errosValidos() {
    return Object.keys(store.erros).filter(function (id) { return PERG[id]; });
  }
  function statsTema(tid) {
    var c = 0, t = 0, vistas = 0, total = 0;
    DADOS.perguntas.forEach(function (q) {
      if (q.tema !== tid) return;
      total++;
      var r = store.respostas[q.id];
      if (r) { c += r.c; t += r.c + r.e; vistas++; }
    });
    return { certas: c, respostas: t, vistas: vistas, total: total, pct: pct(c, t) };
  }

  /* ================= modal ================= */
  var modal = document.getElementById('modal');
  function confirmar(titulo, texto, okTxt, cancelarTxt) {
    return new Promise(function (resolve) {
      document.getElementById('modal-titulo').textContent = titulo;
      document.getElementById('modal-texto').textContent = texto;
      document.getElementById('modal-ok').textContent = okTxt || 'Sim';
      var c = document.getElementById('modal-cancelar');
      c.textContent = cancelarTxt || 'Cancelar';
      c.hidden = cancelarTxt === false;
      if (typeof modal.showModal !== 'function') { resolve(window.confirm(titulo + '\n\n' + texto)); return; }
      modal.returnValue = '';
      modal.addEventListener('close', function f() {
        modal.removeEventListener('close', f);
        resolve(modal.returnValue === 'ok');
      });
      modal.showModal();
    });
  }

  /* ================= moldura (topo e barra inferior) ================= */
  function moldura(opts) {
    opts = opts || {};
    document.body.classList.toggle('sem-tab', !!opts.semTab);
    document.body.classList.toggle('topo-compacto', !!opts.extra && !!opts.semTab);
    var voltar = document.getElementById('btn-voltar');
    voltar.hidden = !opts.voltar;
    voltar.onclick = opts.voltar ? function () { opts.voltar(); } : null;
    document.getElementById('topbar-extra').innerHTML = opts.extra || '';
    var tabs = document.querySelectorAll('.tabbar a');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('ativo', tabs[i].getAttribute('data-tab') === opts.tab);
    if (opts.titulo) document.title = opts.titulo + ' · Carta à Primeira';
    else document.title = 'Carta à Primeira · Simulador do Código';
  }
  function atualizarBadge() {
    var b = document.getElementById('tab-badge');
    if (!b || !DADOS) return;
    var n = errosValidos().length;
    b.hidden = n === 0;
    b.textContent = n > 99 ? '99+' : n;
  }
  function render(html) {
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  /* ================= router ================= */
  function rota() {
    clearInterval(timerId); timerId = null;
    teclas = null;
    var h = (location.hash || '#/').replace(/^#/, '');
    var p = h.split('/').filter(Boolean);
    if (!p.length) return vInicio();
    switch (p[0]) {
      case 'exame':
        if (p[1] === 'resultado') return vResultado();
        return store.exame ? vExameEmCurso() : vExameIntro();
      case 'treino':
        if (p[1]) return vTreinoSessao(p[1]);
        return vTreinoTemas();
      case 'revisao':
        if (p[1] === 'sessao') return vRevisaoSessao();
        return vRevisao();
      case 'progresso': return vProgresso();
      default: return vInicio();
    }
  }
  function ir(h) {
    if (location.hash === h) rota(); else location.hash = h;
  }

  /* ================= INÍCIO ================= */
  function vInicio() {
    moldura({ tab: 'inicio' });
    var ex = store.exames;
    var aprov = ex.filter(function (e) { return e.aprovado; }).length;
    var nErros = errosValidos().length;
    var vistas = Object.keys(store.respostas).filter(function (id) { return PERG[id]; }).length;
    var emCurso = store.exame && store.exame.fim > Date.now();
    var html = '' +
      '<section class="hero">' +
      '<span class="etiqueta">Carta B · Edição 2026 · Portugal</span>' +
      '<h1>Simulador do <em>código</em></h1>' +
      '<p>Treina com perguntas ao estilo do exame, tiradas do ebook. Sessões de 10–15 minutos.</p>' +
      '<div class="hero-stats">' +
      '<div class="hero-stat"><b>' + vistas + '/' + DADOS.perguntas.length + '</b><span>perguntas vistas</span></div>' +
      '<div class="hero-stat"><b>' + ex.length + '</b><span>exames feitos</span></div>' +
      '<div class="hero-stat"><b>' + aprov + '</b><span>aprovações</span></div>' +
      '</div></section>' +
      (emCurso ? '<a class="card-link destaque" href="#/exame" style="margin-bottom:12px"><div class="ic">⏳</div><div><h3>Continuar exame</h3><p class="muted">Tens um exame a decorrer. O tempo continua a contar.</p></div><span class="seta">›</span></a>' : '') +
      '<div class="modos">' +
      '<a class="card-link' + (emCurso ? '' : ' destaque') + '" href="#/exame"><div class="ic">📝</div><div><h3>Modo Exame</h3><p class="muted">' + EXAME_PERGUNTAS + ' perguntas · ' + EXAME_MINUTOS + ' min · máx. ' + EXAME_MAX_ERROS + ' erros</p></div><span class="seta">›</span></a>' +
      '<a class="card-link" href="#/treino"><div class="ic">🎯</div><div><h3>Treino por tema</h3><p class="muted">Resposta e explicação na hora, com o capítulo do livro</p></div><span class="seta">›</span></a>' +
      '<a class="card-link" href="#/revisao"><div class="ic">🔁</div><div><h3>Revisão de erros' + (nErros ? '<span class="pill-count">' + nErros + '</span>' : '') + '</h3><p class="muted">Repete as que falhaste até acertares</p></div><span class="seta">›</span></a>' +
      '<a class="card-link" href="#/progresso"><div class="ic">📊</div><div><h3>O meu progresso</h3><p class="muted">Acerto por tema e histórico de exames</p></div><span class="seta">›</span></a>' +
      '</div>' +
      '<div class="card card-amarelo instalar" id="card-instalar"' + (jaInstalada() ? ' hidden' : '') + '>' +
      '<span style="font-size:1.8rem" aria-hidden="true">📲</span><p><b>Instala a app</b><br>Abre num toque e funciona sem internet.</p>' +
      '<button class="btn btn-primary btn-pequeno" id="btn-instalar">Instalar</button></div>' +
      '<div class="card card-azul"><b>💡 Truque de memória</b><p class="small" style="margin:6px 0 0">Triângulo = Tem cuidado. Círculo = Cumpre. Quadrado = Quer informar. Orla vermelha = perigo ou proibição; azul = obrigação ou informação.</p></div>' +
      '<p class="rodape-info">Perguntas escritas ao estilo do exame com base no ebook “Carta à Primeira”. Não são as perguntas oficiais do IMT. Confirma regras e valores em imt-ip.pt e gov.pt.</p>';
    render(html);
    var b = document.getElementById('btn-instalar');
    if (b) b.onclick = instalar;
  }

  /* ================= pergunta (HTML partilhado) ================= */
  function htmlOpcoes(p, escolha, mostrar) {
    var q = PERG[p.id];
    return '<div class="opcoes" role="group" aria-label="Respostas">' + p.ordem.map(function (orig, pos) {
      var cls = 'opcao', marca = '';
      if (mostrar) {
        if (orig === q.correta) { cls += ' certa'; marca = '<span class="marca" aria-label="certa">✓</span>'; }
        else if (orig === escolha) { cls += ' errada'; marca = '<span class="marca" aria-label="errada">✕</span>'; }
      } else if (orig === escolha) cls += ' escolhida';
      return '<button type="button" class="' + cls + '" data-i="' + orig + '"' + (mostrar ? ' disabled' : '') +
        ' aria-pressed="' + (orig === escolha) + '"><span class="letra">' + LETRAS[pos] + '</span><span class="txt">' +
        esc(q.opcoes[orig]) + '</span>' + marca + '</button>';
    }).join('') + '</div>';
  }
  function htmlSinal(q) {
    return q.sinal && window.Sinais && Sinais.has(q.sinal) ? '<div class="q-sinal">' + Sinais.render(q.sinal) + '</div>' : '';
  }
  function htmlCartao(p, escolha, mostrar) {
    var q = PERG[p.id];
    return '<div class="q-card">' + htmlSinal(q) + '<div class="q-texto" id="q-texto">' + esc(q.pergunta) + '</div>' +
      htmlOpcoes(p, escolha, mostrar) + '</div>';
  }
  function htmlFeedback(q, certo, extra) {
    return '<div class="feedback ' + (certo ? 'ok' : 'ko') + '" role="status" aria-live="polite">' +
      '<h3>' + (certo ? '✓ Certo!' : '✕ Errado') + '</h3>' +
      (certo ? '' : '<p><b>Resposta certa:</b> ' + esc(q.opcoes[q.correta]) + '</p>') +
      '<p>' + esc(q.explicacao) + '</p>' +
      '<span class="cap">📖 ' + esc(capTexto(q.capitulo)) + '</span>' + (extra || '') + '</div>';
  }
  function ligarOpcoes(fn) {
    var bs = app.querySelectorAll('.opcao');
    for (var i = 0; i < bs.length; i++) {
      bs[i].addEventListener('click', function () { fn(parseInt(this.getAttribute('data-i'), 10)); });
    }
  }
  function opcaoPorTecla(e, p) {
    var k = e.key.toLowerCase();
    var pos = '1234'.indexOf(k);
    if (pos < 0) pos = 'abcd'.indexOf(k);
    if (pos >= 0 && pos < p.ordem.length) return p.ordem[pos];
    return -1;
  }

  /* ================= EXAME ================= */
  function vExameIntro() {
    moldura({ tab: 'exame', titulo: 'Modo Exame' });
    var n = perguntasExame().length;
    render('<h1>Modo Exame</h1><p class="muted">Faz de conta que é a sério: sem consultar nada e com o telemóvel em silêncio.</p>' +
      '<div class="regras"><div class="regra"><b>' + EXAME_PERGUNTAS + '</b><span>perguntas</span></div>' +
      '<div class="regra"><b>' + EXAME_MINUTOS + '</b><span>minutos</span></div>' +
      '<div class="regra"><b>' + EXAME_MAX_ERROS + '</b><span>erros no máximo</span></div></div>' +
      '<div class="card"><h3>Como funciona</h3><ul class="small muted" style="padding-left:18px;margin:0">' +
      '<li>As perguntas são escolhidas ao acaso entre ' + n + ' do banco.</li>' +
      '<li>Podes mudar de resposta e saltar entre perguntas antes de terminar, como no ecrã do centro de exames.</li>' +
      '<li>Só vês o resultado no fim. Passas com ' + (EXAME_PERGUNTAS - EXAME_MAX_ERROS) + ' ou mais certas.</li>' +
      '<li>Quando o tempo acaba, o exame termina sozinho.</li></ul></div>' +
      '<div class="card card-amarelo"><b>Método L-I-R</b><p class="small" style="margin:4px 0 0">Lê a pergunta até ao fim · olha para a Imagem · lê todas as Respostas antes de escolher. Desconfia de “sempre”, “nunca” e “só”.</p></div>' +
      '<div class="acoes"><button class="btn btn-primary btn-bloco" id="btn-comecar">Começar exame</button></div>');
    document.getElementById('btn-comecar').onclick = comecarExame;
  }

  function comecarExame() {
    var lista = baralhar(perguntasExame()).slice(0, EXAME_PERGUNTAS);
    var agora = Date.now();
    store.exame = {
      itens: lista.map(preparar),
      resp: lista.map(function () { return null; }),
      atual: 0,
      inicio: agora,
      fim: agora + EXAME_MINUTOS * 60 * 1000
    };
    guardar();
    ir('#/exame');
  }

  function vExameEmCurso() {
    var ex = store.exame;
    if (Date.now() >= ex.fim) { terminarExame(true); return; }
    var mostrarGrelha = false;

    function desenhar() {
      var i = ex.atual, total = ex.itens.length;
      var respondidas = ex.resp.filter(function (r) { return r !== null; }).length;
      moldura({
        tab: 'exame', semTab: true, titulo: 'Exame a decorrer',
        voltar: function () { ir('#/'); },
        extra: '<span class="timer" id="timer" aria-live="off">⏱ <span id="timer-txt">' + mmss((ex.fim - Date.now()) / 1000) + '</span></span>' +
          '<button class="btn-grelha" id="btn-grelha" aria-expanded="' + mostrarGrelha + '">' + respondidas + '/' + total + ' ▦</button>'
      });
      var grelha = '';
      if (mostrarGrelha) {
        grelha = '<div class="card"><div class="grelha">' + ex.itens.map(function (_, k) {
          return '<button type="button" data-g="' + k + '" class="' + (ex.resp[k] !== null ? 'resp' : '') + (k === i ? ' atual' : '') +
            '" aria-label="Pergunta ' + (k + 1) + (ex.resp[k] !== null ? ', respondida' : '') + '">' + (k + 1) + '</button>';
        }).join('') + '</div><p class="small muted" style="margin:0">Azul = respondida. Toca num número para ir à pergunta.</p></div>';
      }
      render(grelha +
        '<div class="q-topo"><span class="q-num">Pergunta ' + (i + 1) + ' de ' + total + '</span>' +
        '<span class="small muted" id="n-resp">' + respondidas + ' respondidas</span></div>' +
        '<div class="q-progresso"><i style="width:' + ((i + 1) / total * 100) + '%"></i></div>' +
        htmlCartao(ex.itens[i], ex.resp[i], false) +
        '<div class="rodape-acoes"><div class="dentro">' +
        '<button class="btn btn-ghost" id="btn-ant"' + (i === 0 ? ' disabled' : '') + '>‹ Anterior</button>' +
        (i < total - 1 ? '<button class="btn btn-primary" id="btn-seg">Seguinte ›</button>' :
          '<button class="btn btn-amarelo" id="btn-fim">Terminar exame</button>') +
        '</div></div>' +
        (i < total - 1 ? '<div class="acoes"><button class="btn btn-ghost btn-bloco" id="btn-fim2">Terminar e corrigir</button></div>' : ''));
      ligarOpcoes(function (orig) {
        ex.resp[i] = orig; guardar();
        var bs = app.querySelectorAll('.opcao');
        for (var k = 0; k < bs.length; k++) {
          var sel = parseInt(bs[k].getAttribute('data-i'), 10) === orig;
          bs[k].classList.toggle('escolhida', sel);
          bs[k].setAttribute('aria-pressed', sel);
        }
        var n = ex.resp.filter(function (r) { return r !== null; }).length;
        var g = document.getElementById('btn-grelha'); if (g) g.textContent = n + '/' + total + ' ▦';
        var nr = document.getElementById('n-resp'); if (nr) nr.textContent = n + ' respondidas';
      });
      var ant = document.getElementById('btn-ant'); if (ant) ant.onclick = function () { mover(-1); };
      var seg = document.getElementById('btn-seg'); if (seg) seg.onclick = function () { mover(1); };
      var fim = document.getElementById('btn-fim'); if (fim) fim.onclick = pedirFim;
      var fim2 = document.getElementById('btn-fim2'); if (fim2) fim2.onclick = pedirFim;
      document.getElementById('btn-grelha').onclick = function () { mostrarGrelha = !mostrarGrelha; desenhar(); };
      var gs = app.querySelectorAll('[data-g]');
      for (var k = 0; k < gs.length; k++) {
        gs[k].onclick = function () { ex.atual = parseInt(this.getAttribute('data-g'), 10); mostrarGrelha = false; guardar(); desenhar(); };
      }
      tick();
    }
    function mover(d) {
      var n = ex.atual + d;
      if (n < 0 || n >= ex.itens.length) return;
      ex.atual = n; guardar(); desenhar();
    }
    function pedirFim() {
      var falta = ex.resp.filter(function (r) { return r === null; }).length;
      var txt = falta ? 'Ainda tens ' + falta + ' pergunta' + (falta > 1 ? 's' : '') + ' sem resposta, que conta' + (falta > 1 ? 'm' : '') + ' como erro.' :
        'Respondeste a todas. Queres ver o resultado?';
      confirmar('Terminar o exame?', txt, 'Terminar', 'Continuar').then(function (ok) { if (ok) terminarExame(false); });
    }
    function tick() {
      var resta = (ex.fim - Date.now()) / 1000;
      var t = document.getElementById('timer'), tt = document.getElementById('timer-txt');
      if (tt) tt.textContent = mmss(resta);
      if (t) { t.classList.toggle('alerta', resta <= 300 && resta > 60); t.classList.toggle('critico', resta <= 60); }
      if (resta <= 0) {
        clearInterval(timerId); timerId = null;
        terminarExame(true);
      }
    }
    teclas = function (e) {
      if (e.key === 'ArrowRight') { mover(1); return; }
      if (e.key === 'ArrowLeft') { mover(-1); return; }
      var orig = opcaoPorTecla(e, ex.itens[ex.atual]);
      if (orig >= 0) { var b = app.querySelector('.opcao[data-i="' + orig + '"]'); if (b) b.click(); }
      else if (e.key === 'Enter' && document.activeElement && !document.activeElement.classList.contains('btn')) mover(1);
    };
    desenhar();
    clearInterval(timerId);
    timerId = setInterval(tick, 1000);
  }

  function terminarExame(porTempo) {
    var ex = store.exame;
    if (!ex) { ir('#/exame'); return; }
    clearInterval(timerId); timerId = null;
    var certas = 0;
    ex.itens.forEach(function (it, k) {
      var q = PERG[it.id];
      if (!q) return;
      var ok = ex.resp[k] === q.correta;
      if (ok) certas++;
      registarResposta(it.id, ok);
    });
    var total = ex.itens.length;
    var dur = Math.min(Date.now(), ex.fim) - ex.inicio;
    var res = {
      data: Date.now(), certas: certas, total: total, erros: total - certas,
      aprovado: total - certas <= EXAME_MAX_ERROS, duracao: Math.round(dur / 1000), porTempo: !!porTempo
    };
    store.exames.push(res);
    if (store.exames.length > 200) store.exames = store.exames.slice(-200);
    store.ultimoExame = { itens: ex.itens, resp: ex.resp, res: res };
    delete store.exame;
    guardar();
    filtroResultado = res.erros ? 'erradas' : 'todas';
    ir('#/exame/resultado');
  }

  function vResultado() {
    var u = store.ultimoExame;
    if (!u) { ir('#/exame'); return; }
    moldura({ tab: 'exame', titulo: 'Resultado do exame', voltar: function () { ir('#/'); } });
    var r = u.res;
    var porTema = {};
    u.itens.forEach(function (it, k) {
      var q = PERG[it.id]; if (!q) return;
      var t = porTema[q.tema] || (porTema[q.tema] = { c: 0, t: 0 });
      t.t++; if (u.resp[k] === q.correta) t.c++;
    });
    var nota = r.certas >= 27 ? 'Estás pronto(a). Revê só as que erraste.' :
      (r.certas >= 24 ? 'Quase lá! Revê os capítulos indicados nas erradas.' : 'Sem stress. Volta aos temas com mais erros e repete daqui a 2 dias.');

    function desenhar() {
      var lista = u.itens.map(function (it, k) { return { it: it, k: k, q: PERG[it.id] }; })
        .filter(function (x) { return x.q; })
        .filter(function (x) {
          var ok = u.resp[x.k] === x.q.correta;
          return filtroResultado === 'todas' || (filtroResultado === 'erradas' ? !ok : ok);
        });
      var temasHtml = Object.keys(porTema).map(function (tid) {
        var t = porTema[tid], p = pct(t.c, t.t);
        return '<div class="tema-prog"><div class="linha"><span class="nome">' + esc(TEMAS[tid].icone + ' ' + TEMAS[tid].nome) + '</span>' +
          '<span class="pct">' + t.c + '/' + t.t + '</span></div></div>';
      }).join('');
      render('<div class="resultado ' + (r.aprovado ? 'aprovado' : 'reprovado') + '">' +
        '<div class="selo" aria-hidden="true">' + (r.aprovado ? '🎉' : '📚') + '</div>' +
        '<h1>' + (r.aprovado ? 'APROVADO(A)' : 'REPROVADO(A)') + '</h1>' +
        '<div class="nota">' + r.certas + ' certas em ' + r.total + ' · ' + r.erros + ' erro' + (r.erros === 1 ? '' : 's') + '</div>' +
        '<p>' + (r.porTempo ? 'O tempo acabou. ' : '') + 'Tempo usado: ' + duracaoTexto(r.duracao) + '</p>' +
        '<p>' + nota + '</p></div>' +
        '<div class="acoes" style="margin-top:0;margin-bottom:8px">' +
        (r.erros ? '<a class="btn btn-amarelo" href="#/revisao">🔁 Rever erros</a>' : '') +
        '<button class="btn btn-primary" id="btn-novo">Novo exame</button></div>' +
        '<h2 class="titulo-sec">Por tema</h2><div class="card">' + temasHtml + '</div>' +
        '<h2 class="titulo-sec">Correção</h2>' +
        '<div class="filtros" role="tablist">' +
        ['erradas', 'certas', 'todas'].map(function (f) {
          var n = f === 'todas' ? r.total : (f === 'erradas' ? r.erros : r.certas);
          return '<button type="button" role="tab" data-f="' + f + '" aria-selected="' + (filtroResultado === f) + '" class="' + (filtroResultado === f ? 'ativo' : '') + '">' +
            f.charAt(0).toUpperCase() + f.slice(1) + ' (' + n + ')</button>';
        }).join('') + '</div>' +
        (lista.length ? lista.map(function (x) {
          var q = x.q, tua = u.resp[x.k], ok = tua === q.correta;
          return '<div class="rev-item' + (ok ? '' : ' mal') + '">' +
            '<div class="rev-topo"><span>Pergunta ' + (x.k + 1) + '</span><span class="badge ' + (ok ? 'ok' : 'ko') + '">' + (ok ? '✓ Certa' : '✕ Errada') + '</span></div>' +
            (q.sinal && Sinais.has(q.sinal) ? Sinais.render(q.sinal) : '') +
            '<div class="rev-q">' + esc(q.pergunta) + '</div>' +
            (!ok ? '<div class="rev-resp tua">A tua resposta: ' + (tua === null || tua === undefined ? '<i>sem resposta</i>' : esc(q.opcoes[tua])) + '</div>' : '') +
            '<div class="rev-resp certa">Certa: ' + esc(q.opcoes[q.correta]) + '</div>' +
            '<div class="rev-exp">' + esc(q.explicacao) + '</div>' +
            '<span class="cap">📖 ' + esc(capTexto(q.capitulo)) + '</span></div>';
        }).join('') : '<div class="vazio">Nada para mostrar aqui.</div>'));
      var fs = app.querySelectorAll('[data-f]');
      for (var i = 0; i < fs.length; i++) fs[i].onclick = function () {
        filtroResultado = this.getAttribute('data-f');
        var y = window.scrollY; desenhar(); window.scrollTo(0, y);
      };
      document.getElementById('btn-novo').onclick = comecarExame;
    }
    desenhar();
  }

  /* ================= TREINO ================= */
  function vTreinoTemas() {
    sessao = null;
    moldura({ tab: 'treino', titulo: 'Treino por tema' });
    var html = '<h1>Treino por tema</h1><p class="muted">Escolhe um tema. Vês logo se acertaste, com uma explicação curta e o capítulo do livro.</p>' +
      '<div class="tema-lista">' +
      '<a class="card-link destaque" href="#/treino/misto"><div class="ic">🎲</div><div class="tema-info"><h3>Treino misto</h3><p class="muted">' +
      TREINO_MISTO + ' perguntas de todos os temas</p></div><span class="seta">›</span></a>';
    DADOS.temas.forEach(function (t) {
      var s = statsTema(t.id);
      html += '<a class="card-link tema-item" href="#/treino/' + encodeURIComponent(t.id) + '"><div class="ic">' + t.icone + '</div>' +
        '<div class="tema-info"><h3>' + esc(t.nome) + '</h3>' +
        '<div class="tema-meta"><span>Cap. ' + t.capitulo + ' · ' + s.total + ' perguntas</span><span>' +
        (s.respostas ? s.pct + '% certas' : 'Por começar') + '</span></div>' +
        '<div class="barra ' + nivel(s.pct, s.respostas) + '" aria-hidden="true"><i style="width:' + (s.respostas ? s.pct : 0) + '%"></i></div>' +
        '</div><span class="seta">›</span></a>';
    });
    render(html + '</div>');
  }

  function vTreinoSessao(tid) {
    tid = decodeURIComponent(tid);
    if (!sessao || sessao.modo !== 'treino' || sessao.tema !== tid) {
      var lista;
      if (tid === 'misto') lista = baralhar(perguntasExame()).slice(0, TREINO_MISTO);
      else if (TEMAS[tid]) lista = baralhar(DADOS.perguntas.filter(function (q) { return q.tema === tid; }));
      else { ir('#/treino'); return; }
      sessao = novaSessao('treino', lista, tid === 'misto' ? 'Treino misto' : TEMAS[tid].nome, tid);
    }
    correrSessao();
  }

  function novaSessao(modo, lista, titulo, tema) {
    return { modo: modo, tema: tema, titulo: titulo, fila: lista.map(preparar), i: 0, escolha: null, certas: 0, falhadas: [], ronda: 1 };
  }

  function correrSessao() {
    var s = sessao;
    var base = s.modo === 'treino' ? '#/treino' : '#/revisao';
    if (s.i >= s.fila.length) return fimSessao();
    var p = s.fila[s.i], q = PERG[p.id];
    var total = s.fila.length;
    moldura({
      tab: s.modo === 'treino' ? 'treino' : 'revisao', semTab: true, titulo: s.titulo,
      voltar: function () { sessao = null; ir(base); },
      extra: '<span class="timer">✓ ' + s.certas + '</span>'
    });
    var respondida = s.escolha !== null;
    var certo = respondida && s.escolha === q.correta;
    var extra = '';
    if (respondida && s.modo === 'revisao') extra = '<p class="small" style="margin:8px 0 0">' + (certo ? '🎉 Saiu da tua lista de erros.' : '🔁 Fica na lista para voltares a tentar.') + '</p>';
    render('<div class="q-topo"><span class="q-num">' + esc(s.titulo) + (s.ronda > 1 ? ' · ronda ' + s.ronda : '') + '</span>' +
      '<span class="small muted">' + (s.i + 1) + ' de ' + total + '</span></div>' +
      '<div class="q-progresso"><i style="width:' + ((s.i + (respondida ? 1 : 0)) / total * 100) + '%"></i></div>' +
      htmlCartao(p, s.escolha, respondida) +
      (respondida ? htmlFeedback(q, certo, extra) : '') +
      '<div class="rodape-acoes"><div class="dentro">' +
      (respondida ? '<button class="btn btn-primary" id="btn-seg">' + (s.i < total - 1 ? 'Seguinte ›' : 'Ver resultado') + '</button>' :
        '<button class="btn btn-ghost" id="btn-sair">Terminar</button>') +
      '</div></div>');
    if (!respondida) {
      ligarOpcoes(function (orig) {
        s.escolha = orig;
        var ok = orig === q.correta;
        if (ok) s.certas++; else s.falhadas.push(q.id);
        registarResposta(q.id, ok);
        correrSessao();
        var fb = app.querySelector('.feedback');
        if (fb && fb.scrollIntoView) fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      document.getElementById('btn-sair').onclick = function () {
        if (s.i === 0) { sessao = null; ir(base); return; }
        s.fila = s.fila.slice(0, s.i); fimSessao();
      };
    } else {
      var seg = document.getElementById('btn-seg');
      seg.onclick = function () { s.i++; s.escolha = null; correrSessao(); };
      seg.focus({ preventScroll: true });
    }
    teclas = function (e) {
      if (s.escolha === null) {
        var orig = opcaoPorTecla(e, p);
        if (orig >= 0) { var b = app.querySelector('.opcao[data-i="' + orig + '"]'); if (b) b.click(); }
      } else if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault(); s.i++; s.escolha = null; correrSessao();
      }
    };
  }

  function fimSessao() {
    var s = sessao;
    var total = s.fila.length;
    var p = pct(s.certas, total);
    var base = s.modo === 'treino' ? '#/treino' : '#/revisao';
    moldura({ tab: s.modo === 'treino' ? 'treino' : 'revisao', titulo: s.titulo, voltar: function () { sessao = null; ir(base); } });
    teclas = null;
    var faltam = s.falhadas.slice();
    var html = '<div class="resultado ' + (p >= 90 ? 'aprovado' : 'reprovado') + '" style="' + (p >= 90 ? '' : 'background:var(--azul)') + '">' +
      '<div class="selo" aria-hidden="true">' + (p >= 90 ? '🏆' : (p >= 70 ? '💪' : '📚')) + '</div>' +
      '<h1>' + s.certas + ' / ' + total + '</h1>' +
      '<div class="nota">' + p + '% certas · objetivo 90%</div>' +
      '<p>' + esc(s.titulo) + '</p></div>';
    if (s.modo === 'revisao') {
      var resto = errosValidos().length;
      html += faltam.length ?
        '<div class="card card-amarelo"><b>Ainda falhaste ' + faltam.length + '.</b><p class="small" style="margin:4px 0 0">Repete já essas até acertares todas. É aí que a matéria fica.</p></div>' :
        '<div class="card card-azul"><b>' + (resto ? 'Ronda limpa! ✓' : 'Lista de erros vazia! 🎉') + '</b><p class="small" style="margin:4px 0 0">' +
        (resto ? 'Ainda tens ' + resto + ' na lista de erros.' : 'Acertaste em todas as perguntas que tinhas falhado.') + '</p></div>';
      html += '<div class="acoes">' +
        (faltam.length ? '<button class="btn btn-amarelo" id="btn-repetir">🔁 Repetir as ' + faltam.length + ' falhadas</button>' :
          (resto ? '<button class="btn btn-amarelo" id="btn-rev">Rever as restantes (' + resto + ')</button>' : '')) +
        '<a class="btn btn-ghost" href="#/progresso">Ver progresso</a></div>';
    } else {
      html += '<div class="acoes">' +
        (faltam.length ? '<button class="btn btn-amarelo" id="btn-repetir">🔁 Repetir as ' + faltam.length + ' falhadas</button>' : '') +
        '<button class="btn btn-primary" id="btn-outra">Treinar outra vez</button>' +
        '<a class="btn btn-ghost" href="#/treino">Escolher outro tema</a></div>';
      if (s.tema !== 'misto' && TEMAS[s.tema]) {
        html += '<div class="card card-azul" style="margin-top:16px"><b>📖 Para rever</b><p class="small" style="margin:4px 0 0">' +
          esc(capTexto(TEMAS[s.tema].capitulo)) + ' do ebook. Lê primeiro as caixas “Erro que chumba” e “Rasteira do exame”.</p></div>';
      }
    }
    render(html);
    var rep = document.getElementById('btn-repetir');
    if (rep) rep.onclick = function () {
      var lista = baralhar(faltam.map(function (id) { return PERG[id]; }));
      var ronda = s.ronda + 1;
      sessao = novaSessao(s.modo, lista, s.titulo, s.tema);
      sessao.ronda = ronda;
      correrSessao();
    };
    var outra = document.getElementById('btn-outra');
    if (outra) outra.onclick = function () { var t = s.tema; sessao = null; vTreinoSessao(t); };
    var rv = document.getElementById('btn-rev');
    if (rv) rv.onclick = function () { sessao = null; vRevisaoSessao(); };
  }

  /* ================= REVISÃO DE ERROS ================= */
  function vRevisao() {
    sessao = null;
    moldura({ tab: 'revisao', titulo: 'Revisão de erros' });
    var ids = errosValidos();
    if (!ids.length) {
      render('<h1>Revisão de erros</h1><div class="card vazio"><div class="grande" aria-hidden="true">✨</div>' +
        '<h3>Não tens erros para rever</h3><p>As perguntas que falhares no exame ou no treino aparecem aqui. Repetes até acertar e saem da lista.</p>' +
        '<div class="acoes"><a class="btn btn-primary" href="#/treino">Ir treinar</a><a class="btn btn-ghost" href="#/exame">Fazer um exame</a></div></div>');
      return;
    }
    var porTema = {};
    ids.forEach(function (id) { var t = PERG[id].tema; porTema[t] = (porTema[t] || 0) + 1; });
    var temas = Object.keys(porTema).sort(function (a, b) { return porTema[b] - porTema[a]; });
    render('<h1>Revisão de erros</h1><p class="muted">Tens <b>' + ids.length + '</b> pergunta' + (ids.length > 1 ? 's' : '') +
      ' por acertar. Cada uma sai da lista quando a acertares.</p>' +
      '<div class="acoes" style="margin-top:6px"><button class="btn btn-primary btn-bloco" id="btn-rev">🔁 Começar revisão (' + ids.length + ')</button></div>' +
      '<h2 class="titulo-sec">Onde estão os teus erros</h2><div class="card">' +
      temas.map(function (tid) {
        return '<div class="tema-prog"><div class="linha"><span class="nome">' + esc(TEMAS[tid].icone + ' ' + TEMAS[tid].nome) +
          '</span><span class="pct">' + porTema[tid] + '</span></div><div class="det">📖 ' + esc(capTexto(TEMAS[tid].capitulo)) + '</div></div>';
      }).join('') + '</div>' +
      '<h2 class="titulo-sec">Perguntas na lista</h2>' +
      ids.map(function (id) {
        var q = PERG[id], r = store.respostas[id] || { c: 0, e: 0 };
        return '<div class="rev-item mal"><div class="rev-topo"><span>' + esc(TEMAS[q.tema].nome) + '</span><span>falhada ' + r.e + 'x</span></div>' +
          '<div class="rev-q" style="margin:0">' + esc(q.pergunta) + '</div></div>';
      }).join('') +
      '<div class="acoes"><button class="btn btn-perigo btn-bloco" id="btn-limpar">Limpar a lista de erros</button></div>');
    document.getElementById('btn-rev').onclick = function () { sessao = null; ir('#/revisao/sessao'); };
    document.getElementById('btn-limpar').onclick = function () {
      confirmar('Limpar a lista?', 'As perguntas saem da revisão de erros. O teu progresso por tema mantém-se.', 'Limpar', 'Cancelar')
        .then(function (ok) { if (ok) { store.erros = {}; guardar(); atualizarBadge(); vRevisao(); } });
    };
  }

  function vRevisaoSessao() {
    if (!sessao || sessao.modo !== 'revisao') {
      var ids = errosValidos();
      if (!ids.length) { ir('#/revisao'); return; }
      sessao = novaSessao('revisao', baralhar(ids.map(function (id) { return PERG[id]; })), 'Revisão de erros', null);
      if (location.hash !== '#/revisao/sessao') { history.replaceState(null, '', '#/revisao/sessao'); }
    }
    correrSessao();
  }

  /* ================= PROGRESSO ================= */
  function vProgresso() {
    moldura({ tab: 'progresso', titulo: 'Progresso' });
    var c = 0, t = 0, vistas = 0;
    Object.keys(store.respostas).forEach(function (id) {
      if (!PERG[id]) return;
      var r = store.respostas[id]; c += r.c; t += r.c + r.e; vistas++;
    });
    var ex = store.exames;
    var aprov = ex.filter(function (e) { return e.aprovado; }).length;
    var melhor = ex.reduce(function (m, e) { return Math.max(m, e.certas); }, 0);
    var html = '<h1>O meu progresso</h1><p class="muted">Guardado só neste dispositivo e neste navegador.</p>' +
      '<div class="kpis">' +
      '<div class="kpi"><b>' + (t ? pct(c, t) + '%' : '—') + '</b><span>de respostas certas</span></div>' +
      '<div class="kpi"><b>' + vistas + '<small class="muted" style="font-size:.9rem">/' + DADOS.perguntas.length + '</small></b><span>perguntas vistas</span></div>' +
      '<div class="kpi"><b>' + ex.length + '</b><span>exames feitos</span></div>' +
      '<div class="kpi"><b>' + aprov + '</b><span>aprovações' + (ex.length ? ' · melhor ' + melhor + '/' + EXAME_PERGUNTAS : '') + '</span></div>' +
      '</div>' +
      '<h2 class="titulo-sec">Acerto por tema</h2><div class="card">' +
      '<p class="small muted" style="margin:0 0 4px">A marca na barra é o objetivo de 90% (como no exame).</p>' +
      DADOS.temas.map(function (tm) {
        var s = statsTema(tm.id);
        return '<div class="tema-prog"><div class="linha"><span class="nome">' + esc(tm.icone + ' ' + tm.nome) + '</span>' +
          '<span class="pct">' + (s.respostas ? s.pct + '%' : '—') + '</span></div>' +
          '<div class="barra barra-alvo ' + nivel(s.pct, s.respostas) + '" role="img" aria-label="' + esc(tm.nome) + ': ' + (s.respostas ? s.pct + '% certas' : 'sem respostas') + '">' +
          '<i style="width:' + (s.respostas ? s.pct : 0) + '%"></i></div>' +
          '<div class="det linha"><span>' + s.vistas + ' de ' + s.total + ' perguntas vistas · ' + s.certas + '/' + s.respostas + ' certas</span>' +
          nivelTexto(s.pct, s.respostas) + '</div></div>';
      }).join('') + '</div>' +
      '<h2 class="titulo-sec">Histórico de exames</h2>';
    if (!ex.length) {
      html += '<div class="card vazio"><div class="grande" aria-hidden="true">📝</div><p>Ainda não fizeste nenhum exame.</p>' +
        '<a class="btn btn-primary" href="#/exame">Fazer o primeiro exame</a></div>';
    } else {
      html += '<div class="card"><ul class="hist">' + ex.slice().reverse().map(function (e) {
        return '<li><span class="h-nota">' + e.certas + '/' + e.total + '</span><div class="h-info">' + dataTexto(e.data) + ' · ' + duracaoTexto(e.duracao) +
          (e.porTempo ? ' · tempo esgotado' : '') +
          '<div class="h-barra" aria-hidden="true"><i style="width:' + pct(e.certas, e.total) + '%"></i></div></div>' +
          '<span class="badge ' + (e.aprovado ? 'ok' : 'ko') + '">' + (e.aprovado ? '✓ Aprovado' : '✕ Reprovado') + '</span></li>';
      }).join('') + '</ul></div>';
    }
    html += '<div class="acoes"><button class="btn btn-perigo btn-bloco" id="btn-reset">Apagar todo o progresso</button></div>';
    render(html);
    document.getElementById('btn-reset').onclick = function () {
      confirmar('Apagar tudo?', 'Perdes o histórico de exames, o acerto por tema e a lista de erros deste dispositivo. Não dá para desfazer.', 'Apagar', 'Cancelar')
        .then(function (ok) {
          if (!ok) return;
          store = { respostas: {}, erros: {}, exames: [] };
          guardar(); atualizarBadge(); vProgresso();
        });
    };
  }

  /* ================= instalação (PWA) ================= */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    pedidoInstalar = e;
    var c = document.getElementById('card-instalar');
    if (c) c.hidden = false;
  });
  window.addEventListener('appinstalled', function () {
    pedidoInstalar = null;
    var c = document.getElementById('card-instalar');
    if (c) c.hidden = true;
  });
  function jaInstalada() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function instalar() {
    if (pedidoInstalar) {
      var ev = pedidoInstalar;
      pedidoInstalar = null;
      ev.prompt();
      return;
    }
    var ua = navigator.userAgent || '';
    var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var android = /Android/i.test(ua);
    var appInterna = /FBAN|FBAV|Instagram|Line\/|WhatsApp|TikTok|Messenger/i.test(ua);
    var texto;
    if (appInterna) {
      texto = 'Estás a ver a página dentro de outra app (Instagram, Facebook, WhatsApp…), que não deixa instalar.\n\n' +
        'Toca no menu ⋮ ou ··· e escolhe “Abrir no navegador” (Chrome' + (ios ? ' ou Safari' : '') + '). Depois volta a tocar em Instalar.';
    } else if (ios) {
      texto = 'No iPhone ou iPad, abre esta página no Safari e:\n\n' +
        '1. Toca no botão Partilhar (o quadrado com a seta para cima).\n' +
        '2. Escolhe “Adicionar ao ecrã principal”.\n' +
        '3. Toca em “Adicionar”.\n\nA app fica com ícone próprio no ecrã.';
    } else if (android) {
      texto = 'No Chrome do telemóvel:\n\n' +
        '1. Toca no menu ⋮ (canto superior direito).\n' +
        '2. Escolhe “Instalar app” ou “Adicionar ao ecrã principal”.\n' +
        '3. Confirma em “Instalar”.\n\nA app fica com ícone próprio no ecrã.';
    } else {
      texto = 'No Chrome do computador, clica no ícone de instalar à direita da barra de endereço, ' +
        'ou abre o menu ⋮ e escolhe “Transmitir, guardar e partilhar” → “Instalar página como app”.';
    }
    confirmar('Instalar a app', texto, 'Percebi', false);
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* sem modo offline */ });
    });
  }

  /* ================= arranque ================= */
  document.addEventListener('keydown', function (e) {
    if (!teclas || e.ctrlKey || e.metaKey || e.altKey) return;
    if (modal.open) return;
    teclas(e);
  });
  window.addEventListener('storage', function (e) { if (e.key === CHAVE) { store = carregar(); } });

  function arrancar(d) {
    DADOS = d;
    DADOS.temas.forEach(function (t) { TEMAS[t.id] = t; CAPS[t.capitulo] = t.nome; });
    Object.keys(CAPITULOS_EXTRA).forEach(function (k) { if (!CAPS[k]) CAPS[k] = CAPITULOS_EXTRA[k]; });
    DADOS.perguntas.forEach(function (q) { if (TEMAS[q.tema]) PERG[q.id] = q; });
    DADOS.perguntas = DADOS.perguntas.filter(function (q) { return PERG[q.id] === q; });
    atualizarBadge();
    window.addEventListener('hashchange', rota);
    rota();
  }

  fetch('data/perguntas.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(arrancar)
    .catch(function () {
      app.innerHTML = '<div class="card vazio"><div class="grande">⚠️</div><h3>Não foi possível carregar as perguntas</h3>' +
        '<p>Abre a app a partir do link (GitHub Pages ou Netlify) ou de um servidor local. Abrir o ficheiro index.html diretamente no computador não funciona.</p></div>';
    });
})();
