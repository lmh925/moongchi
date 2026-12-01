// 멍뭉고치 HUD — DOM overlay for the art-style lab. Plain ES module, no dependencies.
//   import { mountHUD } from './hud.js'   (hud.css is injected automatically unless the page already links it; { injectCSS:false } opts out)
import { ICONS, icon, hydratePixelIcons, loadPixelKit, breedSilhouette, mix, LINE } from './icons.js';
export { ICONS, icon };

/* ---------- copy ---------- */
const STAGE = { puppy: '아기 강아지', junior: '어린 강아지', adult: '다 큰 강아지' };
const ACTIONS = [
  { id: 'feed', label: '밥 주기', ic: 'food' },
  { id: 'play', label: '놀기', ic: 'ball' },
  { id: 'pet', label: '쓰다듬기', ic: 'pet' },
  { id: 'decorate', label: '꾸미기', ic: 'sofa' },
  { id: 'more', label: '더보기', ic: 'more' },
];
const GAUGES = [
  { k: 'hunger', label: '배고픔', ic: 'food' },
  { k: 'mood', label: '기분', ic: 'heart' },
  { k: 'energy', label: '기운', ic: 'bolt' },
];
const MORE = [
  { id: 'shop', label: '상점', ic: 'shop' }, { id: 'bag', label: '가방', ic: 'bag' },
  { id: 'wardrobe', label: '옷장', ic: 'tshirt' }, { id: 'album', label: '앨범', ic: 'album' },
  { id: 'water', label: '물 주기', ic: 'water' }, { id: 'sleep', label: '재우기', ic: 'sleep' },
  { id: 'photo', label: '사진 찍기', ic: 'camera' }, { id: 'gift', label: '선물함', ic: 'gift' },
];
const CATS = [
  { id: 'furniture', label: '가구', ic: 'sofa', tint: '#dcebf0', use: '배치하기' },
  { id: 'toy', label: '장난감', ic: 'ball', tint: '#fbeabd', use: '꺼내 주기' },
  { id: 'snack', label: '간식', ic: 'bone', tint: '#fadfd3', use: '간식 주기' },
  { id: 'clothes', label: '의상', ic: 'tshirt', tint: '#e2edd5', use: '입혀 주기' },
];
export const CATALOG = [
  { id: 'sofa', cat: 'furniture', name: '폭신 소파', ic: 'sofa', price: 320, desc: '낮잠 자기 딱 좋은 소파예요.' },
  { id: 'plant', cat: 'furniture', name: '초록 화분', ic: 'i_plant', price: 80, desc: '방이 싱그러워지는 화분이에요.' },
  { id: 'lamp', cat: 'furniture', name: '노란 스탠드', ic: 'i_lamp', price: 150, desc: '밤에도 방을 따뜻하게 밝혀 줘요.' },
  { id: 'bed', cat: 'furniture', name: '구름 침대', ic: 'i_bed', price: 200, desc: '폭신폭신 강아지 침대예요.' },
  { id: 'rug', cat: 'furniture', name: '동글 러그', ic: 'i_rug', price: 1500, desc: '뒹굴뒹굴하기 좋은 러그예요.' },
  { id: 'frame', cat: 'furniture', name: '산책 액자', ic: 'i_frame', price: 60, desc: '벽에 거는 작은 그림이에요.' },
  { id: 'shelf', cat: 'furniture', name: '나무 선반', ic: 'i_shelf', price: 260, lv: 5, desc: '장난감을 올려 둘 수 있어요.' },
  { id: 'ball', cat: 'toy', name: '테니스공', ic: 'ball', price: 30, desc: '던지면 신나게 물어 와요.' },
  { id: 'bonetoy', cat: 'toy', name: '삑삑 뼈다귀', ic: 'bone', price: 40, desc: '물면 삑삑 소리가 나요.' },
  { id: 'frisbee', cat: 'toy', name: '빨간 원반', ic: 'i_frisbee', price: 60, desc: '멀리 던지고 함께 달려요.' },
  { id: 'rope', cat: 'toy', name: '당기기 밧줄', ic: 'i_rope', price: 50, lv: 4, desc: '영차영차 줄다리기를 해요.' },
  { id: 'cookie', cat: 'snack', name: '뼈다귀 쿠키', ic: 'i_cookie', price: 10, stack: true, desc: '바삭바삭 고소한 쿠키예요.' },
  { id: 'can', cat: 'snack', name: '맛있는 통조림', ic: 'i_can', price: 25, stack: true, desc: '배가 든든해지는 특별한 밥이에요.' },
  { id: 'milk', cat: 'snack', name: '강아지 우유', ic: 'i_milk', price: 20, stack: true, desc: '기운이 쑥쑥 나는 우유예요.' },
  { id: 'tshirt', cat: 'clothes', name: '하트 티셔츠', ic: 'tshirt', price: 90, desc: '하트가 그려진 귀여운 옷이에요.' },
  { id: 'ribbon', cat: 'clothes', name: '빨간 리본', ic: 'i_ribbon', price: 40, desc: '목에 매는 예쁜 리본이에요.' },
  { id: 'hat', cat: 'clothes', name: '밀짚모자', ic: 'i_hat', price: 70, desc: '햇볕을 가려 주는 모자예요.' },
  { id: 'scarf', cat: 'clothes', name: '줄무늬 목도리', ic: 'i_scarf', price: 60, lv: 6, desc: '추운 날에 따뜻한 목도리예요.' },
];
export const BREEDS = [
  { id: 'corgi', name: '코기', desc: '다리는 짧아도 씩씩해요', ears: 'point', color: '#e3b27a' },
  { id: 'poodle', name: '푸들', desc: '곱슬곱슬 똑똑이', ears: 'fluffy', color: '#d9b99b' },
  { id: 'shiba', name: '시바', desc: '도도한 동글 꼬리', ears: 'small', color: '#e0ab78' },
  { id: 'maltese', name: '말티즈', desc: '하얗고 애교쟁이', ears: 'drop', color: '#e9dcc8' },
  { id: 'retriever', name: '리트리버', desc: '다정한 큰 친구', ears: 'long', color: '#e2c184' },
];

const fmt = (v) => Math.round(v).toLocaleString('en-US');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp01 = (v) => Math.max(0, Math.min(1, +v || 0));

/* ---------- theme C: generated 9-slice skins (stepped pixel corners, 1 art px = 2 CSS px) ---------- */
function nine({ ins = [2, 1], k = 5, fill, line = LINE, hi, sh, shRows = 1, ring }) {
  const S = 2 * k + 2;
  const inside = (x, y) => {
    if (x < 0 || y < 0 || x >= S || y >= S) return false;
    const mx = Math.min(x, S - 1 - x), my = Math.min(y, S - 1 - y);
    return mx >= (ins[my] || 0) && my >= (ins[mx] || 0);
  };
  const isLine = (x, y) => inside(x, y) && !(inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1) && inside(x - 1, y - 1) && inside(x + 1, y - 1) && inside(x - 1, y + 1) && inside(x + 1, y + 1));
  const kind = (x, y) => {
    if (!inside(x, y)) return null;
    if (isLine(x, y)) return line;
    if (ring && (isLine(x - 1, y) || isLine(x + 1, y) || isLine(x, y - 1) || isLine(x, y + 1))) return ring;
    if (hi && isLine(x, y - 1)) return hi;
    if (sh) for (let r = 1; r <= shRows; r++) if (isLine(x, y + r)) return sh;
    return fill;
  };
  let rects = '';
  for (let y = 0; y < S; y++) {
    let x = 0;
    while (x < S) {
      const c = kind(x, y); let x2 = x + 1;
      while (x2 < S && kind(x2, y) === c) x2++;
      if (c && c !== 'none') rects += `<rect x='${x}' y='${y}' width='${x2 - x}' height='1' fill='${c}'/>`;
      x = x2;
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${S}' height='${S}' shape-rendering='crispEdges'>${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
function pixelSkinVars() {
  const P = '#fff6e3', P2 = '#fbebcf', W = '#f6e4c4';
  return {
    '--n-panel': nine({ fill: P, hi: '#fffdf6', sh: '#ecd3a6' }),
    '--n-quiet': nine({ fill: P, ins: [2, 1] }),
    '--n-chip': nine({ fill: '#f9d9a6', ins: [3, 2, 1], hi: '#fce8c4' }),
    '--n-btn': nine({ k: 8, ins: [5, 3, 2, 1, 1], fill: P, hi: '#fffdf6', sh: '#e6c896', shRows: 2 }),
    '--n-btn-on': nine({ k: 8, ins: [5, 3, 2, 1, 1], fill: W, hi: '#e6c896' }),
    '--n-btn-s': nine({ ins: [3, 2, 1], fill: P2, hi: '#fffaf0', sh: '#e6c896' }),
    '--n-tab': nine({ fill: W, line: '#dcc5a0' }),
    '--n-tab-on': nine({ fill: '#f2c75f', hi: '#fbe3a0', sh: '#d39c3a' }),
    '--n-card': nine({ fill: '#fffaf0', hi: '#ffffff', sh: '#ecd3a6' }),
    '--n-card-off': nine({ fill: P2, line: '#b99a7c' }),
    '--n-cta': nine({ fill: '#f4cb66', hi: '#fde7a6', sh: '#d39c3a' }),
    '--n-slot': nine({ fill: W, line: '#c9aa84' }),
    '--n-slot-on': nine({ fill: '#fff1c4', ring: '#f2c75f' }),
    '--n-slot-empty': nine({ fill: 'none', line: '#dcc5a0' }),
    '--n-ribbon': nine({ fill: '#ec8f7c', hi: '#f6b5a2', sh: '#c96a5c' }),
  };
}

/* ---------- mount ---------- */
export function mountHUD(root, opts = {}) {
  const st = {
    theme: opts.theme || 'A',
    dog: { name: '뭉치', breed: 'corgi', level: 1, stage: 'puppy', ...(opts.dog || {}) },
    coins: opts.coins ?? 0, hearts: opts.hearts ?? 0,
    gauges: { hunger: 1, mood: 1, energy: 1, ...(opts.gauges || {}) },
    gaugesOpen: opts.gaugesOpen ?? true,
    owned: { plant: 1, bed: 1, ball: 1, cookie: 3, ribbon: 1, frame: 1, ...(opts.owned || {}) },
    placed: { bed: true, ...(opts.placed || {}) },
    bubble: opts.bubble || null,
    shopTab: 'furniture', bagTab: 'all', bagSel: null, breedSel: null,
    sheet: null, popup: null,
  };
  const T = () => st.theme;
  const emit = (name, detail) => { try { opts.onAction && opts.onAction(name, detail); } catch (e) { console.error(e); } };
  // icon sizes are given per skin: [vector px, pixel px]
  const I = (name, a, c = a, o = {}) => icon(name, T(), T() === 'C' ? c : a, o);
  const glyph = (name, a, c = 16, color) => icon(name, T(), T() === 'C' ? c : a, { kit: false, color: color || (T() === 'C' ? LINE : undefined) });

  if (opts.injectCSS !== false && !document.querySelector('link[data-mh],link[href$="hud.css"]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.mh = '1'; l.href = new URL('./hud.css', import.meta.url).href; document.head.appendChild(l);
  }
  const el = document.createElement('div');
  el.className = 'mh';
  root.appendChild(el);
  let toastTimer = 0;

  function applyTheme() {
    el.dataset.theme = T();
    for (const [k, v] of Object.entries(pixelSkinVars())) T() === 'C' ? el.style.setProperty(k, v) : el.style.removeProperty(k);
  }

  /* ----- main HUD ----- */
  function renderMain() {
    const d = st.dog;
    el.innerHTML = `
      <div class="mh-top">
        <button class="mh-plate mh-s" data-act="profile" aria-label="${esc(d.name)}, 레벨 ${d.level}, ${STAGE[d.stage] || ''}">
          <span class="mh-portrait${T() === 'C' ? ' mh-s' : ''}">${I('dogface', 32, 32)}</span>
          <span class="mh-plate-t"><b class="mh-name"></b><span class="mh-sub"><em class="mh-lv"></em><span class="mh-stage-t"></span></span></span>
        </button>
        <div class="mh-topr">
          <button class="mh-wallet mh-s" data-act="wallet" aria-label="내 코인과 하트">
            <span class="mh-cur" data-k="coins">${I('coin', 22, 32)}<b></b></span>
            <span class="mh-cur" data-k="hearts">${I('heart', 21, 32)}<b></b></span>
          </button>
          <button class="mh-iconbtn mh-s" data-act="settings" aria-label="설정">${I('gear', 26, 32, { kit: false })}</button>
        </div>
      </div>
      <button class="mh-gauges mh-s" data-act="gauges" aria-expanded="true">
        ${GAUGES.map((g) => `<span class="mh-g" data-k="${g.k}" role="meter" aria-label="${g.label}" aria-valuemin="0" aria-valuemax="100">${I(g.ic, 18, 16)}<span class="mh-bar"><i></i></span><span class="mh-g-dot"></span></span>`).join('')}
      </button>
      <div class="mh-bubble mh-s" role="status" hidden></div>
      <nav class="mh-dock" aria-label="강아지 돌보기">
        ${ACTIONS.map((a) => `<button class="mh-act" data-act="${a.id}"><span class="mh-act-b mh-s">${I(a.ic, 38, 48)}<span class="mh-badge" hidden></span></span><span class="mh-act-l">${a.label}</span></button>`).join('')}
      </nav>
      <div class="mh-scrim" data-act="scrim"></div>
      <section class="mh-sheet mh-s" role="dialog" aria-modal="true" hidden></section>
      <div class="mh-modal-wrap" hidden></div>`;
    update(true);
  }

  function update(first) {
    const d = st.dog, q = (s) => el.querySelector(s);
    q('.mh-name').textContent = d.name;
    q('.mh-lv').textContent = 'Lv.' + d.level;
    q('.mh-stage-t').textContent = STAGE[d.stage] || d.stage || '';
    for (const k of ['coins', 'hearts']) {
      const b = q(`.mh-top .mh-cur[data-k="${k}"] b`), txt = fmt(st[k]);
      if (b.textContent !== txt) {
        const had = b.textContent !== '';
        b.textContent = txt;
        if (had && !first) { const c = b.parentElement; c.classList.remove('mh-bump'); void c.offsetWidth; c.classList.add('mh-bump'); }
      }
    }
    el.querySelectorAll('.mh-balance b').forEach((b) => { b.textContent = fmt(st.coins); });
    for (const g of GAUGES) {
      const v = clamp01(st.gauges[g.k]), n = q(`.mh-g[data-k="${g.k}"]`);
      n.style.setProperty('--v', v.toFixed(3));
      n.setAttribute('aria-valuenow', Math.round(v * 100));
      n.toggleAttribute('data-low', v < 0.25);
    }
    q('.mh-gauges').setAttribute('aria-expanded', String(!!st.gaugesOpen));
    q('.mh-gauges').setAttribute('aria-label', '상태: ' + GAUGES.map((g) => `${g.label} ${Math.round(clamp01(st.gauges[g.k]) * 100)}`).join(', ') + (st.gaugesOpen ? ' (눌러서 접기)' : ' (눌러서 펼치기)'));
    q('.mh-act[data-act="feed"] .mh-badge').hidden = !(clamp01(st.gauges.hunger) < 0.25);
    const bub = q('.mh-bubble');
    if (st.bubble && st.bubble.text) {
      bub.textContent = st.bubble.text;
      bub.style.setProperty('--bx', (st.bubble.x ?? 195) + 'px');
      bub.style.setProperty('--by', (st.bubble.y ?? 520) + 'px');
      bub.hidden = false;
    } else bub.hidden = true;
    if (T() === 'C') hydratePixelIcons(el);
  }

  /* ----- sheets ----- */
  const sheetHead = (ic, title, right = '') => `
    <div class="mh-grab"></div>
    <div class="mh-sheet-h"><h2 class="mh-sheet-t" style="margin:0;font-weight:inherit">${I(ic, 30, 32)}<span>${title}</span></h2>${right}
      <button class="mh-x${T() === 'C' ? ' mh-s' : ''}" data-act="close" aria-label="닫기">${glyph('close', 20, 16)}</button></div>`;
  const balance = () => `<span class="mh-balance" aria-label="내 코인">${I('coin', 22, 32)}<b>${fmt(st.coins)}</b></span>`;
  const catOf = (id) => CATS.find((c) => c.id === id);
  const itemOf = (id) => CATALOG.find((i) => i.id === id);

  function shopState(it) {
    if (it.lv && st.dog.level < it.lv) return 'locked';
    if (st.owned[it.id] && !it.stack) return 'owned';
    if (it.price > st.coins) return 'poor';
    return 'buy';
  }
  function shopHTML() {
    const items = CATALOG.filter((i) => i.cat === st.shopTab), cat = catOf(st.shopTab);
    return sheetHead('shop', '상점', balance()) + `
      <div class="mh-tabs" role="tablist">${CATS.map((c) => `<button class="mh-tab${T() === 'C' ? ' mh-s' : ''}" role="tab" aria-selected="${c.id === st.shopTab}" data-tab="${c.id}">${I(c.ic, 22, 32)}<span>${c.label}</span></button>`).join('')}</div>
      <div class="mh-body" style="height:452px"><div class="mh-cards">${items.map((it) => {
        const s = shopState(it), n = st.owned[it.id] || 0;
        const foot = s === 'owned' ? `<span class="mh-state">${glyph('check', 16, 16, '#426b39')}갖고 있어요</span>`
          : s === 'locked' ? `<span class="mh-state">Lv.${it.lv}부터 살 수 있어요</span>`
          : `<span class="mh-price${T() === 'C' ? ' mh-s' : ''}">${I('coin', 20, 32)}<b>${fmt(it.price)}</b></span>`;
        const label = `${it.name}, ${s === 'owned' ? '갖고 있어요' : s === 'locked' ? `레벨 ${it.lv}부터` : `${it.price} 코인`}${s === 'poor' ? ', 코인이 모자라요' : ''}`;
        return `<button class="mh-card mh-s" data-item="${it.id}" data-state="${s}" aria-label="${esc(label)}"${s === 'owned' || s === 'locked' ? ' aria-disabled="true"' : ''}>
          <span class="mh-thumb" style="--tint:${cat.tint}">${I(it.ic, 60, 48)}${it.stack && n ? `<span class="mh-tag">${n}개 있음</span>` : ''}${s === 'locked' ? `<span class="mh-lockchip">${I('lock', 18, 16)}</span>` : ''}</span>
          <span class="mh-card-n">${it.name}</span>${foot}</button>`;
      }).join('')}</div></div>`;
  }
  function bagItems() {
    return CATALOG.filter((i) => st.owned[i.id] && (st.bagTab === 'all' || i.cat === st.bagTab));
  }
  function bagHTML() {
    const items = bagItems();
    if (!items.find((i) => i.id === st.bagSel)) st.bagSel = items[0]?.id || null;
    const sel = itemOf(st.bagSel), tabs = [{ id: 'all', label: '전체' }, ...CATS];
    const empties = Math.max(0, 12 - items.length);
    const use = sel ? (st.placed[sel.id] && sel.cat === 'furniture' ? '다시 놓기' : catOf(sel.cat).use) : '';
    return sheetHead(st.sheet === 'decorate' ? 'sofa' : 'bag', st.sheet === 'decorate' ? '방 꾸미기' : '가방') + `
      <div class="mh-tabs is-small" role="tablist">${tabs.map((c) => `<button class="mh-tab${T() === 'C' ? ' mh-s' : ''}" role="tab" aria-selected="${c.id === st.bagTab}" data-tab="${c.id}"><span>${c.label}</span></button>`).join('')}</div>
      <div class="mh-body"><div class="mh-slots">${items.map((it) => `<button class="mh-slot${T() === 'C' ? ' mh-s' : ''}" data-item="${it.id}" aria-pressed="${it.id === st.bagSel}" aria-label="${esc(it.name)}${st.placed[it.id] ? ', 방에 있어요' : ''}">${I(it.ic, 46, 48)}${it.stack ? `<span class="mh-count">x${st.owned[it.id]}</span>` : ''}${st.placed[it.id] ? `<span class="mh-pin">${glyph('check', 13, 16, '#3f2a1e')}</span>` : ''}</button>`).join('')}${`<span class="mh-slot is-empty${T() === 'C' ? ' mh-s' : ''}" aria-hidden="true"></span>`.repeat(empties)}</div></div>
      ${sel ? `<div class="mh-detail"><span class="mh-detail-th${T() === 'C' ? ' mh-s' : ''}">${I(sel.ic, 44, 48)}</span><div class="mh-detail-t"><div class="mh-detail-n">${sel.name}</div><div class="mh-detail-d">${st.placed[sel.id] ? '지금 방에 놓여 있어요.' : sel.desc}</div></div></div>
      <div class="mh-foot"><button class="mh-btn mh-s is-wide" data-act="use">${use}</button></div>`
      : `<div class="mh-detail"><div class="mh-detail-t"><div class="mh-detail-d">아직 아무것도 없어요. 상점에 가 볼까요?</div></div></div><div class="mh-foot"><button class="mh-btn mh-s is-wide" data-act="goshop">상점 가기</button></div>`}`;
  }
  function moreHTML() {
    return sheetHead('more', '더보기') + `<div class="mh-tiles">${MORE.map((m) => `<button class="mh-tile" data-act="${m.id}"><span class="mh-tile-b mh-s">${I(m.ic, 36, 48)}</span><span>${m.label}</span></button>`).join('')}</div>`;
  }
  function breedHTML() {
    const sel = st.breedSel || st.dog.breed;
    return sheetHead('paw', '어떤 강아지와 살까요?') + `
      <div class="mh-breeds" role="listbox">${BREEDS.map((b) => `<button class="mh-breed mh-s" role="option" data-breed="${b.id}" aria-pressed="${b.id === sel}" aria-selected="${b.id === sel}">
        <span class="mh-breed-slot">${breedSilhouette(b.ears, b.color, 60)}<small>그림 준비 중</small></span><span class="mh-breed-n">${b.name}</span><span class="mh-breed-d">${b.desc}</span></button>`).join('')}</div>
      <div class="mh-foot"><button class="mh-btn mh-s is-wide" data-act="pickbreed">이 친구로 할래요</button></div>`;
  }
  const SHEETS = { shop: shopHTML, bag: bagHTML, decorate: bagHTML, more: moreHTML, breed: breedHTML };

  function renderSheet(keepScroll) {
    const sh = el.querySelector('.mh-sheet');
    const body = sh.querySelector('.mh-body'), top = keepScroll && body ? body.scrollTop : 0;
    sh.innerHTML = SHEETS[st.sheet]();
    sh.setAttribute('aria-label', sh.querySelector('.mh-sheet-t span').textContent);
    const nb = sh.querySelector('.mh-body'); if (nb) nb.scrollTop = top;
    if (T() === 'C') hydratePixelIcons(sh);
  }
  function openSheet(name) {
    if (!SHEETS[name]) return;
    st.sheet = name;
    if (name === 'decorate') st.bagTab = 'furniture';
    const sh = el.querySelector('.mh-sheet');
    sh.hidden = false;
    renderSheet();
    void sh.offsetWidth;
    sh.setAttribute('data-on', '');
    el.querySelector('.mh-scrim').setAttribute('data-on', '');
    el.querySelector('.mh-bubble').style.visibility = 'hidden';
  }
  function closeSheet() {
    const sh = el.querySelector('.mh-sheet');
    st.sheet = null;
    sh.removeAttribute('data-on');
    if (!st.popup) el.querySelector('.mh-scrim').removeAttribute('data-on');
    el.querySelector('.mh-bubble').style.visibility = '';
    setTimeout(() => { if (!st.sheet) sh.hidden = true; }, 320);
  }

  /* ----- popup ----- */
  function raysSVG() {
    let d = '';
    for (let i = 0; i < 12; i++) {
      const a0 = (i * 30 - 6) * Math.PI / 180, a1 = (i * 30 + 6) * Math.PI / 180, r = i % 2 ? 60 : 66;
      d += `M66 66L${(66 + Math.cos(a0) * r).toFixed(1)} ${(66 + Math.sin(a0) * r).toFixed(1)}L${(66 + Math.cos(a1) * r).toFixed(1)} ${(66 + Math.sin(a1) * r).toFixed(1)}Z`;
    }
    return `<svg class="mh-hero-rays" viewBox="0 0 132 132" width="132" height="132" aria-hidden="true"${T() === 'C' ? ' shape-rendering="crispEdges"' : ''}><path d="${d}" fill="#f9dc8c" opacity="${T() === 'B' ? .75 : .9}"/></svg>`;
  }
  function popupHTML(p) {
    if (p.kind === 'confirm') {
      const it = p.item;
      return `<div class="mh-modal mh-s" role="alertdialog" aria-modal="true" style="padding-top:20px">
        <div class="mh-hero" style="width:96px;height:96px;margin-top:0"><span class="mh-hero-chip${T() === 'C' ? ' mh-s' : ''}" style="background-color:${catOf(it.cat).tint}">${I(it.ic, 56, 48)}</span></div>
        <div class="mh-modal-t">${it.name}${josa(it.name, '을', '를')} 살까요?</div>
        <div class="mh-rewards"><span class="mh-reward">${I('coin', 22, 32)}<b>${fmt(it.price)}</b></span></div>
        <div class="mh-foot"><button class="mh-btn mh-s is-quiet" data-act="popup-no">아니요</button><button class="mh-btn mh-s" data-act="popup-yes">살래요</button></div></div>`;
    }
    const d = st.dog, from = p.from || STAGE.puppy, to = p.to || STAGE.junior;
    return `<div class="mh-modal mh-s" role="alertdialog" aria-modal="true">
      <div class="mh-ribbon${T() === 'C' ? ' mh-s' : ''}">${p.ribbon || '축하해요!'}</div>
      <div class="mh-hero">${raysSVG()}<span class="mh-hero-chip${T() === 'C' ? ' mh-s' : ''}">${I('dogface', 64, 48)}</span>
        <span class="mh-spark" style="left:6px;top:14px">${I('sparkle', 22, 16)}</span><span class="mh-spark" style="right:4px;top:30px">${I('star', 20, 16)}</span><span class="mh-spark" style="right:20px;bottom:4px">${I('sparkle', 16, 16)}</span></div>
      <div class="mh-modal-t">${p.title || `${esc(d.name)}${josa(d.name, '이', '가')} 쑥쑥 자랐어요`}</div>
      <div class="mh-stage"><span>${from}</span>${glyph('back', 14, 16, '#7a5846').replace('<svg', '<svg style="transform:scaleX(-1)"').replace('<i ', '<i style="transform:scaleX(-1);width:16px;height:16px" ')}<span>${to}</span></div>
      <div class="mh-rewards" aria-label="선물">${(p.rewards || [['coin', 100], ['heart', 5]]).map(([k, v]) => `<span class="mh-reward">${I(k, 22, 32)}<b>+${fmt(v)}</b></span>`).join('')}</div>
      <div class="mh-foot"><button class="mh-btn mh-s is-wide" data-act="popup-ok">${p.cta || '야호, 신난다!'}</button></div></div>`;
  }
  function openPopup(kind = 'grow', data = {}) {
    st.popup = { kind, ...data };
    const w = el.querySelector('.mh-modal-wrap');
    w.innerHTML = popupHTML(st.popup); w.hidden = false;
    el.querySelector('.mh-scrim').setAttribute('data-on', '');
    el.querySelector('.mh-scrim').style.zIndex = 45;
    el.querySelector('.mh-bubble').style.visibility = 'hidden';
    if (T() === 'C') hydratePixelIcons(w);
  }
  function closePopup() {
    st.popup = null;
    const w = el.querySelector('.mh-modal-wrap'); w.hidden = true; w.innerHTML = '';
    const sc = el.querySelector('.mh-scrim'); sc.style.zIndex = '';
    if (!st.sheet) { sc.removeAttribute('data-on'); el.querySelector('.mh-bubble').style.visibility = ''; }
  }

  /* ----- toast / bubble ----- */
  function toast(text, ms = 2200) {
    el.querySelector('.mh-toast')?.remove();
    const t = document.createElement('div');
    t.className = 'mh-toast'; t.setAttribute('role', 'status');
    t.innerHTML = `<span class="mh-toast-i">${glyph('check', 15, 16, '#3f2a1e')}</span><span>${esc(text)}</span>`;
    el.appendChild(t);
    if (T() === 'C') hydratePixelIcons(t);
    clearTimeout(toastTimer);
    if (ms > 0) toastTimer = setTimeout(() => t.remove(), ms);
  }
  function say(text, pos = {}) { st.bubble = text ? { text, ...pos } : null; update(); }

  /* ----- events ----- */
  function buy(it) {
    st.coins -= it.price; st.owned[it.id] = (st.owned[it.id] || 0) + 1;
    update(); if (st.sheet === 'shop') renderSheet(true);
    toast(`${it.name}${josa(it.name, '을', '를')} 샀어요!`);
    emit('buy', { id: it.id, price: it.price });
  }
  function onClick(e) {
    const t = e.target.closest('[data-act],[data-tab],[data-item],[data-breed]');
    if (!t || !el.contains(t)) return;
    if (t.dataset.tab) {
      if (st.sheet === 'shop') st.shopTab = t.dataset.tab; else st.bagTab = t.dataset.tab;
      return renderSheet();
    }
    if (t.dataset.breed) { st.breedSel = t.dataset.breed; el.querySelectorAll('.mh-breed').forEach((b) => { const on = b === t; b.setAttribute('aria-pressed', on); b.setAttribute('aria-selected', on); }); return; }
    if (t.dataset.item) {
      const it = itemOf(t.dataset.item);
      if (st.sheet === 'shop') {
        const s = t.dataset.state;
        if (s === 'buy') return openPopup('confirm', { item: it });
        if (s === 'poor') return toast('코인이 조금 모자라요', 1800);
        if (s === 'locked') return toast(`Lv.${it.lv}가 되면 살 수 있어요`, 1800);
        return;
      }
      st.bagSel = it.id; return renderSheet(true);
    }
    const a = t.dataset.act;
    switch (a) {
      case 'gauges': st.gaugesOpen = !st.gaugesOpen; update(); return emit('gauges', { open: st.gaugesOpen });
      case 'scrim': if (st.popup) { if (st.popup.kind === 'confirm') closePopup(); } else closeSheet(); return;
      case 'close': return closeSheet();
      case 'more': return openSheet('more');
      case 'decorate': openSheet('decorate'); return emit('decorate');
      case 'shop': case 'wallet': openSheet('shop'); return emit(a);
      case 'bag': openSheet('bag'); return emit(a);
      case 'profile': openSheet('breed'); return emit(a);
      case 'goshop': return openSheet('shop');
      case 'popup-ok': case 'popup-no': closePopup(); return emit(a);
      case 'popup-yes': { const it = st.popup.item; closePopup(); return buy(it); }
      case 'pickbreed': { const b = BREEDS.find((x) => x.id === (st.breedSel || st.dog.breed)); st.dog.breed = b.id; closeSheet(); toast(`${b.name}${josa(b.name, '와', '과', true)} 함께해요!`); return emit('breed', { id: b.id }); }
      case 'use': {
        const it = itemOf(st.bagSel); if (!it) return;
        if (it.cat === 'furniture') st.placed[it.id] = true;
        closeSheet(); toast(it.cat === 'furniture' ? `${it.name}${josa(it.name, '을', '를')} 방에 놓았어요` : `${it.name}${josa(it.name, '을', '를')} 꺼냈어요`);
        return emit('use', { id: it.id, cat: it.cat });
      }
      default:
        if (st.sheet === 'more') closeSheet();
        return emit(a);
    }
  }
  function onKey(e) { if (e.key === 'Escape') { if (st.popup) closePopup(); else if (st.sheet) closeSheet(); } }
  el.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);

  applyTheme();
  renderMain();
  if (T() === 'C' && opts.pixelKit !== false) {
    loadPixelKit(opts.pixelKitBase).then((ok) => { if (ok && el.isConnected) { el.querySelectorAll('i.mh-px').forEach((n) => n.removeAttribute('data-ok')); hydratePixelIcons(el); } });
  }

  return {
    el,
    /** set({ theme, dog, coins, hearts, gauges, gaugesOpen, bubble:{text,x,y}|null, owned, placed }) */
    set(partial = {}) {
      const themeChanged = partial.theme && partial.theme !== st.theme;
      for (const [k, v] of Object.entries(partial)) {
        if (v && typeof v === 'object' && !Array.isArray(v) && st[k] && typeof st[k] === 'object') st[k] = { ...st[k], ...v };
        else st[k] = v;
      }
      if (themeChanged) {
        const sheet = st.sheet, popup = st.popup;
        applyTheme(); renderMain();
        if (sheet) openSheet(sheet);
        if (popup) openPopup(popup.kind, popup);
      } else { update(); if (st.sheet) renderSheet(true); }
    },
    openSheet, closeSheet, openPopup, closePopup, toast, say,
    get state() { return st; },
    destroy() { clearTimeout(toastTimer); document.removeEventListener('keydown', onKey); el.remove(); },
  };
}

// Korean particle helper: josa('뭉치','이','가') → '가'; withRieul=true treats ㄹ-final like a vowel (와/과 is passed as (vowelForm, consonantForm, true)).
function josa(word, a, b, swap) {
  const c = String(word).charCodeAt(String(word).length - 1);
  if (c < 0xac00 || c > 0xd7a3) return swap ? a : b;
  const hasBatchim = (c - 0xac00) % 28 !== 0;
  return swap ? (hasBatchim ? b : a) : (hasBatchim ? a : b);
}
