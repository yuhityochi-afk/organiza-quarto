'use strict';
/* ==========================================================
   Organiza Quarto — ícones SVG dos itens
   --------------------------------------------------------
   Substitui os emojis dos itens por ícones desenhados em
   SVG (24×24, traço em currentColor): ficam nítidos em
   qualquer tamanho e mudam de cor junto com o tema.

   · ICONES  : emoji -> id do ícone + nome (para acessibilidade)
   · SPRITE  : os desenhos (um <symbol> por ícone)
   · iconeHTML(ch)  -> markup do <svg> (ou o emoji, se for outro)
   · montarSprite() -> injeta o sprite no fim do <body>
   ========================================================== */

const ICONES = {
  '📦':   { id: 'caixa',      nome: 'Caixa' },
  '🖊️':   { id: 'caneta',     nome: 'Caneta' },
  '📚':   { id: 'livros',     nome: 'Livros' },
  '🖼️':   { id: 'quadro',     nome: 'Quadro' },
  '💡':   { id: 'lampada',    nome: 'Lâmpada' },
  '🧸':   { id: 'pelucia',    nome: 'Pelúcia' },
  '🎮':   { id: 'controle',   nome: 'Controle' },
  '👟':   { id: 'tenis',      nome: 'Tênis' },
  '👕':   { id: 'camisa',     nome: 'Camisa' },
  '🔑':   { id: 'chave',      nome: 'Chave' },
  '🎒':   { id: 'mochila',    nome: 'Mochila' },
  '🕯️':   { id: 'vela',       nome: 'Vela' },
  '📱':   { id: 'celular',    nome: 'Celular' },
  '⌚':   { id: 'relogio',    nome: 'Relógio' },
  '🧢':   { id: 'bone',       nome: 'Boné' },
  '☕':   { id: 'xicara',     nome: 'Xícara' },
  '🛠️':   { id: 'ferramentas', nome: 'Ferramentas' }
};

/* desenhos: 24×24, traço (fill: none vem do CSS .ic);
   pontos cheios marcam fill="currentColor" stroke="none" */
const SPRITE = {
  caixa: `
    <path d="M12 2.8l8.4 4.2v10L12 21.2 3.6 17V7z"/>
    <path d="M3.6 7L12 11.2 20.4 7"/>
    <path d="M12 11.2v10"/>`,

  caneta: `
    <path d="M16.8 3.6a2.4 2.4 0 0 1 3.4 3.4L7.6 19.6 3 21l1.4-4.6z"/>
    <path d="M14.6 5.8l3.6 3.6"/>`,

  livros: `
    <rect x="3.5" y="6" width="4.5" height="13" rx="1"/>
    <rect x="9.2" y="4.4" width="4.5" height="14.6" rx="1"/>
    <rect x="14.9" y="7.6" width="4.5" height="11.4" rx="1"/>
    <path d="M4.8 9.6h1.9M10.5 8h1.9M16.2 11.2h1.9"/>
    <path d="M4.8 12.4h1.9M10.5 10.8h1.9M16.2 14h1.9"/>
    <path d="M2.6 20.4h18.8"/>`,

  quadro: `
    <rect x="3.5" y="4.5" width="17" height="15" rx="1.8"/>
    <path d="M3.6 16.2l4.6-4.6 3.4 3.4 2.6-2.6 4.8 4.8"/>
    <circle cx="9" cy="9.4" r="1.6"/>`,

  lampada: `
    <path d="M12 3a6.2 6.2 0 0 0-3.7 11.2c.6.5 1 1.2 1.1 2h5.2c.1-.8.5-1.5 1.1-2A6.2 6.2 0 0 0 12 3z"/>
    <path d="M9.8 18.4h4.4"/>
    <path d="M10.6 21h2.8"/>`,

  pelucia: `
    <circle cx="6.6" cy="7.4" r="2.6"/>
    <circle cx="17.4" cy="7.4" r="2.6"/>
    <circle cx="12" cy="13.6" r="5.8"/>
    <circle cx="10" cy="12.6" r=".95" fill="currentColor" stroke="none"/>
    <circle cx="14" cy="12.6" r=".95" fill="currentColor" stroke="none"/>
    <path d="M10.6 15.3c.5.9 2.3.9 2.8 0"/>`,

  controle: `
    <rect x="3" y="8.4" width="18" height="9.4" rx="4.7"/>
    <path d="M7.6 11.4v3.4M5.9 13.1h3.4"/>
    <circle cx="15.8" cy="12.2" r=".95" fill="currentColor" stroke="none"/>
    <circle cx="18" cy="14.4" r=".95" fill="currentColor" stroke="none"/>`,

  tenis: `
    <rect x="3" y="17" width="18" height="3.4" rx="1.7"/>
    <path d="M4.6 17V14.6Q4.6 13 6.2 12.6L11 10.8Q12.6 10.4 13.8 9.2Q15.4 10.8 16.2 13Q17 11.6 18.4 11.6L19.6 11.6Q20.8 12.2 20.8 14.4V17"/>
    <path d="M8 14.8l2.4-2.4M11 14l2.4-2.4"/>`,

  camisa: `
    <path d="M8.8 3.6L4 6.2l1.6 3.9 2.6-1.1V20.4h7.6V9l2.6 1.1L20 6.2l-4.8-2.6a3.4 3.4 0 0 1-6.4 0z"/>`,

  chave: `
    <circle cx="8.2" cy="15.8" r="4.4"/>
    <path d="M11.4 12.6L20.5 3.5"/>
    <path d="M17.4 6.6l1.8 1.8"/>
    <path d="M15 9l1.8 1.8"/>`,

  mochila: `
    <path d="M6.4 9.6a5.6 5.6 0 0 1 11.2 0v8.6a2.4 2.4 0 0 1-2.4 2.4H8.8a2.4 2.4 0 0 1-2.4-2.4z"/>
    <path d="M9.4 9.6V7.4a2.6 2.6 0 0 1 5.2 0v2.2"/>
    <rect x="9.6" y="13.4" width="4.8" height="4.4" rx="1.1"/>
    <path d="M6.4 13.2H4.8M17.6 13.2h1.6"/>`,

  vela: `
    <path d="M12 2.6c1.9 2.1 2.8 3.8 2.8 5.2a2.8 2.8 0 1 1-5.6 0c0-1.4.9-3.1 2.8-5.2z"/>
    <path d="M12 10.6v.6"/>
    <rect x="8.6" y="11.2" width="6.8" height="10.2" rx="1.4"/>
    <path d="M8.6 14.8h6.8"/>`,

  celular: `
    <rect x="6.6" y="2.6" width="10.8" height="18.8" rx="2.6"/>
    <path d="M10.5 5.4h3"/>
    <path d="M10.4 18.4h3.2"/>`,

  relogio: `
    <circle cx="12" cy="12" r="5.6"/>
    <path d="M12 8.8V12l2.4 1.6"/>
    <path d="M9.6 6.2L10 2.8h4l.4 3.4"/>
    <path d="M9.6 17.8L10 21.2h4l.4-3.4"/>`,

  bone: `
    <path d="M6.8 15.4a5.6 5.6 0 0 1 11.2 0"/>
    <path d="M3.4 15.4h14.6"/>
    <path d="M3.4 15.4a1.55 1.55 0 0 0 0 3.1h5.4"/>
    <circle cx="12.4" cy="8.9" r=".95" fill="currentColor" stroke="none"/>`,

  xicara: `
    <path d="M5.6 6.8h10.8v6.4a5.4 5.4 0 0 1-10.8 0z"/>
    <path d="M16.4 9.2h1.6a3 3 0 0 1 0 6h-1.6"/>
    <path d="M4 20.4h14"/>
    <path d="M9.4 3.6c-.8.9-.8 1.9 0 2.8M12.6 3.6c-.8.9-.8 1.9 0 2.8"/>`,

  ferramentas: `
    <path d="M21 5.5a5.3 5.3 0 0 1-7.1 7.1L5.6 20.9a2.3 2.3 0 0 1-3.3-3.3L10.6 9.3A5.3 5.3 0 0 1 17.7 2.2l-3.1 3.1 2.6 2.6 3.1-3.1c.6.6 1 1.4 1.2 2.2z"/>`
};

/* emoji (com ou sem Variação-16) -> nome do ícone.
   As chaves são normalizadas na hora: '🛠️' é '🛠' + U+FE0F e o
   dado vindo do usuário pode vir com ou sem esse seletor. */
const ICONES_N = {};
Object.keys(ICONES).forEach(k => { ICONES_N[k.replace(/\uFE0F/g, '')] = ICONES[k]; });

function iconeDe(ch) {
  return ICONES_N[String(ch == null ? '' : ch).replace(/\uFE0F/g, '')] || null;
}

function escIcone(s) {
  return String(s == null ? '' : s)
    .replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* markup do ícone; se não houver desenho, devolve o próprio emoji */
function iconeHTML(ch, extra) {
  const m = iconeDe(ch);
  if (!m) return escIcone(ch);
  return `<svg class="ic${extra ? ' ' + extra : ''}" viewBox="0 0 24 24" role="img" aria-label="${escIcone(m.nome)}">` +
         `<use href="#ic-${m.id}"></use></svg>`;
}

/* um único sprite com todos os <symbol>, injetado uma vez só */
function montarSprite() {
  if (!document.body || document.getElementById('ic-sprite')) return;
  const defs = Object.keys(SPRITE)
    .map(id => `<symbol id="ic-${id}" viewBox="0 0 24 24">${SPRITE[id]}</symbol>`)
    .join('');
  document.body.insertAdjacentHTML('beforeend',
    `<svg id="ic-sprite" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" ` +
    `style="position:absolute;width:0;height:0;overflow:hidden">${defs}</svg>`);
}

montarSprite();

/* botões do seletor de capa: emoji vira ícone (o data-emoji continua igual) */
function pintarEmojiRow() {
  document.querySelectorAll('#emojiRow .emoji').forEach(b => {
    const ch = b.dataset.emoji;
    const m = iconeDe(ch);
    if (m) b.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-${m.id}"></use></svg>`;
    b.title = m ? m.nome : ch;
    b.setAttribute('aria-label', m ? m.nome : ch);
  });
}
pintarEmojiRow();
