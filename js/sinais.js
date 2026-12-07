/*
 * Carta à Primeira · Sinais e esquemas em SVG
 * Cada imagem é desenhada aqui, sem ficheiros externos, para funcionar offline.
 * Para usar numa pergunta, põe no JSON:  "sinal": "<id>"
 * Ids disponíveis: ver Sinais.lista() ou o objeto DESENHOS abaixo.
 */
(function () {
  'use strict';

  var RED = '#d7262e';
  var BLUE = '#1f57c3';
  var YEL = '#f9c623';
  var INK = '#16181d';
  var uid = 0;

  function svg(inner, vb, label) {
    return '<svg class="sinal-svg" viewBox="' + (vb || '0 0 100 100') + '" role="img" aria-label="' +
      (label || 'Sinal') + '" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>';
  }

  /* ---------- bases ---------- */
  function redRing(inner, fill) {
    return '<circle cx="50" cy="50" r="44" fill="' + (fill || '#fff') + '" stroke="' + RED + '" stroke-width="10"/>' + (inner || '');
  }
  function blueDisc(inner) {
    return '<circle cx="50" cy="50" r="48" fill="' + BLUE + '"/>' + (inner || '');
  }
  function triangle(inner) {
    return '<path d="M50 7 L94 87 L6 87 Z" fill="#fff" stroke="' + RED + '" stroke-width="8" stroke-linejoin="round"/>' + (inner || '');
  }
  function blueSquare(inner) {
    return '<rect x="4" y="4" width="92" height="92" rx="10" fill="' + BLUE + '"/>' + (inner || '');
  }
  function num(n, color, size) {
    return '<text x="50" y="' + (size ? 50 + size * 0.36 : 64) + '" font-size="' + (size || 40) +
      '" font-weight="800" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="' + color + '">' + n + '</text>';
  }
  function stripes(clipShape, color, width) {
    var id = 'clip' + (++uid);
    // linhas a 45º, de cima-direita para baixo-esquerda
    var lines = '';
    for (var k = -4; k <= 4; k++) {
      var d = k * 10;
      lines += '<line x1="' + (100 + d) + '" y1="' + (0 + d) + '" x2="' + (0 + d) + '" y2="' + (100 + d) + '"/>';
    }
    return '<clipPath id="' + id + '">' + clipShape + '</clipPath><g clip-path="url(#' + id + ')" stroke="' + color +
      '" stroke-width="' + (width || 3) + '">' + lines + '</g>';
  }
  function pedestrian(color, tx, ty, s) {
    return '<g transform="translate(' + tx + ' ' + ty + ') scale(' + s + ')" fill="' + color + '" stroke="' + color +
      '" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="0" cy="-22" r="5" stroke="none"/>' +
      '<path d="M0 -15 L-2 2" stroke-width="7" fill="none"/>' +
      '<path d="M-2 2 L-10 18 M-2 2 L7 17" stroke-width="5" fill="none"/>' +
      '<path d="M-1 -11 L-11 -2 M-1 -11 L9 -4" stroke-width="4" fill="none"/>' +
      '</g>';
  }
  function octagon(r, cx, cy) {
    var p = [];
    for (var i = 0; i < 8; i++) {
      var a = (Math.PI / 8) + i * Math.PI / 4;
      p.push((cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2));
    }
    return p.join(' ');
  }
  function turnRightArrow(color) {
    return '<path d="M36 84 V54 Q36 40 50 40 H58 V28 L80 46 L58 64 V52 H52 Q50 52 50 55 V84 Z" fill="' + color + '"/>';
  }
  function carRear(x, color) {
    return '<g fill="' + color + '"><rect x="' + (x + 4) + '" y="36" width="18" height="12" rx="4"/>' +
      '<rect x="' + x + '" y="46" width="26" height="16" rx="4"/>' +
      '<rect x="' + (x + 2) + '" y="61" width="6" height="7" rx="1.5"/><rect x="' + (x + 18) + '" y="61" width="6" height="7" rx="1.5"/></g>';
  }

  /* ---------- semáforos ---------- */
  function semaforo(lit, blink) {
    var cols = { r: '#e53935', y: '#fbc02d', g: '#2e9e4f' };
    var off = '#3b4250';
    function lamp(cy, key) {
      var on = lit === key;
      var anim = on && blink ? '<animate attributeName="opacity" values="1;0.12;1" dur="1.1s" repeatCount="indefinite"/>' : '';
      return '<circle cx="50" cy="' + cy + '" r="11" fill="' + (on ? cols[key] : off) + '">' + anim + '</circle>';
    }
    return '<rect x="33" y="3" width="34" height="94" rx="10" fill="#1d222b"/>' + lamp(22, 'r') + lamp(50, 'y') + lamp(78, 'g');
  }

  /* ---------- estrada vista de cima (160x100) ---------- */
  function road(inner) {
    return '<rect width="160" height="100" fill="#cfe6d2"/><rect y="18" width="160" height="64" fill="#5c6470"/>' +
      '<line x1="0" y1="22" x2="160" y2="22" stroke="#fff" stroke-width="2"/>' +
      '<line x1="0" y1="78" x2="160" y2="78" stroke="#fff" stroke-width="2"/>' + (inner || '');
  }
  function carTop(x, y, rot, color, label) {
    var t = '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')">' +
      '<rect x="-6.5" y="-10" width="13" height="20" rx="3.5" fill="' + color + '" stroke="#fff" stroke-width="1.2"/>' +
      '<rect x="-4.8" y="-6.5" width="9.6" height="4.5" rx="1.2" fill="#cfe3ff"/></g>';
    if (label) {
      t += '<text x="' + x + '" y="' + (y + 3.2) +
        '" font-size="9" font-weight="800" text-anchor="middle" font-family="Arial, sans-serif" fill="#fff">' + label + '</text>';
    }
    return t;
  }

  /* ---------- cruzamentos vistos de cima ---------- */
  function cruzamento(inner) {
    var id = 'arr' + (++uid);
    return '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">' +
      '<path d="M0 0 L10 5 L0 10 Z" fill="' + YEL + '"/></marker></defs>' +
      '<rect width="100" height="100" fill="#cfe6d2"/>' +
      '<rect x="34" y="0" width="32" height="100" fill="#5c6470"/><rect x="0" y="34" width="100" height="32" fill="#5c6470"/>' +
      '<g stroke="#fff" stroke-width="1.2" stroke-dasharray="4 4">' +
      '<line x1="50" y1="0" x2="50" y2="32"/><line x1="50" y1="68" x2="50" y2="100"/>' +
      '<line x1="0" y1="50" x2="32" y2="50"/><line x1="68" y1="50" x2="100" y2="50"/></g>' +
      inner.replace(/MARK/g, 'url(#' + id + ')');
  }
  function arrow(d) {
    return '<path d="' + d + '" fill="none" stroke="' + YEL + '" stroke-width="2.6" stroke-linecap="round" marker-end="MARK"/>';
  }
  var CAR_A = '#1f57c3', CAR_B = '#d7262e', CAR_C = '#2e9e4f';

  /* ---------- catálogo ---------- */
  var DESENHOS = {
    'sentido-proibido': ['Sentido proibido', function () {
      return '<circle cx="50" cy="50" r="48" fill="' + RED + '"/><rect x="15" y="40" width="70" height="20" rx="2" fill="#fff"/>';
    }],
    'transito-proibido': ['Trânsito proibido', function () { return redRing(); }],
    'velocidade-maxima-50': ['Velocidade máxima 50', function () { return redRing(num('50', INK)); }],
    'velocidade-minima-50': ['Velocidade mínima 50', function () { return blueDisc(num('50', '#fff')); }],
    'fim-limite-50': ['Fim do limite de 50', function () {
      return '<circle cx="50" cy="50" r="46" fill="#fff" stroke="#9aa3ad" stroke-width="2"/>' + num('50', '#9aa3ad') +
        stripes('<circle cx="50" cy="50" r="45"/>', INK, 2.6);
    }],
    'estacionamento-proibido': ['Estacionamento proibido', function () {
      return '<circle cx="50" cy="50" r="44" fill="' + BLUE + '" stroke="' + RED + '" stroke-width="10"/>' +
        '<line x1="20" y1="20" x2="80" y2="80" stroke="' + RED + '" stroke-width="10"/>';
    }],
    'paragem-estacionamento-proibidos': ['Paragem e estacionamento proibidos', function () {
      return '<circle cx="50" cy="50" r="44" fill="' + BLUE + '" stroke="' + RED + '" stroke-width="10"/>' +
        '<line x1="20" y1="20" x2="80" y2="80" stroke="' + RED + '" stroke-width="10"/>' +
        '<line x1="80" y1="20" x2="20" y2="80" stroke="' + RED + '" stroke-width="10"/>';
    }],
    'stop': ['STOP', function () {
      return '<polygon points="' + octagon(48, 50, 50) + '" fill="#fff"/>' +
        '<polygon points="' + octagon(44, 50, 50) + '" fill="' + RED + '"/>' +
        '<text x="50" y="60" font-size="27" font-weight="800" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#fff">STOP</text>';
    }],
    'cedencia': ['Cedência de passagem', function () {
      return '<path d="M6 12 H94 L50 92 Z" fill="#fff" stroke="' + RED + '" stroke-width="8" stroke-linejoin="round"/>';
    }],
    'prioridade': ['Via com prioridade', function () {
      return '<rect x="19" y="19" width="62" height="62" transform="rotate(45 50 50)" fill="#fff" stroke="#555" stroke-width="1.5"/>' +
        '<rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" fill="' + YEL + '"/>';
    }],
    'fim-prioridade': ['Fim da via com prioridade', function () {
      var sq = '<rect x="19" y="19" width="62" height="62" transform="rotate(45 50 50)"/>';
      return '<rect x="19" y="19" width="62" height="62" transform="rotate(45 50 50)" fill="#fff" stroke="#555" stroke-width="1.5"/>' +
        '<rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" fill="' + YEL + '"/>' + stripes(sq, '#333', 2.4);
    }],
    'sentido-obrigatorio': ['Sentido obrigatório em frente', function () {
      return blueDisc('<path d="M50 16 L74 44 H58 V84 H42 V44 H26 Z" fill="#fff"/>');
    }],
    'virar-direita-obrigatorio': ['Virar à direita obrigatório', function () {
      return blueDisc(turnRightArrow('#fff'));
    }],
    'proibido-virar-direita': ['Proibido virar à direita', function () {
      return redRing('<g transform="translate(9 6) scale(0.82)">' + turnRightArrow(INK) + '</g>' +
        '<line x1="22" y1="22" x2="78" y2="78" stroke="' + RED + '" stroke-width="8"/>');
    }],
    'rotunda': ['Sentido giratório obrigatório', function () {
      var out = '', r = 25;
      for (var k = 0; k < 3; k++) {
        var a0 = (k * 120 + 10) * Math.PI / 180, a1 = a0 - 75 * Math.PI / 180;
        var x0 = 50 + r * Math.cos(a0), y0 = 50 + r * Math.sin(a0);
        var x1 = 50 + r * Math.cos(a1), y1 = 50 + r * Math.sin(a1);
        out += '<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + r + ' ' + r + ' 0 0 0 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
          '" fill="none" stroke="#fff" stroke-width="8"/>';
        var tx = Math.sin(a1), ty = -Math.cos(a1); // tangente no sentido contrário aos ponteiros
        var nx = Math.cos(a1), ny = Math.sin(a1);
        var hx = x1 + tx * 11, hy = y1 + ty * 11;
        out += '<polygon points="' + hx.toFixed(1) + ',' + hy.toFixed(1) + ' ' + (x1 + nx * 9).toFixed(1) + ',' + (y1 + ny * 9).toFixed(1) +
          ' ' + (x1 - nx * 9).toFixed(1) + ',' + (y1 - ny * 9).toFixed(1) + '" fill="#fff"/>';
      }
      return blueDisc(out);
    }],
    'proibido-ultrapassar': ['Proibido ultrapassar', function () {
      return redRing(carRear(21, RED) + carRear(53, INK));
    }],
    'perigo-passagem-peoes': ['Perigo: passagem de peões', function () {
      return triangle('<g fill="' + INK + '"><rect x="28" y="76" width="7" height="5"/><rect x="39" y="76" width="7" height="5"/><rect x="50" y="76" width="7" height="5"/><rect x="61" y="76" width="7" height="5"/></g>' +
        pedestrian(INK, 50, 62, 0.95));
    }],
    'passagem-peoes': ['Passagem para peões', function () {
      return blueSquare('<path d="M50 14 L88 82 H12 Z" fill="#fff"/>' + pedestrian(INK, 50, 58, 0.95) +
        '<g fill="' + INK + '"><rect x="26" y="74" width="7" height="4"/><rect x="38" y="74" width="7" height="4"/><rect x="50" y="74" width="7" height="4"/><rect x="62" y="74" width="7" height="4"/></g>');
    }],
    'cruzamento-sem-prioridade': ['Cruzamento com via sem prioridade', function () {
      return triangle('<rect x="44" y="33" width="12" height="47" fill="' + INK + '"/><rect x="29" y="55" width="42" height="5" fill="' + INK + '"/>');
    }],
    'perigo-cruzamento': ['Cruzamento', function () {
      return triangle('<rect x="47" y="35" width="6" height="45" fill="' + INK + '"/><rect x="29" y="54" width="42" height="6" fill="' + INK + '"/>');
    }],
    'perigo-lomba': ['Lomba', function () {
      return triangle('<path d="M22 78 Q50 40 78 78 Z" fill="' + INK + '"/>');
    }],
    'perigo-curva-direita': ['Curva à direita', function () {
      return triangle('<path d="M42 80 V62 Q42 50 54 46" fill="none" stroke="' + INK + '" stroke-width="7"/>' +
        '<path d="M52 36 L68 44 L54 55 Z" fill="' + INK + '"/>');
    }],
    'perigo-semaforos': ['Semáforos', function () {
      return triangle('<rect x="41" y="34" width="18" height="46" rx="4" fill="' + INK + '"/>' +
        '<circle cx="50" cy="43" r="5" fill="#e53935"/><circle cx="50" cy="57" r="5" fill="#fbc02d"/><circle cx="50" cy="71" r="5" fill="#2e9e4f"/>');
    }],
    'perigo-outros': ['Outros perigos', function () {
      return triangle('<rect x="45.5" y="36" width="9" height="28" rx="3" fill="' + INK + '"/><circle cx="50" cy="73" r="5" fill="' + INK + '"/>');
    }],
    'autoestrada': ['Autoestrada', function () {
      return blueSquare('<path d="M26 92 L44 44 M74 92 L56 44" stroke="#fff" stroke-width="7" fill="none"/>' +
        '<path d="M50 88 V78 M50 70 V62 M50 54 V48" stroke="#fff" stroke-width="3" fill="none"/>' +
        '<rect x="12" y="26" width="76" height="9" fill="#fff"/><rect x="18" y="35" width="6" height="14" fill="#fff"/><rect x="76" y="35" width="6" height="14" fill="#fff"/>');
    }],
    'parque': ['Parque de estacionamento', function () {
      return blueSquare('<text x="50" y="76" font-size="72" font-weight="800" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#fff">P</text>');
    }],
    'semaforo-vermelho': ['Semáforo vermelho', function () { return semaforo('r'); }],
    'semaforo-amarelo': ['Semáforo amarelo', function () { return semaforo('y'); }],
    'semaforo-verde': ['Semáforo verde', function () { return semaforo('g'); }],
    'semaforo-intermitente': ['Semáforo amarelo intermitente', function () { return semaforo('y', true); }],
    'linha-continua': ['Linha contínua', function () {
      return road('<line x1="0" y1="50" x2="160" y2="50" stroke="#fff" stroke-width="2.5"/>' + carTop(40, 64, 90, BLUE));
    }, '0 0 160 100'],
    'linha-mista': ['Linha mista', function () {
      return road('<line x1="0" y1="48" x2="160" y2="48" stroke="#fff" stroke-width="2.2"/>' +
        '<line x1="0" y1="53" x2="160" y2="53" stroke="#fff" stroke-width="2.2" stroke-dasharray="10 8"/>' + carTop(40, 66, 90, BLUE));
    }, '0 0 160 100'],
    'zebrado': ['Zebrado', function () {
      var id = 'z' + (++uid), lines = '';
      for (var i = 0; i < 12; i++) { lines += '<line x1="' + (30 + i * 9) + '" y1="30" x2="' + (20 + i * 9) + '" y2="70"/>'; }
      return road('<clipPath id="' + id + '"><path d="M30 50 L130 36 L130 64 Z"/></clipPath>' +
        '<path d="M30 50 L130 36 L130 64 Z" fill="none" stroke="#fff" stroke-width="2"/>' +
        '<g clip-path="url(#' + id + ')" stroke="#fff" stroke-width="3">' + lines + '</g>');
    }, '0 0 160 100'],
    'linha-amarela-continua': ['Linha amarela contínua junto ao passeio', function () {
      return '<rect width="160" height="100" fill="#5c6470"/><rect y="0" width="160" height="24" fill="#c9ccd1"/>' +
        '<rect y="24" width="160" height="3" fill="#9aa0a8"/><line x1="0" y1="31" x2="160" y2="31" stroke="' + YEL + '" stroke-width="3.5"/>' +
        '<line x1="0" y1="66" x2="160" y2="66" stroke="#fff" stroke-width="2" stroke-dasharray="12 10"/>' + carTop(70, 48, 90, BLUE);
    }, '0 0 160 100'],
    'cruz-direita': ['Cruzamento: A e B', function () {
      return cruzamento(arrow('M58 70 V30') + arrow('M70 42 H30') + carTop(58, 82, 0, CAR_A, 'A') + carTop(84, 42, -90, CAR_B, 'B'));
    }],
    'cruz-abc': ['Cruzamento: A, B e C', function () {
      return cruzamento(arrow('M58 70 V30') + arrow('M70 42 H30') + arrow('M42 30 V70') +
        carTop(58, 82, 0, CAR_A, 'A') + carTop(84, 42, -90, CAR_B, 'B') + carTop(42, 18, 180, CAR_C, 'C'));
    }],
    'cruz-esquerda': ['Cruzamento: A vira à esquerda, B segue em frente', function () {
      return cruzamento(arrow('M58 70 V54 Q58 42 46 42 H28') + arrow('M42 30 V72') +
        carTop(58, 82, 0, CAR_A, 'A') + carTop(42, 18, 180, CAR_B, 'B'));
    }]
  };

  window.Sinais = {
    has: function (id) { return Object.prototype.hasOwnProperty.call(DESENHOS, id); },
    lista: function () { return Object.keys(DESENHOS); },
    render: function (id) {
      var d = DESENHOS[id];
      if (!d) return '';
      return svg(d[1](), d[2], d[0]);
    },
    nome: function (id) { return DESENHOS[id] ? DESENHOS[id][0] : ''; }
  };
})();
