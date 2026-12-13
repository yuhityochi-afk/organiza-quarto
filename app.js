'use strict';

/* ==========================================================
   Organiza Quarto — catálogo de itens (dados só neste navegador)
   Abas: Visão geral · Item · Espaços & sugestões
   ========================================================== */

/* ---------------- Constantes ---------------- */
const GROUPS = {
  certeza:  { label: 'Certeza',  icon: '✅', desc: 'Necessário ter de fácil acesso.' },
  provavel: { label: 'Provável', icon: '🟡', desc: 'Posso usar · média prioridade.' },
  guardar:  { label: 'Guardar',  icon: '📦', desc: 'Não uso no momento · guardar.' },
  exposicao:{ label: 'Exposição', icon: '🖼️', desc: 'Fica à vista · sem prioridade de uso.' }
};

const CATS = {
  /* a categoria antiga "Decoração" passou a se chamar "Exposição";
     a chave 'decoracao' fica igual por compatibilidade com dados salvos e CSS */
  decoracao: { label: 'Exposição', icon: '🖼️' },
  utilidade: { label: 'Utilidade',  icon: '🛠️' }
};

/* grupos de "frequência de uso" que o usuário escolhe —
   Exposição não entra aqui: quem decide é a categoria */
const USO_KEYS = ['certeza', 'provavel', 'guardar'];

/* trecho de uso ao lado da categoria (evita "Exposição · Exposição") */
function usoTxt(it) {
  const g = it && GROUPS[it.group];
  return (g && it.group !== 'exposicao') ? ` · ${g.icon} ${g.label}` : '';
}

/* Migração: item de decoração vira Exposição e perde o grupo de uso;
   o inverso (grupo Exposição fora da categoria) volta para Provável. */
function migrExposicao(it) {
  if (!it) return;
  if (it.category === 'decoracao') { if (it.group !== 'exposicao') it.group = 'exposicao'; }
  else if (it.group === 'exposicao') it.group = 'provavel';
}

/* art = como falar o espaço: "no estojo", "na gaveta"… */
/* integridade do item: "vida" de 0 a 100 + estado de conserto */
const COND = {
  bom:        { label: 'Bom estado',          icon: '💚' },
  precisa:    { label: 'Precisa de conserto', icon: '🔧' },
  consertado: { label: 'Já consertado',       icon: '🛠️' },
  perdido:    { label: 'Sem conserto',        icon: '💀' }
};
function hpTier(hp) {
  if (hp >= 90) return { key: 'imp', label: 'Impecável', icon: '✨' };
  if (hp >= 70) return { key: 'bom', label: 'Em forma', icon: '💚' };
  if (hp >= 40) return { key: 'desg', label: 'Desgastado', icon: '🟡' };
  if (hp >= 1) return { key: 'crit', label: 'Crítico', icon: '🔥' };
  return { key: 'quebrado', label: 'Quebrado', icon: '💀' };
}

const SPACE_TYPES = {
  estojo:     { label: 'Estojo',       icon: '✏️', enclosed: false, art: 'no' },
  gaveta:     { label: 'Gaveta',       icon: '🗃️', enclosed: true,  art: 'na' },
  prateleira: { label: 'Prateleira',   icon: '🧱', enclosed: false, art: 'na' },
  armario:    { label: 'Armário',      icon: '🚪', enclosed: true,  art: 'no' },
  caixa:      { label: 'Caixa',        icon: '📦', enclosed: true,  art: 'na' },
  mesa:       { label: 'Mesa',         icon: '🪵', enclosed: false, art: 'na' },
  mural:      { label: 'Mural/Parede', icon: '🖼️', enclosed: false, art: 'no' },
  estante:    { label: 'Estante',      icon: '📚', enclosed: false, art: 'na' },
  outro:      { label: 'Outro',        icon: '📍', enclosed: false, art: 'no' }
};

const STORAGE_KEY = 'organiza-quarto:v1';
const STOP = new Set(['guardar','guardada','guardado','guardados','guardada','no','na','em','de','da','do','das','dos','o','a','os','as','e','para','por','com','um','uma','lugar','local','onde','que','se','fica','ficar','the','item','itens']);

/* ---------------- Estado ---------------- */
const state = {
  items: [],
  spaces: [],
  selectedId: null,
  tab: 'overview',
  filters: { cat: 'todas', group: 'todos', status: 'todos', cond: 'todos', q: '', sort: 'padrao' },
  /* planta: medidas em metros, porta e janelas (ver updatePlanGeom) */
  plan: {
    larg: 4.8, alt: 3.6,
    porta: { parede: 'baixo', pos: 50 },
    janelas: [{ parede: 'topo', pos: 24 }, { parede: 'dir', pos: 30 }],
    rot: 0, esc: 100            /* padrão das etiquetas (espacos novos) */
  }
};

let idb = null;          // IndexedDB quando disponível; senão localStorage
let toastTimer = null;

/* ==========================================================
   Persistência
   ========================================================== */
function idbOpen() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('sem IndexedDB'));
    const req = indexedDB.open('organiza-quarto', 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('falha IndexedDB'));
  });
}
function idbSet(db, key, val) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(val, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
function idbGet(db, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readonly');
    const r = tx.objectStore('kv').get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function initStorage() {
  try { idb = await idbOpen(); }
  catch (e) { idb = null; }
}

function serialize() {
  return { v: 1, items: state.items, spaces: state.spaces, plan: state.plan, savedAt: new Date().toISOString() };
}

/* ----------------------------------------------------------
   Salvamento automático
   - toda alteração chama save() (ou scheduleSave durante a digitação)
   - um indicador "✓ salvo" aparece no topo a cada gravação
   - ao fechar/trocar de aba, flushSave() grava o que estiver
     pendente + um espelho síncrono no localStorage (IndexedDB
     é assíncrono e pode não completar ao fechar a aba)
   ---------------------------------------------------------- */
let saveTimer = null;
let savedTimer = null;
/* true só depois do init() terminar: evita gravar um catálogo
   vazio por cima dos dados quando a aba abre em segundo plano */
let initPronto = false;

function flashSaved() {
  const el = document.getElementById('saveStatus');
  if (!el) return;
  el.textContent = '✓ salvo automaticamente';
  el.classList.add('show');
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; save(); }, 400);
}

function flushSave() {
  if (!initPronto) return;    /* ainda carregando: nada a gravar ainda */
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; save(); }
  try {
    localStorage.setItem(STORAGE_KEY + ':espelho', JSON.stringify(serialize()));
  } catch (e) { /* sem espaço: o IndexedDB principal continua valendo */ }
}

async function save() {
  const data = serialize();
  try {
    if (idb) { await idbSet(idb, 'data', data); flashSaved(); return; }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    flashSaved();
  } catch (e) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      toast('⚠️ Sem espaço no navegador. Exporte um backup em ⬇️ Exportar.', 'erro');
    } catch (e2) {
      toast('❌ Não consegui salvar (memória cheia). Exporte um backup.', 'erro');
    }
  }
}

/* grava pendências ao esconder a aba ou fechar a página */
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushSave();
});
window.addEventListener('pagehide', flushSave);
window.addEventListener('beforeunload', flushSave);

async function loadData() {
  let best = null;
  try {
    if (idb) { const d = await idbGet(idb, 'data'); if (d) best = d; }
  } catch (e) { /* cai no localStorage */ }
  try {
    for (const key of [STORAGE_KEY, STORAGE_KEY + ':espelho']) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const d = JSON.parse(raw);
      if (d && (!best || String(d.savedAt || '') > String(best.savedAt || ''))) best = d;
    }
  } catch (e) { /* sem dados */ }
  return best;
}

/* ==========================================================
   Utilidades
   ========================================================== */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function esc(s) {
  return (s == null ? '' : String(s))
    .replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function norm(s) {
  return (s == null ? '' : String(s)).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
function fmtDate(iso) {
  if (!iso) return '';
  try { return new Date(iso).toLocaleDateString('pt-BR'); } catch (e) { return ''; }
}
function tokens(s) {
  return norm(s).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)
    .filter(w => w.length >= 3 && !STOP.has(w));
}
function toast(msg, cls, undo) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  if (undo) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-undo'; b.textContent = 'Desfazer';
    b.addEventListener('click', () => { clearTimeout(toastTimer); el.hidden = true; undo(); });
    el.appendChild(b);
  }
  el.className = 'toast' + (cls ? ' ' + cls : '');
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, undo ? 6500 : 2800);
  if (window.Cenas && window.Cenas.onToast) window.Cenas.onToast(msg, cls);
}

/* ---------------- Imagens ---------------- */
function readImage(file, maxDim = 1000) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('leitura falhou'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('imagem inválida'));
      img.onload = () => {
        let w = img.naturalWidth, h = img.naturalHeight;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        try { resolve(c.toDataURL('image/jpeg', 0.82)); }
        catch (e) { resolve(reader.result); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ==========================================================
   Seletores / cálculos
   ========================================================== */
const getItem = id => state.items.find(i => i.id === id) || null;
const getSpace = id => state.spaces.find(s => s.id === id) || null;
const getSelected = () => getItem(state.selectedId);

function spaceUsed(spaceId) { return state.items.filter(i => i.spaceId === spaceId).length; }
function spaceFree(space) {
  const cap = Number(space.capacity) || 0;
  return Math.max(0, cap - spaceUsed(space.id));
}
function needsPlace(it) { return !it.stored || !it.spaceId; }

/* integridade: normaliza itens antigos (sem vida) e lê a vida atual */
function itemHp(it) {
  const n = Number(it && it.hp);
  return isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 100;
}
function normHealth(it) {
  it.hp = itemHp(it);
  if (!COND[it.cond]) it.cond = it.hp === 0 ? 'perdido' : it.hp < 70 ? 'precisa' : 'bom';
  it.repairs = Math.max(0, Number(it.repairs) || 0);
  if (typeof it.condNote !== 'string') it.condNote = '';
}

/* Palavras em comum entre o local sugerido e o espaço */
function localMatches(sugLocal, space) {
  if (!sugLocal) return false;
  const t = SPACE_TYPES[space.type] || SPACE_TYPES.outro;
  const a = tokens(sugLocal);
  if (!a.length) return false;
  const b = new Set([...tokens(space.name), ...tokens(space.where), ...tokens(t.label)]);
  return a.some(w => b.has(w));
}

/* Ranqueia os espaços possíveis para um item */
function rankSpaces(item) {
  const out = [];
  for (const sp of state.spaces) {
    const free = spaceFree(sp);
    if (free <= 0) continue;
    const t = SPACE_TYPES[sp.type] || SPACE_TYPES.outro;
    const cats = (sp.cats && sp.cats.length) ? sp.cats : ['decoracao', 'utilidade'];
    let score = 0;
    const reasons = [];

    if (cats.includes(item.category)) {
      score += 40;
      reasons.push('compatível com ' + CATS[item.category].label.toLowerCase());
    } else {
      score -= 30;
      reasons.push('não é ideal para ' + CATS[item.category].label.toLowerCase());
    }

    score += Math.round((free / (Number(sp.capacity) || 1)) * 20);
    reasons.push(free + (free === 1 ? ' vaga livre' : ' vagas livres'));

    if (item.group === 'guardar') {
      if (t.enclosed) { score += 25; reasons.push('espaço fechado (uso pouco frequente)'); }
      else { score -= 10; }
    } else if (item.group === 'certeza') {
      if (!t.enclosed) { score += 25; reasons.push('fácil acesso'); }
      else { score -= 12; }
    } else if (item.group === 'exposicao') {
      /* exposição quer ficar à vista: espaço aberto ganha, fechado perde */
      if (!t.enclosed) { score += 25; reasons.push('espaço aberto · fica à vista'); }
      else { score -= 8; }
    } else {
      score += t.enclosed ? 4 : 8;
    }

    if (localMatches(item.sugLocal, sp)) {
      score += 35;
      reasons.push('combina com o local sugerido');
    }
    if (item.spaceId === sp.id) {
      score += 15;
      reasons.push('já é o local atribuído');
    }

    out.push({
      space: sp, free, score, reasons,
      phrase: 'guardar ' + (t.art || 'no') + ' ' + ((sp.name || '').trim() || t.label)
    });
  }
  out.sort((a, b) => b.score - a.score);
  return out;
}
const topSuggestion = item => rankSpaces(item)[0] || null;

/* ==========================================================
   Ações nos dados
   ========================================================== */
function assignItem(itemId, spaceId) {
  const it = getItem(itemId), sp = getSpace(spaceId);
  if (!it || !sp) return;
  const free = spaceFree(sp) + (it.spaceId === sp.id ? 1 : 0);
  if (free <= 0) { toast(`O espaço "${sp.name}" já está cheio.`, 'erro'); return; }
  it.spaceId = sp.id;
  it.stored = true;
  it.storedAt = new Date().toISOString();
  it.nowLocal = sp.name;
  save(); renderAll();
  toast(`✅ ${it.name} → ${sp.name}`);
}

function unassignItem(itemId) {
  const it = getItem(itemId);
  if (!it) return;
  it.spaceId = null;
  it.stored = false;
  it.storedAt = null;
  save(); renderAll();
  toast(`${it.name}: espaço removido (continua catalogado).`);
}

function toggleStored(itemId) {
  const it = getItem(itemId);
  if (!it) return;
  if (it.stored) {
    it.stored = false;
    it.storedAt = null;
    toast(`🕓 ${it.name}: marcado como não guardado.`);
  } else {
    it.stored = true;
    it.storedAt = new Date().toISOString();
    if (it.spaceId) {
      const sp = getSpace(it.spaceId);
      if (sp) it.nowLocal = sp.name;
    }
    toast(`✅ ${it.name}: marcado como guardado.`);
  }
  save(); renderAll();
}

function deleteItem(id) {
  const it = getItem(id);
  if (!it) return;
  const idx = state.items.indexOf(it);
  const wasSelected = state.selectedId === id;
  state.items = state.items.filter(i => i.id !== id);
  if (wasSelected) state.selectedId = state.items[0] ? state.items[0].id : null;
  save(); renderAll();
  toast(`"${it.name}" excluído.`, '', () => {
    state.items.splice(Math.min(idx, state.items.length), 0, it);
    if (wasSelected) state.selectedId = it.id;
    save(); renderAll();
    toast(`↩️ "${it.name}" voltou ao catálogo.`);
  });
}

function deleteSpace(id) {
  const sp = getSpace(id);
  if (!sp) return;
  const n = spaceUsed(id);
  const msg = n
    ? `Excluir "${sp.name}"? ${n} item(ns) ficarão sem espaço atribuído.`
    : `Excluir "${sp.name}"?`;
  if (!confirm(msg)) return;
  const idx = state.spaces.indexOf(sp);
  const affected = state.items.filter(i => i.spaceId === id);
  state.spaces = state.spaces.filter(s => s.id !== id);
  affected.forEach(i => { i.spaceId = null; });
  save(); renderAll();
  toast(`"${sp.name}" excluído.`, '', () => {
    state.spaces.splice(Math.min(idx, state.spaces.length), 0, sp);
    affected.forEach(i => { if (!i.spaceId && getItem(i.id)) i.spaceId = id; });
    save(); renderAll();
    toast(`↩️ "${sp.name}" restaurado.`);
  });
}

/* ==========================================================
   Render · Estatísticas
   ========================================================== */
/* contagem animada dos números de estatística */
const statPrev = [0, 0, 0, 0];
function reducedMotion() {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
}
function countTo(el, idx, to, delay) {
  const from = statPrev[idx] || 0;
  statPrev[idx] = to;
  if (from === to || reducedMotion()) { el.textContent = to; return; }
  const dur = 650;
  const t0 = performance.now() + delay;
  const step = now => {
    const p = Math.min(1, Math.max(0, (now - t0) / dur));
    el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderHealthSummary() {
  const el = document.getElementById('healthSummary');
  if (!el) return;
  if (!state.items.length) { el.innerHTML = ''; el.hidden = true; return; }
  el.hidden = false;
  const n = state.items.length;
  const avg = Math.round(state.items.reduce((a, i) => a + itemHp(i), 0) / n);
  const t = hpTier(avg);
  const cnt = k => state.items.filter(i => i.cond === k).length;
  el.dataset.tier = t.key;
  el.innerHTML = `
    <div class="party-top"><span>❤️ Integridade do catálogo · ${t.icon} ${t.label}</span><b>${avg}%</b></div>
    <div class="hp-bar"><i style="width:${avg}%"></i></div>
    <div class="party-meta">
      <span>💚 ${cnt('bom')} em bom estado</span>
      <span>🔧 ${cnt('precisa')} precisam de conserto</span>
      <span>🛠️ ${cnt('consertado')} consertado(s)</span>
      <span>💀 ${cnt('perdido')} sem conserto</span>
    </div>`;
}

function renderStats() {
  const total = state.items.length;
  const guardados = state.items.filter(i => i.stored).length;
  const pendentes = total - guardados;
  const vagas = state.spaces.reduce((s, sp) => s + spaceFree(sp), 0);
  const pct = total ? Math.round((guardados / total) * 100) : 0;
  const porGrupo = k => state.items.filter(i => i.group === k).length;

  document.getElementById('stats').innerHTML = `
    <div class="stat"><b>${total}</b><span>Itens catalogados</span></div>
    <div class="stat"><b>${guardados}</b><span>Guardados · ${pct}%</span>
      <div class="bar-mini"><i style="width:${pct}%"></i></div>
    </div>
    <div class="stat"><b>${pendentes}</b><span>Não guardados</span></div>
    <div class="stat"><b>${vagas}</b><span>Vagas livres</span>
      <div class="group-counts">
        <span class="gc-certeza">Certeza ${porGrupo('certeza')}</span>
        <span class="gc-provavel">Provável ${porGrupo('provavel')}</span>
        <span class="gc-guardar">Guardar ${porGrupo('guardar')}</span>
        <span class="gc-exposicao">Exposição ${porGrupo('exposicao')}</span>
      </div>
    </div>`;

  /* os números "contam" até o valor novo */
  const vals = [total, guardados, pendentes, vagas];
  document.querySelectorAll('#stats .stat b').forEach((b, i) => countTo(b, i, vals[i] || 0, i * 70));
  renderHealthSummary();
}

/* ==========================================================
   Render · Galeria (visão geral)
   ========================================================== */
function coverHTML(it, cls) {
  const c = CATS[it.category] || CATS.utilidade;
  if (it.photos && it.photos[0]) return `<img src="${it.photos[0]}" alt="${esc(it.name)}">`;
  return `<div class="ph ph-${it.category}">${iconeHTML(it.emoji || c.icon)}</div>`;
}

let lastGridSig = '';
function renderGrid() {
  const f = state.filters;
  const q = norm(f.q).trim();

  const list = state.items.filter(it => {
    if (f.cat !== 'todas' && it.category !== f.cat) return false;
    if (f.group !== 'todos' && it.group !== f.group) return false;
    if (f.status === 'sim' && !it.stored) return false;
    if (f.status === 'nao' && it.stored) return false;
    if (f.cond !== 'todos' && it.cond !== f.cond) return false;
    if (q) {
      const hay = norm([it.name, it.description, it.sugLocal, it.nowLocal].join(' '));
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  /* ordenação escolhida no seletor "Ordenar" */
  const ORDER = { certeza: 0, provavel: 1, guardar: 2, exposicao: 3 };
  const byName = (a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR');
  if (f.sort === 'nome') list.sort(byName);
  else if (f.sort === 'grupo') list.sort((a, b) => ((ORDER[a.group] ?? 1) - (ORDER[b.group] ?? 1)) || byName(a, b));
  else if (f.sort === 'pendentes') list.sort((a, b) => (a.stored ? 1 : 0) - (b.stored ? 1 : 0) || byName(a, b));
  else if (f.sort === 'integridade') list.sort((a, b) => itemHp(a) - itemHp(b) || byName(a, b));

  const grid = document.getElementById('grid');

  if (!state.items.length) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1">
      <div class="empty-ico">🗂️</div>
      <h3>Seu catálogo está vazio</h3>
      <p>Comece cadastrando o primeiro item do quarto.</p>
      <button class="btn primary" data-action="new-item">＋ Cadastrar item</button>
    </div>`;
    return;
  }
  if (!list.length) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1">
      <div class="empty-ico">🔍</div>
      <h3>Nenhum item com esses filtros</h3>
      <p>Tente limpar a busca ou trocar os filtros.</p>
      <button class="btn ghost" data-action="clear-filters">Limpar filtros</button>
    </div>`;
    return;
  }

  grid.innerHTML = list.map((it, i) => {
    const g = GROUPS[it.group] || GROUPS.provavel;
    const c = CATS[it.category] || CATS.utilidade;
    const local = it.nowLocal || (it.stored ? '' : '');
    const hp = itemHp(it), tr = hpTier(hp), cd = COND[it.cond] || COND.bom;
    return `<button class="card" style="--i:${i}" data-action="open-item" data-id="${it.id}">
      <div class="card-media">
        ${coverHTML(it)}
        <span class="badge g-${it.group}">${g.label}</span>
        <span class="status-dot ${it.stored ? 'on' : 'off'}"
          title="${it.stored ? 'Guardado' : 'Ainda não guardado'}"></span>
        ${it.cond !== 'bom' ? `<span class="cond-tag" title="${cd.label}">${cd.icon}</span>` : ''}
        <span class="hp-mini" data-tier="${tr.key}" title="Vida ${hp}/100 · ${tr.label}"><i style="width:${hp}%"></i></span>
      </div>
      <div class="card-body">
        <h3>${esc(it.name)}</h3>
        <p>${c.label}${local ? ' · ' + esc(local) : ''}</p>
      </div>
    </button>`;
  }).join('');

  /* entrada escalonada só quando a estrutura da lista muda —
     digitar na busca não repete a animação a cada tecla */
  const structSig = `${f.cat}|${f.group}|${f.status}|${f.cond}|${f.sort}|${state.items.map(x => x.id).join(',')}`;
  const stagger = structSig !== lastGridSig;
  lastGridSig = structSig;
  grid.classList.toggle('stagger', stagger);
}

/* ==========================================================
   Render · Aba do item
   ========================================================== */
function healthHTML(it) {
  const hp = itemHp(it), t = hpTier(hp);
  const chips = Object.entries(COND).map(([k, v]) => `
    <button type="button" class="chip ${it.cond === k ? 'active' : ''}" data-action="set-cond" data-cond="${k}">${v.icon} ${v.label}</button>`).join('');
  const reps = it.repairs > 0
    ? `🛠️ Consertado ${it.repairs}×${it.lastRepairAt ? ' · último em ' + fmtDate(it.lastRepairAt) : ''}`
    : 'Nunca foi consertado';
  const needs = hp < 100 || it.cond === 'precisa';
  const fix = it.cond === 'perdido'
    ? '<span class="muted sm">💀 Sem conserto: escolha outro estado acima para reviver o item.</span>'
    : needs
      ? '<button type="button" class="btn primary sm" data-action="repair">🔧 Consertar agora</button><span class="muted sm">Restaura a vida para 100 e conta +1 conserto.</span>'
      : '<span class="muted sm">✨ Nada a consertar por enquanto.</span>';
  return `<span class="lbl">Integridade</span>
    <div class="hp-card" data-tier="${t.key}">
      <div class="hp-top"><span class="hp-title">❤️ Vida do item</span><b class="hp-num" data-hp-num>${hp}<small>/100</small></b></div>
      <div class="hp-bar"><i data-hp-fill style="width:${hp}%"></i></div>
      <div class="hp-meta"><span class="hp-tier" data-hp-tier>${t.icon} ${t.label}</span><span class="muted sm">${reps}</span></div>
      <div class="hp-ctl">
        <button type="button" class="btn ghost sm" data-action="hp-step" data-d="-10" title="Tirar 10 de vida">−10</button>
        <input type="range" min="0" max="100" step="5" value="${hp}" data-hp-range aria-label="Vida do item">
        <button type="button" class="btn ghost sm" data-action="hp-step" data-d="10" title="Dar 10 de vida">+10</button>
      </div>
      <div class="cond-row">${chips}</div>
      <div class="hp-repair">${fix}</div>
      ${comprarNovoHTML(it)}
      <input class="input" data-field="condNote" value="${esc(it.condNote || '')}" placeholder="O que está danificado? ex.: zíper quebrado, trinca na tampa">
    </div>`;
}

/* ---------- comprar novo: envia o item para os desejos do Controle de gastos ---------- */
const FILA_DESEJOS = 'yuhityochi:desejos-pendentes';
const lerJSON = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) || padrao; } catch (e) { return padrao; } };
const danificado = it => itemHp(it) < 100 || it.cond === 'precisa' || it.cond === 'perdido';
function jaPedido(it) {
  const desejos = lerJSON('listaDesejosDespesas_v1', {}).desejos || [];
  return lerJSON(FILA_DESEJOS, []).concat(desejos).some(d => d.origemQuarto === it.id && !d.comprado);
}
function comprarNovoHTML(it) {
  if (!danificado(it)) return '';
  return jaPedido(it)
    ? '<div class="hp-repair"><span class="muted sm">✓ Já pedido para a lista de desejos.</span></div>'
    : '<div class="hp-repair"><button type="button" class="btn primary sm" data-action="buy-new">🛒 Comprar novo</button></div>';
}
function comprarNovo(it) {
  if (jaPedido(it)) return;
  const sp = state.spaces.find(s => s.id === it.spaceId);
  const local = sp ? sp.name : it.sugLocal;
  const obs = [
    it.description,
    it.condNote && 'Dano: ' + it.condNote,
    'Estado: ' + (COND[it.cond] || COND.bom).label + ' (vida ' + itemHp(it) + '/100)',
    'Categoria: ' + (it.category === 'decoracao' ? 'Exposição' : 'Utilidade'),
    local && 'Local: ' + local,
    'Enviado pelo Organiza Quarto'
  ].filter(Boolean).join(' · ');
  const fila = lerJSON(FILA_DESEJOS, []);
  fila.push({ origemQuarto: it.id, nome: it.name, valor: 0,
    prioridade: it.cond === 'perdido' || itemHp(it) < 30 ? 'Alta' : 'Média',
    alvo: '', loja: '', obs, comprado: false });
  try { localStorage.setItem(FILA_DESEJOS, JSON.stringify(fila)); }
  catch (e) { toast('❌ Não consegui enviar (memória cheia).', 'erro'); return; }
  renderAll();
  toast('🛒 Pedido feito. Abra o Controle de gastos para ver na lista de desejos.');
}

/* atualiza a barra de vida sem refazer a aba (não derruba o arrasto do slider) */
function updateHpUI(it) {
  const card = document.querySelector('.hp-card');
  if (!card) return;
  const hp = itemHp(it), t = hpTier(hp);
  card.dataset.tier = t.key;
  const num = card.querySelector('[data-hp-num]'); if (num) num.innerHTML = `${hp}<small>/100</small>`;
  const fill = card.querySelector('[data-hp-fill]'); if (fill) fill.style.width = hp + '%';
  const tier = card.querySelector('[data-hp-tier]'); if (tier) tier.textContent = `${t.icon} ${t.label}`;
  const r = card.querySelector('[data-hp-range]'); if (r && Number(r.value) !== hp) r.value = hp;
}

function setCond(it, c) {
  const before = { hp: it.hp, cond: it.cond, repairs: it.repairs, lastRepairAt: it.lastRepairAt };
  it.cond = c;
  if (c === 'perdido') it.hp = 0;
  else if (c === 'bom') it.hp = 100;
  else if (c === 'precisa' && itemHp(it) >= 70) it.hp = 50;
  else if (c === 'consertado') {
    if (itemHp(it) < 70) it.hp = 100;
    if (!it.repairs) { it.repairs = 1; it.lastRepairAt = new Date().toISOString(); }
  }
  save(); renderAll();
  toast(`${COND[c].icon} ${it.name}: ${COND[c].label.toLowerCase()}.`, '', () => {
    Object.assign(it, before); save(); renderAll();
  });
}

function repairItem(it) {
  if (it.cond === 'perdido') { toast('💀 Esse item está marcado como sem conserto.', 'erro'); return; }
  const before = { hp: it.hp, cond: it.cond, repairs: it.repairs, lastRepairAt: it.lastRepairAt };
  it.hp = 100; it.cond = 'consertado';
  it.repairs = (it.repairs || 0) + 1; it.lastRepairAt = new Date().toISOString();
  save(); renderAll();
  const card = document.querySelector('.hp-card');
  if (card) card.classList.add('hp-heal');
  toast(`✅ ${it.name} consertado — vida restaurada!`, '', () => {
    Object.assign(it, before); save(); renderAll();
  });
}

function renderItem() {
  const el = document.getElementById('itemContent');
  const it = getSelected();

  if (!it) {
    const picks = state.items.slice(0, 8);
    el.innerHTML = `<div class="empty">
      <div class="empty-ico">🔎</div>
      <h3>Nenhum item selecionado</h3>
      <p>Escolha um item abaixo ou volte para a
        <button class="link" data-action="go" data-tab="overview">visão geral</button>.</p>
      ${picks.length ? `<div class="pick-list">${picks.map(pickRow).join('')}</div>` : ''}
    </div>`;
    return;
  }

  const c = CATS[it.category] || CATS.utilidade;
  /* Exposição (ex-"Decoração") não tem frequência de uso */
  const isExpo = it.category === 'decoracao' || it.group === 'exposicao';
  const sug = topSuggestion(it);
  const idx = state.items.indexOf(it);
  const space = it.spaceId ? getSpace(it.spaceId) : null;

  /* cartões de grupo (só os de uso — Exposição fica de fora) */
  const groupCards = Object.entries(GROUPS).filter(([k]) => USO_KEYS.includes(k)).map(([k, v]) => `
    <label class="gcard gc-${k}">
      <input type="radio" name="itgroup" value="${k}" ${it.group === k ? 'checked' : ''} data-action="set-group">
      <span class="gi">${v.icon}</span><b>${v.label}</b><small>${v.desc}</small>
    </label>`).join('');

  /* cartões de categoria */
  const catChips = Object.entries(CATS).map(([k, v]) => `
    <button class="chip ${it.category === k ? 'active' : ''}" data-action="set-cat" data-cat="${k}">
      ${v.icon} ${v.label}
    </button>`).join('');

  /* status guardado */
  const statusCard = it.stored
    ? `<div class="status-card ok">
         <span class="grow">✅ <b>Guardado</b>${space ? ' no <b>' + esc(space.name) + '</b>' : ' (sem espaço definido)'}
         ${it.storedAt ? ' · desde ' + fmtDate(it.storedAt) : ''}<br>
         <span class="muted">Onde está agora: ${esc(it.nowLocal || (space ? space.name : '—'))}</span></span>
         ${space ? `<button class="btn ghost sm" data-action="unassign">Tirar do lugar</button>` : ''}
       </div>`
    : `<div class="status-card warn">
         <span class="grow">🕓 <b>Ainda não guardado.</b><br>
         ${sug
           ? `Sugestão: <b>guardar ${sug.phrase.replace(/^guardar /, '')}</b> <span class="muted">(${sug.reasons.join(' · ')})</span>`
           : '<span class="muted">Nenhum espaço livre — libere ou cadastre um espaço na aba Espaços.</span>'}</span>
         ${sug ? `<button class="btn primary sm" data-action="assign" data-item="${it.id}" data-space="${sug.space.id}">Guardar aqui</button>` : ''}
       </div>`;

  const sugSelect = (!it.stored && sug && rankSpaces(it).length > 1)
    ? `<select class="mini-select" data-action="assign-select" data-item="${it.id}">
         <option value="">Guardar em outro espaço…</option>
         ${rankSpaces(it).slice(0, 6).map(s => `<option value="${s.space.id}">${SPACE_TYPES[s.space.type].icon} ${esc(s.space.name)} (${s.free} livres)</option>`).join('')}
       </select>`
    : '';

  el.innerHTML = `
    <div class="item-head">
      <button class="btn ghost sm" data-action="prev-item" title="Anterior">‹</button>
      <span class="crumb">Item ${idx + 1} de ${state.items.length}</span>
      <button class="btn ghost sm" data-action="next-item" title="Próximo">›</button>
      <span class="spacer"></span>
      <button class="btn ghost sm" data-action="go" data-tab="overview">Ver galeria</button>
      <button class="btn danger sm" data-action="delete-item" data-id="${it.id}">Excluir</button>
    </div>

    <div class="item-layout">
      <!-- MÍDIA / FOTO -->
      <div class="media-card">
        <div class="main-photo">
          ${coverHTML(it)}
          ${it.photos && it.photos[0] ? '<span class="cover-tag">📷 Capa</span>' : ''}
        </div>
        <div class="photo-actions">
          <button class="btn ghost sm" data-action="pick-photo" data-index="0">
            📷 ${it.photos && it.photos[0] ? 'Trocar foto' : 'Adicionar foto'}
          </button>
          ${phoneInfo ? '<button class="btn ghost sm" data-action="phone-photos">📱 Fotos do celular</button>' : ''}
          ${it.photos && it.photos[0]
            ? '<button class="btn danger sm" data-action="rm-photo" data-index="0">Remover</button>'
            : ''}
        </div>
        <p class="media-hint">🖼️ A foto vira a capa do item na galeria.</p>
      </div>

      <!-- INFORMAÇÕES -->
      <div class="info-card">
        <input class="item-name" data-field="name" value="${esc(it.name)}" placeholder="Nome do item">

        <label class="lbl">Descrição</label>
        <textarea class="input" data-field="description" rows="2"
          placeholder="Para que serve, onde foi visto pela última vez…">${esc(it.description || '')}</textarea>

        <span class="lbl">Categoria</span>
        <div class="chip-row">${catChips}</div>

        ${isExpo
          ? `<span class="lbl">Exposição</span>
             <div class="expo-note"><b>🖼️ Item de exposição</b><span>Fica à vista e não tem prioridade de uso — as opções <b>Certeza</b>, <b>Provável</b> e <b>Guardar</b> não se aplicam a ele.</span></div>`
          : `<span class="lbl">Frequência de uso</span>
             <div class="group-cards">${groupCards}</div>`}

        ${healthHTML(it)}

        <label class="lbl" for="sugField">Local sugerido</label>
        <input class="input" id="sugField" data-field="sugLocal" value="${esc(it.sugLocal || '')}"
          placeholder="ex.: guardar no estojo">

        <label class="lbl" for="nowField">Onde está agora</label>
        <input class="input" id="nowField" data-field="nowLocal" value="${esc(it.nowLocal || '')}"
          placeholder="ex.: gaveta da escrivaninha">

        <div class="status-row">
          <b>Está guardado(a) agora?</b>
          <button class="switch ${it.stored ? 'on' : ''}" role="switch"
            aria-checked="${it.stored}" data-action="toggle-stored"><span class="knob"></span></button>
          <b>${it.stored ? 'Sim' : 'Não'}</b>
          <span class="muted sm">${c.icon} ${c.label}${usoTxt(it)}</span>
        </div>

        ${statusCard}
        ${sugSelect ? `<div style="margin-top:10px">${sugSelect}</div>` : ''}

        <p class="muted sm" style="margin-top:14px">
          Cadastrado em ${fmtDate(it.createdAt) || '—'}
          ${it.spaceId && space ? ` · espaço atual: ${SPACE_TYPES[space.type].icon} ${esc(space.name)}` : ''}
        </p>
      </div>
    </div>`;

  /* campos editáveis: salvam automaticamente (digitação com debounce) */
  el.querySelectorAll('[data-field]').forEach(input => {
    input.addEventListener('input', () => {
      it[input.dataset.field] = input.value;
      scheduleSave();
      renderGrid();
    });
    input.addEventListener('change', () => {
      it[input.dataset.field] = input.value;
      save();
      renderGrid();
    });
  });

  observeReveals();
}

function pickRow(it) {
  const c = CATS[it.category] || CATS.utilidade;
  return `<button class="pick-row" data-action="open-item" data-id="${it.id}">
    <span class="mini-ph">${it.photos && it.photos[0] ? `<img src="${it.photos[0]}" alt="">` : iconeHTML(it.emoji || c.icon)}</span>
    <span><b>${esc(it.name)}</b><small>${c.icon} ${c.label}${usoTxt(it)}</small></span>
  </button>`;
}

/* ==========================================================
   Render · Aba dos espaços e sugestões
   ========================================================== */
function spaceCard(sp) {
  const used = spaceUsed(sp.id);
  const cap = Number(sp.capacity) || 0;
  const free = spaceFree(sp);
  const pct = cap ? Math.min(100, Math.round((used / cap) * 100)) : 0;
  const t = SPACE_TYPES[sp.type] || SPACE_TYPES.outro;
  const inside = state.items.filter(i => i.spaceId === sp.id);
  const cats = (sp.cats && sp.cats.length) ? sp.cats : [];

  return `<div class="space-card" data-id="${sp.id}">
    <div class="space-head">
      <span class="s-ico">${t.icon}</span>
      <div style="flex:1">
        <h3>${esc(sp.name)}</h3>
        <div class="space-where">${t.label}${sp.where ? ' · ' + esc(sp.where) : ''}</div>
      </div>
      <div class="space-actions">
        <button class="icon-btn" data-action="edit-space" data-id="${sp.id}" title="Editar">✏️</button>
        <button class="icon-btn" data-action="delete-space" data-id="${sp.id}" title="Excluir">🗑</button>
      </div>
    </div>

    <div class="meter ${free === 0 ? 'full' : ''}"><i style="width:${pct}%"></i></div>
    <div class="space-meta">
      <span>${used} de ${cap} usados</span>
      <b>${free > 0 ? free + ' livre(s)' : 'cheio'}</b>
    </div>

    <div class="space-tags">
      ${cats.length ? cats.map(k => `<span class="tag">${CATS[k].icon} ${CATS[k].label}</span>`).join('') : '<span class="tag">sem restrição</span>'}
      <span class="tag">${t.enclosed ? '🔒 fechado' : '🔓 aberto'}</span>
    </div>

    ${inside.length ? `<ul class="space-items">${inside.slice(0, 8).map(i => `<li>${i.stored ? '✅' : '🕓'} ${esc(i.name)}</li>`).join('')}${inside.length > 8 ? `<li>+${inside.length - 8}</li>` : ''}</ul>` : ''}
  </div>`;
}

/* ==========================================================
   Planta interativa (00 — Planta)
   Cada espaço ganha uma posição em % dentro do cômodo:
   dá para arrastar (pointer events) e clicar p/ ver detalhes.
   ========================================================== */
let planSel = null;      // espaço aberto no painel de detalhes
let planDraggedAt = 0;   // evita abrir detalhe logo após arrastar

/* posições desenhadas à mão para os espaços de exemplo
   (quem já tem dados salvos sem geometria ganha estas) */
const PLAN_SEED = {
  'sp-estojo': [16, 26], 'sp-gaveta': [16, 64], 'sp-prat': [83, 28],
  'sp-armario': [83, 68], 'sp-caixa': [50, 80], 'sp-cabece': [50, 22]
};

/* ---------------- customização da planta ---------------- */
let planCfgOpen = false; // painel "⚙️ Customizar" aberto?

const PAREDE_NOMES = { baixo: 'Parede de baixo', topo: 'Parede de cima', esq: 'Parede esquerda', dir: 'Parede direita' };
const planIsHoriz = w => w === 'baixo' || w === 'topo';
const validParede = (w, fb) => (w in PAREDE_NOMES) ? w : fb;

/* números no padrão brasileiro:4,8 — e2 casas para as cotas */
const fmtM = v => String(Math.round(v * 100) / 100).replace('.', ',');
const fmtM2 = v => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');

/* passo "bonito" para a escala gráfica (1 /2 /5 ×10^n) */
function niceStep(x) {
  if (!(x > 0)) return 1;
  const e = Math.pow(10, Math.floor(Math.log10(x)));
  const f = x / e;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * e;
}

/* estilo da porta: vão (gap, apaga a parede) ou folha+arco (svg) */
function doorStyle(p, isGap) {
  const h = planIsHoriz(p.parede);
  let s = isGap ? `width:${h ? 68 : 12}px;height:${h ? 12 : 68}px;` : 'width:76px;height:76px;';
  const pos = p.pos + '%';
  if (p.parede === 'baixo') return s + `bottom:-6px;left:${pos};transform:translateX(-50%)`;
  if (p.parede === 'topo') return s + `top:-6px;left:${pos};transform:translateX(-50%)${isGap ? '' : ' rotate(180deg)'}`;
  if (p.parede === 'dir') return s + `right:-6px;top:${pos};transform:translateY(-50%)${isGap ? '' : ' rotate(-90deg)'}`;
  return s + `left:-6px;top:${pos};transform:translateY(-50%)${isGap ? '' : ' rotate(90deg)'}`;
}

function winStyle(w) {
  const h = planIsHoriz(w.parede);
  let s = h ? 'width:96px;height:12px;' : 'width:12px;height:96px;';
  const pos = w.pos + '%';
  if (w.parede === 'baixo') return s + `bottom:-6px;left:${pos};transform:translateX(-50%)`;
  if (w.parede === 'topo') return s + `top:-6px;left:${pos};transform:translateX(-50%)`;
  if (w.parede === 'dir') return s + `right:-6px;top:${pos};transform:translateY(-50%)`;
  return s + `left:-6px;top:${pos};transform:translateY(-50%)`;
}

/* restaura a planta salva por cima dos padrões (validando tudo) */
function mergePlan(saved) {
  if (!saved || typeof saved !== 'object') return;
  const d = state.plan;
  if (Number(saved.larg) >= 0.5 && Number(saved.larg) <= 50) d.larg = Number(saved.larg);
  if (Number(saved.alt) >= 0.5 && Number(saved.alt) <= 50) d.alt = Number(saved.alt);
  if (saved.porta && typeof saved.porta === 'object') {
    d.porta.parede = validParede(saved.porta.parede, d.porta.parede);
    const n = Number(saved.porta.pos);
    if (isFinite(n)) d.porta.pos = Math.max(0, Math.min(100, n));
  }
  if (Array.isArray(saved.janelas)) {
    d.janelas = saved.janelas.slice(0, 6)
      .filter(w => w && (w.parede in PAREDE_NOMES))
      .map(w => ({ parede: w.parede, pos: Math.max(0, Math.min(100, Number(w.pos)) || 0) }));
  }
  if ([0, 90, 270].includes(Number(saved.rot))) d.rot = Number(saved.rot);
  const e0 = Number(saved.esc);
  if (e0 >= 60 && e0 <= 160) d.esc = Math.round(e0);
}

/* rotação e tamanho efetivos de uma etiqueta:
   valor do próprio espaço, senão o padrão global da planta */
const effRot = sp => (sp && (sp.rot === 0 || sp.rot === 90 || sp.rot === 270))
  ? sp.rot : (state.plan.rot || 0);
const effEsc = sp => (sp && typeof sp.esc === 'number' && sp.esc >= 60 && sp.esc <= 160)
  ? Math.round(sp.esc) : (state.plan.esc || 100);

/* extensão da etiqueta em % da sala. Girada (90°/270°), a caixa visual
   troca largura e altura — é o que vale na hora de encaixar na parede. */
function chipExtPct(chip, rr) {
  const sp = getSpace(chip.dataset.space);
  const giro = sp ? effRot(sp) : 0;
  const w = (giro % 180 === 0) ? chip.offsetWidth : chip.offsetHeight;
  const h = (giro % 180 === 0) ? chip.offsetHeight : chip.offsetWidth;
  return {
    hw: Math.min(45, (w / 2 + 8) / rr.width * 100),
    hh: Math.min(45, (h / 2 + 8) / rr.height * 100)
  };
}

/* aplica medidas/porta/janelas ao desenho já montado (sem re-render,
   para não derrubar o arrasto dos sliders) e encaixa as etiquetas
   dentro da parede. Devolve true se algo precisou ser corrigido. */
function updatePlanGeom() {
  const room = document.getElementById('planRoom');
  if (!room || !state.plan) return false;
  const P = state.plan;
  let mudou = false;

  /* --plan-ar vai no CAMPO (pai): a sala herda para o aspect-ratio e o
     campo usa para encolher quando o desenho ficaria mais alto que a janela */
  const campo = room.closest('.plan-field') || room;
  campo.style.setProperty('--plan-ar', P.larg + '/' + P.alt);
  const dx = document.querySelector('.plan-dim-x em');
  const dy = document.querySelector('.plan-dim-y em');
  if (dx) dx.textContent = fmtM2(P.larg) + ' m';
  if (dy) dy.textContent = fmtM2(P.alt) + ' m';
  const st = document.querySelector('.plan-stamp span');
  if (st) st.textContent = `Esc 1:50 · ${fmtM2(P.larg)}×${fmtM2(P.alt)} m · ${new Date().toLocaleDateString('pt-BR')}`;

  /* cada vão precisa caber dentro da parede onde ele foi posto */
  const rr = room.getBoundingClientRect();
  if (rr.width && rr.height) {
    const bw = parseFloat(getComputedStyle(room).borderTopWidth) || 0;
    const clamp = (parede, pos, meio) => {
      const len = (planIsHoriz(parede) ? rr.width : rr.height) - 2 * bw;
      if (!(len > 0)) return Math.round(pos);
      const half = Math.min(45, (meio / len) * 100);
      return Math.round(Math.max(half, Math.min(100 - half, pos)));
    };

    const np = clamp(P.porta.parede, P.porta.pos, 40);
    if (np !== P.porta.pos) { P.porta.pos = np; mudou = true; }
    const pinp = document.querySelector('[data-plan="porta-pos"]');
    if (pinp && Number(pinp.value) !== P.porta.pos) pinp.value = P.porta.pos;

    P.janelas.forEach((w, i) => {
      const wnp = clamp(w.parede, w.pos, 54);
      if (wnp !== w.pos) { w.pos = wnp; mudou = true; }
      const winp = document.querySelector('[data-plan="win-' + i + '-pos"]');
      if (winp && Number(winp.value) !== w.pos) winp.value = w.pos;
    });

    /* etiquetas: cada uma inteira dentro da parede */
    room.querySelectorAll('.plan-chip').forEach(chip => {
      const sp = getSpace(chip.dataset.space);
      if (!sp || typeof sp.px !== 'number') return;
      const { hw, hh } = chipExtPct(chip, rr);
      const px = Math.round(Math.max(hw, Math.min(100 - hw, sp.px)) * 10) / 10;
      const py = Math.round(Math.max(hh, Math.min(100 - hh, sp.py)) * 10) / 10;
      if (px !== sp.px || py !== sp.py) {
        sp.px = px; sp.py = py;
        chip.style.left = px + '%';
        chip.style.top = py + '%';
        mudou = true;
      }
    });

    /* ↻ rápido: fica acima ou abaixo do selo (nunca em cima do texto,
       e do lado que cabe dentro da parede) */
    const quick = room.querySelector('.plan-quick-rot');
    const onChip = room.querySelector('.plan-chip.on');
    if (quick && onChip) {
      const spq = getSpace(onChip.dataset.space);
      const giro = spq ? effRot(spq) : 0;
      const meio = ((giro % 180 === 0) ? onChip.offsetHeight : onChip.offsetWidth) / 2 + 16;
      const dy = (spq && spq.py < 50) ? meio : -meio;
      quick.style.transform = 'translate(-50%,-50%) translateY(' + Math.round(dy) + 'px)';
    }

    /* escala gráfica: cada segmento vira um número "bonito" e a
       barra acompanha, para os rótulos baterem com o desenho */
    const nums = room.querySelectorAll('.plan-scale .nums em');
    if (nums.length) {
      const wPx = rr.width - 2 * bw;
      const seg = niceStep((P.larg / wPx) * 90 / 4);
      const barPx = Math.max(48, Math.round((4 * seg / P.larg) * wPx));
      const bar = room.querySelector('.plan-scale .bar');
      const numsBox = room.querySelector('.plan-scale .nums');
      if (bar) bar.style.width = barPx + 'px';
      if (numsBox) numsBox.style.width = barPx + 'px';
      [0, 1, 2, 3].forEach((n, i) => {
        if (nums[i]) nums[i].textContent = (n === 3 ? fmtM(seg * 3) + ' m' : fmtM(seg * n));
      });
    }
  }

  /* porta e janelas redesenhadas a partir do estado */
  const gap = room.querySelector('.plan-gap');
  const door = room.querySelector('.plan-door');
  if (gap) gap.style.cssText = doorStyle(P.porta, true);
  if (door) door.style.cssText = doorStyle(P.porta, false);
  room.querySelectorAll('.plan-win').forEach((el, i) => {
    const w = P.janelas[i];
    if (!w) { el.style.display = 'none'; return; }
    el.style.display = '';
    el.className = 'plan-win ' + (planIsHoriz(w.parede) ? 'h' : 'v');
    el.style.cssText = winStyle(w);
  });
  return mudou;
}

/* painel de customização (medidas + porta + janelas) */
function planConfigHtml() {
  const P = state.plan;
  const wallOpts = sel => Object.keys(PAREDE_NOMES)
    .map(w => `<option value="${w}"${w === sel ? ' selected' : ''}>${PAREDE_NOMES[w]}</option>`).join('');
  return `<div class="plan-config" id="planConfig">
    <div class="plan-cfg-grid">
      <label class="plan-cfg-field">
        <span>Comprimento (horizontal)</span>
        <input type="text" inputmode="decimal" data-plan="larg" value="${fmtM(P.larg)}">
      </label>
      <label class="plan-cfg-field">
        <span>Largura (vertical)</span>
        <input type="text" inputmode="decimal" data-plan="alt" value="${fmtM(P.alt)}">
      </label>
      <label class="plan-cfg-field">
        <span>Parede da porta</span>
        <select data-plan="porta-parede">${wallOpts(P.porta.parede)}</select>
      </label>
      <label class="plan-cfg-field plan-cfg-range">
        <span>Posição da porta · <b data-plan-pct>${P.porta.pos}%</b></span>
        <input type="range" data-plan="porta-pos" min="0" max="100" step="1" value="${P.porta.pos}">
      </label>
    </div>
    <div class="plan-cfg-wins">
      <span class="plan-cfg-title">Janelas (${P.janelas.length}${P.janelas.length >= 6 ? ' — máximo' : ''})</span>
      ${P.janelas.map((w, i) => `<div class="plan-cfg-win">
        <select data-plan="win-${i}-parede">${wallOpts(w.parede)}</select>
        <input type="range" data-plan="win-${i}-pos" min="0" max="100" step="1" value="${w.pos}">
        <b class="plan-cfg-pct" data-plan-pct>${w.pos}%</b>
        <button type="button" class="icon-btn" data-action="plan-win-del" data-i="${i}" title="Remover janela">✕</button>
      </div>`).join('')}
      <div><button type="button" class="btn ghost sm" data-action="plan-win-add"${P.janelas.length >= 6 ? ' disabled' : ''}>＋ Janela</button></div>
    </div>
    <div class="plan-cfg-wins">
      <span class="plan-cfg-title">Etiquetas — aplica a todas (e vira padrão dos novos)</span>
      <div class="plan-cfg-grid">
        <label class="plan-cfg-field">
          <span>Rotação dos nomes</span>
          <select data-plan="rot">
            <option value="0"${P.rot === 0 ? ' selected' : ''}>0° — horizontal</option>
            <option value="90"${P.rot === 90 ? ' selected' : ''}>90° — vertical ↻</option>
            <option value="270"${P.rot === 270 ? ' selected' : ''}>270° — vertical ↺</option>
          </select>
        </label>
        <label class="plan-cfg-field plan-cfg-range">
          <span>Tamanho das etiquetas · <b data-plan-pct>${P.esc}%</b></span>
          <input type="range" data-plan="esc" min="60" max="160" step="10" value="${P.esc}">
        </label>
      </div>
    </div>
    <div class="plan-cfg-foot">
      <button type="button" class="btn primary sm" data-action="plan-cfg-close">Concluído</button>
    </div>
  </div>`;
}

/* Garante posição para todo espaço. Sem geometria nenhuma →
   encaixa em grade; se a maioria já está posicionada →
   joga os novos numa faixa de reforço embaixo. */
function ensurePlanPos() {
  if (!state.spaces.length) return false;
  const falta = state.spaces.filter(s => typeof s.px !== 'number' || typeof s.py !== 'number');
  if (!falta.length) return false;
  const semGeo = state.spaces.length - falta.length;
  const grade = semGeo < state.spaces.length * 0.7; // maioria sem posição → grade
  falta.forEach((sp, i) => {
    const hand = PLAN_SEED[sp.id];
    if (hand) { sp.px = hand[0]; sp.py = hand[1]; return; }
    if (grade) {
      sp.px = Math.min(80, 24 + (i % 2) * 52);
      sp.py = Math.min(84, 24 + Math.floor(i / 2) * 26);
    } else {
      sp.px = Math.min(88, 14 + i * 11);
      sp.py = 90;
    }
  });
  return true;
}

function planChip(sp) {
  const t = SPACE_TYPES[sp.type] || SPACE_TYPES.outro;
  const free = spaceFree(sp);
  const used = spaceUsed(sp.id), cap = Number(sp.capacity) || 0;
  const on = planSel === sp.id;
  const rot = effRot(sp), tam = effEsc(sp);
  return `<button type="button" class="plan-chip${on ? ' on' : ''}${free === 0 ? ' full' : ''}${rot ? ' rot' : ''}"
      data-space="${sp.id}" style="left:${sp.px}%;top:${sp.py}%;--rot:${rot}deg;--esc:${tam / 100}"
      title="${esc(sp.name)} · ${used}/${cap} usados · ${free} livre(s)">
    <span class="plan-ico">${t.icon}</span>
    <span class="plan-name">${esc(sp.name)}</span>
    <span class="plan-badge">${used}/${cap}</span>
  </button>${on ? `
  <button type="button" class="plan-quick-rot" data-id="${sp.id}"
      style="left:${sp.px}%;top:${sp.py}%" title="Girar o nome desta etiqueta">↻</button>` : ''}`;
}

function planDetail(sp) {
  if (!sp) return '';
  const t = SPACE_TYPES[sp.type] || SPACE_TYPES.outro;
  const used = spaceUsed(sp.id), cap = Number(sp.capacity) || 0, free = spaceFree(sp);
  const pct = cap ? Math.min(100, Math.round((used / cap) * 100)) : 0;
  const inside = state.items.filter(i => i.spaceId === sp.id);
  const rot = effRot(sp), tam = effEsc(sp);
  const temGiro = sp.rot !== undefined || sp.esc !== undefined;
  return `<div class="plan-detail">
    <div class="plan-detail-head">
      <span class="plan-ico">${t.icon}</span>
      <b>${esc(sp.name)}</b>
      <button type="button" class="icon-btn" data-action="plan-close" title="Fechar detalhe">✕</button>
    </div>
    <div class="plan-detail-meta">${t.label}${sp.where ? ' · ' + esc(sp.where) : ''} · ${used} de ${cap} usados · ${free} livre(s)</div>
    <div class="meter ${free === 0 ? 'full' : ''}"><i style="width:${pct}%"></i></div>
    ${inside.length
      ? `<ul class="plan-items">${inside.slice(0, 8).map(i => `<li>${iconeHTML(i.emoji || '📦')} ${esc(i.name)}</li>`).join('')}${inside.length > 8 ? `<li class="more">+${inside.length - 8}</li>` : ''}</ul>`
      : `<div class="muted sm">Nenhum item guardado aqui ainda.</div>`}
    <div class="plan-detail-ctl">
      <button type="button" class="btn ghost sm" data-action="plan-rot" data-id="${sp.id}"
        title="Girar o nome desta etiqueta">↻ Girar ${rot}°</button>
      <label class="plan-esc">
        <span>Tam. <b data-esc-pct>${tam}%</b></span>
        <input type="range" min="60" max="160" step="10" value="${tam}" data-space-esc="${sp.id}"
          title="Tamanho desta etiqueta">
      </label>
      ${temGiro ? `<button type="button" class="icon-btn" data-action="plan-chip-reset" data-id="${sp.id}"
        title="Voltar ao padrão global">↺</button>` : ''}
    </div>
    <div class="plan-detail-actions">
      <button type="button" class="btn ghost sm" data-action="edit-space" data-id="${sp.id}">✏️ Editar</button>
      <button type="button" class="btn ghost sm" data-action="plan-goto" data-id="${sp.id}">Ver na lista</button>
    </div>
  </div>`;
}

/* Liga arrasto (mouse e toque) e clique nos chips da planta */
function bindPlan() {
  const room = document.getElementById('planRoom');
  if (!room) return;

  /* aplica medidas/porta/janelas e encaixa as etiquetas dentro da
     parede (mede o layout já pronto — sem depender de rAF) */
  if (updatePlanGeom()) save();

  /* painel "⚙️ Customizar": aplica ao vivo, sem re-render
     (re-render derrubaria o arrasto do slider) */
  const cfg = document.getElementById('planConfig');
  if (cfg) {
    let cfgTimer = null;
    cfg.addEventListener('input', e => {
      const k = e.target.dataset.plan;
      if (!k) return;
      const v = e.target.value;
      const P = state.plan;
      let idx = -1, campo = '';
      if (k === 'larg' || k === 'alt') {
        const n = parseFloat(String(v).replace(',', '.'));
        if (!(n >= 0.5 && n <= 50)) return; // texto ainda incompleto
        P[k] = Math.round(n * 100) / 100;
      } else if (k === 'porta-parede') {
        P.porta.parede = v;
      } else if (k === 'porta-pos') {
        P.porta.pos = Number(v);
      } else if (k === 'rot') {
        P.rot = [90, 270].includes(Number(v)) ? Number(v) : 0;
      } else if (k === 'esc') {
        P.esc = Math.max(60, Math.min(160, Number(v) || 100));
      } else {
        const m = /^win-(\d+)-(parede|pos)$/.exec(k);
        if (!m || !P.janelas[+m[1]]) return;
        idx = +m[1]; campo = m[2];
        P.janelas[idx][campo] = campo === 'pos' ? Number(v) : v;
      }
      /* rotação/tamanho globais: aplicam a todas as etiquetas de uma vez */
      if (k === 'rot' || k === 'esc') {
        state.spaces.forEach(s => { if (k === 'rot') s.rot = P.rot; else s.esc = P.esc; });
        room.querySelectorAll('.plan-chip').forEach(chip => {
          const sp2 = getSpace(chip.dataset.space);
          if (!sp2) return;
          const r2 = effRot(sp2), t2 = effEsc(sp2);
          chip.style.setProperty('--rot', r2 + 'deg');
          chip.style.setProperty('--esc', t2 / 100);
          chip.classList.toggle('rot', r2 !== 0);
        });
      }
      updatePlanGeom();
      /* mostra o % efetivo (pode ter sido limitado pelo tamanho da parede) */
      const b = e.target.parentElement && e.target.parentElement.querySelector('[data-plan-pct]');
      if (b) {
        if (k === 'esc') b.textContent = P.esc + '%';
        else if (k === 'porta-pos') b.textContent = P.porta.pos + '%';
        else if (idx >= 0) b.textContent = P.janelas[idx].pos + '%';
      }
      clearTimeout(cfgTimer);
      cfgTimer = setTimeout(() => { cfgTimer = null; save(); }, 400);
    });
  }

  /* slider de tamanho no painel de detalhes (etiqueta por etiqueta) */
  const wrap = room.closest('.plan-wrap');
  if (wrap) {
    let escTimer = null;
    wrap.addEventListener('input', e => {
      const id = e.target.dataset && e.target.dataset.spaceEsc;
      if (!id) return;
      const sp = getSpace(id);
      if (!sp) return;
      sp.esc = Math.max(60, Math.min(160, Number(e.target.value) || 100));
      const chip = room.querySelector('.plan-chip[data-space="' + id + '"]');
      if (chip) chip.style.setProperty('--esc', sp.esc / 100);
      const lbl = e.target.parentElement && e.target.parentElement.querySelector('[data-esc-pct]');
      if (lbl) lbl.textContent = sp.esc + '%';
      updatePlanGeom();            /* re-encaixa com o tamanho novo */
      clearTimeout(escTimer);
      escTimer = setTimeout(() => { escTimer = null; save(); }, 400);
    });
  }

  /* arrastar com limiar de 5px: clique comum não vira arrasto */
  let drag = null;
  room.addEventListener('pointerdown', e => {
    const chip = e.target.closest('.plan-chip');
    if (!chip) return;
    const sp = getSpace(chip.dataset.space);
    if (!sp) return;
    drag = { sp, chip, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId };
    try { chip.setPointerCapture(e.pointerId); } catch (err) { /* sem capture ainda arrasta */ }
  });
  room.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    const r = room.getBoundingClientRect();
    /* mantém a etiqueta inteira dentro da parede (conta com a rotação) */
    const { hw, hh } = chipExtPct(drag.chip, r);
    drag.sp.px = Math.max(hw, Math.min(100 - hw, ((e.clientX - r.left) / r.width) * 100));
    drag.sp.py = Math.max(hh, Math.min(100 - hh, ((e.clientY - r.top) / r.height) * 100));
    drag.chip.style.left = drag.sp.px.toFixed(2) + '%';
    drag.chip.style.top = drag.sp.py.toFixed(2) + '%';
  });
  const endDrag = e => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    if (drag.moved) { planDraggedAt = Date.now(); save(); } // persiste a posição
    drag = null;
  };
  room.addEventListener('pointerup', endDrag);
  room.addEventListener('pointercancel', endDrag);

  /* clique abre/fecha o detalhe (ignorado logo após arrastar) */
  room.addEventListener('click', e => {
    if (Date.now() - planDraggedAt < 400) return;
    /* ↻ da etiqueta: gira direto, sem abrir painel */
    const quick = e.target.closest('.plan-quick-rot');
    if (quick) {
      const sp = getSpace(quick.dataset.id);
      if (sp) {
        const cur = effRot(sp);
        sp.rot = cur === 0 ? 90 : cur === 90 ? 270 : 0;
        save();
        renderSpaces();
        toast(`↻ Nome de ${sp.name} girado para ${sp.rot}°.`);
      }
      return;
    }
    const chip = e.target.closest('.plan-chip');
    if (!chip) return;
    planSel = planSel === chip.dataset.space ? null : chip.dataset.space;
    renderSpaces();
    /* o detalhe abre embaixo do desenho: garante que ele apareça na tela */
    const det = document.querySelector('.plan-detail');
    if (det) det.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  });
}

function sugRow(it) {
  const sugs = rankSpaces(it);
  const top = sugs[0];
  const c = CATS[it.category] || CATS.utilidade;

  const target = top
    ? `<div class="sug-target">
         <span>Sugestão: <b>${top.phrase}</b></span>
         <small class="muted">${top.reasons.slice(0, 3).join(' · ')}</small>
       </div>`
    : `<div class="sug-target"><span class="muted">Sem vaga livre — libere um espaço ou aumente a capacidade.</span></div>`;

  return `<div class="sug-row">
    <div class="sug-item">
      <span class="mini-ph">${it.photos && it.photos[0] ? `<img src="${it.photos[0]}" alt="">` : iconeHTML(it.emoji || c.icon)}</span>
      <div style="min-width:0">
        <b>${esc(it.name)}</b>
        <div class="muted sm">${c.icon} ${c.label}${usoTxt(it)}${it.stored ? ' · ✅ guardado' : ''}</div>
      </div>
    </div>
    ${target}
    <div class="sug-actions">
      ${top ? `<button class="btn primary sm" data-action="assign" data-item="${it.id}" data-space="${top.space.id}">Guardar aqui</button>` : ''}
      ${sugs.length > 1 ? `<select class="mini-select" data-action="assign-select" data-item="${it.id}">
          <option value="">Outro espaço…</option>
          ${sugs.slice(1, 6).map(s => `<option value="${s.space.id}">${SPACE_TYPES[s.space.type].icon} ${esc(s.space.name)} (${s.free} livres)</option>`).join('')}
        </select>` : ''}
      <button class="btn ghost sm" data-action="open-item" data-id="${it.id}">Abrir</button>
    </div>
  </div>`;
}

function emptyBlock(ico, title, text, actionLabel, action) {
  return `<div class="empty">
    <div class="empty-ico">${ico}</div>
    <h3>${title}</h3>
    <p>${text}</p>
    ${actionLabel ? `<button class="btn primary" data-action="${action}">${actionLabel}</button>` : ''}
  </div>`;
}

/* ==========================================================
   Reveal ao rolar: elementos entram em cena quando aparecem
   (checagem por posição + scroll/timer: funciona mesmo com
   a janela oculta, em que IO/rAF não disparam)
   ========================================================== */
let revealBound = false;
function checkReveals() {
  const vh = window.innerHeight || document.documentElement.clientHeight;
  document.querySelectorAll('.reveal:not(.in)').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.top < vh - 30 && r.bottom > 0) el.classList.add('in');
  });
}
function observeReveals() {
  /* (.status-card fica de fora: já tem a própria animação softIn) */
  const sel = '.section-head, .space-card, .sug-row, .free-item, .pick-row';
  const targets = document.querySelectorAll(sel);

  if (reducedMotion()) {
    targets.forEach(el => el.classList.add('in'));
    return;
  }
  targets.forEach(el => {
    if (el.classList.contains('reveal')) return;
    el.classList.add('reveal');
    /* atraso escalonado dentro do próprio grupo */
    const p = el.parentElement;
    if (p && (p.classList.contains('spaces-grid') || p.classList.contains('sug-list') ||
              p.classList.contains('free-list') || p.classList.contains('pick-list'))) {
      el.style.setProperty('--i', Array.prototype.indexOf.call(p.children, el));
    }
  });

  if (!revealBound) {
    revealBound = true;
    window.addEventListener('scroll', checkReveals, { passive: true });
    window.addEventListener('resize', checkReveals, { passive: true });
    setInterval(checkReveals, 700);
  }
  checkReveals();
  setTimeout(checkReveals, 350);
}

function renderSpaces() {
  const el = document.getElementById('spacesContent');
  const pending = state.items.filter(needsPlace);
  const freeOnes = state.spaces.map(s => ({ s, free: spaceFree(s) }))
    .filter(x => x.free > 0).sort((a, b) => b.free - a.free);
  const totalFree = freeOnes.reduce((n, x) => n + x.free, 0);

  if (ensurePlanPos()) save(); // primeira visita: encaixa os espaços na planta

  el.innerHTML = `
    ${state.spaces.length ? `
    <div class="section-head">
      <div>
        <span class="eyebrow">00 — Planta</span>
        <h2>Seu quarto em planta baixa</h2>
        <p>Desenho esquemático do quarto: arraste cada etiqueta para o lugar certo e clique para ver o que tem dentro.</p>
      </div>
      <div class="plan-head-actions">
        <button class="btn ghost" data-action="plan-cfg">⚙️ Customizar</button>
        <button class="btn ghost" data-action="plan-reset">↺ Recolocar em grade</button>
      </div>
    </div>
    <div class="plan-wrap">
      ${planCfgOpen ? planConfigHtml() : ''}
      <div class="plan-sheet">
        <div class="plan-field" style="--plan-ar:${state.plan.larg}/${state.plan.alt}">
          <div class="plan-bubbles plan-bubbles-x" aria-hidden="true"><span>A</span><span>B</span><span>C</span><span>D</span></div>
          <div class="plan-bubbles plan-bubbles-y" aria-hidden="true"><span>1</span><span>2</span><span>3</span></div>
          <div class="plan-room" id="planRoom">
            <span class="plan-gap" aria-hidden="true" style="${doorStyle(state.plan.porta, true)}"></span>
            <svg class="plan-door" viewBox="0 0 76 76" aria-hidden="true" style="${doorStyle(state.plan.porta, false)}">
              <path d="M4 70 V2" fill="none" stroke="var(--accent)" stroke-width="3"/>
              <path d="M4 2 A68 68 0 0 1 72 70" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 4"/>
            </svg>
            ${state.plan.janelas.map(w => `<span class="plan-win ${planIsHoriz(w.parede) ? 'h' : 'v'}" aria-hidden="true" style="${winStyle(w)}"></span>`).join('')}
            <span class="plan-north" aria-hidden="true"><i>▲</i>N</span>
            <span class="plan-scale" aria-hidden="true">
              <span class="bar"><i></i><i></i><i></i><i></i></span>
              <span class="nums"><em>0</em><em>1</em><em>2</em><em>3 m</em></span>
            </span>
            ${state.spaces.map(planChip).join('')}
          </div>
          <span class="plan-dim plan-dim-x" aria-hidden="true"><em>${fmtM2(state.plan.larg)} m</em></span>
          <span class="plan-dim plan-dim-y" aria-hidden="true"><em>${fmtM2(state.plan.alt)} m</em></span>
        </div>
        <div class="plan-stamp">
          <b>Planta — ${state.spaces.length} espaços</b>
          <span>Esc 1:50 · ${fmtM2(state.plan.larg)}×${fmtM2(state.plan.alt)} m · ${new Date().toLocaleDateString('pt-BR')}</span>
        </div>
      </div>
      ${planDetail(state.spaces.find(s => s.id === planSel))}
      <div class="plan-hint">Arraste para reposicionar · clique numa etiqueta para ver os detalhes</div>
    </div>` : ''}

    <div class="section-head">
      <div>
        <span class="eyebrow">01 — Espaços</span>
        <h2>Onde cada coisa cabe</h2>
        <p>Capacidade e compatibilidade de cada espaço. Os não preenchidos viram sugestões.</p>
      </div>
      <button class="btn primary" data-action="new-space">＋ Novo espaço</button>
    </div>
    ${state.spaces.length
      ? `<div class="spaces-grid">${state.spaces.map(spaceCard).join('')}</div>`
      : emptyBlock('📍', 'Nenhum espaço cadastrado', 'Cadastre o estojo, a gaveta, a prateleira… para receber sugestões de guarda.', '＋ Cadastrar espaço', 'new-space')}

    <div class="section-head">
      <div>
        <span class="eyebrow">02 — Sugestões</span>
        <h2>Sugestões de guarda</h2>
        <p>${pending.length ? pending.length + ' item(ns) precisam de um lugar (não guardados ou sem espaço definido).' : 'Todos os itens já têm um lugar.'}</p>
      </div>
    </div>
    ${pending.length
      ? `<div class="sug-list">${pending.map(sugRow).join('')}</div>`
      : emptyBlock('🎉', 'Tudo no lugar', 'Nenhum item pendente de guarda.', 'Ver galeria', 'go-overview')}

    <div class="section-head">
      <div>
        <span class="eyebrow">03 — Vagas</span>
        <h2>Espaços não preenchidos</h2>
        <p>${freeOnes.length ? totalFree + ' vaga(s) livre(s) em ' + freeOnes.length + ' espaço(s).' : 'Nenhuma vaga livre no momento.'}</p>
      </div>
    </div>
    ${freeOnes.length
      ? `<div class="free-list">${freeOnes.map(x => {
          const t = SPACE_TYPES[x.s.type] || SPACE_TYPES.outro;
          return `<div class="free-item">
            <span class="f-ico">${t.icon}</span>
            <span><b>${esc(x.s.name)}</b><small>${t.label}${x.s.where ? ' · ' + esc(x.s.where) : ''} · ${spaceUsed(x.s.id)}/${x.s.capacity} usados</small></span>
            <span class="free-badge">${x.free} livre${x.free > 1 ? 's' : ''}</span>
          </div>`;
        }).join('')}</div>`
      : emptyBlock('🧺', 'Todos os espaços estão cheios', 'Aumente a capacidade de algum espaço ou cadastre um novo.', '＋ Novo espaço', 'new-space')}
  `;
  bindPlan();
  observeReveals();
}

/* ==========================================================
   Abas
   ========================================================== */
function switchTab(tab) {
  state.tab = tab;
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab));
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  if (tab === 'item') renderItem();
  if (tab === 'spaces') renderSpaces();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (window.Cenas) window.Cenas.onTab(tab);
}

function renderAll() {
  renderStats();
  renderGrid();
  renderItem();
  renderSpaces();
}

/* ==========================================================
   Modais
   ========================================================== */
function openModal(id) {
  const m = document.getElementById(id);
  m.hidden = false;
  const first = m.querySelector('input:not([type=radio]):not([type=checkbox]), textarea');
  if (first) setTimeout(() => first.focus(), 50);
}
function closeModal(id) { document.getElementById(id).hidden = true; }

/* bloco "Frequência de uso" do modal de item:
   some quando a categoria escolhida é Exposição (ex-Decoração) */
function updGroupBlock() {
  const f = document.getElementById('itemForm');
  const blk = document.getElementById('groupBlock');
  if (!f || !blk) return;
  const cat = f.querySelector('input[name=category]:checked');
  blk.hidden = !!(cat && cat.value === 'decoracao');
}

function resetItemForm() {
  const f = document.getElementById('itemForm');
  f.reset();
  f.dataset.emoji = '📦';
  document.querySelectorAll('#emojiRow .emoji').forEach(e => e.classList.toggle('active', e.dataset.emoji === '📦'));
  const pv = document.getElementById('photoPreview');
  pv.hidden = true;
  pv.querySelector('img').removeAttribute('src');
  updGroupBlock();
}

async function handleItemPhoto(file) {
  const it = getSelected();
  if (!it || !file) return;
  try {
    const dataUrl = await readImage(file);
    it.photos = [dataUrl];
    save();
    renderGrid();
    renderItem();
    toast('📷 Capa atualizada.');
  } catch (e) {
    toast('Não consegui ler essa imagem.', 'erro');
  }
}

/* ==========================================================
   Fotos do celular (enviadas via página celular.html)
   ========================================================== */
let phoneInfo = null;

/* true so quando aberto pelo servidor local (serve.ps1), o unico
   lugar que tem a API de fotos; no GitHub Pages / file:// nao tem */
function isLocalHost() {
  const h = location.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' ||
         /^192\.168\./.test(h) || /^10\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
}

async function detectPhoneApi() {
  /* a API de fotos so existe no servidor local (serve.ps1);
     em file:// ou no GitHub Pages nao faz sequer a pergunta
     (evita um 404 barulhento no console) */
  if (!isLocalHost()) { phoneInfo = null; return; }
  try {
    const r = await fetch('/api/info', { cache: 'no-store' });
    if (!r.ok) return;
    const d = await r.json();
    if (d && d.celular) phoneInfo = d;
  } catch (e) {
    phoneInfo = null; // aberto por file:// ou servidor sem a API
  }
}

async function openPhonePhotos() {
  openModal('phoneModal');
  const url = phoneInfo ? phoneInfo.celular : '';
  const urlEl = document.getElementById('phoneUrl');
  urlEl.textContent = url || 'indisponível';
  urlEl.href = url || '#';

  const qr = document.getElementById('phoneQr');
  if (url) {
    qr.hidden = false;
    qr.onerror = () => { qr.hidden = true; };
    qr.src = 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=6&bgcolor=0a0a0c&color=ffffff&data=' + encodeURIComponent(url);
  } else {
    qr.hidden = true;
  }
  renderPhoneGrid();
}

async function renderPhoneGrid() {
  const grid = document.getElementById('phoneGrid');
  grid.innerHTML = '<p class="muted sm">Carregando…</p>';
  if (!isLocalHost()) {
    grid.innerHTML = '<p class="muted sm">Envio de fotos disponível só pelo servidor local — abra o programa pelo <b>iniciar-organiza-quarto.bat</b>.</p>';
    return;
  }
  try {
    const r = await fetch('/api/fotos', { cache: 'no-store' });
    if (!r.ok) throw new Error();
    const d = await r.json();
    const fotos = d.fotos || [];
    if (!fotos.length) {
      grid.innerHTML = '<p class="muted sm">Nenhuma foto enviada ainda — abra a página do celular e tire a primeira.</p>';
      return;
    }
    grid.innerHTML = fotos.map(n => `
      <button class="phone-thumb" data-action="use-phone-photo" data-file="${encodeURIComponent(n)}" title="Usar como capa">
        <img src="/fotos/${encodeURIComponent(n)}" alt="" loading="lazy">
        <span class="phone-thumb-tag">Usar como capa</span>
      </button>`).join('');
  } catch (e) {
    grid.innerHTML = '<p class="muted sm">Servidor de fotos indisponível.</p>';
  }
}

async function usePhonePhoto(encodedName) {
  const it = getSelected();
  if (!it) { toast('Abra um item primeiro.', 'erro'); return; }
  const name = decodeURIComponent(encodedName || '');
  try {
    const r = await fetch('/fotos/' + encodeURIComponent(name));
    if (!r.ok) throw new Error();
    const blob = await r.blob();
    const dataUrl = await new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = () => rej(new Error('leitura'));
      fr.readAsDataURL(blob);
    });
    it.photos = [dataUrl];
    save();
    closeModal('phoneModal');
    renderGrid();
    renderItem();
    toast('📷 Foto do celular aplicada como capa.');
  } catch (e) {
    toast('Não consegui carregar a foto.', 'erro');
  }
}

/* ==========================================================
   Lightbox: ver a imagem inteira do item
   ========================================================== */
function openItemLightbox() {
  const it = getSelected();
  if (!it || !it.photos || !it.photos[0]) return;
  document.getElementById('lbImg').src = it.photos[0];
  document.getElementById('lbTitle').textContent = it.name;
  document.getElementById('photoLightbox').hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeItemLightbox() {
  const lb = document.getElementById('photoLightbox');
  if (!lb || lb.hidden) return;
  lb.hidden = true;
  document.getElementById('lbImg').src = '';
  document.body.style.overflow = '';
}

document.getElementById('lbClose').addEventListener('click', closeItemLightbox);
document.getElementById('photoLightbox').addEventListener('click', e => {
  if (e.target.id === 'photoLightbox' || e.target.id === 'lbImg') closeItemLightbox();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeItemLightbox();
});

/* ==========================================================
   Exportar / importar
   ========================================================== */
function exportData() {
  const blob = new Blob([JSON.stringify(serialize(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'organiza-quarto-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('⬇️ Backup baixado.');
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.items)) throw new Error('formato inválido');
      const novosEsp = Array.isArray(data.spaces) ? data.spaces : [];
      if (!confirm(`Importar ${data.items.length} item(ns) e ${novosEsp.length} espaço(s)?`)) return;
      const substituir = confirm('Como importar?\n\nOK = substituir tudo pelo arquivo\nCancelar = mesclar (mantém o que você já tem e só adiciona o que for novo)');
      if (substituir) {
        state.items = data.items;
        state.spaces = novosEsp;
      } else {
        const temI = new Set(state.items.map(i => i.id)), temS = new Set(state.spaces.map(s => s.id));
        data.items.forEach(i => { if (!temI.has(i.id)) state.items.push(i); });
        novosEsp.forEach(s => { if (!temS.has(s.id)) state.spaces.push(s); });
      }
      state.items.forEach(normHealth);
      state.items.forEach(migrExposicao);
      state.selectedId = state.items[0] ? state.items[0].id : null;
      await save();
      renderAll();
      switchTab('overview');
      toast('⬆️ Backup restaurado.');
    } catch (e) {
      toast('Arquivo inválido.', 'erro');
    }
  };
  reader.readAsText(file);
}

/* ==========================================================
   Sincronizar com o GitHub
   Mesmo esquema da lista de desejos: um repositório PRIVADO +
   token PAT, guardando os dados num JSON via API de Conteúdo
   do GitHub. Configure uma vez por aparelho e use Enviar /
   Baixar para manter o computador e o celular iguais.
   ========================================================== */
const SYNC_KEY = 'organiza-quarto:sync';

/* base64 seguro para UTF-8 e payloads grandes (fotos viram base64) */
function syncB64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const passo = 0x8000;
  for (let i = 0; i < bytes.length; i += passo) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + passo));
  }
  return btoa(bin);
}
function syncUnb64(b64) {
  const bin = atob(String(b64).replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function syncCfg() { try { return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch (e) { return {}; } }
function syncGravarCfg(c) { try { localStorage.setItem(SYNC_KEY, JSON.stringify(c)); } catch (e) {} }
function syncCampo(id) { const el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
function syncCampos() {
  return { repo: syncCampo('syncRepo'), path: syncCampo('syncPath') || 'dados.json', token: syncCampo('syncToken') };
}
function syncSalvarCfg() { const c = syncCampos(); syncGravarCfg(c); return c; }
function syncCarregarCfg() {
  const c = syncCfg();
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set('syncRepo', c.repo || 'yuhityochi-afk/dados-organiza-quarto');
  set('syncPath', c.path || 'dados.json');
  set('syncToken', c.token || '');
  syncStatus(c.ultimo ? 'Última sincronização neste aparelho: ' + c.ultimo
                     : 'Ainda não sincronizado neste aparelho.', '');
}
function syncStatus(txt, tipo) {
  const el = document.getElementById('syncStatus');
  if (!el) return;
  el.className = 'sync-status' + (tipo ? ' ' + tipo : '');
  el.textContent = txt;
}
function syncHora() { return new Date().toLocaleString('pt-BR'); }
function syncUrl(c) {
  return 'https://api.github.com/repos/' + c.repo + '/contents/' +
    c.path.split('/').map(encodeURIComponent).join('/');
}
function syncHdr(c) {
  return {
    'Authorization': 'Bearer ' + c.token,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
}
function syncMarcar(c) { c.ultimo = syncHora(); syncGravarCfg(c); }

/* o que vai no arquivo: tudo o que o app persiste + o tema visual */
function syncPayload() {
  const d = serialize();
  d.atualizadoEm = Date.now();
  d.tema = getSavedTheme() || '';
  return d;
}

async function syncEnviar() {
  const c = syncSalvarCfg();
  if (!c.repo || !c.token) { syncStatus('Preencha o repositório e o token.', 'err'); return; }
  syncStatus('Enviando dados para o GitHub…', 'load');
  try {
    await save();
    const json = JSON.stringify(syncPayload(), null, 2);
    if (json.length > 60 * 1024 * 1024) {
      syncStatus('Dados grandes demais (' + Math.round(json.length / 1048576) +
        ' MB) para o GitHub. Remova algumas fotos do catálogo e tente de novo.', 'err');
      return;
    }
    const conteudo = syncB64(json);
    let sha;
    const r0 = await fetch(syncUrl(c), { headers: syncHdr(c) });
    if (r0.ok) sha = (await r0.json()).sha;
    else if (r0.status !== 404) throw new Error('GitHub respondeu ' + r0.status);
    const r1 = await fetch(syncUrl(c), {
      method: 'PUT', headers: syncHdr(c),
      body: JSON.stringify({ message: 'sync — ' + syncHora(), content: conteudo, sha: sha })
    });
    if (!r1.ok) {
      let m = ''; try { m = (await r1.json()).message || ''; } catch (e) {}
      throw new Error(m || ('GitHub respondeu ' + r1.status));
    }
    syncMarcar(c);
    syncStatus('✅ Enviado — os outros aparelhos já podem baixar.', 'ok');
    toast('Dados enviados ao GitHub ☁');
  } catch (e) {
    syncStatus('⚠️ Falha ao enviar: ' + e.message, 'err');
  }
}

async function syncBaixar() {
  const c = syncSalvarCfg();
  if (!c.repo || !c.token) { syncStatus('Preencha o repositório e o token.', 'err'); return; }
  syncStatus('Baixando dados do GitHub…', 'load');
  try {
    const r = await fetch(syncUrl(c), { headers: syncHdr(c) });
    if (r.status === 404) {
      syncStatus('Ainda não existe arquivo no repositório — toque em “⬆ Enviar” primeiro.', 'err');
      return;
    }
    if (!r.ok) {
      let m = ''; try { m = (await r.json()).message || ''; } catch (e) {}
      throw new Error(m || ('GitHub respondeu ' + r.status));
    }
    const j = await r.json();
    const dados = JSON.parse(syncUnb64(String(j.content || '').replace(/\n/g, '')));
    if (!dados || !Array.isArray(dados.items)) throw new Error('formato do arquivo inválido');

    /* proteção contra baixar por cima de dados mais novos aqui */
    const meuAgora = Date.parse(serialize().savedAt || '') || 0;
    const remoto = Number(dados.atualizadoEm || Date.parse(dados.savedAt || '') || 0);
    if (remoto && meuAgora && remoto < meuAgora &&
        !confirm('Este aparelho tem dados mais recentes que o GitHub. Substituir pelos do GitHub mesmo assim?')) {
      syncStatus('Download cancelado — seus dados locais foram mantidos.', '');
      return;
    }

    state.items = dados.items;
    state.items.forEach(normHealth);
    state.items.forEach(migrExposicao);
    state.spaces = Array.isArray(dados.spaces) ? dados.spaces : [];
    if (dados.plan) mergePlan(dados.plan);
    state.selectedId = state.items[0] ? state.items[0].id : null;

    /* tema visual junto com os dados (só aplica se o remoto tiver um) */
    if (typeof dados.tema === 'string' && dados.tema) {
      try { localStorage.setItem(THEME_KEY, dados.tema); } catch (e) {}
      applyTheme(dados.tema === 'padrao' ? '' : dados.tema);
      hideThemeSplash();
    }

    await save();
    renderAll();
    switchTab('overview');
    syncMarcar(c);
    syncStatus('✅ Baixado — este aparelho está com os dados do GitHub.', 'ok');
    toast('Dados baixados do GitHub ☁');
  } catch (e) {
    syncStatus('⚠️ Falha ao baixar: ' + e.message, 'err');
  }
}

/* ==========================================================
   Dados iniciais de exemplo
   ========================================================== */
function seed() {
  const now = Date.now();
  const iso = d => new Date(now - d * 86400000).toISOString();

  const s1 = { id: 'sp-estojo',  name: 'Estojo da mesa',        type: 'estojo',     where: 'Mesa de estudos',   capacity: 6,  cats: ['decoracao', 'utilidade'], px: 16, py: 26 };
  const s2 = { id: 'sp-gaveta',  name: 'Gaveta da escrivaninha', type: 'gaveta',     where: 'Escrivaninha',      capacity: 8,  cats: ['utilidade'],             px: 16, py: 64 };
  const s3 = { id: 'sp-prat',    name: 'Prateleira da estante',  type: 'prateleira', where: 'Estante do quarto', capacity: 10, cats: ['decoracao', 'utilidade'], px: 83, py: 28 };
  const s4 = { id: 'sp-armario', name: 'Armário do quarto',      type: 'armario',    where: 'Parede oposta',     capacity: 12, cats: ['decoracao', 'utilidade'], px: 83, py: 68 };
  const s5 = { id: 'sp-caixa',   name: 'Caixa embaixo da cama',  type: 'caixa',      where: 'Sob a cama',        capacity: 10, cats: ['decoracao', 'utilidade'], px: 50, py: 80 };
  const s6 = { id: 'sp-cabece',  name: 'Mesa de cabeceira',      type: 'mesa',       where: 'Ao lado da cama',   capacity: 4,  cats: ['decoracao', 'utilidade'], px: 50, py: 22 };
  state.spaces = [s1, s2, s3, s4, s5, s6];

  state.items = [
    {
      id: uid(), name: 'Caneta preta', emoji: '🖊️', category: 'utilidade', group: 'certeza',
      description: 'Caneta esferográfica preta que uso nas aulas e anotações diárias.',
      sugLocal: 'guardar no estojo', nowLocal: 'Estojo da mesa',
      stored: true, spaceId: s1.id, storedAt: iso(12), photos: [], createdAt: iso(30)
    },
    {
      id: uid(), name: 'Livro de física', emoji: '📚', category: 'utilidade', group: 'provavel',
      description: 'Livro didático — uso em semanas de prova, fora disso fica guardado.',
      sugLocal: 'guardar na prateleira da estante', nowLocal: 'Prateleira da estante',
      stored: true, spaceId: s3.id, storedAt: iso(9), photos: [], createdAt: iso(28)
    },
    {
      id: uid(), name: 'Pelúcia do urso', emoji: '🧸', category: 'decoracao', group: 'exposicao',
      description: 'Decoração da infância. Não uso — vai para a caixa para liberar espaço na cama.',
      sugLocal: 'guardar na caixa embaixo da cama', nowLocal: 'Caixa embaixo da cama',
      stored: true, spaceId: s5.id, storedAt: iso(5), photos: [], createdAt: iso(26)
    },
    {
      id: uid(), name: 'Abajur de mesa', emoji: '💡', category: 'decoracao', group: 'exposicao',
      description: 'Abajur pequeno, ligado à noite. Está guardado mas ainda sem espaço definido.',
      sugLocal: 'guardar na prateleira da estante', nowLocal: 'Mesa de cabeceira',
      stored: true, spaceId: null, storedAt: iso(4), photos: [], createdAt: iso(21)
    },
    {
      id: uid(), name: 'Controle remoto', emoji: '🎮', category: 'utilidade', group: 'certeza',
      description: 'Controle da TV — preciso de fácil acesso (grupo Certeza).',
      sugLocal: 'guardar na mesa de cabeceira', nowLocal: '',
      stored: false, spaceId: null, storedAt: null, photos: [], createdAt: iso(15)
    },
    {
      id: uid(), name: 'Vela decorativa', emoji: '🕯️', category: 'decoracao', group: 'exposicao',
      description: 'Vela usada só em ocasiões especiais; guarda-se fechada.',
      sugLocal: 'guardar no armário do quarto', nowLocal: 'Armário do quarto',
      stored: true, spaceId: s4.id, storedAt: iso(20), photos: [], createdAt: iso(14)
    },
    {
      id: uid(), name: 'Mochila escolar', emoji: '🎒', category: 'utilidade', group: 'provavel',
      description: 'Uso de segunda a sexta. Fora da semana fica guardada.',
      sugLocal: 'guardar na gaveta da escrivaninha', nowLocal: '',
      stored: false, spaceId: null, storedAt: null, photos: [], createdAt: iso(10)
    }
  ];

  /* integridade de exemplo */
  const H = {
    'Caneta preta': [90, 'bom'], 'Livro de física': [55, 'precisa'], 'Pelúcia do urso': [100, 'consertado', 1],
    'Abajur de mesa': [70, 'bom'], 'Controle remoto': [25, 'precisa'], 'Vela decorativa': [0, 'perdido'], 'Mochila escolar': [40, 'precisa']
  };
  state.items.forEach(it => {
    const h = H[it.name];
    if (!h) return;
    it.hp = h[0]; it.cond = h[1]; it.repairs = h[2] || 0; it.condNote = '';
    if (it.repairs) it.lastRepairAt = iso(3);
  });
}

/* ==========================================================
   Eventos
   ========================================================== */
function bindStatic() {
  /* abas */
  /* (delegação global em document) */

  /* topbar ganha sombra/sombra ao rolar */
  const topbar = document.querySelector('.topbar');
  if (topbar) {
    const onScroll = () => topbar.classList.toggle('scrolled', window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* inclinação 3D nos cartões da galeria (mouse, sem movimento reduzido) */
  const g = document.getElementById('grid');
  const fine = (() => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } })();
  if (g && fine) {
    g.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || reducedMotion()) return;
      const card = e.target.closest('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      card.style.setProperty('--ry', (px * 9).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (-py * 9).toFixed(2) + 'deg');
      g.querySelectorAll('.card').forEach(c => {
        if (c !== card) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); }
      });
    });
    g.addEventListener('pointerleave', () => {
      g.querySelectorAll('.card').forEach(c => {
        c.style.removeProperty('--rx');
        c.style.removeProperty('--ry');
      });
    });
  }

  /* busca */
  document.getElementById('search').addEventListener('input', e => {
    state.filters.q = e.target.value;
    renderGrid();
  });

  /* ordem da galeria */
  const sortSel = document.getElementById('sortSel');
  if (sortSel) sortSel.addEventListener('change', e => { state.filters.sort = e.target.value; renderGrid(); });

  /* filtros da galeria */
  document.querySelector('.toolbar').addEventListener('click', e => {
    const fc = e.target.closest('[data-fcat]');
    if (fc) {
      document.querySelectorAll('[data-fcat]').forEach(b => b.classList.remove('active'));
      fc.classList.add('active');
      state.filters.cat = fc.dataset.fcat;
      renderGrid(); return;
    }
    const fg = e.target.closest('[data-fgroup]');
    if (fg) {
      document.querySelectorAll('[data-fgroup]').forEach(b => b.classList.remove('active'));
      fg.classList.add('active');
      state.filters.group = fg.dataset.fgroup;
      renderGrid(); return;
    }
    const fcd = e.target.closest('[data-fcond]');
    if (fcd) {
      document.querySelectorAll('[data-fcond]').forEach(b => b.classList.remove('active'));
      fcd.classList.add('active');
      state.filters.cond = fcd.dataset.fcond;
      renderGrid(); return;
    }
    const fs = e.target.closest('[data-fstatus]');
    if (fs) {
      document.querySelectorAll('[data-fstatus]').forEach(b => b.classList.remove('active'));
      fs.classList.add('active');
      state.filters.status = fs.dataset.fstatus;
      renderGrid(); return;
    }
  });

  /* modal: novo item */
  document.getElementById('itemForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    if (!name) return;

    let photo = null;
    const file = document.getElementById('f-photo').files[0];
    if (file) {
      try { photo = await readImage(file); }
      catch (err) { toast('Não consegui ler a foto.', 'erro'); }
    }

    const category = f.querySelector('input[name=category]:checked').value;
    const item = {
      id: uid(),
      name,
      emoji: f.dataset.emoji || '📦',
      category,
      /* Exposição não escolhe frequência de uso: o grupo acompanha a categoria */
      group: category === 'decoracao' ? 'exposicao' : f.querySelector('input[name=group]:checked').value,
      description: f.description.value.trim(),
      sugLocal: f.sugLocal.value.trim(),
      nowLocal: '',
      stored: false, spaceId: null, storedAt: null,
      hp: 100, cond: 'bom', repairs: 0, condNote: '',
      photos: photo ? [photo] : [],
      createdAt: new Date().toISOString()
    };
    state.items.unshift(item);
    state.selectedId = item.id;
    await save();
    closeModal('itemModal');
    resetItemForm();
    renderAll();
    switchTab('item');
    toast(`✅ "${name}" catalogado.`);
  });

  /* emoji da capa */
  document.getElementById('emojiRow').addEventListener('click', e => {
    const b = e.target.closest('.emoji');
    if (!b) return;
    document.querySelectorAll('#emojiRow .emoji').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    document.getElementById('itemForm').dataset.emoji = b.dataset.emoji;
  });

  /* troca de categoria no modal: Exposição esconde o bloco de uso */
  document.getElementById('itemForm').addEventListener('change', e => {
    if (e.target && e.target.name === 'category') updGroupBlock();
  });

  /* pré-visualização da foto de capa */
  document.getElementById('f-photo').addEventListener('change', e => {
    const file = e.target.files[0];
    const pv = document.getElementById('photoPreview');
    if (!file) { pv.hidden = true; return; }
    const reader = new FileReader();
    reader.onload = () => {
      pv.querySelector('img').src = reader.result;
      pv.hidden = false;
    };
    reader.readAsDataURL(file);
  });

  /* modal: novo espaço */
  document.getElementById('spaceForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    if (!name) return;
    const cats = Array.from(f.querySelectorAll('input[name=cats]:checked')).map(c => c.value);

    if (f.dataset.id) {
      const sp = getSpace(f.dataset.id);
      if (sp) {
        sp.name = name;
        sp.type = f.type.value;
        sp.where = f.where.value.trim();
        sp.capacity = Math.max(1, Number(f.capacity.value) || 1);
        sp.cats = cats;
      }
      toast('Espaço atualizado.');
    } else {
      state.spaces.push({
        id: uid(), name, type: f.type.value, where: f.where.value.trim(),
        capacity: Math.max(1, Number(f.capacity.value) || 1), cats
      });
      toast(`📍 "${name}" cadastrado.`);
    }
    await save();
    closeModal('spaceModal');
    f.reset();
    delete f.dataset.id;
    renderAll();
  });

  /* importar arquivo */
  document.getElementById('importFile').addEventListener('change', e => {
    const file = e.target.files[0];
    if (file) importData(file);
    e.target.value = '';
  });

  /* sincronizar com o GitHub */
  const syncForm = document.getElementById('syncForm');
  if (syncForm) syncForm.addEventListener('submit', e => e.preventDefault());
  const sEnv = document.getElementById('syncEnviar');
  if (sEnv) sEnv.addEventListener('click', syncEnviar);
  const sBai = document.getElementById('syncBaixar');
  if (sBai) sBai.addEventListener('click', syncBaixar);

  /* foto de ângulo */
  document.getElementById('photoInput').addEventListener('change', e => {
    handleItemPhoto(e.target.files[0]);
    e.target.value = '';
  });

  /* fechar modais clicando fora */
  document.querySelectorAll('.backdrop').forEach(bd => {
    bd.addEventListener('click', e => { if (e.target === bd) closeModal(bd.id); });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.querySelectorAll('.backdrop').forEach(bd => closeModal(bd.id));
  });
}

/* ==========================================================
   Temas visuais (apartamento / phoebe / olivia / edgerunners)
   ========================================================== */
const THEME_KEY = 'organiza-quarto:tema';
const THEME_NAMES = {
  apartamento: 'Cícero · Canções de Apartamento',
  phoebe: 'Phoebe Bridgers · Lost Weekend',
  punisher: 'Phoebe Bridgers · Punisher',
  olivia: 'Olivia Rodrigo',
  edgerunners: 'Cyberpunk Edgerunners'
};

/* grupos de temas: um botão que abre a escolha entre vários álbuns */
const THEME_GROUPS = { phoebe: ['phoebe', 'punisher'] };

function themeView(sub) {
  const m = document.getElementById('themeMain'), g = document.getElementById('themeSub');
  if (m) m.hidden = !!sub;
  if (g) g.hidden = !sub;
}

function getSavedTheme() {
  try {
    const t = localStorage.getItem(THEME_KEY) || '';
    // migração: o tema "cyberpunk" voltou, agora como Edgerunners
    if (t === 'cyberpunk') {
      localStorage.setItem(THEME_KEY, 'edgerunners');
      return 'edgerunners';
    }
    // migração: Steampunk saiu do projeto, virou o tema Apartamento (Cícero)
    if (t === 'steampunk') {
      localStorage.setItem(THEME_KEY, 'apartamento');
      return 'apartamento';
    }
    return t;
  } catch (e) { return ''; }
}

function applyTheme(name) {
  if (name) document.documentElement.setAttribute('data-theme', name);
  else document.documentElement.removeAttribute('data-theme');
  document.querySelectorAll('.theme-card').forEach(c => {
    const grp = c.dataset.group;
    c.classList.toggle('current', grp ? (THEME_GROUPS[grp] || []).includes(name) : c.dataset.theme === name);
  });
}

function pickTheme(name) {
  try { localStorage.setItem(THEME_KEY, name); } catch (e) {}
  applyTheme(name);
  hideThemeSplash();
  toast('🎨 Tema ' + (THEME_NAMES[name] || name) + ' aplicado.');
}

function showThemeSplash() {
  const s = document.getElementById('themeSplash');
  if (!s) return;
  applyTheme(getSavedTheme());
  themeView(false);
  s.hidden = false;
}

function hideThemeSplash() {
  const s = document.getElementById('themeSplash');
  if (s) s.hidden = true;
}

/* Delegação global de cliques */
document.addEventListener('click', e => {
  const closeBtn = e.target.closest('[data-close]');
  if (closeBtn) { closeModal(closeBtn.dataset.close); return; }

  const el = e.target.closest('[data-action]');
  if (!el) {
    // clique na foto do item (aba Item) → vê a imagem inteira
    const mp = e.target.closest('.main-photo');
    if (mp && mp.querySelector('img')) openItemLightbox();
    return;
  }
  const a = el.dataset.action;

  switch (a) {
    case 'go':
      switchTab(el.dataset.tab);
      break;

    case 'go-overview':
      switchTab('overview');
      break;

    case 'clear-filters':
      state.filters = { cat: 'todas', group: 'todos', status: 'todos', cond: 'todos', q: '', sort: 'padrao' };
      document.getElementById('search').value = '';
      if (document.getElementById('sortSel')) document.getElementById('sortSel').value = 'padrao';
      document.querySelectorAll('[data-fcat]').forEach(b => b.classList.toggle('active', b.dataset.fcat === 'todas'));
      document.querySelectorAll('[data-fgroup]').forEach(b => b.classList.toggle('active', b.dataset.fgroup === 'todos'));
      document.querySelectorAll('[data-fstatus]').forEach(b => b.classList.toggle('active', b.dataset.fstatus === 'todos'));
      document.querySelectorAll('[data-fcond]').forEach(b => b.classList.toggle('active', b.dataset.fcond === 'todos'));
      renderGrid();
      break;

    case 'open-item': {
      state.selectedId = el.dataset.id;
      switchTab('item');
      renderItem();
      const opened = getItem(el.dataset.id);
      if (opened && window.Cenas) window.Cenas.forGroup(opened.group);
      break;
    }

    case 'new-item':
      resetItemForm();
      openModal('itemModal');
      break;

    case 'plan-close':
      planSel = null;
      renderSpaces();
      break;

    case 'plan-goto': {
      const card = document.querySelector('.space-card[data-id="' + el.dataset.id + '"]');
      if (card) {
        card.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
        card.classList.remove('flash');
        void card.offsetWidth; // reinicia a animação
        card.classList.add('flash');
      }
      break;
    }

    case 'plan-reset':
      state.spaces.forEach(s => { delete s.px; delete s.py; });
      planSel = null;
      ensurePlanPos();
      save();
      renderSpaces();
      toast('🗺️ Espaços recolocados em grade.');
      break;

    case 'plan-cfg':
      planCfgOpen = !planCfgOpen;
      renderSpaces();
      break;

    case 'plan-cfg-close':
      planCfgOpen = false;
      renderSpaces();
      break;

    case 'plan-win-add':
      if (state.plan.janelas.length < 6) {
        state.plan.janelas.push({ parede: 'topo', pos: Math.min(88, 16 + state.plan.janelas.length * 20) });
        save();
        renderSpaces();
      }
      break;

    case 'plan-win-del': {
      const wi = Number(el.dataset.i);
      if (state.plan.janelas[wi]) {
        state.plan.janelas.splice(wi, 1);
        save();
        renderSpaces();
        toast('🪟 Janela removida.');
      }
      break;
    }

    case 'plan-rot': {
      const sp = getSpace(el.dataset.id);
      if (sp) {
        const cur = effRot(sp);
        sp.rot = cur === 0 ? 90 : cur === 90 ? 270 : 0;
        save();
        renderSpaces();
        toast(`↻ Nome de ${sp.name} girado para ${sp.rot}°.`);
      }
      break;
    }

    case 'plan-chip-reset': {
      const sp = getSpace(el.dataset.id);
      if (sp) {
        delete sp.rot;
        delete sp.esc;
        save();
        renderSpaces();
        toast('↺ Etiqueta de volta ao padrão global.');
      }
      break;
    }

    case 'new-space': {
      const f = document.getElementById('spaceForm');
      f.reset();
      f.capacity.value = 5;
      delete f.dataset.id;
      document.getElementById('spaceModalTitle').textContent = '＋ Novo espaço';
      openModal('spaceModal');
      break;
    }

    case 'edit-space': {
      const sp = getSpace(el.dataset.id);
      if (!sp) break;
      const f = document.getElementById('spaceForm');
      f.name.value = sp.name;
      f.type.value = sp.type;
      f.where.value = sp.where || '';
      f.capacity.value = sp.capacity || 5;
      f.querySelectorAll('input[name=cats]').forEach(c => {
        c.checked = (sp.cats && sp.cats.length) ? sp.cats.includes(c.value) : true;
      });
      f.dataset.id = sp.id;
      document.getElementById('spaceModalTitle').textContent = '✏️ Editar espaço';
      openModal('spaceModal');
      break;
    }

    case 'delete-space':
      deleteSpace(el.dataset.id);
      break;

    case 'delete-item':
      deleteItem(el.dataset.id);
      break;

    case 'toggle-stored':
      if (state.selectedId) toggleStored(state.selectedId);
      break;

    case 'unassign':
      if (state.selectedId) unassignItem(state.selectedId);
      break;

    case 'assign':
      assignItem(el.dataset.item, el.dataset.space);
      break;

    case 'set-cat': {
      const it = getSelected();
      if (it) {
        it.category = el.dataset.cat;
        /* Exposição não usa grupo de uso: ao virar Exposição o grupo acompanha;
           ao sair dela, um item sem grupo de uso volta para Provável */
        it.group = el.dataset.cat === 'decoracao'
          ? 'exposicao'
          : (it.group === 'exposicao' ? 'provavel' : it.group);
        save(); renderGrid(); renderStats(); renderItem(); renderSpaces();
      }
      break;
    }

    case 'set-group': {
      const it = getSelected();
      if (it && el.value) { it.group = el.value; save(); renderGrid(); renderStats(); renderItem(); renderSpaces(); }
      break;
    }

    case 'set-cond': {
      const it = getSelected();
      if (it && COND[el.dataset.cond]) setCond(it, el.dataset.cond);
      break;
    }

    case 'buy-new': {
      const it = getSelected();
      if (it) comprarNovo(it);
      break;
    }

    case 'repair': {
      const it = getSelected();
      if (it) repairItem(it);
      break;
    }

    case 'hp-step': {
      const it = getSelected();
      if (!it) break;
      it.hp = Math.max(0, Math.min(100, itemHp(it) + Number(el.dataset.d)));
      updateHpUI(it); scheduleSave(); renderGrid(); renderHealthSummary();
      break;
    }

    case 'pick-photo':
      document.getElementById('photoInput').click();
      break;

    case 'phone-photos':
      openPhonePhotos();
      break;

    case 'use-phone-photo':
      usePhonePhoto(el.dataset.file);
      break;

    case 'rm-photo': {
      e.stopPropagation();
      const it = getSelected();
      if (it) {
        it.photos = [];
        save(); renderGrid(); renderItem();
        toast('Foto removida.');
      }
      break;
    }

    case 'prev-item':
    case 'next-item': {
      if (!state.items.length) break;
      const cur = state.items.indexOf(getSelected());
      const delta = a === 'next-item' ? 1 : -1;
      const next = (cur + delta + state.items.length) % state.items.length;
      state.selectedId = state.items[next < 0 ? 0 : next].id;
      renderItem();
      if (window.Cenas) window.Cenas.forGroup(getSelected().group);
      break;
    }

    case 'theme-open':
      showThemeSplash();
      break;

    case 'theme-pick':
      pickTheme(el.dataset.theme);
      break;

    case 'theme-group':
      themeView(true);
      break;

    case 'theme-back':
      themeView(false);
      break;

    case 'theme-skip':
      try { localStorage.setItem(THEME_KEY, 'padrao'); } catch (e) {}
      applyTheme('');
      hideThemeSplash();
      break;

    case 'export':
      exportData();
      break;

    case 'import':
      document.getElementById('importFile').click();
      break;

    case 'sync':
      openModal('syncModal');
      syncCarregarCfg();
      break;
  }
});

/* slider da vida do item: ao vivo, sem refazer a aba */
document.addEventListener('input', e => {
  const r = e.target && e.target.closest && e.target.closest('[data-hp-range]');
  if (!r) return;
  const it = getSelected();
  if (!it) return;
  it.hp = Math.max(0, Math.min(100, Number(r.value) || 0));
  updateHpUI(it); scheduleSave(); renderGrid(); renderHealthSummary();
});

/* Troca de grupo via <input type=radio> (delegação de change) */
document.addEventListener('change', e => {
  const r = e.target.closest('input[name=itgroup][data-action=set-group]');
  if (r) {
    const it = getSelected();
    if (it) { it.group = r.value; save(); renderGrid(); renderStats(); renderItem(); renderSpaces(); }
    return;
  }
  const sel = e.target.closest('[data-action="assign-select"]');
  if (sel && sel.value) {
    assignItem(sel.dataset.item, sel.value);
  }
});

/* Enter nos cartões da galeria */
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const card = e.target.closest('.card[data-action="open-item"]');
  if (card) {
    state.selectedId = card.dataset.id;
    switchTab('item');
    renderItem();
  }
});

/* ==========================================================
   Inicialização
   ========================================================== */
(async function init() {
  await initStorage();
  const data = await loadData();
  if (data && Array.isArray(data.items)) {
    state.items = data.items;
    state.items.forEach(normHealth);
    state.items.forEach(migrExposicao);
    state.spaces = Array.isArray(data.spaces) ? data.spaces : [];
    if (data.plan) mergePlan(data.plan);
  } else {
    seed();
    await save();
  }
  initPronto = true;
  state.selectedId = state.items[0] ? state.items[0].id : null;

  // tema: mostra a escolha na primeira visita (ou se fechou sem escolher)
  const saved = getSavedTheme();
  applyTheme(saved === 'padrao' ? '' : saved);
  if (!saved) showThemeSplash();

  await detectPhoneApi();

  bindStatic();
  renderAll();
  switchTab('overview');

  // atalho do iniciar-organiza-quarto.bat: /#celular abre direto no QR
  // para enviar foto do celular (a aba do catalogo abre sem este trecho)
  if (/^#(celular|fotos|qr)$/i.test(location.hash)) openPhonePhotos();

  if (!idb) {
    setTimeout(() => toast('💾 Sem IndexedDB: usando localStorage. Exporte backups com frequência.'), 900);
  }
})();
