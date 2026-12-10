// 동네: 아이소메트릭 맵, 카메라(드래그·확대), 꽃 심기(칸 없이 자유 위치), 산책 표시, 미니맵.
// 칸(MAP.type, purity)은 지형 판정과 정화도 계산용 내부 해상도일 뿐 화면에 격자로 보이지 않는다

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
  MAP.places = { bench: { center: [13.5, 13.5] } };
  // 건물마다 장소 키를 단다. 주민 집은 house0~4 (산책 지시·리포트에 쓰는 이름은 PLACE_NAME에 등록)
  let houseNo = 0;
  MAP.buildings.forEach((b, id) => {
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { set(x, y, 3); MAP.bid[y * N + x] = id; }
    b.place = b.kind === 'house' ? 'house' + houseNo++ : b.kind;
    if (b.kind !== 'home') { MAP.places[b.place] = { center: [b.x + b.w / 2, b.y + b.h / 2] }; PLACE_NAME[b.place] = b.name; }
  });
  // 산책 경로: 집 → 안쪽 고리 한 바퀴 → 집. anchor는 그 지점에서 장소에 들를 수 있다는 표시
  const P = (x, y, anchor) => ({ pt: [x, y], anchor });
  MAP.route = [P(14, 22), P(14, 18, 'bench'), P(18, 18), P(18, 10, 'cafe'), P(18, 9), P(9, 9), P(9, 10, 'library'), P(9, 18), P(14, 18), P(14, 22)];
}

const cam = { x: 0, y: (28 * THH) / 2, z: .45 };
let cvs, ctx, mini, mctx, W = 0, Hh = 0, ground, groundImg;
const plant = { type: null };

function townInit() {
  buildMap();
  if (!S.town.purity) S.town.purity = new Array(MAP.n * MAP.n).fill(0);
  if (!S.town.free) { S.town.flowers.forEach(f => { f.x += .5; f.y += .5; if (f.type === 'normal') f.look = randomLook(); }); S.town.free = true; }   // 예전 저장 호환 (칸 번호 → 칸 가운데 좌표)
  ground = document.createElement('canvas'); ground.width = ground.height = MAP.n;
  groundImg = ground.getContext('2d').createImageData(MAP.n, MAP.n);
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

// 땅: 칸마다 정화도 색을 1픽셀로 찍은 작은 그림을 아이소 변환으로 부드럽게 늘려 그린다 (칸 경계가 안 보이게). 도로만 또렷하게 덧그린다
function drawGround() {
  const N = MAP.n, pur = S.town.purity, d = groundImg.data, z = cam.z;
  for (let i = 0; i < N * N; i++) {
    const t = MAP.type[i], p = pur[i] / 100;
    const c = UI.heat ? hsl(p * 120, .6, .35 + p * .2) : t === 2 ? mix([159, 176, 166], [168, 168, 168], p) : mix([201, 212, 230], [163, 163, 163], p);
    d.set([...c, 255], i * 4);
  }
  ground.getContext('2d').putImageData(groundImg, 0, 0);
  const [ox, oy] = toScreen(0, 0);
  ctx.save();
  ctx.transform(TW / 2 * z, THH / 2 * z, -TW / 2 * z, THH / 2 * z, ox, oy);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(ground, 0, 0);
  ctx.restore();
  if (UI.heat) return;
  for (let i = 0; i < N * N; i++) {
    if (MAP.type[i] !== 1) continue;
    ctx.fillStyle = ctx.strokeStyle = lerpColor('7d7686', '8f8f8f', pur[i] / 100); ctx.lineWidth = .6;
    diamond(i % N, Math.floor(i / N)); ctx.fill(); ctx.stroke();
  }
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
function hsl(h, s, l) {
  const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [f(0), f(8), f(4)];
}

function drawTown() {
  requestAnimationFrame(drawTown);
  if (UI.tab !== 'town' || !W) return;
  ctx.clearRect(0, 0, W, Hh);
  drawGround();
  drawPurifyWaves();
  // 깊이 순서로 물체를 그린다
  const objs = [];
  MAP.buildings.forEach(b => objs.push({ d: b.x + b.y + (b.w + b.h) / 2, draw: () => drawBuilding(b) }));
  S.town.flowers.forEach(f => objs.push({ d: f.x + f.y, draw: () => drawFlower(f) }));
  objs.push({ d: BENCH[0] + BENCH[1], draw: drawBench });
  const gp = townGloomyPos();
  if (gp && !gp.inside) objs.push({ d: gp.x + gp.y + .05, draw: () => drawTinyGloomy(gp.x, gp.y) });
  objs.sort((a, b) => a.d - b.d).forEach(o => o.draw());
  drawVisitLanterns();
  if (!gp) UI.glStatus = null;
  if (gp && UI.glStatus) drawGloomyStatus();
  else if (gp && S.g.walk.bubble && Date.now() < S.g.walk.bubble.until) {
    const [sx, sy] = toScreen(gp.x, gp.y);
    ctx.font = '12px sans-serif'; const tw = ctx.measureText(S.g.walk.bubble.text).width;
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(sx - tw / 2 - 6, sy - 40 * cam.z - 24, tw + 12, 20);
    ctx.fillStyle = '#262338'; ctx.textAlign = 'center'; ctx.fillText(S.g.walk.bubble.text, sx, sy - 40 * cam.z - 10);
  }
  drawMini(gp);
}

// 건강한 정화꽃마다 정화 범위를 보여 주는 연출: 지시 화살표와 같은 옅은 하늘색 고리가 1/3 → 2/3 → 전체 반경 순서로 끊어서 세 번 떠올랐다 사라지고, 한동안 쉰다
const WAVE_CYCLE = 8, WAVE_GAP = 1.4, WAVE_LIFE = 1.8;   // 한 주기, 고리 사이 간격, 고리 하나가 보이는 시간(초)
function drawPurifyWaves() {
  const now = performance.now() / 1000, z = cam.z;
  ctx.save();
  ctx.shadowColor = 'rgba(140,240,255,.8)'; ctx.shadowBlur = 8 * z; ctx.lineWidth = 1.2 * z;
  for (const f of S.town.flowers) {
    if (f.type !== 'pure' || flowerState(f) !== 'healthy') continue;
    const [cx, cy] = toScreen(f.x, f.y), t = (now + (f.x * 7 + f.y * 13) % WAVE_CYCLE) % WAVE_CYCLE;
    for (let k = 0; k < 3; k++) {
      const p = (t - k * WAVE_GAP) / WAVE_LIFE;
      if (p < 0 || p > 1) continue;
      const a = Math.sin(p * Math.PI), r = PURIFY_R * (k + 1) / 3 * (.94 + .06 * p);
      const rx = r * TW / 2 * Math.SQRT2 * z, ry = r * THH / 2 * Math.SQRT2 * z;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7);
      ctx.fillStyle = `rgba(120,220,255,${(.08 * a).toFixed(3)})`; ctx.fill();
      ctx.strokeStyle = `rgba(190,250,255,${(.6 * a).toFixed(3)})`; ctx.stroke();
    }
  }
  ctx.restore();
}

// 지시해 둔 장소 위에 떠 있는 반투명 화살표(아래를 가리킴). 글루미가 그곳에 도착하거나 지시를 취소하면 사라진다
function drawVisitLanterns() {
  const w = S.g && S.g.walk; if (!w) return;
  const marked = new Set();
  w.steps.slice(w.i).forEach((s, k) => { if (s.k === 'stay' && s.ordered && !(k === 0 && s.started)) marked.add(s.place); });
  const z = cam.z, now = performance.now() / 1000;
  for (const place of marked) {
    const b = MAP.buildings.find(b => b.place === place);
    const [cx, cy0] = b ? toScreen(b.x + b.w / 2, b.y + b.h / 2) : toScreen(14, 14);
    const top = cy0 - (b ? 34 : 14) * z, bob = Math.sin(now * 2 + cx * .01) * 4 * z;
    const tip = top - 8 * z + bob, y = tip - 24 * z;   // 화살촉 끝, 화살 가운데
    ctx.save();
    ctx.strokeStyle = 'rgba(120,230,255,.35)'; ctx.lineWidth = 1.2 * z; ctx.setLineDash([3 * z, 3 * z]);
    ctx.beginPath(); ctx.moveTo(cx, tip); ctx.lineTo(cx, top); ctx.stroke(); ctx.setLineDash([]);
    const glow = ctx.createRadialGradient(cx, y, 0, cx, y, 28 * z);
    glow.addColorStop(0, 'rgba(140,240,255,.5)'); glow.addColorStop(1, 'rgba(140,240,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, y, 28 * z, 0, 7); ctx.fill();
    // 화살 몸통 + 촉
    ctx.beginPath();
    ctx.moveTo(cx - 5 * z, tip - 26 * z); ctx.lineTo(cx + 5 * z, tip - 26 * z); ctx.lineTo(cx + 5 * z, tip - 12 * z);
    ctx.lineTo(cx + 12 * z, tip - 12 * z); ctx.lineTo(cx, tip); ctx.lineTo(cx - 12 * z, tip - 12 * z); ctx.lineTo(cx - 5 * z, tip - 12 * z); ctx.closePath();
    const body = ctx.createLinearGradient(cx - 12 * z, tip - 26 * z, cx + 12 * z, tip);
    body.addColorStop(0, 'rgba(235,255,255,.85)'); body.addColorStop(.5, 'rgba(120,220,255,.45)'); body.addColorStop(1, 'rgba(60,150,230,.3)');
    ctx.fillStyle = body; ctx.fill();
    ctx.strokeStyle = 'rgba(190,250,255,.9)'; ctx.lineWidth = 1.2 * z; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, tip + 2 * z, 9 * z, 2.5 * z, 0, 0, 7); ctx.strokeStyle = 'rgba(160,240,255,.5)'; ctx.stroke();
    ctx.restore();
  }
}

// 글루미가 그려진 화면 위치. 건물 안이면 지붕이 투명해질 만큼 확대했을 때만 보인다 (안 보이면 null)
function gloomyScreenPos() {
  const gp = townGloomyPos(); if (!gp) return null;
  if (!gp.inside) return toScreen(gp.x, gp.y);
  if (cam.z <= 1.8) return null;
  const at = S.g.walk.steps[S.g.walk.i].at;
  return toScreen(at[0], at[1] + .3);
}

// 산책 중인 글루미를 누르면 뜨는 상태 상자: 지금 하는 일 + 떠오른 생각 한 줄
function drawGloomyStatus() {
  const pos = gloomyScreenPos() || toScreen(townGloomyPos().x, townGloomyPos().y), z = cam.z;
  const lines = [gloomyActivity(), `"${UI.glStatus.thought}"`];
  ctx.font = '12px sans-serif';
  let actLines = 0;
  const wrapped = lines.flatMap((t, li) => {
    const out = []; let cur = '';
    for (const ch of t) { if (ctx.measureText(cur + ch).width > 200 && cur) { out.push(cur); cur = ch; } else cur += ch; }
    if (li === 0) actLines = out.length + 1;
    return out.concat(cur);
  });
  const bw = Math.max(...wrapped.map(l => ctx.measureText(l).width)) + 16, bh = wrapped.length * 16 + 10;
  const x = clamp(pos[0] - bw / 2, 4, W - bw - 4), y = Math.max(4, pos[1] - 40 * z - bh - 6);
  ctx.fillStyle = 'rgba(12,14,28,.88)'; ctx.strokeStyle = 'rgba(205,211,255,.5)'; ctx.lineWidth = 1;
  ctx.fillRect(x, y, bw, bh); ctx.strokeRect(x + .5, y + .5, bw - 1, bh - 1);
  ctx.textAlign = 'left';
  wrapped.forEach((l, i) => { ctx.fillStyle = i < actLines ? '#9fc3ff' : '#f4f1ea'; ctx.fillText(l, x + 8, y + 18 + i * 16); });
}

// 지금 글루미가 하는 일 한 줄
function gloomyActivity() {
  const w = S.g.walk, s = w.steps[w.i], place = walkStaying(), cur = w.cur || {};
  if (place === 'library') return `도서관 · ${cur.book ? `『${cur.book.title}』 읽는 중` : '책을 고르는 중'}`;
  if (place === 'cafe') return `카페 · ${cur.food && cur.food.length ? `${cur.food.map(m => m.name).join(', ')} 먹는 중` : '메뉴판만 들여다보는 중'}`;
  if (place === 'bench') return '공원 벤치 · 눈 내리는 걸 보는 중';
  if (place) return `${PLACE_NAME[place]} · 문 앞에서 서성이는 중`;
  const next = s && s.det ? w.steps.slice(w.i).find(t => t.k === 'stay') : null;
  return next ? `${PLACE_NAME[next.place]}(으)로 가는 중` : '산책길을 천천히 걷는 중';
}

// 산책 중이면 글루미 위치 (inside = 건물 안에 있음)
function townGloomyPos() {
  if (!S.g || !S.g.walk) return null;
  const [x, y] = walkPos(), place = walkStaying();
  return { x: x + .5, y: y + .5, inside: !!place && place !== 'bench' };
}

function drawTinyGloomy(gx, gy, scale = 1) {
  const [sx, sy] = toScreen(gx, gy), z = cam.z * scale;
  ctx.fillStyle = SWEATER; ctx.fillRect(sx - 4 * z, sy - 16 * z, 8 * z, 14 * z);
  ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(sx, sy - 21 * z, 7 * z, 0, 7); ctx.fill();
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(sx, sy - 19 * z, 5 * z, 0, 7); ctx.fill();
}

const BENCH = [14, 14];
function drawBench() {
  const [sx, sy] = toScreen(...BENCH), z = cam.z;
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
    const insideGloomy = (b.kind === 'home' && S.g && !S.g.walk) || (S.g && S.g.walk && walkStaying() === b.place);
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

// 심은 꽃 그림 (art.js의 FLOWER_IMG·NORMAL_LOOKS). 시들면 시든 꽃, 마르면 누렇게 바랜다
const picOf = src => Object.assign(new Image(), { src });
const flowerPics = { pure: picOf(FLOWER_IMG.pure), wilted: picOf(FLOWER_IMG.wilted), normal: NORMAL_LOOKS.map(picOf) };
const FLOWER_H = 18;   // 확대 1에서 꽃 그림 높이(px). 꽃 간격 최소 0.2칸 → 건물 한 면(2칸)에 10송이
const flowerSize = () => FLOWER_H * cam.z;
function drawFlower(f) {
  const st = flowerState(f), [sx, sy] = toScreen(f.x, f.y), h = flowerSize();
  const img = st === 'dead' ? flowerPics.wilted : f.type === 'pure' ? flowerPics.pure : flowerPics.normal[f.look || 0];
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
  const next = g && g.walk ? g.walk.steps.slice(g.walk.i + 1).filter(s => s.k === 'stay').map(s => PLACE_NAME[s.place]) : [];
  const q = next.length ? `<br>들를 곳: ${next.join(' → ')}` : '';
  setHtml($('#townHud'), `동네 정화율 <b>${townPurity().toFixed(1)}%</b><br>${g && g.walk ? `산책 중 · ${walkStaying() ? PLACE_NAME[walkStaying()] + '에 들름' : '걷는 중'} · 남은 ${fmtMS(walkRemain())}${q}` : '글루미는 집에 있다'}`);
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

// 화면 좌표에 그려진 꽃 (겹치면 그림 가운데가 가장 가까운 꽃). 확대가 작아도 최소 10px 범위로 잡는다
function flowerAtScreen(px, py) {
  const h = Math.max(10, flowerSize());
  let hit = null, best = Infinity;
  for (const f of S.town.flowers) {
    const [sx, sy] = toScreen(f.x, f.y);
    if (Math.abs(px - sx) >= h * .3 || py <= sy - h || py >= sy + 3) continue;
    const dist = Math.hypot(px - sx, (py - (sy - h / 2)) / 2);
    if (dist < best) { best = dist; hit = f; }
  }
  return hit;
}
const MIN_GAP = .2;   // 꽃 사이 최소 거리(칸)
// 이 지점에 꽃을 심을 수 있나: 빈 땅·공원이고, 벤치 자리가 아니고, 다른 꽃과 너무 붙지 않음
function plantBlock(gx, gy) {
  const x = Math.floor(gx), y = Math.floor(gy);
  if (x < 0 || y < 0 || x >= MAP.n || y >= MAP.n) return '맵 밖이다';
  const t = MAP.type[y * MAP.n + x];
  if (t === 1) return '도로에는 심을 수 없다';
  if (t === 3) return '건물 자리에는 심을 수 없다';
  if (Math.hypot(gx - BENCH[0], gy - BENCH[1]) < .8) return '벤치 자리에는 심을 수 없다';
  if (S.town.flowers.some(f => Math.hypot(f.x - gx, f.y - gy) < MIN_GAP - 1e-6)) return '옆 꽃과 너무 붙어 있다';
  return null;
}

// 탭 처리. px,py = 화면 좌표
function tapCell(px, py) {
  const [gx, gy] = toGrid(px, py), x = Math.floor(gx), y = Math.floor(gy);
  if (x < 0 || y < 0 || x >= MAP.n || y >= MAP.n) return;
  const t = MAP.type[y * MAP.n + x], f = flowerAtScreen(px, py);
  if (f && !plant.type) {
    if (flowerState(f) !== 'dry') return;
    f.wetUntil = S.t + 12 * H * 1000;
    return toast('꽃에 물을 줬다');
  }
  const place = t === 3 ? MAP.buildings[MAP.bid[y * MAP.n + x]].place : t === 2 && !plant.type ? 'bench' : null;
  if (place) {
    if (place === 'home' && !isWalking()) return showTab('room');
    if (!isWalking()) return toast('산책 중에 누르면 여기 들르게 할 수 있다');
    return instructWalk(place);
  }
  if (plant.type) {
    const why = plantBlock(gx, gy); if (why) return toast(why);
    if (S.inv[plant.type] <= 0) { plant.type = null; return toast('보관함에 꽃이 없다'); }
    S.inv[plant.type]--;
    S.town.flowers.push({ x: gx, y: gy, type: plant.type, look: plant.type === 'normal' ? randomLook() : 0, planted: S.t, wetUntil: S.t + 6 * H * 1000, contrib: 0, dead: false });
    if (!S.inv[plant.type]) plant.type = null;
    renderTownHud();
  }
}

// 장소 상세 (마우스를 올리면 보임)
function placeTip(place) {
  const g = S.g, known = (g && g.known) || { tastes: [], genre: false };
  const heart = on => on ? ' <span style="color:var(--trust)">♥</span>' : '';
  const ordered = isWalking() && S.g.walk.steps.slice(S.g.walk.i + 1).some(s => s.ordered && s.place === place);
  const hint = isWalking() ? `<div class="tipHint">${ordered ? '누르면 들르기 취소' : '누르면 여기 들르게 한다'}</div>` : '';
  if (place === 'home') return `<b>글루미 집</b><br>글루미의 방이 있는 집.${isWalking() ? '<div class="tipHint">누르면 집으로 돌아오게 한다</div>' : '<div class="tipHint">누르면 룸으로 간다</div>'}`;
  if (place === 'cafe') return `<b>카페</b><br>좋아하는 맛이 있으면 사 먹는다 (0~2개). 하나에 스트레스 -5<table>
    ${MENU.map(m => `<tr><td>${m.name}</td><td>${m.taste} 맛${heart(known.tastes.includes(m.taste))}</td><td>${m.price}</td></tr>`).join('')}</table>${hint}`;
  if (place === 'library') return `<b>도서관</b><br>책을 한 권 읽고 온다. 관심 분야 책을 고를 때가 많다<table>
    ${GENRES.map(gn => `<tr><td>${gn}${heart(known.genre && g.prefs.genre === gn)}</td><td>${BOOKS[gn].map(b => `『${b}』`).join('<br>')}</td></tr>`).join('')}</table>${hint}`;
  if (place === 'bench') return `<b>공원 벤치</b><br>눈 내리는 공원에 앉아 쉬다 온다. 스트레스 -10${hint}`;
  return `<b>${PLACE_NAME[place]}</b><br>문이 닫혀 있다. 아직 아무도 살지 않는 것 같다.${hint}`;
}

// 심은 꽃 상세 (마우스를 올리면 보임)
function flowerTip(f) {
  const st = flowerState(f), life = 72 * H - (S.t - f.planted) / 1000;
  const stName = { healthy: '건강', dry: '마름 · 누르면 물 주기', dead: '시듦' }[st];
  return `<b>${f.type === 'pure' ? '정화꽃' : '일반꽃'}</b><table>
    <tr><td>상태</td><td>${stName}${st === 'healthy' ? `<br>마르기까지 ${fmtDur((f.wetUntil - S.t) / 1000)}` : ''}</td></tr>
    <tr><td>남은 수명</td><td>${st === 'dead' ? '-' : fmtDur(life)}</td></tr>
    <tr><td>올린 정화량</td><td>${f.type === 'pure' ? f.contrib.toFixed(1) + '%p' : '효과 없음'}</td></tr></table><div class="tipHint">길게 누르면 뽑기</div>`;
}

// 마우스 위치의 꽃·건물·공원 상세를 띄운다
function townHover(px, py) {
  const tip = $('#townTip'), [x, y] = toGrid(px, py).map(Math.floor);
  let html = null;
  if (x >= 0 && y >= 0 && x < MAP.n && y < MAP.n) {
    const t = MAP.type[y * MAP.n + x], f = flowerAtScreen(px, py);
    html = f ? flowerTip(f) : t === 3 ? placeTip(MAP.buildings[MAP.bid[y * MAP.n + x]].place) : t === 2 ? placeTip('bench') : null;
  }
  if (!html) { tip.style.display = 'none'; return; }
  tip.innerHTML = html; tip.style.display = 'block';
  tip.style.left = Math.min(px + 14, W - tip.offsetWidth - 6) + 'px';
  tip.style.top = Math.max(6, Math.min(py + 14, Hh - tip.offsetHeight - 6)) + 'px';
}
function removeFlower(f) { S.town.flowers.splice(S.town.flowers.indexOf(f), 1); toast('꽃을 뽑았다'); }

function longCell(px, py) {
  const f = flowerAtScreen(px, py);
  if (f) removeFlower(f);
}

// ───────── 입력: 드래그·휠·핀치·탭·길게 누르기 ─────────

function bindTownInput() {
  const ptrs = new Map();
  let moved = false, longTimer = 0, longFired = false, pinch0 = 0, z0 = 1;
  const local = e => { const r = cvs.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const cellOf = e => toGrid(...local(e)).map(Math.floor);
  cvs.addEventListener('pointerdown', e => {
    cvs.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    if (ptrs.size === 1) {
      moved = false; longFired = false;
      longTimer = setTimeout(() => { if (!moved) { longFired = true; longCell(...local(e)); } }, 550);
    } else {
      clearTimeout(longTimer); moved = true;
      const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); z0 = cam.z;
    }
  });
  cvs.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') { const r = cvs.getBoundingClientRect(); townHover(e.clientX - r.left, e.clientY - r.top); } return; }
    $('#townTip').style.display = 'none';
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(p.x - p.sx, p.y - p.sy) > 8) { moved = true; clearTimeout(longTimer); }
    if (ptrs.size === 1 && moved) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; cam.z = clamp(z0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch0, .35, 4); }
  });
  const up = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId); clearTimeout(longTimer);
    if (ptrs.size === 0 && !moved && !longFired) tapTown(e);
  };
  cvs.addEventListener('pointerleave', () => { $('#townTip').style.display = 'none'; });
  // 탭: 산책 중인 글루미를 누르면 상태 상자를 열고, 다른 데를 누르면 닫는다
  const tapTown = e => {
    const r = cvs.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, gs = gloomyScreenPos(), z = cam.z;
    const [cx, cy] = cellOf(e), inCell = cx >= 0 && cy >= 0 && cx < MAP.n && cy < MAP.n && MAP.type[cy * MAP.n + cx] === 3;
    const onItsBuilding = inCell && walkStaying() && MAP.buildings[MAP.bid[cy * MAP.n + cx]].place === walkStaying();   // 글루미가 들어가 있는 건물
    if (onItsBuilding || (gs && Math.abs(px - gs[0]) < 10 * z + 6 && py > gs[1] - 30 * z - 6 && py < gs[1] + 6)) {
      const band = S.g.dep >= 90 ? TALK.think90 : S.g.dep >= 50 ? TALK.think50 : S.g.dep >= 10 ? TALK.think10 : TALK.think1;
      UI.glStatus = { thought: pick(Math.random() < .4 ? TALK.generic : band[S.g.trust >= 50 ? 1 : 0]) };
      return;
    }
    if (UI.glStatus) { UI.glStatus = null; return; }
    tapCell(px, py);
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
