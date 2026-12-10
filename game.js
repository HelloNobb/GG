// 글루미 프로토타입: 상태·시뮬레이션·룸/정원/연구소 UI. 동네 맵은 town.js.

const SEC = 1, MIN = 60, H = 3600, DAY = 86400;
const SAVE_KEY = 'gloomy_proto_v1';
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const HUM_CAP = [9000, 15000, 24000, 36000];
const HUM_PRICE = [100, 250, 500];
const RANKS = ['인턴', 'B급 관리인', 'A급 관리인', 'S급 관리인'];
const RANK_AT = [20, 45, 70];
const TASTES = ['단', '쓴', '신', '매우 쓴', '어른'];
const MENU = [
  { name: '아메리카노', taste: '쓴', price: 3 }, { name: '에스프레소', taste: '매우 쓴', price: 3 },
  { name: '딸기라떼', taste: '단', price: 3 }, { name: '코코아', taste: '단', price: 3 }, { name: '녹차', taste: '어른', price: 3 },
  { name: '초코 쿠키', taste: '단', price: 2 }, { name: '생강 쿠키', taste: '어른', price: 2 }, { name: '레몬 쿠키', taste: '신', price: 2 },
];
const BOOKS = {
  '로맨스': ['눈 오는 날의 편지', '두 번째 겨울', '우산을 같이 쓰는 법'],
  '호러': ['지하 3층의 생물통', '창문을 두드리는 손', '녹지 않는 눈사람'],
  '판타지': ['얼음 용의 비늘', '별을 줍는 아이', '마지막 마법사의 정원'],
  '과학': ['별이 식는 속도', '해파리는 왜 투명할까', '눈 결정의 모든 것'],
  '기술': ['고장 난 로봇 고치기', '처음 만드는 계산기', '증기기관의 원리'],
  '사회·경제': ['작은 마을의 경제학', '빵값은 왜 오를까', '이웃이라는 제도'],
  '언어': ['인사말 백 가지', '고양이어 입문', '사라진 단어 사전'],
  '예술': ['회색의 미술사', '손으로 그리는 겨울', '첼로가 우는 방식'],
};
const GENRES = Object.keys(BOOKS);
const PLACE_NAME = { bench: '공원 벤치', cafe: '카페', library: '도서관' };

let S = null;              // 저장되는 전체 상태
const UI = { tipSlot: null, slotMsgUntil: 0, tab: 'room', teaMode: false, bathAnimUntil: 0, bubbleOn: false, lastTearAnim: 0 };

// ───────── 상태 생성·저장 ─────────

// 새 게임 상태를 만든다
function newState() {
  const now = Date.now();
  return {
    t: now, startT: now, lastReal: now, speed: 1,
    name: '', introDone: false, tut: {},
    credits: 0, rank: 0, milestone: 0, attended: false, pendingPromo: false,
    totalTears: 0, records: [],
    inv: { pure: 0, normal: 0, promoter: 0 },
    hum: { drops: 3000, level: 0, emptyFor: 0 },
    garden: Array(10).fill(null), gardenWait: Array(10).fill(0),
    town: { purity: null, flowers: [], acc: 0 },
    g: null, gloomyNo: 0, ending: null, pendingReport: null,
  };
}

// 성향을 무작위로 정한다
function randPrefs() {
  const tastes = [...TASTES].sort(() => Math.random() - .5).slice(0, Math.floor(Math.random() * 3));
  return { tastes, genre: pick(GENRES), reaction: pick(['순종적', '중립', '반항적']) };
}

// 새 글루미를 만든다 (동네·크레딧·직급·보관함은 건드리지 않는다)
function newGloomy() {
  S.gloomyNo++;
  return {
    no: S.gloomyNo, born: S.t, dep: 89, trust: 0, stress: 0, lastBath: S.t,
    talk: 3, walkCharge: 1, napUntil: 0, napAcc: 0, sick: false, sickUntil: 0,
    sulk: false, sulkTalks: 0, mem7: false, promoUntil: 0, promoToday: 0, bathToday: false,
    tearAcc: 0, talkLog: [], teaCount: 0, lastTea: null, teaTalked: true, report: null, reportTalked: true,
    seenDeep: [], deep90: false, reached49: false, reached9: false, reached1: false, choice: null,
    visits: { bench: 0, cafe: 0, library: 0 }, lastBook: null,
    prefs: randPrefs(), known: { tastes: [], genre: false }, walk: null,
  };
}

let resetting = false;   // 초기화 중에는 beforeunload 저장을 막는다
function save() { if (resetting) return; S.lastReal = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }
function load() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }

// ───────── 시간 ─────────

const dayKey = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const hourOf = t => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60; };
const pad = n => String(n).padStart(2, '0');
const dayNum = () => Math.round((dayKey(S.t) - dayKey(S.startT)) / 864e5) + 1;
const fmtMS = sec => { sec = Math.max(0, Math.ceil(sec)); return `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; };
function fmtDur(sec) { sec = Math.max(0, Math.floor(sec)); return `${pad(Math.floor(sec / H))}:${pad(Math.floor(sec % H / 60))}:${pad(sec % 60)}`; }

// 게임 시간을 sec초 진행한다 (오프라인 경과도 이걸로 몰아서 계산)
function simulate(sec) {
  while (sec > 0) { const step = Math.min(sec, 30); stepSim(step); sec -= step; }
}

// 오프라인 경과·시간 점프: 최대 7일까지 시뮬레이션하고 방치 규칙을 적용한다
function catchUp(ms) {
  ms = Math.min(ms, 7 * DAY * 1000);
  if (ms <= 0) return;
  simulate(ms / 1000);
  applyAbsence(ms / 1000);
}

// 방치 규칙: 24시간 이상 신뢰도 하루 -1, 3일 삐짐, 7일 기억 이벤트
function applyAbsence(sec) {
  const g = S.g; if (!g) return;
  if (sec >= DAY) {
    const days = Math.floor(sec / DAY);
    g.trust = clamp(g.trust - days, 0, 100);
    toast(`${days}일 만에 돌아왔다. 신뢰도 -${days}`);
  }
  if (sec >= 3 * DAY) { g.sulk = true; g.sulkTalks = 0; }
  if (sec >= 7 * DAY) { g.trust = clamp(g.trust - 10, 0, 100); g.mem7 = true; }
}

// 0시 초기화
function dailyReset() {
  S.attended = false;
  if (S.g) { S.g.bathToday = false; S.g.promoToday = 0; }
}

// ───────── 글루미 상태 판정 ─────────

// 자동 수면(밤잠 0~8시·무작위 낮잠)은 개발 패널에서 켤 때만 동작한다
const isNight = () => !!S.autoSleep && hourOf(S.t) < 8;
const isWalking = () => !!(S.g && S.g.walk);
const isAsleep = () => S.g && !S.g.walk && (isNight() || S.t < S.g.napUntil);
const isLethargic = () => S.g.dep >= 90;
const isObsessed = () => S.g.trust >= 90;
const isDirty = () => S.t - S.g.lastBath >= DAY * 1000;
const isBathing = () => Date.now() < UI.bathAnimUntil;
function moodGood() { const g = S.g; return g.talkLog.filter(t => S.t - t <= 3 * H * 1000).length >= 2; }
function moodBad() { const g = S.g; return g.sulk || g.sick || isDirty() || g.dep >= 90; }

// 눈물 주기(초). 0 이면 눈물 없음
function tearPeriod() {
  const d = S.g.dep;
  let p = d >= 100 || d <= 0 ? 0 : d >= 90 ? 2 : d >= 50 ? 3 : d >= 10 ? 5 : 10;
  if (p && S.t < S.g.promoUntil) p /= 2;
  return p;
}

// 우울도를 바꾸고 딥토크 조건 플래그를 갱신한다
function setDep(v) {
  const g = S.g, old = g.dep;
  g.dep = clamp(v, 0, 100);
  if (old < 90 && g.dep >= 90) g.deep90 = true;
  if (g.dep <= 49) g.reached49 = true;
  if (g.dep <= 9) g.reached9 = true;
  if (g.dep <= 1) g.reached1 = true;
}
function addTrust(v) { S.g.trust = clamp(S.g.trust + v, 0, 100); }

// 산책 거부 이유 (없으면 null)
function walkRefuse() {
  const g = S.g;
  if (isAsleep()) return '쿨쿨… (자는 중)';
  if (g.sick) return '"조금만… 누워 있을게." (아픔)';
  if (g.sulk) return '"…" (삐져서 고개를 돌린다)';
  if (isLethargic()) return '"아무것도 하기 싫어." (무기력)';
  if (isObsessed()) return '"어디 가? 같이 있어." (집착)';
  if (isDirty()) return '"몸이 끈적해… 나가기 싫어." (더러움)';
  if (g.stress >= 70) return '"나가기 싫어… 지쳤어." (스트레스)';
  return null;
}

// ───────── 시뮬레이션 한 스텝 ─────────

function stepSim(dt) {
  const prevDay = dayKey(S.t);
  S.t += dt * 1000;
  if (dayKey(S.t) !== prevDay) dailyReset();
  const g = S.g;
  if (g && !S.ending) {
    if (g.sick && S.t >= g.sickUntil) { g.sick = false; toast('글루미가 회복했다'); }
    const asleep = isAsleep();
    g.talk = Math.min(3, g.talk + dt / 60);
    g.walkCharge = Math.min(1, g.walkCharge + dt / 600);
    g.stress = clamp(g.stress - dt / H * (asleep ? 10 : 2), 0, 100);
    if (!asleep && !g.walk) {
      g.napAcc += dt;
      if (g.napAcc >= H) { g.napAcc -= H; if (S.autoSleep && Math.random() < .1) g.napUntil = S.t + 20 * MIN * 1000; }
      // 우울도 50% 이하면 더러워졌을 때 알아서 씻는다 (무기력이면 안 씻음)
      if (isDirty() && g.dep <= 50 && !g.bathToday && !g.sick) doBath(true);
    }
    const period = tearPeriod();
    if (!asleep && !g.walk && !g.sick && period) {
      g.tearAcc += dt / period;
      const n = Math.floor(g.tearAcc);
      if (n > 0) { g.tearAcc -= n; addTears(n); }
    }
    if (g.walk) walkStep(dt);
  }
  gardenStep(dt);
  S.town.acc += dt;
  if (S.town.acc >= 60) { townStep(S.town.acc); S.town.acc = 0; }
}

// 눈물을 가습기에 넣는다 (넘치면 버려진다)
function addTears(n) {
  S.totalTears += n;
  S.hum.drops = Math.min(HUM_CAP[S.hum.level], S.hum.drops + n);
  if (UI.tab === 'room' && Date.now() - UI.lastTearAnim > 400) { UI.lastTearAnim = Date.now(); tearAnim(); }
}

// ───────── 정원 ─────────

const growTime = () => 2 * H * (1 - .1 * S.hum.level);
const REGROW = 10;   // 꽃이 없어진 뒤 그 몫의 새싹이 다시 나기까지(초)
// 비어 있는 숨은 자리 하나 (지금 핀 꽃들과 안 겹치게)
function freeSpot() {
  const used = new Set(S.garden.filter(Boolean).map(s => s.spot));
  return pick(GARDEN_SPOTS.map((_, k) => k).filter(k => !used.has(k)));
}
// 정원 꽃을 없앤다 (수확·폐기·차). REGROW초 뒤 다른 자리에 새싹이 난다
function clearSlot(i) { S.garden[i] = null; S.gardenWait[i] = REGROW; }

// 가습기 소모, 꽃 성장, 시듦, 자동 심기
function gardenStep(dt) {
  const hum = S.hum, slots = S.garden;
  const anyAlive = slots.some(s => s && !s.wilted);
  if (anyAlive && hum.drops > 0) hum.drops = Math.max(0, hum.drops - 900 * dt / H);
  if (hum.drops <= 0) {
    hum.emptyFor += dt;
    if (hum.emptyFor >= 6 * H) slots.forEach(s => { if (s) s.wilted = true; });
  } else hum.emptyFor = 0;
  const gt = growTime();
  for (let i = 0; i < slots.length; i++) {
    let s = slots[i];
    if (!s) S.gardenWait[i] -= dt;
    if (!s && S.gardenWait[i] <= 0 && hum.drops > 0) { const type = Math.random() < .2 ? 'pure' : 'normal'; s = slots[i] = { spot: freeSpot(), type, look: type === 'normal' ? randomLook() : 0, grown: 0, wilted: false }; }
    if (s && !s.wilted && hum.drops > 0) s.grown = Math.min(gt, s.grown + dt);
  }
}
const slotAdult = s => s && !s.wilted && s.grown >= growTime();

// ───────── 동네 정화 (칸 데이터는 town.js의 MAP) ─────────

// 심은 꽃의 현재 상태: healthy | dry | dead
function flowerState(f) {
  if (f.dead) return 'dead';
  if (S.t - f.planted >= 72 * H * 1000) { f.dead = true; return 'dead'; }
  if (S.t < f.wetUntil) return 'healthy';
  if (S.t - f.wetUntil >= 12 * H * 1000) { f.dead = true; return 'dead'; }
  return 'dry';
}

const PURIFY_R = 1;   // 정화꽃 정화 반경(칸)
// 칸별 정화도 갱신, 동네 정화율 보상·승급 판정
function townStep(sec) {
  const h = sec / H, N = MAP.n, cov = new Uint8Array(N * N), pur = S.town.purity;
  for (const f of S.town.flowers) {
    if (f.type !== 'pure' || flowerState(f) !== 'healthy') continue;
    let covered = 0;
    for (let y = Math.floor(f.y - PURIFY_R); y <= f.y + PURIFY_R; y++) for (let x = Math.floor(f.x - PURIFY_R); x <= f.x + PURIFY_R; x++) {
      if (x < 0 || y < 0 || x >= N || y >= N || (x + .5 - f.x) ** 2 + (y + .5 - f.y) ** 2 > PURIFY_R ** 2) continue;
      if (MAP.type[y * N + x] === 3) continue;
      cov[y * N + x]++; covered++;
    }
    f.contrib += covered * .5 * h;
  }
  for (let i = 0; i < N * N; i++) {
    if (MAP.type[i] === 3) continue;
    pur[i] = cov[i] ? Math.min(100, pur[i] + .5 * cov[i] * h) : Math.max(0, pur[i] - .2 * h);
  }
  const avg = townPurity();
  while (S.milestone < Math.floor(avg / 10)) { S.milestone++; S.credits += 50; toast(`동네 정화율 ${S.milestone * 10}% 달성! +50 크레딧`); }
  if (S.rank < 3 && avg >= RANK_AT[S.rank]) { S.rank++; S.pendingPromo = true; }
}
function townPurity() {
  let sum = 0, n = 0;
  for (let i = 0; i < S.town.purity.length; i++) if (MAP.type[i] !== 3) { sum += S.town.purity[i]; n++; }
  return sum / n;
}

// ───────── 산책 ─────────

const WALK_SPEED = 142 / (26 * MIN) * 50;   // 칸/초. 기본 경로 142칸을 약 31초에 돈다
const STAY = 30;                            // 장소에 머무는 시간(초)

// 산책 계획을 만든다: 경로를 따라 이동 단계와 장소 체류 단계를 나열
function buildWalk() {
  const steps = [];
  const visit = {};
  for (const p of ['bench', 'cafe', 'library']) visit[p] = Math.random() < .3;
  const r = MAP.route;
  for (let i = 0; i < r.length - 1; i++) {
    const a = r[i], b = r[i + 1];
    if (a.anchor && visit[a.anchor]) { pushDetour(steps, a.pt, a.anchor); visit[a.anchor] = false; }
    pushMove(steps, a.pt, b.pt);
  }
  return { steps, i: 0, t: 0, refusals: {}, monoAcc: 0, bubble: null, report: { places: [], food: [], spent: 0, book: null } };
}
function pushMove(steps, a, b) { steps.push({ k: 'move', a: [...a], b: [...b], dist: Math.hypot(b[0] - a[0], b[1] - a[1]) }); }
// 단계 길이: 이동은 칸 수, 체류는 초. 이동 시간을 저장하지 않으니 속도를 바꾸면 진행 중인 산책에도 바로 반영된다
function stepLen(s) {
  if (s.k === 'stay') return s.dur;
  if (s.dist == null) s.dist = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);   // 예전 저장 호환
  return s.dist;
}
const stepRate = s => s.k === 'move' ? WALK_SPEED : 1;
// 경로의 한 지점에서 장소에 들렀다가 그 지점으로 돌아오는 단계들. det = 들르기용 단계 (경로 본선이 아님)
function pushDetour(steps, from, place) {
  const c = MAP.places[place].center;
  pushMove(steps, from, c); steps.push({ k: 'stay', place, at: [...c], dur: STAY }); pushMove(steps, c, from);
  steps.slice(-3).forEach(s => { s.det = true; });
}
// 지시한 장소를 남은 경로 본선에서 그 장소와 가장 가까운 지점에 끼워 넣는다.
// 지나가다 들르고 그 자리로 돌아와 한 바퀴를 이어 가므로 되돌아가는 배회가 없다
function insertVisit(place) {
  const w = S.g.walk, c = MAP.places[place].center;
  let best = null;
  for (let j = w.i; j < w.steps.length; j++) {
    const s = w.steps[j];
    if (s.k !== 'move' || s.det) continue;
    const a = j === w.i ? walkPos() : s.a, dx = s.b[0] - a[0], dy = s.b[1] - a[1], len2 = dx * dx + dy * dy;
    const u = len2 ? clamp(((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / len2, 0, 1) : 0;
    const p = [a[0] + dx * u, a[1] + dy * u], d = Math.hypot(c[0] - p[0], c[1] - p[1]);
    if (!best || d < best.d) best = { d, j, p };
  }
  if (!best) return false;
  // 그 이동 단계를 p에서 자른다: a→p, (들르기), p→b. 지금 걷는 단계여도 p는 현재 위치보다 앞이라 진행도는 그대로 맞는다
  const s = w.steps[best.j], tail = { k: 'move', a: [...best.p], b: s.b };
  s.b = [...best.p]; s.dist = null; tail.dist = stepLen(tail); stepLen(s);
  const extra = [];
  pushDetour(extra, best.p, place);
  extra[1].ordered = true;   // 관리인이 지시한 곳 (동네에 등불 표시)
  w.steps.splice(best.j + 1, 0, ...extra, tail);
  return true;
}
// 아직 도착 전인 지시를 취소한다. 들르러 가는 중이었다면 그 자리에서 경로로 되돌아간다. 취소했으면 true
function cancelVisit(place) {
  const w = S.g.walk;
  const k = w.steps.findIndex((s, j) => j > w.i && s.k === 'stay' && s.ordered && s.place === place);
  if (k < 0) return false;
  if (k - 1 > w.i) { w.steps.splice(k - 1, 3); return true; }
  // 지금 그곳으로 걸어가는 중: 현재 위치에서 멈추고, 돌아가는 이동을 현재 위치에서 시작하게 고친다
  const pos = walkPos(), cur = w.steps[w.i], back = w.steps[k + 1];
  cur.b = [...pos]; cur.dist = w.t;
  back.a = [...pos]; back.dist = null; stepLen(back);
  w.steps.splice(k, 1);
  return true;
}
// 산책이 끝날 때까지 남은 시간(초). 지시해 둔 장소까지 포함
function walkRemain() {
  const w = S.g.walk;
  let sec = 0;
  for (let j = w.i; j < w.steps.length; j++) sec += (stepLen(w.steps[j]) - (j === w.i ? w.t : 0)) / stepRate(w.steps[j]);
  return sec;
}

// 산책 중 현재 위치 (격자 좌표)
function walkPos() {
  const w = S.g.walk, s = w.steps[w.i];
  if (!s) return MAP.homeDoor;
  if (s.k === 'stay') return s.at;
  const len = stepLen(s), p = len ? Math.min(1, w.t / len) : 1;
  return [s.a[0] + (s.b[0] - s.a[0]) * p, s.a[1] + (s.b[1] - s.a[1]) * p];
}
function walkStaying() { const w = S.g && S.g.walk, s = w && w.steps[w.i]; return s && s.k === 'stay' ? s.place : null; }

// 지금 위치에서 이동 단계를 끊어, 뒤에 새 단계를 끼워 넣을 수 있게 한다
function splitWalkHere() {
  const w = S.g.walk, s = w.steps[w.i], pos = walkPos();
  if (s.k === 'move' && w.t < stepLen(s)) {
    w.steps.splice(w.i + 1, 0, { k: 'move', a: [...pos], b: s.b, dist: stepLen(s) - w.t });
    s.b = [...pos]; s.dist = w.t;
  }
  return pos;
}

function walkStep(dt) {
  const g = S.g, w = g.walk;
  w.monoAcc += dt;
  if (w.monoAcc > 20) { w.monoAcc = 0; if (Math.random() < .5) w.bubble = { text: pick(['눈 밟는 소리…', '춥다.', '저 집 불 켜져 있네.', '…', '발이 시려.', '하늘이 회색이야.']), until: Date.now() + 3500 }; }
  while (dt > 0 && w.i < w.steps.length) {
    const s = w.steps[w.i];
    if (!s.started) { s.started = true; if (s.k === 'stay') doPlace(s.place); }
    const rate = stepRate(s), rem = (stepLen(s) - w.t) / rate;   // 남은 시간(초)
    if (dt < rem) { w.t += dt * rate; dt = 0; } else { dt -= Math.max(0, rem); w.i++; w.t = 0; }
  }
  if (w.i >= w.steps.length) endWalk();
}

// 장소에 도착했을 때 하는 일
function doPlace(place) {
  const g = S.g, rep = g.walk.report;
  if (place in g.visits) g.visits[place]++;
  g.walk.cur = { food: [], book: null };   // 이번에 들른 곳에서 한 일 (동네의 글루미 상태 상자에 쓰임)
  rep.places.push(PLACE_NAME[place]);
  if (place.startsWith('house')) g.walk.bubble = { text: pick(['똑똑… 아무도 없나 봐.', '창문 안이 깜깜해.', '문 앞에 눈만 쌓여 있어.']), until: Date.now() + 3500 };
  if (place === 'bench') g.stress = clamp(g.stress - 10, 0, 100);
  if (place === 'cafe') {
    const liked = MENU.filter(m => g.prefs.tastes.includes(m.taste));
    const n = liked.length ? Math.floor(Math.random() * 3) : 0;
    for (let i = 0; i < n; i++) {
      const m = pick(liked);
      if (S.credits < m.price) break;
      S.credits -= m.price; rep.spent += m.price; rep.food.push(m); g.walk.cur.food.push(m);
      if (!g.known.tastes.includes(m.taste)) g.known.tastes.push(m.taste);
      g.stress = clamp(g.stress - 5, 0, 100);
    }
  }
  if (place === 'library') {
    const genre = Math.random() < .6 ? g.prefs.genre : pick(GENRES);
    rep.book = g.walk.cur.book = { genre, title: pick(BOOKS[genre]) };
    if (genre === g.prefs.genre) g.known.genre = true;
    g.lastBook = rep.book;
  }
}

// 산책 종료. early = 즉시 복귀 (그때까지 한 것만 남고 우울도 -1은 없음)
function endWalk(early) {
  const g = S.g, rep = g.walk.report;
  rep.early = !!early;
  g.report = rep; g.reportTalked = false;
  S.pendingReport = rep;
  g.walk = null;
  if (!early) setDep(g.dep - 1);
  toast(early ? '글루미가 바로 집으로 돌아왔다' : '글루미가 산책에서 돌아왔다');
}
function returnNow() { if (isWalking()) endWalk(true); }

function startWalk() {
  const g = S.g;
  if (g.walkCharge < 1) return toast(`산책 충전 중 (${fmtDur((1 - g.walkCharge) * 600)})`);
  const why = walkRefuse(); if (why) return say(why);
  g.walkCharge = 0;
  g.walk = buildWalk();
  showTab('town');
  townFocusGloomy();
  toast('글루미가 산책을 나갔다');
}

// 산책 중 장소 지시 ("거기 가 봐"). 반응 성향에 따라 따를지 정한다
function instructWalk(place) {
  const g = S.g, w = g.walk;
  if (place === 'home') {
    const pos = splitWalkHere();
    w.steps.length = w.i + 1;
    pushMove(w.steps, pos, MAP.homeDoor);
    return toast('글루미가 집으로 돌아간다');
  }
  if (cancelVisit(place)) return toast(`${PLACE_NAME[place]} 들르기를 취소했다`);
  const base = { '순종적': .99, '중립': .7, '반항적': .5 }[g.prefs.reaction];
  const p = Math.min(1, base + .1 * (w.refusals[place] || 0));
  if (Math.random() < p) {
    if (!insertVisit(place)) return toast('이제 집으로 돌아가는 중이라 들를 수 없다');
    toast(`${PLACE_NAME[place]}에 들르기로 했다`);
  } else {
    w.refusals[place] = (w.refusals[place] || 0) + 1;
    toast('글루미가 고개를 젓는다');
  }
}

// ───────── 룸 행동 ─────────

function blockedCommon() {
  if (isWalking()) return '글루미는 산책 중이다';
  if (isBathing()) return '씻는 중…';
  if (isAsleep()) return 'sleep';
  return null;
}

// 침대를 누르면 재우고, 자는 중에 다시 누르면 깨운다. 최대 8시간 뒤 스스로 깬다
function toggleSleep() {
  const g = S.g;
  if (isWalking()) return toast('글루미는 산책 중이다');
  if (isBathing()) return toast('씻는 중…');
  if (g.sick) return toast('아파서 이미 누워 있다');
  if (isNight()) return toast('밤잠 중이다 (8시에 일어난다)');
  if (isAsleep()) { g.napUntil = 0; return toast('글루미를 깨웠다'); }
  UI.bubbleOn = false; $('#bubble').style.display = 'none';
  g.napUntil = S.t + 8 * H * 1000;
  toast('글루미를 재웠다 · 침대를 다시 누르면 깨운다');
}

function doTalk() {
  const g = S.g;
  const b = blockedCommon();
  if (b === 'sleep') return say(fresh(TALK.sleep));
  if (b) return toast(b);
  if (g.talk < 1) return toast(`말걸기 충전 중 (${fmtDur((1 - g.talk) * 60)})`);
  g.talk -= 1;
  addTrust(.5);
  setDep(g.dep - .2);
  g.talkLog.push(S.t); g.talkLog = g.talkLog.slice(-10);
  say(talkLine());
}

// 말걸기 대사 표. 모든 문장은 공백·문장부호 빼고 10자 이상 (node check_talk.js 로 검사)
const TALK = {
  sleep: ['쿨쿨… 깊이 잠들어서 대답이 없다.', '쿨쿨… 이불 속에서 작게 뒤척인다.', '새근새근… 숨소리만 조용히 들려온다.', '음냐… 무슨 꿈을 꾸는지 입술을 달싹인다.',
    '이불을 머리끝까지 덮은 채 꼼짝도 하지 않는다.', '자면서도 미간을 살짝 찌푸리고 있다.', '베개를 꼭 끌어안고 깊이 잠들어 있다.', '잠꼬대로 관리인을 한 번 부른 것 같다.'],
  sick: ['머리가 뜨거워서 눈물도 나오지 않아.', '조금만 더 누워 있으면 괜찮아질 거야.', '몸이 으슬으슬 떨려서 이불 밖으로 못 나가겠어.', '그 약은 이제 안 먹고 싶어, 너무 아파.',
    '목이 따끔거려서 말할 때마다 아파.', '천장이 빙글빙글 돌아서 눈을 감고 있을래.', '이마에 손 좀 얹어 줘, 차가워서 좋아.', '아픈 동안에도 눈물은 계속 모아야 하는 거야?',
    '꿈속에서도 계속 열이 나서 힘들었어.', '물 한 모금만 마시고 다시 누울게.',
    '숨 쉴 때마다 가슴이 쌕쌕거려서 무서워.', '이불을 덮어도 덮어도 계속 추워.', '관리인 얼굴이 두 개로 겹쳐 보여.', '아프니까 괜히 누가 옆에 있어 줬으면 좋겠어.',
    '빨리 나아서 다시 창밖 보고 싶어.'],
  sulk1: ['… (대답 없이 창밖만 바라보고 있다)', '… (등을 돌린 채 이불을 끌어당긴다)', '… (못 들은 척 무릎에 얼굴을 묻는다)', '… (힐끗 보더니 다시 고개를 돌려 버린다)',
    '… (입술을 꾹 다문 채 바닥만 내려다본다)'],
  sulk2: ['왜 이제야 왔어, 아니… 이제 됐어.', '나 혼자서 얼마나 기다렸는지 몰라.', '…다시는 안 올 줄 알았단 말이야.', '말 걸어도 소용없어, 나 지금 화났으니까.',
    '바쁘면 안 와도 된다고 생각했지, 그치?', '흥, 이제 와서 다정한 척하지 마.'],
  sulk3: ['…사실은 매일매일 문만 보고 기다렸어.', '이번엔 정말 안 오는 줄 알았어, 다행이다.', '화난 척했는데 사실은 엄청 반가웠어.', '다음엔 오래 비울 거면 미리 말해 줘.',
    '그래도 돌아와 줘서 고마워, 진짜로.'],
  lethargy: ['아무것도 하기 싫고 손가락도 무거워.', '… (멍하니 한곳만 바라보고 있다)', '말하는 것조차 힘들어서 그냥 둬 줘.', '숨 쉬는 것도 일처럼 느껴지는 날이야.',
    '눈을 뜨고 있는 것도 조금 버거운 날이야.', '창밖 눈이 쌓이는 걸 그냥 보고만 있었어.', '대답하고 싶은데 목소리가 잘 안 나와.', '아무 느낌도 없어서 오히려 무서운 것 같아.',
    '오늘 하루가 언제 시작했는지도 모르겠어.', '… (관리인 쪽을 보지만 초점이 맞지 않는다)',
    '… (무릎 사이에 얼굴을 묻고 움직이지 않는다)', '관리인 목소리가 멀리서 들리는 것 같아.', '배도 안 고프고 졸리지도 않고 그냥 텅 비었어.', '일어나야 하는 이유가 하나도 생각 안 나.',
    '… (대답 대신 천천히 눈만 한 번 깜빡인다)', '머릿속에 안개가 잔뜩 낀 것처럼 멍해.', '창문 밖 눈이 녹든 말든 상관없을 것 같아.', '시간이 흐르는 게 느껴지지 않는 날이야.',
    '… (입을 열려다가 그냥 다시 다문다)', '울 힘도 없어서 눈물도 안 나와.'],
  obsess: ['어디 가는 거야, 금방 돌아와야 돼.', '관리인만 있으면 다른 건 하나도 필요 없어.', '내가 잠든 사이에 사라지면 절대 안 돼.', '관리인이 다른 글루미를 보면 싫을 것 같아.',
    '오늘은 어디에도 가지 말고 여기 있어 줘.', '관리인 발소리가 멀어질 때마다 숨이 막혀.', '나 말고 다른 애한테도 이렇게 다정해?', '문 닫히는 소리가 제일 싫은 소리야.',
    '관리인이 없는 시간은 너무 길게 느껴져.', '약속해 줘, 내일도 꼭 와 주겠다고.',
    '관리인 냄새가 남은 담요를 꼭 쥐고 있었어.', '잠깐 안 보여도 심장이 쿵 내려앉아.', '관리인이 늦으면 나쁜 상상만 계속 돼.', '관리인 옆자리는 내 자리라고 정해 뒀어.',
    '나만 봐 줬으면 좋겠어, 욕심인 거 알아.'],
  dirty: ['몸이 끈적끈적해서 빨리 씻고 싶어.', '머리카락이 엉켜서 빗질이 안 되는 것 같아.', '나한테서 이상한 냄새가 나는 것 같아.', '목욕 언제 시켜 줄 거야, 계속 기다렸어.',
    '손톱 밑에 뭐가 잔뜩 껴서 신경 쓰여.', '따뜻한 물에 몸 담그고 싶은 생각뿐이야.', '옷에서 퀴퀴한 냄새가 나서 기분이 별로야.', '이 상태로는 관리인 옆에 가기가 좀 창피해.',
    '거울 보기가 싫을 만큼 꼴이 엉망이야.', '비누 거품 냄새가 갑자기 그리워졌어.',
    '머리를 긁으면 하얀 가루가 떨어져.', '씻지 않으니까 기분까지 꿉꿉해지는 것 같아.', '발바닥이 까매져서 카펫에 자국이 남았어.', '목욕하고 나면 조금은 덜 우울할 것 같아.',
    '따뜻한 수건으로 얼굴만이라도 닦고 싶어.'],
  mem7: ['해가 일곱 번 지는 동안 하나하나 세어 봤어.', '일주일 동안 문소리만 기다리면서 지냈어.', '관리인이 없던 일주일은 한 달처럼 길었어.',
    '매일 밤 오늘은 올까 하고 문 앞에 앉아 있었어.', '혼자 있던 동안 하고 싶은 말을 잔뜩 모아 뒀어.'],
  teaPure: ['아까 마신 정화꽃 차는 쓴맛이 아직도 남아 있어.', '정화꽃 차를 마시면 왜 이렇게 눈물이 날까.', '정화꽃 차를 마신 뒤로 가슴 안쪽이 시큰해.',
    '그 쓴 차를 마시고 나서 한참 울었던 것 같아.', '정화꽃 차는 쓴데 이상하게 또 생각나.', '정화꽃 향이 아직도 코끝에 맴돌고 있어.'],
  teaNormal: ['아까 마신 일반꽃 차 덕분에 속이 따뜻해.', '일반꽃 차는 생각보다 달콤해서 좋았어.', '일반꽃 차 향이 아직 방 안에 남아 있어.',
    '아까 그 차 한 잔 더 마시고 싶어졌어.', '차를 마시니까 손끝까지 따뜻해진 것 같아.', '일반꽃 차는 왠지 봄 냄새가 나는 것 같아.'],
  bench: ['공원 벤치에 눈이 쌓여 있어서 엉덩이가 시렸어.', '공원 벤치에 앉아서 눈 내리는 걸 한참 봤어.', '벤치에 앉아 있으니까 지나가는 사람들이 보였어.',
    '공원 벤치 옆에 누가 눈사람을 만들어 놨더라.', '벤치에서 바라본 하늘은 방에서보다 넓었어.', '공원에서 비둘기가 내 발치까지 다가왔어.'],
  walkNone: ['그냥 동네를 한 바퀴 걷기만 했는데 추웠어.', '산책길에 내 발자국을 세면서 걸어 봤어.', '바깥 공기가 차가워서 코끝이 빨개졌어.', '눈 밟는 소리가 뽀득뽀득해서 재밌었어.',
    '산책하는 내내 아무도 나를 쳐다보지 않았어.', '걷다 보니까 머릿속이 조금은 가벼워졌어.', '골목마다 불 켜진 창문을 몰래 구경했어.', '집에 돌아오는 길이 갈 때보다 짧게 느껴졌어.'],
  suffix: [' 관리인은 오늘 하루 어땠어?', ' 관리인도 그런 생각 해 본 적 있어?', ' 관리인 얘기도 가끔은 듣고 싶어.', ' 관리인은 요즘 잠은 잘 자는 편이야?',
    ' 관리인도 가끔은 울고 싶은 날이 있어?', ' 관리인은 오늘 밥 제대로 챙겨 먹었어?', ' 관리인 손은 왜 항상 따뜻한 거야?', ' 관리인은 어릴 때 어떤 아이였어?',
    ' 관리인 목소리 조금만 더 듣고 싶어.', ' 관리인은 무슨 생각 하면서 여기 와?'],
  // 우울도·신뢰도와 상관없는 혼잣말. 생각 대사 대신 30% 확률로 나온다
  generic: ['창밖 눈송이 하나를 끝까지 눈으로 쫓아가 봤어.', '카펫 무늬가 오늘따라 물결처럼 보여.', '방 안이 너무 조용해서 내 숨소리가 들려.', '손가락으로 창문 김에 동그라미를 그려 봤어.',
    '침대 밑에 먼지 뭉치가 굴러다니고 있더라.', '오늘 아침엔 창틀에 고드름이 길게 달렸어.', '양말이 짝짝이인데 아무도 모를 거야.', '무릎을 끌어안고 있으면 조금 덜 추워.',
    '벽에 비친 그림자랑 한참 눈싸움을 했어.', '문 너머에서 누가 지나가는 소리가 났어.', '머리카락이 자꾸 눈을 찔러서 귀찮아.', '눈 내리는 소리는 생각보다 조용하지 않아.',
    '오늘은 손톱 반달 모양을 하나하나 세어 봤어.', '천장 모서리에 작은 거미줄이 하나 생겼어.', '창문에 이마를 대면 차가워서 정신이 들어.', '어제 꾼 꿈이 기억날 듯 말 듯 해.',
    '바닥에 누워서 보면 방이 훨씬 넓어 보여.', '눈이 그치면 세상이 이상하게 조용해지더라.', '내 그림자가 오늘은 조금 작아 보이는 것 같아.', '가습기 물방울 소리를 들으면서 졸았어.',
    '연구소 냄새는 아직도 옷에 조금 배어 있어.', '창밖 가로등이 깜빡깜빡해서 신경 쓰였어.', '이불 속에 들어가면 세상이 작아지는 느낌이야.', '발끝이 차가워서 양말을 두 겹 신었어.',
    '하루가 길었는지 짧았는지 잘 모르겠어.'],
  // 생각: 우울도 구간별 [신뢰도 50 미만, 50 이상]
  think90: [['녹아버리면 많이 아플까, 아니면 편할까?', '오늘도 눈물이 멈추질 않아서 베개가 젖었어.', '몸이 자꾸 무거워져서 일어나기가 힘들어.', '창문에 비친 내 얼굴이 점점 흐려지는 것 같아.',
    '아무도 내 이름을 부르지 않았으면 좋겠어.', '울다 지쳐서 잠들고, 깨면 또 울어.', '눈을 감으면 연구소 하얀 천장이 보여.', '숨을 쉴 때마다 가슴 안에 물이 차는 것 같아.',
    '오늘이 며칠인지 세는 것도 그만뒀어.', '손끝부터 차갑게 식어 가는 기분이야.', '창밖 눈이 전부 내 눈물 같아서 보기 싫어.', '누가 나를 꺼내 줬으면 좋겠는데 어디서부터인지 모르겠어.',
    '거울 속 내가 나를 미워하는 눈으로 봐.', '아무것도 안 했는데 왜 이렇게 지치는 걸까.', '방 안 공기가 무거워서 숨쉬기가 버거워.'],
    ['관리인 목소리를 들으면 조금은 덜 무서워.', '이렇게 울다가 사라지면 나를 기억해 줄 거야?', '눈물이 멈추지 않아도 괜찮다고 말해 줘.', '오늘은 관리인이 와 줘서 그나마 버틸 만했어.',
    '관리인 손 잡고 있으면 조금 덜 흔들려.', '무서운 꿈을 꿨는데 관리인이 나와서 깼어.', '오늘은 관리인 오는 시간만 기다리면서 버텼어.', '울어도 화내지 않는 사람은 관리인이 처음이야.',
    '내가 녹아도 관리인은 슬퍼해 줄 거야?', '관리인 옆에서는 숨을 조금 더 깊게 쉴 수 있어.', '오늘은 아무 말 안 하고 옆에만 있어 줘.', '관리인이 문 열 때 들어오는 바람이 좋아.',
    '나 많이 무거운 애라서 미안해, 정말로.', '관리인 얼굴 보니까 눈물이 또 나와 버렸어.', '조금만 더 있다가 가면 안 될까, 응?']],
  think50: [['나는 왜 이렇게 울기만 하는 걸까.', '창밖에 눈이 계속 내리는데 그칠 생각이 없나 봐.', '연구소 사람들은 내 눈물만 필요한 거겠지.', '오늘은 천장 무늬를 세면서 시간을 보냈어.',
    '울고 싶지 않은데 눈물이 먼저 나와.', '연구원이 쓰던 펜 소리가 아직 귀에 맴돌아.', '하루 종일 무릎만 끌어안고 앉아 있었어.', '눈물 병이 차는 걸 보면 이상하게 허무해.',
    '오늘은 창문 성에가 꼭 지도처럼 생겼더라.', '나는 여기서 뭘 위해 있는 건지 모르겠어.', '밤이 되면 생각이 너무 많아져서 싫어.', '눈 내리는 걸 보면 시간이 멈춘 것 같아.',
    '오늘은 한 번도 웃지 않은 것 같아.', '나한테 말을 거는 건 관리인밖에 없어.', '조용히 있으면 아무도 신경 안 쓰겠지.'],
    ['관리인이 오면 방이 조금 덜 추운 것 같아.', '오늘 창밖에 새가 한 마리 앉았다가 갔어.', '울고 나면 머릿속이 잠깐은 조용해지더라.', '관리인은 눈 오는 날을 좋아하는 편이야?',
    '관리인이 준 차, 생각보다 나쁘지 않았어.', '오늘은 눈물 말고 다른 것도 해 보고 싶어.', '관리인 오기 전에 머리 정리해 보려고 했어.', '창밖 눈사람한테 이름 붙여 줬어, 비밀이야.',
    '울고 나서 관리인 얼굴 보면 좀 괜찮아져.', '관리인은 내 얘기를 끝까지 들어 줘서 좋아.', '어제보다 오늘이 아주 조금 덜 무거워.', '관리인이 오는 발소리는 이제 구별할 수 있어.',
    '정원에 꽃이 피면 나도 보러 가도 돼?', '관리인한테 물어보고 싶은 게 많아졌어.', '다음에 산책 가면 관리인 몫도 걸어 줄게.']],
  think10: [['내일은 뭘 하면서 하루를 보내야 할까.', '바깥은 생각보다 훨씬 시끄러운 곳이더라.', '요즘은 눈물이 나오는 시간이 줄어든 것 같아.', '창밖 사람들은 다들 어디로 바쁘게 가는 걸까.',
    '오늘은 창밖을 보다가 눈물 대신 하품이 나왔어.', '도서관 책 냄새가 은근히 좋더라.', '눈사람 만드는 사람들을 한참 구경했어.', '요즘은 밤에 잠이 조금 빨리 와.',
    '나도 저 사람들처럼 어딘가로 갈 수 있을까.', '배가 고프다는 느낌이 오랜만에 들었어.', '연구소 생각을 안 한 날이 처음으로 있었어.', '바깥 소리가 예전만큼 무섭지는 않아.',
    '오늘은 창문을 열고 찬바람을 맞아 봤어.', '울지 않고 지나간 오후가 조금 낯설어.', '거울 속 얼굴이 조금 덜 퉁퉁 부어 보여.'],
    ['관리인이랑 같이 동네를 걸어 보고 싶어.', '요즘은 아침에 눈 뜨는 게 조금 덜 싫어.', '카페에서 나던 냄새가 자꾸 생각나더라.', '관리인이 좋아하는 계절은 언제인지 궁금해.',
    '관리인 덕분에 산책길이 이제 안 무서워.', '다음엔 카페에서 관리인이랑 같은 걸 먹고 싶어.', '오늘은 관리인한테 해 줄 얘기를 생각해 뒀어.', '관리인이 웃으면 나도 따라 웃게 돼.',
    '도서관에서 관리인한테 어울리는 책을 찾아봤어.', '눈이 그치면 관리인이랑 공원에 가 보자.', '요즘은 관리인 오는 게 기다려져서 시간이 빨라.', '관리인은 내가 많이 변했다고 생각해?',
    '오늘 거울 보고 처음으로 머리를 빗어 봤어.', '관리인한테 고맙다는 말을 제대로 하고 싶었어.', '나도 언젠가 관리인한테 차를 끓여 줄래.']],
  think1: [['눈물이 잘 안 나오면 나는 이제 뭐가 되는 걸까.', '내 안이 이상할 만큼 조용해서 낯설어.', '연구소에서 나를 다시 데려가 버리면 어떡하지.', '울지 않는 나를 아무도 필요로 하지 않을 것 같아.',
    '울지 않는 내가 진짜 나인지 잘 모르겠어.', '마음이 조용하니까 오히려 불안해져.', '눈물 병이 비어 있는 걸 보면 겁이 나.', '연구소에서 실패작이라고 부를까 봐 무서워.',
    '이렇게 괜찮아져도 되는 건지 모르겠어.', '창밖 사람들 틈에 섞여도 티가 안 날까.', '슬프지 않은 하루를 어떻게 보내야 하지.', '예전의 나를 아무도 기억 못 하면 어쩌지.',
    '이제 와서 내가 할 수 있는 게 있을까.', '조용한 마음이 익숙해지려면 오래 걸릴 것 같아.', '눈이 그친 날엔 왠지 할 일이 없어진 기분이야.'],
    ['눈물이 안 나도 관리인은 나를 봐 줄 거야?', '요즘은 울지 않아도 되는 하루가 신기해.', '밖에 나가서 살게 되면 무슨 일을 해 볼까.', '관리인 덕분에 조용한 마음도 나쁘지 않아.',
    '관리인이랑 같이 있으면 미래가 덜 무서워.', '언젠가 나가서 살게 돼도 놀러 와 줄 거지?', '요즘은 아침마다 오늘 뭐 할지 생각해.', '관리인한테 받은 걸 언젠가 꼭 갚고 싶어.',
    '카페에서 일해 보는 것도 괜찮을 것 같아.', '울지 않아도 여기 있어도 된다고 말해 줘서 고마워.', '다음 계절에는 눈 말고 꽃이 보고 싶어.', '관리인 없이도 잘 지낼 수 있게 연습 중이야.',
    '오늘은 혼자서 산책 계획을 세워 봤어.', '관리인이 처음 왔던 날이 아주 먼 옛날 같아.', '나 이제 웃는 거 조금 자연스럽지 않아?']],
  drinkPure: ['…쓴맛이 혀끝에 오래오래 남아 있어.', '마시자마자 눈가가 뜨거워지는 것 같아.', '이 차는 왜 이렇게 쓰고 차가운 걸까.',
    '목을 넘어가는 순간 눈앞이 뿌옇게 흐려져.', '쓴데도 이상하게 끝까지 다 마시게 돼.', '한 모금 마실 때마다 가슴이 꽉 조여 와.'],
  drinkNormal: ['따뜻해서 손끝까지 천천히 녹는 것 같아.', '은은하고 달큰한 향이 방 안에 퍼지네.', '이 차를 마시니까 마음이 조금 가라앉아.',
    '꽃잎 맛이 살짝 나서 기분이 좋아졌어.', '두 손으로 잔을 감싸고 있으니까 포근해.', '천천히 마실게, 금방 없어지면 아쉬우니까.'],
};

// 최근에 나온 대사를 피해서 고른다. 풀이 다 나왔으면 가장 오래전에 나온 대사를 고른다
function fresh(pool) {
  const seen = S.g.recentLines || (S.g.recentLines = []);   // 오래된 순. 같은 대사는 한 번만 들어 있다
  const left = pool.filter(l => !seen.includes(l));
  const line = left.length ? pick(left) : pool.reduce((a, b) => seen.indexOf(a) < seen.indexOf(b) ? a : b);
  if (seen.includes(line)) seen.splice(seen.indexOf(line), 1);
  seen.push(line);
  if (seen.length > 80) seen.shift();
  return line;
}

// 말걸기 대사 고르기: 상태 대사 > 최근 일(50%) > 생각
function talkLine() {
  const g = S.g;
  if (g.sick) return fresh(TALK.sick);
  if (g.sulk) {
    g.sulkTalks++;
    if (g.sulkTalks === 1) return fresh(TALK.sulk1);
    if (g.sulkTalks === 2) return fresh(TALK.sulk2);
    g.sulk = false; return fresh(TALK.sulk3);
  }
  if (isLethargic()) return fresh(TALK.lethargy);
  if (isObsessed()) return fresh(TALK.obsess);
  if (isDirty()) return fresh(TALK.dirty);
  if (g.mem7) { g.mem7 = false; return fresh(TALK.mem7); }
  let line = null;
  if (Math.random() < .5) {
    const recents = [];
    if (!g.reportTalked && g.report) recents.push('report');
    if (!g.teaTalked && g.lastTea) recents.push('tea');
    const r = recents.length ? pick(recents) : null;
    if (r === 'tea') { g.teaTalked = true; line = pick(g.lastTea === 'pure' ? TALK.teaPure : TALK.teaNormal); }
    if (r === 'report') { g.reportTalked = true; line = reportLine(g.report); }
  }
  if (!line) {
    const d = g.dep;
    const band = d >= 90 ? TALK.think90 : d >= 50 ? TALK.think50 : d >= 10 ? TALK.think10 : TALK.think1;
    line = fresh(Math.random() < .3 ? TALK.generic : band[g.trust >= 50 ? 1 : 0]);
  }
  if (g.trust < 50) return '… ' + line;
  return Math.random() < .3 ? line + fresh(TALK.suffix) : line;
}
function reportLine(rep) {
  if (rep.book) return pick([`도서관에서 『${rep.book.title}』라는 책을 읽어 봤어.`, `『${rep.book.title}』 읽었는데, ${rep.book.genre} 분야 책은 처음 펼쳐 봤어.`]);
  if (rep.food.length) { const f = rep.food[0]; return pick([`카페에서 먹은 ${f.name}, ${f.taste} 맛이 아직 혀에 남아 있어.`, `${f.name} 하나 사 먹었는데 생각보다 맛있었어.`]); }
  if (rep.places.includes('공원 벤치')) return fresh(TALK.bench);
  return fresh(TALK.walkNone);
}

// 목욕 (auto = 글루미가 알아서 씻음)
function doBath(auto) {
  const g = S.g;
  if (!auto) {
    const b = blockedCommon();
    if (b === 'sleep') return say(fresh(TALK.sleep));
    if (b) return toast(b);
    if (g.sick) return say('조금만… 누워 있을게.');
    if (g.bathToday) return toast('목욕은 하루 1회');
    if (isLethargic()) return say('아무것도 하기 싫어. (목욕 거부)');
  }
  g.lastBath = S.t; g.bathToday = true;
  if (UI.tab === 'room') UI.bathAnimUntil = Date.now() + 3000;
  if (auto) toast('글루미가 알아서 씻었다');
}

function teaCheck() {
  const b = blockedCommon();
  if (b === 'sleep') { say(fresh(TALK.sleep)); return false; }
  if (b) { toast(b); return false; }
  if (S.g.sick) { say('조금만… 누워 있을게.'); return false; }
  return true;
}

// 티 버튼: 정원으로 가서 꽃 고르기 모드
function startTea() {
  if (!teaCheck()) return;
  UI.teaMode = true;
  showTab('garden');
}

// 고른 꽃으로 차를 우려 마시게 한다
// 차 연출: 룸으로 돌아와 글루미를 클로즈업 → 찻잔을 들어 마시는 모습(3초) → 딥토크 또는 한마디 → 원래 화면으로
const TEA_ZOOM = 700, TEA_SIP = 3200;
function brewTea(type, slotIndex) {
  if (slotIndex != null) clearSlot(slotIndex); else S.inv[type]--;
  UI.teaMode = false;
  showTab('room');
  const deep = drinkTea(type);   // 효과는 바로 적용한다 (연출 중에 새로고침해도 꽃만 사라지는 일이 없게)
  startCloseup();
  setTimeout(() => { if (UI.closeup) $('#teaLayer').innerHTML = teaCupSVG(type); }, TEA_ZOOM);
  setTimeout(() => {
    if (!UI.closeup) return;   // 연출 중에 다른 탭으로 갔으면 여기서 끝 (딥토크는 다음 차로 미뤄진다)
    $('#teaLayer').innerHTML = '';
    if (deep) runDeep(deep, endCloseup);
    else { say(pick(type === 'pure' ? TALK.drinkPure : TALK.drinkNormal)); UI.closeup.waitBubble = true; }
  }, TEA_ZOOM + TEA_SIP);
}

// 차 효과를 적용하고, 이번에 진행할 딥토크 번호를 돌려준다 (없으면 null)
function drinkTea(type) {
  const g = S.g;
  const deep = nextDeep();
  const mult = isObsessed() || (type === 'pure' && isLethargic()) ? 2 : 1;
  setDep(g.dep + (type === 'pure' ? 3 : -3) * mult);
  addTrust(type === 'pure' ? 1 : 2);
  g.teaCount++; g.lastTea = type; g.teaTalked = false;
  return deep;
}

// 클로즈업: 룸 화면(viewBox)을 글루미 쪽으로 당기고 가장자리를 어둡게, 관리 버튼은 숨긴다
const VIEW_FULL = [0, 0, 360, 640], VIEW_CLOSE = [110, 292, 180, 320];
function startCloseup() {
  UI.closeup = {};
  UI.bubbleOn = false; $('#bubble').style.display = 'none';
  $('#room').classList.add('closeup');
  $('#actions').style.display = 'none';
  tweenView(VIEW_CLOSE, TEA_ZOOM);
}
function endCloseup() {
  if (!UI.closeup) return;
  UI.closeup = null;
  $('#room').classList.remove('closeup');
  $('#teaLayer').innerHTML = '';
  if (UI.tab === 'room') $('#actions').style.display = 'flex';
  tweenView(VIEW_FULL, 600);
}
// 룸 viewBox를 ms 동안 부드럽게 옮긴다
function tweenView(to, ms) {
  const svg = $('#roomSvg'), vb = svg.viewBox.baseVal, from = [vb.x, vb.y, vb.width, vb.height], t0 = performance.now();
  cancelAnimationFrame(UI.viewAnim);
  const step = now => {
    const p = Math.min(1, (now - t0) / ms), e = p < .5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
    svg.setAttribute('viewBox', from.map((v, i) => (v + (to[i] - v) * e).toFixed(2)).join(' '));
    placeBubble();
    if (p < 1) UI.viewAnim = requestAnimationFrame(step);
  };
  UI.viewAnim = requestAnimationFrame(step);
}

function doItem() {
  const b = blockedCommon();
  if (b === 'sleep') return say(fresh(TALK.sleep));
  if (b) return toast(b);
  if (S.g.sick) return say('조금만… 누워 있을게.');
  openModal(`<h3>보관함</h3><p>눈물촉진제 ${S.inv.promoter}개<br><small>30분간 눈물 2배 · 스트레스 +40 · 하루 2번이면 아픔</small></p>`,
    [{ label: '눈물촉진제 먹이기', cls: 'primary', disabled: !S.inv.promoter, fn: givePromoter }, { label: '닫기' }]);
}
function givePromoter() {
  const g = S.g;
  S.inv.promoter--;
  g.promoUntil = S.t + 30 * MIN * 1000;
  g.stress = clamp(g.stress + 40, 0, 100);
  g.promoToday++;
  if (g.promoToday >= 2) {
    const d = new Date(S.t); d.setHours(8, 0, 0, 0);
    if (d.getTime() <= S.t) d.setDate(d.getDate() + 1);
    g.sick = true; g.sickUntil = d.getTime();
    say('머리가 뜨거워… (아픔 상태)');
  } else say('…눈이 따가워.');
}

// ───────── 딥토크 ─────────

// 지금 진행할 딥토크 번호 (없으면 null)
function nextDeep() {
  const g = S.g; if (!g) return null;
  const seen = n => g.seenDeep.includes(n);
  if (!seen(1)) return 1;
  if (g.deep90) return 2;
  if (!seen(3) && g.dep <= 89 && g.trust >= 10) return 3;
  if (!seen(4) && g.reached49) return 4;
  if (!seen(5) && g.reached9) return 5;
  if (!seen(6) && g.reached1) return 6;
  return null;
}

function runDeep(n, done) {
  const g = S.g, G = 'gloomy';
  g.seenDeep.push(n);
  if (n === 2) g.deep90 = false;
  const fav = Object.entries(g.visits).sort((a, b) => b[1] - a[1])[0];
  const scripts = {
    1: ['…차, 고마워.', `나는 글루미 ${g.no}호. 연구소에서 만들어졌어.`, '우는 게 내 일이래. 내 눈물로 꽃이 핀대.', `${S.name}… 관리인이 앞으로 나를 돌봐 주는 거지?`, '…잘 부탁해.'],
    2: ['요즘 몸이 자꾸 물러지는 것 같아.', '눈물이 계속 나와. 멈추질 않아.', '이대로 다 울어 버리면… 나는 물이 되는 걸까.', '…무서운 건지, 편한 건지 모르겠어.'],
    3: ['관리인, 나는 왜 있는 걸까.', '눈물 말고… 내가 쓸모 있는 게 있을까.', '…그냥, 궁금했어.'],
    4: g.trust >= 50
      ? [`요즘 ${fav[1] ? PLACE_NAME[fav[0]] : '동네'}에 자주 가. 거기 있으면 조용해서 좋아.`, g.lastBook ? `『${g.lastBook.title}』도 읽었어. ${g.lastBook.genre} 책.` : '책도 읽어 보고 싶어.', '…나중에 밖에서 살게 되면, 그런 데서 지내고 싶어.']
      : ['좋아하는 걸 찾아보려고 하는 중이야.', '…아직 잘 모르겠지만.'],
    5: g.trust >= 90 ? ['눈물이 거의 안 나와.', '그래도 괜찮아. 관리인 옆에만 있으면.', '…나는 절대 안 떠나.']
      : g.trust >= 50 ? ['눈물이 거의 안 나와. 그럼 난 쓸모가 없어지는 걸까.', '그래도 관리인은 소중해.', '앞으로 뭘 하면서 살아야 할지… 생각해 보고 있어.']
      : ['눈물이 안 나오면, 난 뭐지?', '다른 데서… 내 가치를 찾고 싶어.'],
    6: ['곧 눈물이 다 마를 것 같아.', '그 전에 하나만 물어봐도 돼?'],
  };
  const lines = scripts[n].map(text => ({ who: G, text }));
  if (n === 6) {
    lines.push({ who: G, text: '밖에 나가면… 내가 뭘 했으면 좋겠어?', choices: CHOICES, pick: i => { g.choice = i; } });
    lines.push({ who: G, text: '…응. 기억할게.' });
  }
  dialog(lines, done);
}
const CHOICES = ['눈사람을 만들어 봐', '도서관 책을 전부 읽어 봐', '그냥 천천히 걸어 봐'];
const CHOICE_END = ['…멀리 언덕 위에 작은 눈사람 하나가 보였다.', '…도서관에 매일 오는 조용한 손님이 생겼다고 한다.', '…눈길 위 발자국이 천천히, 멀리 이어졌다.'];

// ───────── 엔딩 ─────────

function checkEnding() {
  const g = S.g;
  if (!g || S.ending) return;
  if (g.dep >= 100) S.ending = 'death';
  else if (g.dep <= 0) S.ending = g.trust >= 90 ? 'dispose' : g.trust < 50 ? 'flee' : 'indep';
}

function runEnding() {
  const g = S.g, type = S.ending;
  const title = { death: '엔딩 · 녹아내림', dispose: '엔딩 · 폐기', flee: '엔딩 · 도망', indep: '엔딩 · 독립' }[type];
  const texts = {
    death: ['글루미의 눈물이 멈추지 않는다.', '몸이 천천히 녹아내린다.', '…방 안에는 작은 물웅덩이만 남았다.'],
    dispose: ['글루미는 더 이상 울지 않는다.', '그래도 관리인 곁을 떠나지 않았다.', '며칠 뒤, 연구소가 글루미를 회수해 갔다.', '…폐기 처리되었다는 통지가 왔다.'],
    flee: ['어느 아침, 방이 비어 있었다.', '글루미는 말없이 떠났다.', '동네 끝에서 비슷한 아이를 봤다는 소문만 들려온다.'],
    indep: ['글루미가 문 앞에 섰다.', `"고마웠어, ${S.name}."`, '글루미는 손을 흔들고 눈길 위로 걸어 나갔다.'],
  }[type];
  if (type !== 'death' && g.choice != null) texts.push(CHOICE_END[g.choice]);
  const lines = texts.map((text, i) => ({ who: title, text, pic: i === 0 ? endingSVG(type) : null }));
  S.records.push({ no: g.no, days: Math.round((dayKey(S.t) - dayKey(g.born)) / 864e5) + 1, ending: title.slice(5), dep: g.dep.toFixed(1), trust: g.trust.toFixed(1), choice: g.choice != null ? CHOICES[g.choice] : '-' });
  dialog(lines, () => {
    S.ending = null;
    S.g = newGloomy();
    save();
    dialog([
      { who: '연구원', text: '새 글루미를 데려왔습니다. 동네와 성과는 그대로입니다.' },
      { who: 'gloomy', text: `…안녕. 나는 글루미 ${S.g.no}호야.` },
      { who: 'gloomy', text: `${S.name}… 관리인이지? 들었어.` },
    ]);
  });
}

// ───────── 인트로·튜토리얼·승급 ─────────

function runIntro() {
  if (!S.g) S.g = newGloomy();
  dialog([
    { who: '연구원', text: '관리인님, 연구소에서 나왔습니다.' },
    { who: '연구원', text: '이 아이가 오늘부터 맡으실 더미인간, 글루미입니다.' },
    { who: '연구원', text: '글루미의 눈물은 가습기에 모여 정원의 꽃을 키웁니다.' },
    { who: '연구원', text: '정화꽃은 동네에 심어 정화율을 올려 주세요. 성과에 따라 크레딧이 지급됩니다.' },
    { who: '연구원', text: '그럼, 잘 부탁드립니다. (연구원이 나간다)' },
    { who: 'gloomy', text: '……' },
    { who: 'gloomy', text: '…안녕. 나는 글루미야.' },
    { who: 'gloomy', text: '너는… 이름이 뭐야?', input: true },
    { who: 'gloomy', text: () => `${S.name}. …기억할게.` },
  ], () => { S.introDone = true; save(); showTutorial('room'); });
}

const TUTORIALS = {
  room: ['여기는 글루미의 방입니다. 글루미는 깨어 있을 때 우울도에 따라 눈물을 흘립니다.', '글루미를 누르면 말을 겁니다. 1분마다 1회 충전(최대 3회). 위쪽 초상화에 마우스를 올리면 상태가 보입니다.', '침대를 누르면 글루미가 잡니다. 자는 동안은 눈물이 나오지 않고 스트레스가 빨리 풀립니다.', '티를 주면 우울도·신뢰도가 변합니다. 정화꽃 차는 우울도↑, 일반꽃 차는 우울도↓.'],
  garden: ['정원입니다. 글루미의 눈물이 가습기에 모입니다.', '정원 곳곳에 꽃이 자동으로 자랍니다(한 번에 최대 10송이, 2시간). 정화꽃은 5송이 중 1송이꼴. 다 자란 꽃 위를 드래그하면 한 번에 수확합니다. 길게 누르면 폐기.', '수확하거나 폐기한 꽃 몫의 새싹은 10초 뒤 다른 자리에 납니다.', '가습기가 빈 채로 6시간이 지나면 꽃이 전부 시듭니다.'],
  town: ['동네입니다. 드래그로 이동, 휠·핀치로 확대합니다. 많이 확대하면 지붕이 투명해집니다.', '보관함에서 꽃을 골라 도로·건물·벤치가 아닌 곳을 누르면 그 자리에 심어집니다. 촘촘하게 원하는 모양으로 심을 수 있습니다. 마른 꽃은 누르면 물을 줍니다. 길게 누르면 뽑습니다.', '건강한 정화꽃은 바로 둘레(집 반 채 정도 거리)를 정화합니다. 동네 곳곳에 퍼뜨려 심으세요.', '건물·공원·꽃에 마우스를 올리면 상세 정보가 나옵니다.', '산책 중에 장소를 누르면 그곳에 들르게 합니다. 지시한 곳 위에는 등불이 뜹니다. 산책 중인 글루미를 누르면 지금 뭘 하는지 보입니다.'],
  lab: ['연구소입니다. 프론트 연구원을 누르면 메뉴가 열립니다.', '매일 처음 오면 출근 보상 10크레딧. 동네 정화율 10%마다 50크레딧.'],
};
function showTutorial(tab) {
  if (S.tut[tab] || !TUTORIALS[tab] || modalOpen()) return;
  S.tut[tab] = true;
  dialog(TUTORIALS[tab].map(text => ({ who: '안내', text })));
}

function runPromotion() {
  S.pendingPromo = false;
  showTab('lab');
  dialog([
    { who: '연구원', text: `관리인님, 동네 정화율이 ${RANK_AT[S.rank - 1]}%를 넘었습니다.` },
    { who: '연구원', text: `오늘부로 ${RANKS[S.rank]}(으)로 승급하셨습니다. 축하드립니다.` },
    { who: '연구원', text: '…앞으로도 글루미를 잘 부탁드립니다.' },
  ]);
}

// ───────── 연구소 ─────────

function labMenu() {
  openModal(`<div class="who">프론트 연구원</div><p>무엇을 도와드릴까요?</p>`, [
    { label: '성과 조회', fn: labStats },
    { label: '아이템 구매', fn: labShop },
    { label: '글루미 기록', fn: labRecords },
    { label: '글루미 교환', fn: () => confirmBox('지금 글루미를 회수하고 새 글루미를 받습니다. 동네·크레딧·직급·보관함은 유지됩니다.', () => { S.g = newGloomy(); toast('새 글루미가 배정됐다'); }) },
    { label: '퇴사 요청', cls: 'danger', fn: () => confirmBox('게임 전체를 초기화합니다.', () => confirmBox('정말로 퇴사하시겠습니까? 되돌릴 수 없습니다.', resetAll)) },
    { label: '닫기' },
  ]);
}
function labStats() {
  const avg = townPurity();
  const next = S.rank < 3 ? `${Math.max(0, RANK_AT[S.rank] - avg).toFixed(1)}%p` : '최고 직급';
  openModal(`<h3>성과 조회</h3><table>
    <tr><td>누적 추출 눈물량</td><td>${Math.floor(S.totalTears).toLocaleString()}방울</td></tr>
    <tr><td>동네 정화율</td><td>${avg.toFixed(1)}%</td></tr>
    <tr><td>직급</td><td>${RANKS[S.rank]}</td></tr>
    <tr><td>다음 승급까지</td><td>${next}</td></tr></table>`, [{ label: '뒤로', fn: labMenu }]);
}
function labShop() {
  const lv = S.hum.level;
  const humBtn = lv < 3
    ? { label: `가습기 확장 ${lv + 1}단계 (${HUM_PRICE[lv]}) · 용량 ${HUM_CAP[lv + 1].toLocaleString()} · 성장 -${(lv + 1) * 10}%`, disabled: S.credits < HUM_PRICE[lv], fn: () => { S.credits -= HUM_PRICE[lv]; S.hum.level++; toast('가습기를 확장했다'); labShop(); } }
    : { label: '가습기 확장 완료', disabled: true };
  openModal(`<h3>아이템 구매</h3><p>보유 크레딧 ${S.credits}</p>`, [
    { label: '눈물촉진제 (30)', disabled: S.credits < 30, fn: () => { S.credits -= 30; S.inv.promoter++; toast('눈물촉진제를 샀다'); labShop(); } },
    humBtn, { label: '뒤로', fn: labMenu }]);
}
function labRecords() {
  const rows = S.records.map(r => `<tr><td>${r.no}호</td><td>Day ${r.days}</td><td>${r.ending}</td><td>${r.dep}% / ${r.trust}</td><td>${esc(r.choice)}</td></tr>`).join('');
  openModal(`<h3>글루미 기록</h3><table><tr><td>번호</td><td>기간</td><td>엔딩</td><td>우울/신뢰</td><td>마지막 답</td></tr>${rows || '<tr><td colspan=5>아직 기록이 없습니다</td></tr>'}</table>`, [{ label: '뒤로', fn: labMenu }]);
}
function resetAll() { resetting = true; localStorage.removeItem(SAVE_KEY); location.reload(); }

// ───────── 사운드 ─────────

// 볼륨은 게임 저장과 따로 둔다 (저장을 초기화해도 유지)
const VOL_KEY = 'gloomy_volume';
const VOL = Object.assign({ bgm: .5, sfx: .7 }, JSON.parse(localStorage.getItem(VOL_KEY) || '{}'));
function applyVolume() {
  $('#bgm').volume = VOL.bgm; $('#sfx').volume = VOL.sfx;
  localStorage.setItem(VOL_KEY, JSON.stringify(VOL));
}
// 브라우저는 사용자가 처음 누르기 전엔 소리를 막는다. 첫 입력에서 BGM을 켠다
function startBgm() { $('#bgm').play().catch(() => {}); }
// 버튼을 누를 때마다 효과음 (연타하면 처음부터 다시)
function buttonSound(e) {
  if (!e.target.closest('button') || !VOL.sfx) return;
  const a = $('#sfx'); a.currentTime = 0; a.play().catch(() => {});
}
function openSettings() {
  const row = (k, name) => `<label class="vol"><span>${name}</span><input type="range" min="0" max="100" data-vol="${k}" value="${Math.round(VOL[k] * 100)}"><b>${Math.round(VOL[k] * 100)}</b></label>`;
  openModal(`<h3>설정</h3>${row('bgm', '음악')}${row('sfx', '효과음')}`, [{ label: '닫기' }]);
  $('#modalBox').querySelectorAll('[data-vol]').forEach(el => el.oninput = () => {
    VOL[el.dataset.vol] = el.value / 100; el.nextElementSibling.textContent = el.value; applyVolume();
  });
}

// ───────── 모달·대화·토스트 ─────────

let modalTap = null;
const modalOpen = () => $('#modal').classList.contains('on');

// 모달을 연다. buttons가 없으면 아무 데나 눌러 onTap
function openModal(html, buttons, onTap) {
  $('#modalBox').innerHTML = html + (buttons ? '<div id="modalBtns"></div>' : '');
  if (buttons) buttons.forEach(b => {
    const el = document.createElement('button');
    el.textContent = b.label; if (b.cls) el.className = b.cls; el.disabled = !!b.disabled;
    el.onclick = e => { e.stopPropagation(); closeModal(); b.fn && b.fn(); };
    $('#modalBtns').appendChild(el);
  });
  modalTap = onTap || null;
  $('#modal').classList.add('on');
}
function closeModal() { $('#modal').classList.remove('on'); modalTap = null; }
function confirmBox(text, yes) { openModal(`<p>${text}</p>`, [{ label: '확인', cls: 'danger', fn: yes }, { label: '취소' }]); }

// 여러 줄 대화. 줄마다 탭해서 넘긴다. choices/input 줄은 버튼·입력으로 넘긴다
function dialog(lines, done) {
  let i = 0;
  const next = () => {
    if (i >= lines.length) { closeModal(); done && done(); return; }
    const L = lines[i++];
    const who = L.who === 'gloomy' ? '글루미' : L.who;
    const text = typeof L.text === 'function' ? L.text() : L.text;
    const head = `${L.pic || ''}<div class="who">${esc(who)}</div><p>${esc(text)}</p>`;
    if (L.choices) openModal(head, L.choices.map((c, ci) => ({ label: c, fn: () => { L.pick(ci); next(); } })));
    else if (L.input) {
      openModal(head + `<input id="nameIn" maxlength="10" placeholder="관리인 이름">`, [{ label: '확인', cls: 'primary', fn: () => { S.name = ($('#nameIn').value || '관리인').trim().slice(0, 10) || '관리인'; next(); } }]);
      setTimeout(() => $('#nameIn') && $('#nameIn').focus(), 50);
    } else openModal(head + '<div class="hint">눌러서 계속 ▸</div>', null, next);
  };
  next();
}

let toastTimer = 0;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.style.display = 'block';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.style.display = 'none', 2200);
}

// 룸에서 글루미가 말풍선으로 말한다
// 룸에서 글루미가 말풍선으로 말한다. 타이핑 효과로 한 글자씩 나오고,
// 누르면 남은 글자가 한 번에 나오며, 다 나온 뒤 누르면 닫힌다
const BUBBLE = { text: '', n: 0, timer: 0 };
function say(text) {
  if (UI.tab !== 'room') showTab('room');
  clearInterval(BUBBLE.timer);
  BUBBLE.text = text; BUBBLE.n = 0; UI.bubbleOn = true;
  $('#bubble').style.display = 'block';
  drawBubble();
  BUBBLE.timer = setInterval(() => { BUBBLE.n++; drawBubble(); if (BUBBLE.n >= BUBBLE.text.length) clearInterval(BUBBLE.timer); }, 45);
}
function drawBubble() {
  const done = BUBBLE.n >= BUBBLE.text.length;
  $('#bubble').innerHTML = esc(BUBBLE.text.slice(0, BUBBLE.n)) + (done ? '<span class="next">▼</span>' : '');
  placeBubble();
}
function bubbleClick() {
  if (!UI.bubbleOn) return;
  if (BUBBLE.n < BUBBLE.text.length) { clearInterval(BUBBLE.timer); BUBBLE.n = BUBBLE.text.length; drawBubble(); }
  else {
    UI.bubbleOn = false; $('#bubble').style.display = 'none';
    if (UI.closeup && UI.closeup.waitBubble) endCloseup();   // 차 한마디를 닫으면 클로즈업도 끝
  }
}
// 말풍선을 글루미 머리 위에 붙인다 (글루미가 없으면 화면 가운데)
function placeBubble() {
  if (!UI.bubbleOn) return;
  const el = $('#bubble'), room = $('#room').getBoundingClientRect(), gl = $('#glLayer').getBoundingClientRect();
  if (!gl.width) { el.style.left = '50%'; el.style.top = '45%'; return; }
  const x = gl.left + gl.width / 2 - room.left;
  el.style.left = clamp(x, el.offsetWidth / 2 + 6, room.width - el.offsetWidth / 2 - 6) + 'px';
  el.style.top = Math.max(gl.top - room.top - 10, el.offsetHeight + 6) + 'px';
}

// ───────── 화면 렌더 ─────────

function showTab(tab) {
  if (tab !== 'room') endCloseup();
  UI.tab = tab;
  if (tab !== 'garden') UI.teaMode = false;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === tab));
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#actions').style.display = tab === 'room' && !UI.closeup ? 'flex' : 'none';
  if (tab === 'town') townResize();
  if (tab === 'lab' && S.introDone && !S.attended) { S.attended = true; S.credits += 10; toast('출근 보상 +10 크레딧'); }
  renderAll();
  if (S.introDone) showTutorial(tab);
}

function renderTop() {
  const d = new Date(S.t), s = new Date(S.startT);
  $('#dateLine').textContent = `시작 ${s.getFullYear()}.${pad(s.getMonth() + 1)}.${pad(s.getDate())} · Day ${dayNum()} · ${pad(d.getHours())}:${pad(d.getMinutes())}${S.speed > 1 ? ` (x${S.speed})` : ''}`;
  $('#credit').textContent = S.credits;
  $('#depVal').textContent = S.g ? S.g.dep.toFixed(1) + '%' : '-';
  $('#trustVal').textContent = S.g ? Math.floor(S.g.trust) : '-';
  $('#depBar').style.width = (S.g ? S.g.dep : 0) + '%';
  $('#trustBar').style.width = (S.g ? S.g.trust : 0) + '%';
  $('#rank').textContent = RANKS[S.rank];
  const g = S.g;
  if (UI.portraitTip && g) setHtml($('#glTip'), gloomyInfo());
  const left = g ? DEEP_MARKS.filter(m => !g.seenDeep.includes(m.n)) : [];
  const marks = left.length ? left.map(m => [m.at, `우울도 ${m.label}: 차를 주면 글루미가 무언가 이야기할 것 같다`])
    : g ? [[0, '우울도 0%: 무슨 일이 일어날 것 같다'], [100, '우울도 100%: 무슨 일이 일어날 것 같다']] : [];
  setHtml($('#depMarks'), marks.map(([at, tip]) => `<span style="left:${at}%" title="${tip}"></span>`).join(''));
}
// 우울도 바의 물음표: 아직 보지 않은 딥토크가 열리는 경계. 다 보고 나면 엔딩 경계(0%·100%)에 물음표가 뜬다
const DEEP_MARKS = [{ n: 6, at: 1, label: '1% 이하' }, { n: 5, at: 9, label: '9% 이하' }, { n: 4, at: 49, label: '49% 이하' }, { n: 2, at: 90, label: '90% 이상' }];

// 지금 글루미가 어떤 자세·표정인지 정한다
function gloomyLook() {
  const g = S.g;
  if (!g || g.walk || isBathing()) return null;
  if (isAsleep() || g.sick) return { pose: 'bed', face: 'sleep' };
  const face = isLethargic() ? 'blank' : moodGood() && !moodBad() && g.stress < 70 ? 'smile' : 'tired';
  const look = g.trust < 10 || (g.trust < 50 && UI.bubbleOn) ? 'away' : 'front';
  return { pose: 'sit', face, look, dirty: isDirty() };   // 깨어 있으면 항상 정면으로 앉아 있다
}

let roomSig = '';
// 내용이 바뀔 때만 innerHTML을 갈아 끼운다 (매 틱 교체하면 버튼 클릭이 씹힌다)
function setHtml(el, html) { if (el._html !== html) { el._html = html; el.innerHTML = html; } }
function renderRoom() {
  const svg = $('#roomSvg');
  if (!svg.firstChild) {
    svg.innerHTML = roomBgSVG() + roomDeviceSVG() + '<rect id="bedHit" x="8" y="424" width="138" height="82" fill="transparent"/><g id="glLayer"></g><g id="teaLayer"></g><g id="fxLayer"></g>';
    svg.querySelector('#snowLayer').innerHTML = sleetSVG(90);
  }
  const L = gloomyLook();
  const sig = JSON.stringify(L) + isBathing();
  if (sig !== roomSig) {
    roomSig = sig;
    let gl = '';
    if (L) {
      const pos = L.pose === 'bed' ? 'translate(46 446) scale(.75)' : 'translate(200 552) scale(1.15)';
      gl = `<g transform="${pos}">${gloomySVG(L.pose, L.face, L.look, L.dirty)}</g>`;
    } else if (isBathing()) {
      gl = `<g class="bubbles">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${170 + i * 12}" cy="${500 - (i % 3) * 18}" r="${8 + i % 3 * 3}" fill="#cfe8ff" opacity=".6" style="animation-delay:-${i * .3}s"/>`).join('')}</g><text x="200" y="440" text-anchor="middle" fill="#cfe8ff" font-size="14">씻는 중…</text>`;
    }
    $('#glLayer').innerHTML = gl;
    document.querySelectorAll('#glLayer .pupil').forEach(p => p.style.transform = GAZE.t);
  }
  placeBubble();
  const g = S.g; if (!g) return;
  const st = g.walk ? `산책 중… 남은 ${fmtMS(walkRemain())} (동네 탭에서 보기)` : isAsleep() ? (isNight() ? '밤잠 (0~8시)' : '자는 중') : g.sick ? '아픔' : g.sulk ? '삐짐' : '';
  $('#roomStatus').textContent = st;
  $('#roomReturn').style.display = g.walk ? 'block' : 'none';
  // 제습기: 물높이 = 가습기 잔량, 글루미가 눈물을 흘리는 동안 관에 물이 흐른다
  const ratio = S.hum.drops / HUM_CAP[S.hum.level], lv = $('#roomLevel');
  lv.setAttribute('height', (38 * ratio).toFixed(1)); lv.setAttribute('y', (619 - 38 * ratio).toFixed(1));
  $('#roomFlow').style.display = !g.walk && !isAsleep() && !g.sick && tearPeriod() ? '' : 'none';
  $('#btnWalk .sub').textContent = g.walk ? fmtMS(walkRemain()) : g.walkCharge >= 1 ? '●' : fmtMS((1 - g.walkCharge) * 600);
  $('#btnBath .sub').textContent = g.bathToday ? '✓' : '';
}

// 시선: 평소엔 한쪽 옆으로 쏠린 멍한 눈. 가끔(15%) 잠깐 관리인(정면)을 보고, 드물게 반대쪽으로 옮긴다
const GAZE = { side: 1, t: '' };   // t = 지금 눈동자 위치 (다시 그릴 때 이어 붙인다)
function gazeLoop() {
  let dx, dy, next;
  if (Math.random() < .15) { dx = 0; dy = 0; next = 900 + Math.random() * 800; }
  else {
    if (Math.random() < .1) GAZE.side *= -1;
    dx = GAZE.side * (2.4 + Math.random() * .7); dy = -.3 + Math.random() * .8;
    next = 2500 + Math.random() * 3500;
  }
  GAZE.t = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
  document.querySelectorAll('#glLayer .pupil').forEach(p => p.style.transform = GAZE.t);
  setTimeout(gazeLoop, next);
}
// 눈 깜빡임: 2~6초마다 한 번, 가끔 두 번 연달아
function blinkLoop() {
  blinkOnce();
  if (Math.random() < .2) setTimeout(blinkOnce, 240);
  setTimeout(blinkLoop, 2000 + Math.random() * 4000);
}
function blinkOnce() {
  const b = document.querySelector('#glLayer .blink'); if (!b) return;
  b.style.display = 'inline';
  setTimeout(() => { b.style.display = 'none'; }, 120);
}

// 눈물 한 방울 떨어지는 연출
function tearAnim() {
  const L = gloomyLook();
  if (!L || L.pose !== 'sit') return;
  const fx = $('#fxLayer'); if (!fx) return;
  const x = Math.random() < .5 ? 191 : 207;   // 일러스트 두 눈 바로 밑
  fx.insertAdjacentHTML('beforeend', `<circle class="tearfall" cx="${x}" cy="401" r="2" fill="#9fc3ff"/>`);
  const el = fx.lastChild; setTimeout(() => el.remove(), 1000);
}

function renderGarden() {
  const gt = growTime();
  const banner = $('#teaBanner');
  banner.style.display = UI.teaMode ? 'flex' : 'none';
  if (UI.teaMode) setHtml(banner, `차로 우릴 꽃을 고르세요 (다 자란 꽃 또는 보관함)
    <button data-tea="pure" ${S.inv.pure ? '' : 'disabled'}>보관함 정화꽃 ${S.inv.pure}</button>
    <button data-tea="normal" ${S.inv.normal ? '' : 'disabled'}>보관함 일반꽃 ${S.inv.normal}</button>
    <button data-tea="cancel">취소</button>`);
  const svg = $('#gardenSvg');
  if (!svg.firstChild) svg.innerHTML = gardenBgSVG() + '<g id="slots"></g>' + humidifierSVG();
  // 꽃은 상태가 바뀔 때만 다시 그린다 (새싹 크기는 5% 단위). 남은 시간 글자는 매 틱 바뀌므로 라벨만 따로 갱신
  // 빈 자리는 그리지 않는다. 멀리(위) 있는 꽃부터 그린다
  setHtml($('#slots'), S.garden.map((s, i) => [s, i]).filter(([s]) => s).sort(([a], [b]) => GARDEN_SPOTS[a.spot][1] - GARDEN_SPOTS[b.spot][1]).map(([s, i]) => {
    const adult = slotAdult(s);
    return gardenFlowerSVG(i, { spot: s.spot, type: s.type, look: s.look, wilted: s.wilted, adult, p: Math.floor(s.grown / gt * 20) / 20 }, UI.teaMode && adult);
  }).join(''));
  if (UI.tipSlot != null) $('#slotTip').innerHTML = UI.tipSlot === 'hum' ? humInfo() : slotInfo(UI.tipSlot);
  if (Date.now() > UI.slotMsgUntil) $('#slotMsg').textContent = '';
  const cap = HUM_CAP[S.hum.level], d = S.hum.drops, ratio = d / cap;
  const lv = $('#humLevel'); lv.setAttribute('height', (38 * ratio).toFixed(1)); lv.setAttribute('y', (617 - 38 * ratio).toFixed(1));
  $('#mist').style.display = d > 0 && S.garden.some(s => s && !s.wilted) ? '' : 'none';
  $('#inv').textContent = `보관함: 정화꽃 ${S.inv.pure} · 일반꽃 ${S.inv.normal} · 눈물촉진제 ${S.inv.promoter}`;
}

// 가습기 상세 정보 (마우스를 올리면 보임)
function humInfo() {
  const cap = HUM_CAP[S.hum.level], d = S.hum.drops, using = S.garden.some(s => s && !s.wilted);
  return `<b>눈물 가습기</b> (확장 ${S.hum.level}단계)<br>${Math.floor(d).toLocaleString()} / ${cap.toLocaleString()}방울 (${(d / cap * 100).toFixed(1)}%)<br>다 쓰기까지 ${using && d > 0 ? fmtDur(d / 900 * H) : '--:--:--'}${d <= 0 ? `<br><span style="color:#f99">빈 지 ${fmtDur(S.hum.emptyFor)} (6시간이면 전부 시듦)</span>` : ''}`;
}

// 정원 칸 상세 정보 (마우스를 올리면 보임)
function slotInfo(i) {
  const s = S.garden[i];
  if (!s) return '<b>수확함</b>';
  if (s.wilted) return '<b>시든 꽃</b><br>상태: 시듦 (가습기가 6시간 비어 있었음)<br>수확 불가 · 길게 눌러 뽑기';
  if (!slotAdult(s)) {
    const pct = (s.grown / growTime() * 100).toFixed(0);
    return `<b>새싹</b><br>종류: 아직 모름 (다 자라면 판명)<br>상태: ${S.hum.drops > 0 ? '성장 중' : '성장 멈춤 (가습기 빔)'} ${pct}%<br>남은 시간: ${fmtDur(growTime() - s.grown)}`;
  }
  return s.type === 'pure'
    ? '<b>정화꽃</b><br>상태: 다 자람 · 드래그해서 수확<br>동네에 심기: 반경 1칸 정화 (시간당 +0.5%p)<br>차: 우울도 +3, 신뢰도 +1'
    : '<b>일반꽃</b><br>상태: 다 자람 · 드래그해서 수확<br>동네에 심기: 꾸미기용 (효과 없음)<br>차: 우울도 -3, 신뢰도 +2';
}
// 글루미 상세 정보 (마우스를 올리면 보임). 취향·관심 분야는 산책에서 알아낸 것만 보인다
function gloomyInfo() {
  const g = S.g, known = g.known || (g.known = { tastes: [], genre: false });
  const state = isAsleep() ? '자는 중' : g.sick ? '아픔' : g.sulk ? '삐짐' : isLethargic() ? '무기력' : isObsessed() ? '집착' : '깨어 있음';
  const mood = moodBad() ? '나쁨' : moodGood() && g.stress < 70 ? '좋음' : '보통';
  const clean = isDirty() ? '<span style="color:#f99">더러움</span>' : `깨끗함 (목욕 후 ${fmtDur((S.t - g.lastBath) / 1000).slice(0, 5)})`;
  const talk = '●'.repeat(Math.floor(g.talk)) + '○'.repeat(3 - Math.floor(g.talk));
  const row = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  return `<b>글루미 ${g.no}호</b><table>${row('상태', state)}${row('기분', mood)}${row('위생', clean)}${row('스트레스', Math.round(g.stress))}${row('말걸기', talk)}
    ${row('좋아하는 맛', known.tastes.length ? known.tastes.join(', ') : '???')}${row('관심 분야', known.genre ? g.prefs.genre : '???')}
    ${row('최근 읽은 책', g.lastBook ? `『${esc(g.lastBook.title)}』` : '없음')}</table>`;
}
function slotMsg(text) { $('#slotMsg').textContent = text; UI.slotMsgUntil = Date.now() + 3000; }

function renderLab() { const svg = $('#labSvg'); if (!svg.firstChild) svg.innerHTML = labSVG(); }

function renderAll() {
  renderTop();
  if (UI.tab === 'room') renderRoom();
  if (UI.tab === 'garden') renderGarden();
  if (UI.tab === 'lab') renderLab();
  if (UI.tab === 'town') renderTownHud();
  if ($('#dev').classList.contains('on')) renderDevVals();
}

// ───────── 입력 ─────────

// 탭/길게 누르기 구분 (길게 = 550ms)
// 정원 입력: 꽃 위를 드래그하면 지나간 다 자란 꽃을 한 번에 수확 (나메코 재배키트식).
// 그냥 누르면 그 꽃 하나 처리(수확·차 고르기·안내), 길게 누르면 폐기. 차 고르기 중에는 드래그 수확을 막는다
function bindGardenInput() {
  const svg = $('#gardenSvg');
  let down = null, timer = 0, count = 0;
  const slotAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY), g = el && el.closest('#gardenSvg .slot'); return g ? +g.dataset.i : null; };
  const harvest = i => { const s = S.garden[i]; if (!slotAdult(s)) return; S.inv[s.type]++; clearSlot(i); count++; };
  svg.addEventListener('pointerdown', e => {
    svg.setPointerCapture(e.pointerId);
    down = { x: e.clientX, y: e.clientY, i: slotAt(e), moved: false }; count = 0;
    clearTimeout(timer);
    if (down.i != null) timer = setTimeout(() => {
      if (down && !down.moved && S.garden[down.i]) { clearSlot(down.i); toast('꽃을 폐기했다'); renderGarden(); }
      down = null;
    }, 550);
  });
  svg.addEventListener('pointermove', e => {
    if (!down) return;
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down.moved = true; clearTimeout(timer); if (!UI.teaMode && down.i != null) harvest(down.i); }
    if (!down.moved || UI.teaMode) return;
    const i = slotAt(e), before = count;
    if (i != null) harvest(i);
    if (count > before) renderGarden();
  });
  const up = () => {
    clearTimeout(timer);
    if (!down) return;
    if (!down.moved && down.i != null) tapSlot(down.i);
    else if (count) slotMsg(`${count}송이를 수확해 보관함에 넣었다`);
    down = null; renderGarden();
  };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
}
// 꽃 하나를 눌렀을 때: 차 고르기 중이면 그 꽃으로 차, 다 자랐으면 수확, 아니면 이유 안내
function tapSlot(i) {
  const s = S.garden[i]; if (!s) return;
  if (s.wilted) return slotMsg('시든 꽃은 수확할 수 없다 · 길게 눌러 뽑기');
  if (!slotAdult(s)) return slotMsg(`아직 자라는 중이다 · 남은 시간 ${fmtDur(growTime() - s.grown)}`);
  if (UI.teaMode) return brewTea(s.type, i);
  S.inv[s.type]++; clearSlot(i);
  slotMsg(`${s.type === 'pure' ? '정화꽃' : '일반꽃'}을 수확해 보관함에 넣었다`);
}

function bindUI() {
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => showTab(b.dataset.tab));
  $('#btnBath').onclick = () => doBath(false);
  $('#btnWalk').onclick = startWalk;
  $('#btnTea').onclick = startTea;
  $('#btnItem').onclick = doItem;
  $('#btnSettings').onclick = openSettings;
  document.addEventListener('pointerdown', startBgm, { once: true });
  document.addEventListener('click', buttonSound, true);
  $('#modal').onclick = () => { if (modalTap) modalTap(); };
  // 룸 클릭: 말풍선 타이핑 중이면 마저 띄우고, 침대면 재우기/깨우기, 글루미면 말걸기, 그 밖은 말풍선 닫기
  $('#room').addEventListener('click', e => {
    if (e.target.closest('#roomReturn')) return;
    if (UI.closeup) return bubbleClick();   // 차 연출 중에는 말풍선 넘기기만
    if (UI.bubbleOn && BUBBLE.n < BUBBLE.text.length) return bubbleClick();
    const L = gloomyLook(), onGloomy = e.target.closest('#glLayer');
    if (e.target.closest('#bedHit') || (onGloomy && L && L.pose === 'bed' && !S.g.sick)) return toggleSleep();
    if (onGloomy) return doTalk();
    bubbleClick();
  });
  // 상단 초상화에 마우스를 올리면 글루미 상세 정보 (초상화 바로 아래)
  $('#portrait').addEventListener('mouseenter', () => {
    if (!S.g) return;
    const tip = $('#glTip'), r = $('#portrait').getBoundingClientRect(), app = $('#app').getBoundingClientRect();
    tip.innerHTML = gloomyInfo(); tip.style.display = 'block';
    tip.style.left = (r.left - app.left) + 'px'; tip.style.top = (r.bottom - app.top + 6) + 'px';
    UI.portraitTip = true;
  });
  $('#portrait').addEventListener('mouseleave', () => { $('#glTip').style.display = 'none'; UI.portraitTip = false; });
  $('#teaBanner').onclick = e => {
    const t = e.target.dataset.tea; if (!t) return;
    if (t === 'cancel') { UI.teaMode = false; showTab('room'); } else brewTea(t, null);
  };
  bindGardenInput();
  // 꽃·가습기에 마우스를 올리면 상세 정보
  $('#gardenSvg').addEventListener('mousemove', e => {
    const el = e.target.closest('.slot'), hum = e.target.closest('#humDev'), tip = $('#slotTip');
    if (!el && !hum) { UI.tipSlot = null; tip.style.display = 'none'; return; }
    UI.tipSlot = el ? +el.dataset.i : 'hum';
    tip.innerHTML = el ? slotInfo(UI.tipSlot) : humInfo(); tip.style.display = 'block';
    const r = $('#garden').getBoundingClientRect();
    tip.style.left = Math.min(e.clientX - r.left + 12, r.width - 230) + 'px';
    tip.style.top = Math.max(6, Math.min(e.clientY - r.top + 14, r.height - tip.offsetHeight - 6)) + 'px';
  });
  $('#gardenSvg').addEventListener('mouseleave', () => { UI.tipSlot = null; $('#slotTip').style.display = 'none'; });
  $('#returnBtn').onclick = returnNow;
  $('#roomReturn').onclick = returnNow;
  $('#labSvg').addEventListener('click', e => { if (e.target.closest('#front')) labMenu(); });
  $('#devBtn').onclick = () => { $('#dev').classList.toggle('on'); renderDev(); };
  window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else resumeFromHidden(); });
}

// 탭이 백그라운드였다가 돌아오면 그 사이 현실 시간을 오프라인 경과로 처리한다
function resumeFromHidden() {
  const gap = Date.now() - S.lastReal;
  if (gap > 5000) { catchUp(gap); lastFrame = Date.now(); }
}

// ───────── 개발 패널 ─────────

function renderDev() {
  $('#dev').innerHTML = `
  <h4>배속</h4><div class="g">${[1, 10, 60, 600].map(v => `<button data-dev="speed" data-v="${v}">x${v}</button>`).join('')}</div>
  <h4>시간 이동 (오프라인 경과로 처리)</h4><div class="g">${[[H, '+1시간'], [DAY, '+1일'], [3 * DAY, '+3일'], [7 * DAY, '+7일']].map(([v, l]) => `<button data-dev="skip" data-v="${v}">${l}</button>`).join('')}</div>
  <h4>수치</h4>
  <label>우울도 <input type="range" min="0" max="100" step="1" data-dev="dep"></label>
  <label>신뢰도 <input type="range" min="0" max="100" step="1" data-dev="trust"></label>
  <label>스트레스 <input type="range" min="0" max="100" step="1" data-dev="stress"></label>
  <div class="g"><button data-dev="dirty">더럽게</button><button data-dev="clean">깨끗하게</button><button data-dev="credit">크레딧 +100</button><button data-dev="humFull">가습기 가득</button><button data-dev="humEmpty">가습기 비우기</button><button data-dev="talk">말걸기 충전</button><button data-dev="walk">산책 충전</button></div>
  <h4>상태 강제</h4><div class="g"><button data-dev="sulk">삐짐</button><button data-dev="sick">아픔</button><button data-dev="nap">20분 재우기</button><button data-dev="sleep">깨울 때까지 재우기</button><button data-dev="wake">깨우기</button><button data-dev="autoSleep">자동 수면 ${S.autoSleep ? '켜짐' : '꺼짐'}</button></div>
  <h4>꽃</h4><div class="g"><button data-dev="grow">정원 즉시 성장</button><button data-dev="pure">정화꽃 +5</button><button data-dev="normal">일반꽃 +5</button><button data-dev="promo">촉진제 +1</button><button data-dev="heat">동네 정화도 표시</button><button data-dev="purity">동네 정화도 +10</button></div>
  <h4>저장</h4><div class="g"><button class="danger" data-dev="reset">저장 초기화</button><button data-dev="close">닫기</button></div>
  <h4>숨은 값</h4><div id="devVals"></div>`;
  ['dep', 'trust', 'stress'].forEach(k => { const el = $(`#dev [data-dev="${k}"]`); el.value = S.g ? S.g[k] : 0; });
  renderDevVals();
}

function renderDevVals() {
  const g = S.g; if (!g || !$('#devVals')) return;
  $('#devVals').textContent =
    `우울 ${g.dep.toFixed(1)} 신뢰 ${g.trust.toFixed(1)} 스트레스 ${g.stress.toFixed(1)}
위생 ${isDirty() ? '더러움' : '양호'} (목욕 후 ${fmtDur((S.t - g.lastBath) / 1000)})
기분 ${moodGood() && !moodBad() ? '좋음' : moodBad() ? '나쁨' : '보통'} · 수면 ${isAsleep() ? 'Y' : 'N'} · 아픔 ${g.sick} · 삐짐 ${g.sulk}(${g.sulkTalks})
무기력 ${isLethargic()} · 집착 ${isObsessed()} · 촉진제 ${S.t < g.promoUntil ? fmtDur((g.promoUntil - S.t) / 1000) : '-'} (오늘 ${g.promoToday})
눈물 주기 ${tearPeriod() || '-'}초 · 다음 딥토크 #${nextDeep() || '-'} · 본 것 [${g.seenDeep}]
성향: 맛[${g.prefs.tastes.join(',') || '없음'}] 분야 ${g.prefs.genre} 반응 ${g.prefs.reaction}
동네 정화율 ${townPurity().toFixed(2)}% · 심은 꽃 ${S.town.flowers.length}`;
}

function bindDev() {
  $('#dev').addEventListener('input', e => {
    const k = e.target.dataset.dev; if (!S.g) return;
    if (k === 'dep') setDep(+e.target.value);
    if (k === 'trust' || k === 'stress') S.g[k] = +e.target.value;
  });
  $('#dev').addEventListener('click', e => {
    const k = e.target.dataset.dev; if (!k) return;
    const g = S.g, v = +e.target.dataset.v;
    const acts = {
      speed: () => { S.speed = v; },
      skip: () => { catchUp(v * 1000); },
      dirty: () => { g.lastBath = S.t - 25 * H * 1000; },
      clean: () => { g.lastBath = S.t; },
      credit: () => { S.credits += 100; },
      humFull: () => { S.hum.drops = HUM_CAP[S.hum.level]; },
      humEmpty: () => { S.hum.drops = 0; },
      talk: () => { g.talk = 3; }, walk: () => { g.walkCharge = 1; },
      sulk: () => { g.sulk = true; g.sulkTalks = 0; },
      sick: () => { g.promoToday = 1; givePromoter(); S.inv.promoter++; },
      nap: () => { g.napUntil = S.t + 20 * MIN * 1000; }, wake: () => { g.napUntil = 0; },
      sleep: () => { g.napUntil = S.t + 365 * DAY * 1000; },
      autoSleep: () => { S.autoSleep = !S.autoSleep; renderDev(); },
      grow: () => { S.garden.forEach(s => { if (s && !s.wilted) s.grown = growTime(); }); },
      pure: () => { S.inv.pure += 5; }, normal: () => { S.inv.normal += 5; }, promo: () => { S.inv.promoter++; },
      heat: () => { UI.heat = !UI.heat; },
      purity: () => { S.town.purity = S.town.purity.map((p, i) => MAP.type[i] === 3 ? 0 : Math.min(100, p + 10)); townStep(0); },
      reset: () => confirmBox('저장을 지웁니다.', resetAll),
      close: () => $('#dev').classList.remove('on'),
    };
    acts[k] && acts[k]();
    renderAll();
  });
}

// ───────── 메인 루프 ─────────

let lastFrame = Date.now(), lastSave = 0;

function tick() {
  const now = Date.now(), realDt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (S.introDone && !S.ending) simulate(realDt * S.speed);
  if (S.g) checkEnding();
  if (!modalOpen() && S.introDone && !UI.closeup) {
    if (S.ending) runEnding();
    else if (S.pendingPromo) runPromotion();
    else if (S.pendingReport && UI.tab === 'room' && !isWalking()) showReport();
  }
  renderAll();
  if (now - lastSave > 3000) { lastSave = now; save(); }
}

function showReport() {
  const r = S.pendingReport; S.pendingReport = null;
  const food = r.food.length ? r.food.map(f => f.name).join(', ') + ` (${r.spent} 크레딧)` : '없음';
  const book = r.book ? `『${esc(r.book.title)}』 (${r.book.genre})` : '없음';
  openModal(`<h3>산책 리포트</h3><table><tr><td>들른 곳</td><td>${r.places.join(', ') || '없음 (한 바퀴만 걸음)'}</td></tr><tr><td>읽은 책</td><td>${book}</td></tr><tr><td>먹은 것</td><td>${food}</td></tr></table><p style="font-size:13px;margin-top:6px">${r.early ? '중간에 복귀함 · 우울도 변화 없음' : '우울도 -1'}</p>`, [{ label: '확인' }]);
}

function boot() {
  S = load();
  const fresh = !S;
  if (fresh) S = newState();
  townInit();
  bindUI(); bindDev(); applyVolume();
  if (S.g && !S.g.known) S.g.known = { tastes: [], genre: false };   // 예전 저장 호환
  while (S.garden.length < 10) S.garden.push(null);   // 예전 저장 호환 (인큐베이터 5칸 → 정원 10송이)
  if (!S.gardenWait) S.gardenWait = Array(10).fill(0);
  S.garden.forEach(s => { if (s && s.spot == null) s.spot = freeSpot(); });
  if (!fresh) catchUp(Date.now() - S.lastReal);
  if (S.g) S.g.walk = S.g.walk || null;
  showTab('room');                 // 다시 접속하면 항상 룸에서 시작
  if (!S.introDone) runIntro();
  lastFrame = Date.now();
  setInterval(tick, 100);
  gazeLoop(); setTimeout(blinkLoop, 2500);
}
window.addEventListener('load', boot);
