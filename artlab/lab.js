// Art Lab 뷰어 로직. 해시(#game 등)로 작업대를 고르고, 필요한 작업대만 그때 준비한다.
import { mountStage, loadRig, loadPixelDog, graphFor, BREEDS, STYLE_NAMES } from './game.js';
import { Animator } from './lib/rig.js';
import { STYLES } from './lib/styles.js';
import { DATA } from './labdata.js';

const $ = (id) => document.getElementById(id);
const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const k in attrs) { if (k === 'class') e.className = attrs[k]; else if (k === 'html') e.innerHTML = attrs[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } e.append(...kids.filter((k) => k != null)); return e; };
const VIEWS = ['game', 'compare', 'characters', 'animation', 'environment', 'ui', 'benchmark', 'notes'];
const breedsAvail = DATA.breeds, pixelAvail = DATA.pixelBreeds;

/** 여러 개 중 하나를 고르는 버튼 묶음 */
function seg(host, items, value, onPick) {
  host.textContent = '';
  const btns = Object.entries(items).map(([k, label]) => { const b = h('button', { 'aria-pressed': String(k === value), onclick: () => { btns.forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); onPick(k); } }, label); host.append(b); return b; });
}
const toggle = (btn, onChange) => btn.addEventListener('click', () => { const v = btn.getAttribute('aria-pressed') !== 'true'; btn.setAttribute('aria-pressed', String(v)); onChange(v); });
const breedItems = (list) => Object.fromEntries(list.map((b) => [b, BREEDS[b]]));

/** 390×844 무대를 화면에 맞게 줄인다. 픽셀 스타일은 0.5 단위(논리 픽셀의 정수 배)로만. */
function fit(phone, scaler, style, maxH) {
  const avail = Math.min(maxH ?? window.innerHeight - 150, 844), availW = Math.min(phone.parentElement.clientWidth || 390, 390);
  let s = Math.min(1, avail / 844, availW / 390);
  if (style === 'C') s = s >= 1 ? 1 : 0.5; else s = Math.max(0.45, s);
  scaler.style.transform = `scale(${s})`; scaler.style.width = '390px'; scaler.style.height = '844px';
  phone.style.width = 390 * s + 'px'; phone.style.height = 844 * s + 'px';
  return s;
}

// ── 게임 미리보기 ──────────────────────────────────────────────────────────────────────────
const G = { style: 'A', breed: breedsAvail[0], night: false, growth: '', hud: true, api: null };
async function gameMount() {
  G.api?.destroy(); const breed = G.style === 'C' && !pixelAvail.includes(G.breed) ? pixelAvail[0] : G.breed;
  fit($('game-phone'), $('game-stage'), G.style);
  G.api = await mountStage($('game-stage'), { style: G.style, breed, night: G.night, stage: G.growth || undefined, hud: G.hud });
  const st = $('game-status'); const show = () => { st.textContent = `스타일 ${G.style} · ${BREEDS[breed]}${G.style === 'C' && breed !== G.breed ? ' (이 견종은 픽셀 버전이 아직 없어 대체)' : ''} · 행동: ${G.api.dog.activity} · 애니메이션 상태: ${G.api.dog.view?.state ?? '-'}`; };
  G.timer && clearInterval(G.timer); G.timer = setInterval(show, 200); show();
}
function gameInit() {
  seg($('game-style'), STYLE_NAMES, G.style, (k) => { G.style = k; gameMount(); });
  seg($('game-breed'), breedItems(breedsAvail), G.breed, (k) => { G.breed = k; gameMount(); });
  toggle($('game-night'), (v) => { G.night = v; gameMount(); }); toggle($('game-hud'), (v) => { G.hud = v; gameMount(); });
  $('game-growth').addEventListener('change', (e) => { G.growth = e.target.value; gameMount(); });
  const fontStyle = document.head.appendChild(document.createElement('style'));
  $('game-font').addEventListener('change', (e) => { const v = e.target.value; fontStyle.textContent = v === 'Jua' ? '' : `.mh:not([data-theme="C"]){--font:'${v}','Jua',sans-serif !important;${v === 'Dongle' ? 'font-size:118%' : ''}}`; });
  document.querySelectorAll('#v-game [data-act]').forEach((b) => b.addEventListener('click', () => G.api?.act(b.dataset.act)));
  return gameMount();
}

// ── 스타일 비교 ──────────────────────────────────────────────────────────────────────────
const C = { breed: pixelAvail[0] || breedsAvail[0], night: false, hud: true, apis: [] };
async function cmpMount() {
  C.apis.forEach((a) => a.destroy()); C.apis = []; const host = $('cmp-trio'); host.textContent = '';
  for (const style of ['A', 'B', 'C']) {
    const scaler = h('div', { class: 'scaler' }), phone = h('div', { class: 'phone' }, scaler);
    host.append(h('figure', {}, phone, h('figcaption', {}, STYLE_NAMES[style])));
    fit(phone, scaler, style, Math.min(window.innerHeight - 190, 844));
    C.apis.push(await mountStage(scaler, { style, breed: style === 'C' && !pixelAvail.includes(C.breed) ? pixelAvail[0] : C.breed, night: C.night, hud: C.hud }));
  }
}
function cmpInit() { seg($('cmp-breed'), breedItems(breedsAvail), C.breed, (k) => { C.breed = k; cmpMount(); }); toggle($('cmp-night'), (v) => { C.night = v; cmpMount(); }); toggle($('cmp-hud'), (v) => { C.hud = v; cmpMount(); }); return cmpMount(); }

// ── 캐릭터 갤러리 ─────────────────────────────────────────────────────────────────────────
const CH = { style: 'A', growth: '', eyes: 'open', mouth: 'closed', sil: false, rigs: {} };
function drawRig(rig, canvas, { style, growth, flags = {}, sil, scale = 0.5, pose }) {
  const [w, hh] = rig.def.size, dpr = Math.min(3, devicePixelRatio || 1); canvas.width = w * scale * dpr; canvas.height = hh * scale * dpr; canvas.style.width = w * scale + 'px'; canvas.style.height = hh * scale + 'px';
  const c = canvas.getContext('2d'); c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); const p = pose || rig.rest(growth || undefined); Object.assign(p.flags, flags);
  if (sil) { rig.draw(c, p, { style: { lw: 0, outline: false }, styleTag: 'A' }); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#2c2126'; c.fillRect(0, 0, w, hh); c.globalCompositeOperation = 'source-over'; }
  else rig.draw(c, p, { style: STYLES[style], styleTag: style });
}
async function chDraw() {
  const grid = $('ch-grid'), stages = $('ch-stages'), real = $('ch-real'); grid.textContent = stages.textContent = real.textContent = '';
  for (const b of breedsAvail) {
    const rig = (CH.rigs[b] ||= await loadRig(b)), cv = h('canvas', { class: 'swatch' });
    drawRig(rig, cv, { style: CH.style, growth: CH.growth, flags: { eyes: CH.eyes, mouth: CH.mouth }, sil: CH.sil, scale: 0.36 });
    grid.append(h('div', { class: 'cell' }, cv, h('div', { class: 't' }, CH.sil ? '?' : BREEDS[b]), h('div', { class: 's' }, CH.sil ? '실루엣만 보고 맞혀 보세요' : `리그 파츠 ${rig.def.parts.length} · 클립 ${Object.keys(rig.def.anims).length}`)));
    const rc = h('canvas'); drawRig(rig, rc, { style: CH.style, growth: CH.growth, flags: { eyes: CH.eyes, mouth: CH.mouth }, sil: CH.sil, scale: 0.4 }); real.append(rc);
  }
  for (const b of breedsAvail) for (const [g, name] of [['puppy', '유아기'], ['junior', '성장기'], ['', '성견']]) {
    const rig = CH.rigs[b]; if (g && !(rig.def.stages && rig.def.stages[g])) continue; const cv = h('canvas', { class: 'swatch' });
    drawRig(rig, cv, { style: CH.style, growth: g, sil: CH.sil, scale: 0.3 }); stages.append(h('div', { class: 'cell' }, cv, h('div', { class: 't' }, `${BREEDS[b]} · ${name}`)));
  }
  if (CH.style === 'C') { grid.prepend(h('p', { class: 'lead', style: 'grid-column:1/-1;margin:0' }, '픽셀(C) 캐릭터는 애니메이션 작업대의 픽셀 시트와 아래 제작 과정 이미지에서 확인하세요. 위 그림은 픽셀의 바탕이 되는 리그입니다.')); }
}
function chInit() {
  seg($('ch-style'), { A: 'A 간결', B: 'B 프리미엄' }, CH.style, (k) => { CH.style = k; chDraw(); });
  for (const [id, key] of [['ch-growth', 'growth'], ['ch-eyes', 'eyes'], ['ch-mouth', 'mouth']]) $(id).addEventListener('change', (e) => { CH[key] = e.target.value; chDraw(); });
  toggle($('ch-sil'), (v) => { CH.sil = v; chDraw(); }); shots($('ch-shots'), DATA.shots.characters); return chDraw();
}

// ── 애니메이션 뷰어 ───────────────────────────────────────────────────────────────────────
const AN = { breed: breedsAvail[0], style: 'A', clip: 'walk', u: 0, play: true, speed: 1, ground: true, bones: false, move: false, mode: 'clip', rig: null, fsm: null, x: 0 };
async function anLoad() {
  AN.rig = await loadRig(AN.breed); const names = Object.keys(AN.rig.def.anims); if (!names.includes(AN.clip)) AN.clip = names.includes('walk') ? 'walk' : names[0];
  seg($('an-clips'), Object.fromEntries(names.map((n) => [n, n])), AN.clip, (k) => { AN.clip = k; AN.u = 0; AN.mode = 'clip'; AN.x = 0; anStrip(); });
  AN.fsm = new Animator(AN.rig, graphFor(AN.rig)); const sts = ['idle', 'walk', 'run', 'sit_idle', 'sleep_idle', 'happy', 'eat', 'head_tilt', 'sniff'].filter((s) => AN.fsm.g.states[s]);
  const host = $('an-states'); host.textContent = ''; for (const s of sts) host.append(h('button', { onclick: () => { AN.mode = 'fsm'; AN.fsm.go(s); } }, '→ ' + s));
  anStrip(); anPixel();
}
function anStrip() {
  const A = AN.rig.def.anims[AN.clip], n = Math.max(2, Math.min(16, Math.round(A.dur * 12))), cv = $('an-strip'), cell = 96, dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = n * cell * dpr; cv.height = cell * dpr; cv.style.aspectRatio = `${n}/1`; const c = cv.getContext('2d'), k = (cell / AN.rig.def.size[0]) * dpr;
  for (let i = 0; i < n; i++) { c.setTransform(k, 0, 0, k, i * cell * dpr, 0); AN.rig.draw(c, AN.rig.pose([{ anim: AN.clip, u: A.loop ? i / n : i / (n - 1) }]), { style: STYLES[AN.style], styleTag: AN.style }); }
}
async function anPixel() {
  const host = $('an-pixel'); host.textContent = ''; if (!pixelAvail.includes(AN.breed)) { host.append(h('span', { class: 'lead' }, '이 견종은 픽셀 시트가 아직 없습니다.')); return; }
  const { meta, img } = await loadPixelDog(AN.breed), [cw, ch] = meta.cell; AN.px = [];
  for (const [name, a] of Object.entries(meta.anims)) { const cv = h('canvas', { width: cw, height: ch, class: 'swatch', style: `width:${cw * 2}px;height:${ch * 2}px;image-rendering:pixelated;border-radius:8px` }); host.append(h('div', { class: 'cell' }, cv, h('div', { class: 's' }, `${name} · ${a.frames}f · ${a.fps || 8}fps`))); AN.px.push({ a, cv, img, cw, ch }); }
}
function anFrame(dt) {
  const rig = AN.rig; if (!rig) return; const cv = $('an-canvas'), c = cv.getContext('2d'), [w, hh] = rig.def.size, k = cv.width / w; let pose, label;
  if (AN.mode === 'fsm') { AN.fsm.update(AN.play ? dt * AN.speed : 0); pose = AN.fsm.pose(); label = `상태 머신: ${AN.fsm.state}${AN.fsm.queue.length ? ' → ' + AN.fsm.queue.join(' → ') : ''} · t=${AN.fsm.t.toFixed(2)}s`; }
  else { const A = rig.def.anims[AN.clip]; if (AN.play) { AN.u += (dt * AN.speed) / A.dur; if (A.loop) AN.u %= 1; else if (AN.u > 1.25) AN.u = 0; $('an-scrub').value = Math.min(1, AN.u); if (AN.move && A.stride) AN.x += (dt * AN.speed * A.stride) / A.dur; }
    const u = Math.min(1, AN.u); pose = rig.pose([{ anim: AN.clip, u }]); const n = Math.max(1, Math.round(A.dur * 12)); label = `${AN.clip} · ${A.dur}s${A.loop ? ' 반복' : ' 1회'} · 12fps 기준 ${Math.min(n, Math.floor(u * n) + 1)}/${n} 프레임${A.stride ? ` · 보폭 ${A.stride}px/주기` : ''}`; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  const ox = AN.move && AN.mode === 'clip' ? ((AN.x % (w * 1.5)) - w * 0.5) * k : 0;
  if (AN.ground) { c.strokeStyle = '#c9a98a'; c.lineWidth = 2; c.setLineDash([8, 8]); c.beginPath(); c.moveTo(0, rig.def.ground * k); c.lineTo(cv.width, rig.def.ground * k); c.stroke(); c.setLineDash([]); if (AN.move) for (let gx = 0; gx < w * 2; gx += 50) { c.fillStyle = '#c9a98a'; c.fillRect(gx * k, rig.def.ground * k, 3, 12); } }
  c.setTransform(k, 0, 0, k, ox, 0); rig.draw(c, pose, { style: STYLES[AN.style], styleTag: AN.style });
  if (AN.bones) { const M = rig.matrices(pose); c.setTransform(k, 0, 0, k, ox, 0); for (const id of rig.order) { const b = rig.def.bones[id], m = M[id], x = m[0] * b.p[0] + m[2] * b.p[1] + m[4], y = m[1] * b.p[0] + m[3] * b.p[1] + m[5]; if (b.parent) { const pb = rig.def.bones[b.parent], pm = M[b.parent], px = pm[0] * pb.p[0] + pm[2] * pb.p[1] + pm[4], py = pm[1] * pb.p[0] + pm[3] * pb.p[1] + pm[5]; c.strokeStyle = '#1976d2aa'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke(); } c.fillStyle = id === 'root' ? '#d32f2f' : '#1976d2'; c.beginPath(); c.arc(x, y, id === 'root' ? 6 : 4, 0, 7); c.fill(); } }
  $('an-status').textContent = label;
  AN.pt = (AN.pt || 0) + dt; for (const p of AN.px || []) { const f = Math.floor(AN.pt * (p.a.fps || 8)) % p.a.frames, x = p.cv.getContext('2d'); x.clearRect(0, 0, p.cw, p.ch); x.drawImage(p.img, ((p.a.start || 0) + f) * p.cw, p.a.row * p.ch, p.cw, p.ch, 0, 0, p.cw, p.ch); }
}
function anInit() {
  seg($('an-breed'), breedItems(breedsAvail), AN.breed, (k) => { AN.breed = k; anLoad(); }); seg($('an-style'), { A: 'A', B: 'B' }, AN.style, (k) => { AN.style = k; anStrip(); });
  toggle($('an-play'), (v) => (AN.play = v)); toggle($('an-ground'), (v) => (AN.ground = v)); toggle($('an-bones'), (v) => (AN.bones = v)); toggle($('an-move'), (v) => { AN.move = v; AN.x = 0; });
  $('an-speed').addEventListener('input', (e) => (AN.speed = +e.target.value)); $('an-scrub').addEventListener('input', (e) => { AN.mode = 'clip'; AN.u = +e.target.value; AN.play = false; $('an-play').setAttribute('aria-pressed', 'false'); });
  const stepF = (d) => { AN.mode = 'clip'; AN.play = false; $('an-play').setAttribute('aria-pressed', 'false'); const A = AN.rig.def.anims[AN.clip], n = Math.max(1, Math.round(A.dur * 12)); AN.u = (((Math.round(AN.u * n) + d) % n) + n) % n / n; $('an-scrub').value = AN.u; };
  $('an-prev').addEventListener('click', () => stepF(-1)); $('an-next').addEventListener('click', () => stepF(1));
  let last = performance.now(); const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (current === 'animation') anFrame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  return anLoad();
}

// ── 환경 뷰어 ────────────────────────────────────────────────────────────────────────────
const EV = { style: 'A', night: false, dog: true, api: null, off: new Set() };
const LAYER_KO = { outside: '창밖', wall: '벽', window: '창문', floor: '바닥', shadow: '그림자', furniture: '가구', decor: '장식', interactive: '상호작용', fg: '전경', light: '조명' };
async function envMount() {
  EV.api?.destroy(); fit($('env-phone'), $('env-stage'), EV.style);
  EV.api = await mountStage($('env-stage'), { style: EV.style, breed: EV.style === 'C' ? pixelAvail[0] : breedsAvail[0], night: EV.night, hud: false, auto: EV.dog });
  if (!EV.dog && EV.api.dog.view) EV.api.dog.view.canvas.hidden = true;
  const layers = [...new Set(EV.api.room.nodes.map((n) => n.d.layer))], host = $('env-layers'); host.textContent = '';
  for (const L of layers) { const on = !EV.off.has(L); EV.api.setLayer(L, on); const b = h('button', { 'aria-pressed': String(on) }, LAYER_KO[L] || L); toggle(b, (v) => { v ? EV.off.delete(L) : EV.off.add(L); EV.api.setLayer(L, v); }); host.append(b); }
  const t = $('env-table'); t.textContent = ''; t.append(h('tr', {}, ...['에셋', '층', '크기', '기준점', '바닥 영역', '상호작용', '배치'].map((x) => h('th', {}, x))));
  for (const { d } of EV.api.room.nodes) { const m = d.meta || {}; t.append(h('tr', {}, h('td', {}, m.name || d.id), h('td', {}, LAYER_KO[d.layer] || d.layer), h('td', {}, `${d.w}×${d.h}`), h('td', {}, m.pivot ? m.pivot.join(', ') : '–'), h('td', {}, m.footprint ? `${m.footprint.w}×${m.footprint.h}` : '–'), h('td', {}, m.interact ? m.interact.action || '있음' : '–'), h('td', {}, m.placeable || '–'))); }
}
function envInit() { seg($('env-style'), STYLE_NAMES, EV.style, (k) => { EV.style = k; EV.off.clear(); envMount(); }); toggle($('env-night'), (v) => { EV.night = v; envMount(); }); toggle($('env-dog'), (v) => { EV.dog = v; envMount(); }); shots($('env-shots'), DATA.shots.environment); return envMount(); }

// ── 이미지 묶음 · 벤치마크 · 노트 ──────────────────────────────────────────────────────────
function shots(host, list) { host.textContent = ''; for (const s of list || []) host.append(h('figure', {}, h('img', { src: './preview/' + s.file, alt: s.title, loading: 'lazy', class: s.px ? 'px' : '' }), h('figcaption', { html: `<b>${s.title}</b>${s.note ? '<br>' + s.note : ''}` }))); }
function table(rows, head) { const t = h('table'); t.append(h('tr', {}, ...head.map((x) => h('th', {}, x)))); for (const r of rows) t.append(h('tr', {}, ...r.map((x) => h('td', { html: x })))); return h('div', { class: 'tablewrap' }, t); }
function bmInit() { const b = $('bm-body'); for (const sec of DATA.benchmark) { b.append(h('h3', {}, sec.title)); if (sec.text) b.append(h('p', { class: 'lead', html: sec.text })); if (sec.table) b.append(table(sec.table.rows, sec.table.head)); if (sec.shots) { const d = h('div', { class: 'shots' }); shots(d, sec.shots); b.append(d); } } }
function notesInit() { const b = $('notes-body'); for (const sec of DATA.notes) { b.append(h('h3', {}, sec.title)); if (sec.text) b.append(h(sec.warn ? 'div' : 'p', { class: sec.warn ? 'note' : 'lead', html: sec.text })); if (sec.list) b.append(h('ul', { class: 'tight' }, ...sec.list.map((x) => h('li', { html: x })))); if (sec.table) b.append(table(sec.table.rows, sec.table.head)); } }

// ── 라우팅 ───────────────────────────────────────────────────────────────────────────────
const INIT = { game: gameInit, compare: cmpInit, characters: chInit, animation: anInit, environment: envInit, ui: () => shots($('ui-shots'), DATA.shots.ui), benchmark: bmInit, notes: notesInit };
const ready = new Set(); let current = null;
function route() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'game'; current = v;
  for (const n of VIEWS) $('v-' + n).hidden = n !== v;
  document.querySelectorAll('#nav a').forEach((a) => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (!ready.has(v)) { ready.add(v); Promise.resolve(INIT[v]()).catch((e) => { console.error(e); $('v-' + v).append(h('div', { class: 'note' }, '이 작업대를 여는 중 오류: ' + e.message)); }); }
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route); route();
