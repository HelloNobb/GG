// 동네: 아이소메트릭 격자 맵, 카메라(드래그·확대), 꽃 심기, 산책 표시, 미니맵.

const TW = 32, THH = 16;   // 타일 폭, 높이(px, 확대 1 기준)
// 칸 종류: 0 빈 땅(심기 가능) 1 산책로 2 공원 3 건물
const MAP = { n: 28, type: null, bid: null, buildings: [], places: {}, route: [], homeDoor: [14, 22] };

// 맵 배치를 만든다 (스케치 기준: 바깥 고리 + 안쪽 고리 + 연결길 3개)
function buildMap() {
  const N = MAP.n;
  MAP.type = new Uint8Array(N * N);
  MAP.bid = new Int8Array(N * N).fill(-1);
  const set = (x, y, t) => { MAP.type[y * N + x] = t; };
  for (let i = 2; i <= 25; i++) { set(i, 2, 1); set(i, 25, 1); set(2, i, 1); set(25, i, 1); }
  for (let i = 9; i <= 18; i++) { set(i, 9, 1); set(i, 18, 1); set(9, i, 1); set(18, i, 1); }
  for (let i = 3; i <= 8; i++) { set(13, i, 1); set(i, 13, 1); }
  for (let i = 19; i <= 24; i++) set(14, i, 1);
  for (let y = 12; y <= 15; y++) for (let x = 12; x <= 15; x++) set(x, y, 2);
  MAP.buildings = [
    { name: '슈의 집', kind: 'house', x: 4, y: 4, w: 2, h: 2, color: '#8a6f7d' },
    { name: '노바의 집', kind: 'house', x: 9, y: 4, w: 2, h: 2, color: '#6f7d8a' },
    { name: '디의 집', kind: 'house', x: 20, y: 4, w: 2, h: 2, color: '#7d8a6f' },
    { name: '데이지의 집', kind: 'house', x: 4, y: 17, w: 2, h: 2, color: '#8a7d6f' },
    { name: '핀의 집', kind: 'house', x: 20, y: 20, w: 2, h: 2, color: '#6f6f8a' },
    { name: '글루미 집', kind: 'home', x: 15, y: 21, w: 2, h: 2, color: '#5a63b8' },
    { name: '카페', kind: 'cafe', x: 16, y: 10, w: 2, h: 2, color: '#a0664a' },
    { name: '도서관', kind: 'library', x: 10, y: 10, w: 2, h: 2, color: '#4a7a6a' },
  ];
  MAP.buildings.forEach((b, id) => {
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { set(x, y, 3); MAP.bid[y * N + x] = id; }
  });
  MAP.places = { bench: { center: [13.5, 13.5] }, cafe: { center: [16.5, 10.5] }, library: { center: [10.5, 10.5] } };
  // 산책 경로: 집 → 안쪽 고리 → 바깥 고리 → 집. anchor는 그 지점에서 장소에 들를 수 있다는 표시
  const P = (x, y, anchor) => ({ pt: [x, y], anchor });
  MAP.route = [P(14, 22), P(14, 18, 'bench'), P(18, 18), P(18, 10, 'cafe'), P(18, 9), P(9, 9), P(9, 10, 'library'), P(9, 18), P(14, 18),
    P(14, 25), P(25, 25), P(25, 2), P(2, 2), P(2, 25), P(14, 25), P(14, 22)];
}

// 셀 → 장소 이름 (지시용)
function placeAt(x, y) {
  const t = MAP.type[y * MAP.n + x];
  if (t === 2) return 'bench';
  if (t === 3) return { home: 'home', cafe: 'cafe', library: 'library' }[MAP.buildings[MAP.bid[y * MAP.n + x]].kind] || null;
  return null;
}

const cam = { x: 0, y: (28 * THH) / 2, z: .45 };
let cvs, ctx, mini, mctx, W = 0, Hh = 0;
const plant = { type: null };

function townInit() {
  buildMap();
  if (!S.town.purity) S.town.purity = new Array(MAP.n * MAP.n).fill(0);
  cvs = $('#townCanvas'); ctx = cvs.getContext('2d');
  mini = $('#miniMap'); mctx = mini.getContext('2d');
  bindTownInput();
  $('#storageBtn').onclick = openStorage;
  window.addEventListener('resize', townResize);
  requestAnimationFrame(drawTown);
}

function townResize() {
  const r = cvs.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  W = r.width; Hh = r.height;
  cvs.width = W * dpr; cvs.height = Hh * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// 격자 → 화면 좌표
function toScreen(gx, gy) {
  const sx = (gx - gy) * TW / 2, sy = (gx + gy) * THH / 2;
  return [(sx - cam.x) * cam.z + W / 2, (sy - cam.y) * cam.z + Hh / 2];
}
// 화면 → 격자 좌표
function toGrid(px, py) {
  const sx = (px - W / 2) / cam.z + cam.x, sy = (py - Hh / 2) / cam.z + cam.y;
  return [(sx / (TW / 2) + sy / (THH / 2)) / 2, (sy / (THH / 2) - sx / (TW / 2)) / 2];
}

function townFocusGloomy() {
  const [gx, gy] = MAP.homeDoor;
  cam.x = (gx - gy) * TW / 2; cam.y = (gx + gy) * THH / 2; cam.z = 1.4;
}

// ───────── 그리기 ─────────

function lerpColor(a, b, t) {
  const pa = a.match(/\w\w/g).map(h => parseInt(h, 16)), pb = b.match(/\w\w/g).map(h => parseInt(h, 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

function diamond(gx, gy, w = 1, h = 1) {
  const p = [toScreen(gx, gy), toScreen(gx + w, gy), toScreen(gx + w, gy + h), toScreen(gx, gy + h)];
  ctx.beginPath(); ctx.moveTo(...p[0]); p.slice(1).forEach(q => ctx.lineTo(...q)); ctx.closePath();
}

function drawTown() {
  requestAnimationFrame(drawTown);
  if (UI.tab !== 'town' || !W) return;
  const N = MAP.n, pur = S.town.purity;
  ctx.clearRect(0, 0, W, Hh);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, t = MAP.type[i];
    if (t === 3) continue;
    const p = pur[i] / 100;
    ctx.fillStyle = UI.heat ? `hsl(${p * 120},60%,${35 + p * 20}%)`
      : t === 1 ? lerpColor('7d7686', '8f8f8f', p) : t === 2 ? lerpColor('9fb0a6', 'a8a8a8', p) : lerpColor('c9d4e6', 'a3a3a3', p);
    diamond(x, y); ctx.fill();
    if (cam.z > .8) { ctx.strokeStyle = '#0001'; ctx.stroke(); }
  }
  // 깊이 순서로 물체를 그린다
  const objs = [];
  MAP.buildings.forEach(b => objs.push({ d: b.x + b.w + b.y + b.h - 1, draw: () => drawBuilding(b) }));
  S.town.flowers.forEach(f => objs.push({ d: f.x + f.y + 1, draw: () => drawFlower(f) }));
  objs.push({ d: 13 + 14 + 1.2, draw: drawBench });
  const gp = townGloomyPos();
  if (gp && !gp.inside) objs.push({ d: gp.x + gp.y + 1.1, draw: () => drawTinyGloomy(gp.x, gp.y) });
  objs.sort((a, b) => a.d - b.d).forEach(o => o.draw());
  if (gp && S.g.walk.bubble && Date.now() < S.g.walk.bubble.until) {
    const [sx, sy] = toScreen(gp.x, gp.y);
    ctx.font = '12px sans-serif'; const tw = ctx.measureText(S.g.walk.bubble.text).width;
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(sx - tw / 2 - 6, sy - 40 * cam.z - 24, tw + 12, 20);
    ctx.fillStyle = '#262338'; ctx.textAlign = 'center'; ctx.fillText(S.g.walk.bubble.text, sx, sy - 40 * cam.z - 10);
  }
  drawMini(gp);
}

// 산책 중이면 글루미 위치 (inside = 건물 안에 있음)
function townGloomyPos() {
  if (!S.g || !S.g.walk) return null;
  const [x, y] = walkPos(), place = walkStaying();
  return { x: x + .5, y: y + .5, inside: place === 'cafe' || place === 'library' };
}

function drawTinyGloomy(gx, gy, scale = 1) {
  const [sx, sy] = toScreen(gx, gy), z = cam.z * scale;
  ctx.fillStyle = SWEATER; ctx.fillRect(sx - 4 * z, sy - 16 * z, 8 * z, 14 * z);
  ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(sx, sy - 21 * z, 7 * z, 0, 7); ctx.fill();
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(sx, sy - 19 * z, 5 * z, 0, 7); ctx.fill();
}

function drawBench() {
  const [sx, sy] = toScreen(14, 14), z = cam.z;
  ctx.fillStyle = '#6b5d52'; ctx.fillRect(sx - 12 * z, sy - 8 * z, 24 * z, 4 * z);
  ctx.fillRect(sx - 12 * z, sy - 14 * z, 24 * z, 3 * z);
  ctx.fillStyle = '#eef'; ctx.fillRect(sx - 12 * z, sy - 9 * z, 24 * z, 1.5 * z);
  if (walkStaying() === 'bench') drawTinyGloomy(14, 14);
}

// 건물: 확대할수록 벽·지붕이 투명해져 안이 보인다
function drawBuilding(b) {
  const z = cam.z, hgt = 34 * z;
  const alpha = clamp((2.6 - z) / .8, .12, 1);
  // 실내 바닥과 가구
  ctx.fillStyle = '#4a3d3a'; diamond(b.x, b.y, b.w, b.h); ctx.fill();
  const [cx, cy] = toScreen(b.x + b.w / 2, b.y + b.h / 2);
  if (alpha < 1) {
    ctx.fillStyle = '#7f8fb8'; ctx.fillRect(cx - 14 * z, cy - 6 * z, 12 * z, 6 * z);
    ctx.fillStyle = '#6b5d52'; ctx.fillRect(cx + 4 * z, cy - 10 * z, 8 * z, 8 * z);
    const insideGloomy = (b.kind === 'home' && S.g && !S.g.walk) || (S.g && S.g.walk && walkStaying() === b.kind);
    if (insideGloomy) drawTinyGloomy(b.x + b.w / 2, b.y + b.h / 2 + .3);
  }
  ctx.globalAlpha = alpha;
  const L = toScreen(b.x, b.y + b.h), F = toScreen(b.x + b.w, b.y + b.h), R = toScreen(b.x + b.w, b.y), T = toScreen(b.x, b.y);
  ctx.fillStyle = shade(b.color, -.25);
  ctx.beginPath(); ctx.moveTo(L[0], L[1]); ctx.lineTo(F[0], F[1]); ctx.lineTo(F[0], F[1] - hgt); ctx.lineTo(L[0], L[1] - hgt); ctx.fill();
  ctx.fillStyle = shade(b.color, -.4);
  ctx.beginPath(); ctx.moveTo(F[0], F[1]); ctx.lineTo(R[0], R[1]); ctx.lineTo(R[0], R[1] - hgt); ctx.lineTo(F[0], F[1] - hgt); ctx.fill();
  // 지붕 (눈 덮인 평지붕 + 가운데 용마루)
  ctx.fillStyle = '#e4e9f2';
  ctx.beginPath(); ctx.moveTo(T[0], T[1] - hgt); ctx.lineTo(R[0], R[1] - hgt); ctx.lineTo(F[0], F[1] - hgt); ctx.lineTo(L[0], L[1] - hgt); ctx.fill();
  ctx.strokeStyle = b.color; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo((T[0] + L[0]) / 2, (T[1] + L[1]) / 2 - hgt); ctx.lineTo((R[0] + F[0]) / 2, (R[1] + F[1]) / 2 - hgt); ctx.stroke();
  // 창문 불빛
  ctx.fillStyle = '#ffe28a';
  ctx.fillRect((L[0] + F[0]) / 2 - 4 * z, (L[1] + F[1]) / 2 - hgt * .6, 6 * z, 6 * z);
  ctx.globalAlpha = 1;
  if (z > .7) { ctx.fillStyle = '#fff'; ctx.font = `${Math.max(9, 10 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(b.name, cx, cy - hgt - 6 * z); }
}
function shade(hex, k) {
  const p = hex.slice(1).match(/\w\w/g).map(h => parseInt(h, 16));
  return `rgb(${p.map(v => clamp(Math.round(v * (1 + k)), 0, 255)).join(',')})`;
}

// 심은 꽃 그림 (art.js의 FLOWER_IMG 파일). 시들면 시든 꽃, 마르면 누렇게 바랜다
const flowerPics = {};
for (const k of ['pure', 'normal', 'wilted']) { flowerPics[k] = new Image(); flowerPics[k].src = FLOWER_IMG[k]; }
function drawFlower(f) {
  const st = flowerState(f), [sx, sy] = toScreen(f.x + .5, f.y + .5), h = 40 * cam.z;
  const img = flowerPics[st === 'dead' ? 'wilted' : f.type];
  if (!img.complete) return;
  ctx.save();
  if (st === 'dry') { ctx.filter = 'sepia(.8) brightness(.85)'; ctx.globalAlpha = .8; }
  ctx.drawImage(img, sx - h / 2, sy - h, h, h);
  ctx.restore();
}

function drawMini(gp) {
  const N = MAP.n, mw = mini.width, mh = mini.height, s = mw / (N * 2);
  mctx.clearRect(0, 0, mw, mh);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const t = MAP.type[y * N + x];
    mctx.fillStyle = t === 3 ? '#8a7d9a' : t === 1 ? '#555' : t === 2 ? '#6a8a7a' : '#2b3048';
    mctx.fillRect((x - y + N) * s, (x + y) * s / 2 + 2, s * 1.5, s);
  }
  if (gp) { mctx.fillStyle = '#ff5a6e'; mctx.beginPath(); mctx.arc((gp.x - gp.y + N) * s, (gp.x + gp.y) * s / 2 + 2, 3, 0, 7); mctx.fill(); }
}

function renderTownHud() {
  const g = S.g;
  setHtml($('#townHud'), `동네 정화율 <b>${townPurity().toFixed(1)}%</b><br>${g && g.walk ? `산책 중 · ${walkStaying() ? PLACE_NAME[walkStaying()] + '에 들름' : '걷는 중'}` : '글루미는 집에 있다'}`);
  $('#returnBtn').style.display = g && g.walk ? 'block' : 'none';
  const pi = $('#plantInfo');
  pi.style.display = plant.type ? 'block' : 'none';
  if (plant.type) setHtml(pi, `${plant.type === 'pure' ? '정화꽃' : '일반꽃'} 심기 · 남은 ${S.inv[plant.type]}개 <button id="plantEnd" style="padding:2px 8px;margin-left:6px">끝</button>`);
  const end = $('#plantEnd'); if (end) end.onclick = () => { plant.type = null; renderTownHud(); };
}

// ───────── 꽃 심기 ─────────

function openStorage() {
  openModal(`<h3>보관함</h3><p>심을 꽃을 고른 뒤 빈 땅을 누르세요. 연달아 심을 수 있습니다.</p>`, [
    { label: `정화꽃 (${S.inv.pure})`, disabled: !S.inv.pure, fn: () => { plant.type = 'pure'; renderTownHud(); } },
    { label: `일반꽃 (${S.inv.normal})`, disabled: !S.inv.normal, fn: () => { plant.type = 'normal'; renderTownHud(); } },
    { label: '닫기' }]);
}

const flowerAt = (x, y) => S.town.flowers.find(f => f.x === x && f.y === y);

function tapCell(x, y) {
  if (x < 0 || y < 0 || x >= MAP.n || y >= MAP.n) return;
  const t = MAP.type[y * MAP.n + x], f = flowerAt(x, y);
  if (f) return flowerInfo(f);
  if (t === 3) {
    const b = MAP.buildings[MAP.bid[y * MAP.n + x]];
    if (b.kind === 'home') return showTab('room');
    return toast(b.kind === 'house' ? `${b.name} — 아무도 없다` : b.name);
  }
  if (plant.type) {
    if (t !== 0) return toast('빈 땅에만 심을 수 있다');
    if (S.inv[plant.type] <= 0) { plant.type = null; return toast('보관함에 꽃이 없다'); }
    S.inv[plant.type]--;
    S.town.flowers.push({ x, y, type: plant.type, planted: S.t, wetUntil: S.t + 6 * H * 1000, contrib: 0, dead: false });
    if (!S.inv[plant.type]) plant.type = null;
    renderTownHud();
  }
}

function flowerInfo(f) {
  let st = flowerState(f), watered = false;
  if (st === 'dry') { f.wetUntil = S.t + 12 * H * 1000; st = 'healthy'; watered = true; }
  const life = 72 * H - (S.t - f.planted) / 1000;
  const stName = { healthy: '건강', dry: '마름', dead: '시듦' }[st];
  openModal(`<h3>${f.type === 'pure' ? '정화꽃' : '일반꽃'}${watered ? ' · 물을 줬다' : ''}</h3><table>
    <tr><td>상태</td><td>${stName}${st === 'healthy' ? ` (마르기까지 ${fmtDur((f.wetUntil - S.t) / 1000)})` : ''}</td></tr>
    <tr><td>남은 수명</td><td>${st === 'dead' ? '-' : fmtDur(life)}</td></tr>
    <tr><td>올린 정화량</td><td>${f.type === 'pure' ? f.contrib.toFixed(1) + '%p (칸 합계)' : '효과 없음'}</td></tr></table>`,
    [{ label: '뽑기', cls: 'danger', fn: () => removeFlower(f) }, { label: '닫기' }]);
}
function removeFlower(f) { S.town.flowers.splice(S.town.flowers.indexOf(f), 1); toast('꽃을 뽑았다'); }

function longCell(x, y) {
  if (x < 0 || y < 0 || x >= MAP.n || y >= MAP.n) return;
  const f = flowerAt(x, y);
  if (f) return removeFlower(f);
  const place = placeAt(x, y);
  if (place && isWalking()) instructWalk(place);
  else if (place) toast('산책 중에만 지시할 수 있다');
}

// ───────── 입력: 드래그·휠·핀치·탭·길게 누르기 ─────────

function bindTownInput() {
  const ptrs = new Map();
  let moved = false, longTimer = 0, longFired = false, pinch0 = 0, z0 = 1;
  const cellOf = e => { const r = cvs.getBoundingClientRect(); return toGrid(e.clientX - r.left, e.clientY - r.top).map(Math.floor); };
  cvs.addEventListener('pointerdown', e => {
    cvs.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    if (ptrs.size === 1) {
      moved = false; longFired = false;
      longTimer = setTimeout(() => { if (!moved) { longFired = true; longCell(...cellOf(e)); } }, 550);
    } else {
      clearTimeout(longTimer); moved = true;
      const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); z0 = cam.z;
    }
  });
  cvs.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(p.x - p.sx, p.y - p.sy) > 8) { moved = true; clearTimeout(longTimer); }
    if (ptrs.size === 1 && moved) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; cam.z = clamp(z0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch0, .35, 4); }
  });
  const up = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId); clearTimeout(longTimer);
    if (ptrs.size === 0 && !moved && !longFired) tapCell(...cellOf(e));
  };
  cvs.addEventListener('pointerup', up);
  cvs.addEventListener('pointercancel', up);
  cvs.addEventListener('wheel', e => {
    e.preventDefault();
    const r = cvs.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    const bx = (px - W / 2) / cam.z + cam.x, by = (py - Hh / 2) / cam.z + cam.y;
    cam.z = clamp(cam.z * Math.exp(-e.deltaY * .0015), .35, 4);
    cam.x = bx - (px - W / 2) / cam.z; cam.y = by - (py - Hh / 2) / cam.z;
  }, { passive: false });
}
