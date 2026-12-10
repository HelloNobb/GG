// 임시 아트: 도형 조합으로 만든 SVG 문자열. 실제 에셋이 나오면 이 파일만 이미지로 바꾼다.

// 캐릭터는 선화 스타일: 흰 피부·흰 머리에 가는 검은 선, 옷만 검게 칠한다
const LINE = '#15151f', SKIN = '#f4f2ee', HAIR = '#a8a29b', SWEATER = '#14141b', SHADE = '#c9c6cf';

// 외곽선 있는 가는 팔다리: 검은 굵은 선 위에 피부색 선을 겹친다
function limb(d, w) {
  return `<path d="${d}" stroke="${LINE}" stroke-width="${w + 2.4}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" stroke="${SKIN}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const ln = (d, w = 1.2, op = 1) => `<path d="${d}" stroke="${LINE}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;

// 헝클어진 직모 단발 뒷머리: 턱선 근처에서 가닥이 제각각 갈라지고 끝이 바깥으로 뻗친다 (cy = 머리 중심)
function hairBack(cy) {
  const y = v => cy + v;
  const d = `M0 ${y(-31)} C14 ${y(-32)} 25 ${y(-25)} 26 ${y(-11)} Q27 ${y(1)} 28 ${y(8)} Q30 ${y(14)} 32 ${y(18)} Q27 ${y(15)} 26 ${y(13)} ` +
    `Q27 ${y(19)} 27 ${y(24)} Q23 ${y(19)} 21 ${y(16)} Q20 ${y(21)} 19 ${y(25)} Q16 ${y(19)} 15 ${y(14)} L0 ${y(12)} L-15 ${y(14)} ` +
    `Q-16 ${y(20)} -18 ${y(24)} Q-20 ${y(18)} -22 ${y(15)} Q-24 ${y(21)} -27 ${y(23)} Q-26 ${y(16)} -27 ${y(12)} Q-30 ${y(15)} -33 ${y(14)} ` +
    `Q-28 ${y(8)} -27 ${y(0)} C-26 ${y(-25)} -14 ${y(-32)} 0 ${y(-31)} Z`;
  return `<path d="${d}" fill="${HAIR}" stroke="${LINE}" stroke-width="1.4" stroke-linejoin="round"/>` +
    ln(`M23 ${y(-14)} Q25 ${y(2)} 27 ${y(20)} M19 ${y(-4)} Q20 ${y(8)} 20 ${y(22)} M-23 ${y(-14)} Q-25 ${y(2)} -25 ${y(20)} M-19 ${y(-3)} Q-19 ${y(9)} -19 ${y(21)}`, .65, .55);
}

// 앞머리: 끝이 살짝 휘며 길이가 제각각인 가닥. 눈을 살짝 덮는다
function hairFront(cy) {
  const y = v => cy + v;
  const d = `M-24 ${y(-10)} C-23 ${y(-28)} -12 ${y(-32)} 0 ${y(-32)} C13 ${y(-32)} 24 ${y(-27)} 25 ${y(-10)} ` +
    `Q24 ${y(-3)} 23 ${y(4)} Q21 ${y(-2)} 19 ${y(-4)} Q18 ${y(0)} 17 ${y(2)} Q15 ${y(-4)} 13 ${y(-7)} Q11 ${y(-3)} 10 ${y(-1)} Q8 ${y(-6)} 6 ${y(-9)} ` +
    `Q4 ${y(-4)} 2 ${y(1)} Q0 ${y(-6)} -2 ${y(-10)} Q-4 ${y(-6)} -5 ${y(-3)} Q-7 ${y(-6)} -9 ${y(-8)} Q-11 ${y(-3)} -12 ${y(1)} ` +
    `Q-14 ${y(-5)} -16 ${y(-6)} Q-18 ${y(-1)} -19 ${y(3)} Q-21 ${y(-3)} -22 ${y(-5)} Q-23 ${y(-7)} -24 ${y(-10)} Z`;
  return `<path d="${d}" fill="${HAIR}" stroke="${LINE}" stroke-width="1.3" stroke-linejoin="round"/>` +
    ln(`M-1 ${y(-29)} Q1 ${y(-15)} 2 ${y(-2)} M5 ${y(-29)} Q9 ${y(-18)} 10 ${y(-3)} M11 ${y(-27)} Q16 ${y(-15)} 17 ${y(-1)} M-6 ${y(-29)} Q-9 ${y(-16)} -12 ${y(-1)} M-12 ${y(-26)} Q-17 ${y(-14)} -19 ${y(1)}`, .6, .5) +
    ln(`M-2 ${y(-31)} q-2 -3 -1 -5 M3 ${y(-32)} q1 -2 3 -3`, .6, .7);   // 정수리에서 뻗친 가닥
}

// 얼굴형: 갸름한 달걀형에 뾰족한 턱. 오른쪽 귀가 머리카락 사이로 살짝 보인다
function faceShape(cy) {
  return `<path d="M17 ${cy - 1} q5 -2 5 4 q0 5 -5 5" fill="${SKIN}" stroke="${LINE}" stroke-width="1"/>` +
    `<path d="M-17 ${cy - 6} Q-18 ${cy + 13} -8 ${cy + 21} Q0 ${cy + 26} 8 ${cy + 21} Q18 ${cy + 13} 17 ${cy - 6} Q16 ${cy - 24} 0 ${cy - 25} Q-16 ${cy - 24} -17 ${cy - 6}Z" fill="${SKIN}" stroke="${LINE}" stroke-width="1.3"/>` +
    ln(`M-6 ${cy + 22.5} Q0 ${cy + 26.5} 6 ${cy + 22.5}`, 1.6, .9);   // 턱선은 조금 진하게
}

// 얼굴: face = smile | tired | blank | sick | sleep, look = front | away
// 넓은 흰자에 점 같은 작은 눈동자, 진한 눈 밑 그늘. 양쪽 눈 크기가 살짝 다르다
function faceParts(cx, cy, face, look) {
  let s = '';
  const off = look === 'away' ? 3.5 : 0, ey = cy + 4;
  const eyes = [[-8.5, 7, 5.6], [9.5, 6.4, 5.1]];   // [x, 가로 반지름, 세로 반지름]
  // 눈 밑 그늘 (겹친 선 + 옅은 회색)
  for (const [ex, rx] of eyes) {
    const x = cx + ex;
    s += `<ellipse cx="${x}" cy="${ey + 7.5}" rx="${rx}" ry="2.2" fill="${SHADE}" opacity=".3"/>`;
    s += ln(`M${x - rx + 1} ${ey + 7} q${rx - 1} 3 ${rx * 2 - 2} 0`, .7, .55) + ln(`M${x - rx + 2.5} ${ey + 9.3} q${rx - 2.5} 2 ${rx * 2 - 5} 0`, .5, .3);
  }
  if (face === 'sleep') {
    for (const [ex, rx] of eyes) s += ln(`M${cx + ex - rx} ${ey} q${rx} 3 ${rx * 2} 0`, 1.4);
  } else {
    const lid = face === 'blank' ? 3.6 : face === 'smile' ? 1 : 2.2;   // 윗눈꺼풀이 덮는 깊이
    for (const [ex, rx, ry] of eyes) {
      const x = cx + ex, id = ex < 0 ? 'L' : 'R';
      // 눈동자는 .pupil 그룹: game.js가 시선을 옮긴다. 흰자 밖으로 안 나가게 잘라낸다
      s += `<clipPath id="eyeClip${id}"><ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}"/></clipPath>`;
      s += `<ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}" fill="#fff"/>`;
      s += `<g clip-path="url(#eyeClip${id})"><g class="pupil"><circle cx="${x + off}" cy="${ey + .5}" r="${face === 'blank' ? 1.3 : 1.9}" fill="${LINE}"/></g>` +
        `<path d="M${x - rx} ${ey - ry} H${x + rx} V${ey - ry + lid} Q${x} ${ey - ry + lid + 1.5} ${x - rx} ${ey - ry + lid} Z" fill="${SKIN}"/></g>`;
      s += ln(`M${x - rx + 1} ${ey + ry * .6} Q${x} ${ey + ry + .6} ${x + rx - 1} ${ey + ry * .6}`, .6, .55);   // 아래 눈꺼풀
      const dir = ex < 0 ? -1 : 1;
      s += ln(`M${x + dir * rx} ${ey - ry * .45 + lid} l${dir * 2} -1.6`, .8, .85);   // 바깥 끝 속눈썹
      s += ln(`M${x - rx - .5} ${ey - ry + lid + 1.5} Q${x} ${ey - ry + lid - 1.2} ${x + rx + .5} ${ey - ry + lid + 1.5}`, 1.25);
    }
    // 눈 감은 모습: 평소엔 숨겨 두고 깜빡일 때만 잠깐 보인다
    s += `<g class="blink" style="display:none">` + eyes.map(([ex, rx, ry]) =>
      `<ellipse cx="${cx + ex}" cy="${ey}" rx="${rx + 1}" ry="${ry + 1}" fill="${SKIN}"/>` + ln(`M${cx + ex - rx} ${ey + 1} q${rx} 2.5 ${rx * 2} 0`, 1.4)).join('') + `</g>`;
  }
  // 눈물점, 코, 입
  s += `<circle cx="${cx - 13}" cy="${ey + 13}" r="1" fill="${LINE}"/><circle cx="${cx + 14}" cy="${ey + 13}" r="1" fill="${LINE}"/>`;
  s += ln(`M${cx + 1.2} ${cy + 8.5} q-1.6 3 .4 4`, .75, .65);
  const my = cy + 17;
  if (face === 'smile') s += ln(`M${cx - 3} ${my} q3 1.5 6 0`, 1);
  else if (face === 'sick') s += ln(`M${cx - 4} ${my} l2 1 l2 -1 l2 1 l2 -1`, .9);
  else if (face === 'sleep') s += ln(`M${cx - 2} ${my} h4`, 1);
  else s += ln(`M${cx - 3} ${my + .5} q3 -1 6 .3`, 1);
  return s;
}

// 정면 머리 전체 (뒷머리·얼굴·이목구비·앞머리). cy = 머리 중심
function headFront(cy, face, look) {
  return hairBack(cy) + faceShape(cy) + faceParts(0, cy, face, look) + hairFront(cy);
}

// 목: 길고 가늘다
function neck(cy) {
  return `<path d="M-4.5 ${cy + 18} V${cy + 40} H4.5 V${cy + 18}" fill="${SKIN}" stroke="${LINE}" stroke-width="1.2"/>` +
    `<path d="M-4.5 ${cy + 19} Q0 ${cy + 25} 4.5 ${cy + 19} V${cy + 23} Q0 ${cy + 28} -4.5 ${cy + 23}Z" fill="${SHADE}" opacity=".6"/>`;
}

// 몸보다 큰 검은 반팔 티셔츠. top = 어깨 높이, bottom = 밑단. 주름·소매 밑단은 짙은 회색 선
function tee(top, bottom) {
  const F = '#34343f';
  return `<path d="M-9 ${top - 3} Q0 ${top + 5} 9 ${top - 3} L30 ${top + 2} Q37 ${top + 12} 41 ${top + 30} L30 ${top + 35} L29 ${bottom - 2} Q0 ${bottom + 3} -29 ${bottom - 2} L-30 ${top + 35} L-41 ${top + 30} Q-37 ${top + 12} -30 ${top + 2} Z" fill="${SWEATER}" stroke="${LINE}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M-9 ${top - 3} Q0 ${top + 5} 9 ${top - 3} M-39 ${top + 27} L-30 ${top + 31} M39 ${top + 27} L30 ${top + 31}" stroke="${F}" stroke-width="1.1" fill="none"/>` +
    `<path d="M-28 ${top + 12} q5 8 3 18 M27 ${top + 10} q-6 10 -3 20 M-6 ${top + 8} q-2 14 1 30 M10 ${top + 12} q2 12 -1 24 M-22 ${bottom - 6} q8 -4 14 -2 M8 ${bottom - 5} q8 -3 14 1" stroke="${F}" stroke-width=".9" fill="none" stroke-linecap="round"/>`;
}

// 글루미 전신. pose = sit | front | window | bed. (x,y)는 발 위치(침대는 베개 위치)
function gloomySVG(pose, face, look, dirty) {
  let s = '';
  if (pose === 'bed') {
    s += hairBack(0) + faceShape(0) + faceParts(0, 0, 'sleep', 'front') + hairFront(0);
    s += `<text x="30" y="-28" font-size="14" fill="#9fb0d6">Zz</text>`;
    return s;
  }
  if (pose === 'sit') {
    // 무릎을 끌어안고 앉은 일러스트. 512px 그림에서 발끝이 (255, 502). 깜빡일 때는 눈 감은 그림을 덮는다
    const k = .356, at = `x="${-255 * k}" y="${-502 * k}" width="${512 * k}" height="${512 * k}"`;
    s += `<ellipse cx="0" cy="0" rx="34" ry="5" fill="#0004"/><image href="assets/gloomy_sit.png" ${at}/>`;
    // 그림의 흰자 위에 작은 눈동자를 얹는다 (.pupil = game.js가 시선을 옮김). 흰자 밖으로는 잘라낸다
    for (const [id, ex, ey] of [['L', 233.5, 118], ['R', 278.5, 111]]) {
      const x = (ex - 255) * k, y = (ey - 502) * k;
      s += `<clipPath id="sitEye${id}"><ellipse cx="${x}" cy="${y}" rx="${13.5 * k}" ry="${6 * k}"/></clipPath>` +
        `<g clip-path="url(#sitEye${id})"><g class="pupil"><circle cx="${x}" cy="${y + .3}" r="1.15" fill="${LINE}"/></g></g>`;
    }
    s += `<g class="blink" style="display:none"><image href="assets/gloomy_sit_blink.png" ${at}/></g>`;
  } else if (pose === 'window') {
    // 무릎을 세우고 팔로 끌어안고 앉은 뒷모습
    s += `<ellipse cx="0" cy="0" rx="38" ry="6" fill="#0004"/>`;
    s += `<rect x="-28" y="-38" width="56" height="30" rx="9" fill="${SWEATER}" stroke="${LINE}" stroke-width="1.2"/>`;   // 반바지(허벅지)
    s += neck(-128) + tee(-96, -24);
    s += limb('M-9 -10 L-11 -56', 6.5) + limb('M9 -10 L11 -57', 6.5);   // 정강이
    s += ln('M-13 -54 q2 -4 5 -2 M9 -55 q2 -4 5 -2', .9, .6) + ln('M-7.5 -50 L-6.8 -26 M12.5 -50 L12 -26', .6, .35);   // 무릎, 정강이 그늘
    s += `<path d="M-9 -6 L-9.4 -17 M9 -6 L9.4 -17" stroke="${SWEATER}" stroke-width="8" stroke-linecap="round"/>`;   // 양말
    s += `<ellipse cx="-11" cy="-3" rx="9" ry="4.5" fill="${SWEATER}"/><ellipse cx="11" cy="-3" rx="9" ry="4.5" fill="${SWEATER}"/>`;   // 신발
    s += limb('M-35 -66 Q-30 -46 -4 -44', 4.5) + limb('M35 -66 Q30 -47 4 -46', 4.5);   // 무릎을 감싼 팔
    s += `<ellipse cx="-3" cy="-44" rx="3.6" ry="3" fill="${SKIN}" stroke="${LINE}" stroke-width="1"/><ellipse cx="3" cy="-46" rx="3.6" ry="3" fill="${SKIN}" stroke="${LINE}" stroke-width="1"/>` + ln('M-4 -45.5 l1.4 1.8 M-1.6 -45.8 l1.2 1.8 M2 -47.5 l1.3 1.8 M4.4 -47.6 l1.2 1.7', .6, .7);   // 손가락
    s += hairBack(-128) + `<path d="M-24 -136 Q-22 -160 0 -160 Q22 -160 24 -136 L25 -112 L-25 -112 Z" fill="${HAIR}" stroke="${LINE}" stroke-width="1.3"/>`;
  } else {
    s += `<ellipse cx="0" cy="0" rx="24" ry="5" fill="#0004"/>`;
    s += limb('M-8 -52 L-8 -8', 6) + limb('M8 -52 L8 -8', 6);
    s += `<path d="M-8 -6 L-8 -20 M8 -6 L8 -20" stroke="${SWEATER}" stroke-width="7.5" stroke-linecap="round"/><ellipse cx="-9" cy="-3" rx="8" ry="4" fill="${SWEATER}"/><ellipse cx="9" cy="-3" rx="8" ry="4" fill="${SWEATER}"/>`;
    s += `<rect x="-26" y="-80" width="52" height="30" rx="4" fill="${SWEATER}" stroke="${LINE}" stroke-width="1.2"/>`;
    s += neck(-172) + tee(-140, -72);
    s += limb('M-36 -110 L-32 -72', 4.5) + limb('M36 -110 L32 -72', 4.5);
    s += headFront(-172, face, look);
  }
  if (dirty) s += `<g fill="#7a6248" opacity=".45"><circle cx="-22" cy="-40" r="3.5"/><circle cx="18" cy="-28" r="3"/><circle cx="-8" cy="-14" r="2.5"/><circle cx="24" cy="-70" r="3"/></g>`;
  return s;
}

// 룸 배경 (360x640). 창문 안 진눈깨비는 #snowLayer에 sleetSVG()로 넣는다
function roomBgSVG() {
  return `
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22263f"/><stop offset="1" stop-color="#34304a"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101529"/><stop offset=".7" stop-color="#26324f"/><stop offset="1" stop-color="#34425f"/></linearGradient>
    <clipPath id="winClip"><rect x="34" y="44" width="232" height="342"/></clipPath>
  </defs>
  <rect width="360" height="640" fill="url(#wall)"/>
  <rect y="490" width="360" height="150" fill="#3b3346"/>
  <line x1="0" y1="490" x2="360" y2="490" stroke="#4d4560" stroke-width="3"/>
  <rect x="24" y="34" width="252" height="362" rx="4" fill="#6b5d52"/>
  <rect x="34" y="44" width="232" height="342" fill="url(#glass)"/>
  <path d="M34 300 q40 -14 80 -6 q50 -18 100 -4 q30 -6 52 4 v92 h-232z" fill="#1c2236" opacity=".8"/>
  <g id="snowLayer" clip-path="url(#winClip)"></g>
  <path d="M34 386 q30 -12 64 -5 q40 -14 84 -2 q40 -10 84 2 v5 h-232z" fill="#dfe6f2"/>
  <rect x="147" y="44" width="6" height="342" fill="#6b5d52"/><rect x="34" y="212" width="232" height="6" fill="#6b5d52"/>
  <rect x="16" y="394" width="268" height="10" rx="2" fill="#7d6d60"/>
  <rect x="288" y="336" width="60" height="156" rx="3" fill="#4a3d3a"/><rect x="294" y="342" width="48" height="150" fill="#5c4a45"/>
  <circle cx="332" cy="420" r="4" fill="#d8b35c"/>
  <g transform="translate(0 190)">
    <rect x="14" y="262" width="128" height="50" rx="6" fill="#5a4a5e"/>
    <rect x="10" y="236" width="12" height="80" rx="3" fill="#4a3c4e"/>
    <rect x="20" y="250" width="118" height="22" rx="8" fill="#e8e2ea"/>
    <rect x="26" y="252" width="40" height="18" rx="8" fill="#fff"/>
    <path d="M60 254 h78 v30 h-78z" fill="#7f8fb8"/><path d="M60 254 h78 v6 h-78z" fill="#93a2c8"/>
  </g>
  <ellipse cx="200" cy="550" rx="90" ry="24" fill="#6b4c5e"/><ellipse cx="200" cy="550" rx="72" ry="17" fill="none" stroke="#8a6478" stroke-width="3" stroke-dasharray="6 5"/>`;
}

// 진눈깨비 조각들: 아주 작은 점과 가는 빗금이 크기·투명도·속도·흔들림 제각각으로 천천히 내린다
function sleetSVG(count) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = 30 + Math.random() * 240, y = 30 + Math.random() * 14;
    const dur = 14 + Math.random() * 18, dx = (Math.random() * 2 - 1) * (6 + Math.random() * 18);
    const op = (.2 + Math.random() * .55).toFixed(2);
    const shape = Math.random() < .7
      ? `<ellipse cx="${x}" cy="${y}" rx="${(.3 + Math.random() * .7).toFixed(2)}" ry="${(.3 + Math.random() * .9).toFixed(2)}" fill="#e8eef8" opacity="${op}"/>`
      : `<rect x="${x}" y="${y}" width=".45" height="${(1.2 + Math.random() * 2.4).toFixed(2)}" fill="#dfe8f5" opacity="${op}" transform="rotate(${(Math.random() * 40 - 20).toFixed(0)} ${x} ${y})"/>`;
    s += `<g class="sleet" style="--dx:${dx.toFixed(1)}px;animation-duration:${dur.toFixed(1)}s;animation-delay:-${(Math.random() * dur).toFixed(1)}s">${shape}</g>`;
  }
  return s;
}

// 꽃 그림 파일. 512px 그림의 줄기 밑동이 아래 가운데 (256, 512)
const FLOWER_IMG = { sprout: 'assets/flower_sprout.png', wilted: 'assets/flower_wilted.png', pure: 'assets/flower_pure.png', normal: 'assets/flower_normal.png' };

// 일반꽃 모양 여러 가지 (효과는 같고 그림만 다름). 0번은 받은 그림 파일, 나머지는 임시 SVG. 정화꽃은 구분을 위해 한 가지뿐
function flowerSVG(head) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" stroke="#222" stroke-width="3">
    <path d="M256 512 C262 400 248 300 256 170" stroke="#555" stroke-width="7" fill="none"/>
    <path d="M254 380 C214 352 192 322 180 300 C222 306 250 336 254 380Z" fill="#8c8a88"/>
    <path d="M258 320 C292 300 314 280 326 262 C292 264 264 286 258 320Z" fill="#8c8a88"/>${head}</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
const petals = (n, r, w, fill, a0 = 0) => Array.from({ length: n }, (_, i) =>
  `<ellipse cx="256" cy="${165 - r}" rx="${w}" ry="${r}" fill="${fill}" transform="rotate(${a0 + i * 360 / n} 256 165)"/>`).join('');
const NORMAL_LOOKS = [FLOWER_IMG.normal, ...[
  // 튤립
  '<path d="M214 140 Q212 212 256 216 Q300 212 298 140 L278 166 L256 130 L234 166Z" fill="#d79aa6"/>',
  // 데이지
  petals(16, 34, 8, '#f6f3ea') + '<circle cx="256" cy="165" r="17" fill="#d9b44a"/>',
  // 코스모스
  petals(8, 40, 16, '#c7a9da', 22) + '<circle cx="256" cy="165" r="12" fill="#5a4a3a"/>',
  // 양귀비
  petals(4, 40, 30, '#c46a5a', 45) + '<circle cx="256" cy="165" r="13" fill="#2a2a2a"/>',
  // 라벤더
  Array.from({ length: 9 }, (_, i) => `<ellipse cx="${256 + (i % 2 ? 12 : -12)}" cy="${230 - i * 16}" rx="11" ry="15" fill="#9b8ac9"/>`).join(''),
  // 미나리아재비
  petals(5, 26, 18, '#e3c65a') + '<circle cx="256" cy="165" r="10" fill="#b58a2a"/>',
].map(flowerSVG)];
const randomLook = () => Math.floor(Math.random() * NORMAL_LOOKS.length);
function flowerImage(slot) { return slot.wilted ? FLOWER_IMG.wilted : !slot.adult ? FLOWER_IMG.sprout : slot.type === 'pure' ? FLOWER_IMG.pure : NORMAL_LOOKS[slot.look || 0]; }

// 정원에 꽃이 필 수 있는 자리들 (화면에 표시하지 않음). 바닥 전체에 촘촘히, 왼쪽 아래 가습기 자리는 뺀다. 한 번에 피는 건 최대 10송이
const GARDEN_SPOTS = (() => {
  const rnd = seeded(31), out = [];
  for (let n = 0; out.length < 90 && n < 6000; n++) {
    const x = 14 + rnd() * 332, y = 448 + rnd() * 178;
    if (x < 100 && y > 515) continue;
    if (out.some(([a, b]) => Math.hypot(a - x, (b - y) * 1.6) < 20)) continue;
    out.push([x, y]);
  }
  return out;
})();

// 결정적 난수 (그릴 때마다 같은 배치가 나오게)
function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

// 정원 배경 (360x640): 어두운 지하 정원, 천장의 둥근 채광창에서 내려오는 빛, 자갈 바닥, 멀리 밤 불빛
function gardenBgSVG() {
  const rnd = seeded(7);
  let lights = '', gravel = '', rim = '';
  // 뒤쪽 멀리 보이는 밤 불빛 (창 너머 동네)
  for (let i = 0; i < 70; i++) {
    const x = 40 + rnd() * 280, y = 268 + rnd() * 70, r = .6 + rnd() * 1.4, warm = rnd() < .75;
    lights += `<circle class="twk" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${warm ? '#ffd08a' : '#9fd8ff'}" style="animation-delay:-${(rnd() * 3).toFixed(1)}s;animation-duration:${(2 + rnd() * 3).toFixed(1)}s"/>`;
  }
  // 채광창 테두리 이끼
  for (let i = 0; i < 70; i++) {
    const a = i / 70 * Math.PI * 2, x = 180 + Math.cos(a) * 128, y = 62 + Math.sin(a) * 30;
    rim += `<circle cx="${x.toFixed(1)}" cy="${(y + 3).toFixed(1)}" r="${(4 + rnd() * 5).toFixed(1)}" fill="${rnd() < .5 ? '#3f7a3a' : '#2d5c2c'}"/>`;
  }
  // 자갈 바닥 점
  for (let i = 0; i < 260; i++) {
    const y = 440 + Math.pow(rnd(), .8) * 200, x = rnd() * 360;
    gravel += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.4 + (y - 430) / 200 * 1.2).toFixed(2)}" fill="#4a4a66" opacity=".5"/>`;
  }
  return `<defs>
    <radialGradient id="gBg" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#18232a"/><stop offset="1" stop-color="#05070a"/></radialGradient>
    <radialGradient id="sky" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#f2fff6"/><stop offset=".6" stop-color="#bfe8cf"/><stop offset="1" stop-color="#6fa58a"/></radialGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff8e8" stop-opacity=".32"/><stop offset=".7" stop-color="#bfe8cf" stop-opacity=".09"/><stop offset="1" stop-color="#bfe8cf" stop-opacity=".02"/></linearGradient>
    <radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfffd8" stop-opacity=".35"/><stop offset="1" stop-color="#cfffd8" stop-opacity="0"/></radialGradient>
    <radialGradient id="sconce" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#b9a8ff" stop-opacity=".55"/><stop offset="1" stop-color="#6a5acd" stop-opacity="0"/></radialGradient>
    <linearGradient id="glassG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfefff" stop-opacity=".45"/><stop offset=".18" stop-color="#cfefff" stop-opacity=".08"/><stop offset=".75" stop-color="#cfefff" stop-opacity=".05"/><stop offset="1" stop-color="#cfefff" stop-opacity=".35"/></linearGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2d38"/><stop offset=".4" stop-color="#5a5f70"/><stop offset="1" stop-color="#1c1e26"/></linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="1.2"/></filter>
    <filter id="haze"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <rect width="360" height="640" fill="url(#gBg)"/>
  <path d="M0 0 H360 V250 Q180 210 0 250 Z" fill="#06080b"/>
  <path d="M28 340 Q30 250 180 246 Q330 250 332 340 Z" fill="#0b1018"/>
  <rect x="28" y="300" width="304" height="50" fill="#121a28" opacity=".6" filter="url(#haze)"/>
  <g filter="url(#soft)">${lights}</g>
  <ellipse cx="26" cy="360" rx="34" ry="52" fill="url(#sconce)"/><ellipse cx="334" cy="360" rx="34" ry="52" fill="url(#sconce)"/>
  <ellipse cx="180" cy="62" rx="132" ry="33" fill="#0a0f0d"/>
  <ellipse cx="180" cy="60" rx="124" ry="28" fill="url(#sky)"/>
  ${rim}
  <path d="M58 64 Q180 100 302 64 L344 470 Q180 520 16 470 Z" fill="url(#beam)"/>
  <rect x="0" y="436" width="360" height="204" fill="#101119"/>
  ${gravel}
  <ellipse cx="180" cy="476" rx="175" ry="50" fill="url(#pool)"/>`;
}

// 정원 바닥에 핀 꽃 1송이. view = 꽃 상태(spot = GARDEN_SPOTS 번호), pick = 차 고르기에서 고를 수 있음. 아래(가까이)일수록 크다
// 살아 있는 꽃은 밑동을 축으로 갈대처럼 살랑인다 (SMIL은 문서 시간 기준이라 다시 그려도 흔들림이 끊기지 않는다)
function gardenFlowerSVG(i, view, pick) {
  const [x, y] = GARDEN_SPOTS[view.spot], k = (.8 + (y - 440) / 130 * .55) / 2;
  const g = !view.wilted && !view.adult ? .45 + .55 * view.p : 1;
  const sway = view.wilted ? '' : `<animateTransform attributeName="transform" type="rotate" values="-2;2;-2" dur="${(2.8 + view.spot % 7 * .3).toFixed(1)}s" begin="-${(view.spot * .37 % 3).toFixed(2)}s" repeatCount="indefinite"/>`;
  const glow = pick ? `<ellipse rx="26" ry="8" fill="none" stroke="#e9d18a" stroke-width="4"><animate attributeName="opacity" values=".3;1;.3" dur="1.4s" repeatCount="indefinite"/></ellipse>` : '';
  return `<g class="slot" data-i="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})" style="cursor:pointer">
    <rect x="-26" y="-96" width="52" height="104" fill="transparent"/>
    <ellipse cy="2" rx="14" ry="3.5" fill="#000" opacity=".35"/>
    ${glow}<g>${sway}<g transform="scale(${g})"><image href="${flowerImage(view)}" x="-48" y="-96" width="96" height="96"/></g></g></g>`;
}

// 정원 왼쪽 아래 눈물 가습기: 벽(왼쪽 끝)에서 관이 들어오고, 위 노즐에서 김이 정원 쪽으로 뿜어진다
function humidifierSVG() {
  let mist = '';
  for (let i = 0; i < 7; i++) mist += `<circle class="mist" cx="52" cy="548" r="${7 + i % 3 * 3}" fill="#e6f4ff" style="animation-delay:-${(i * .48).toFixed(2)}s"/>`;
  return `<g id="humDev" style="cursor:help">
    <path d="M-4 606 H10 Q18 606 18 598" stroke="#3b4154" stroke-width="9" fill="none"/><path d="M-4 606 H10 Q18 606 18 598" class="flow" stroke="#9fc3ff" stroke-width="2.5" fill="none"/>
    <ellipse cx="50" cy="630" rx="40" ry="7" fill="#000" opacity=".5"/>
    <rect x="18" y="566" width="64" height="62" rx="14" fill="url(#metal)" stroke="#6b7186" stroke-width="1"/>
    <rect x="28" y="578" width="16" height="40" rx="5" fill="#070912" stroke="#8fa6cf" stroke-width=".8"/>
    <rect id="humLevel" x="29" y="617" width="14" height="0" rx="4" fill="#6f9be0"/>
    <circle cx="66" cy="584" r="2.4" fill="#9fffc8"><animate attributeName="opacity" values="1;.3;1" dur="2s" repeatCount="indefinite"/></circle>
    <rect x="42" y="552" width="20" height="16" rx="4" fill="#3b4154"/><ellipse cx="52" cy="552" rx="11" ry="3.5" fill="#1a1d27"/>
    <g id="mist" filter="url(#haze)">${mist}</g></g>`;
}

// 룸 오른쪽 아래 눈물 제습기: 글루미가 앉은 카펫에서 관이 이어져 흘린 눈물을 모은다
function roomDeviceSVG() {
  return `<g id="roomDev">
    <path id="roomHose" d="M286 556 Q298 560 300 578 Q302 594 308 598" stroke="#2c3040" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M286 556 Q298 560 300 578 Q302 594 308 598" class="flow" id="roomFlow" stroke="#9fc3ff" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="326" cy="628" rx="30" ry="6" fill="#000" opacity=".45"/>
    <rect x="304" y="572" width="44" height="56" rx="10" fill="#4d5266" stroke="#767c93" stroke-width="1"/>
    <rect x="311" y="580" width="12" height="40" rx="4" fill="#070912" stroke="#8fa6cf" stroke-width=".8"/>
    <rect id="roomLevel" x="312" y="619" width="10" height="0" rx="3" fill="#6f9be0"/>
    <circle cx="337" cy="584" r="2.2" fill="#9fffc8"><animate attributeName="opacity" values="1;.3;1" dur="2s" repeatCount="indefinite"/></circle>
    <path d="M329 596 h12 M329 602 h12 M329 608 h12" stroke="#2c3040" stroke-width="1.6"/></g>`;
}

// 연구원 (흰 가운). (x,y) 발 위치
function researcherSVG(x, y, scale = 1, flip = false) {
  return `<g transform="translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})">
    <line x1="-6" y1="-30" x2="-6" y2="0" stroke="#333" stroke-width="5"/><line x1="6" y1="-30" x2="6" y2="0" stroke="#333" stroke-width="5"/>
    <path d="M-16 -78 h32 l4 50 h-40z" fill="#eef0f4"/><rect x="18" y="-66" width="12" height="16" fill="#d8c08a"/>
    <circle cx="0" cy="-92" r="15" fill="#e8cdb8"/><path d="M-15 -96 q15 -18 30 0 q-15 -8 -30 0z" fill="#4a3b33"/>
    <circle cx="-5" cy="-91" r="4" fill="none" stroke="#333"/><circle cx="6" cy="-91" r="4" fill="none" stroke="#333"/></g>`;
}

// 연구소 배경
function labSVG() {
  let tanks = '';
  for (let i = 0; i < 4; i++) {
    const x = 20 + i * 86;
    tanks += `<rect x="${x}" y="70" width="56" height="130" rx="20" fill="#9fe3d8" opacity=".25" stroke="#9fe3d8"/>
      <rect x="${x - 4}" y="196" width="64" height="14" fill="#556"/><rect x="${x - 4}" y="62" width="64" height="12" fill="#556"/>
      <circle cx="${x + 28}" cy="130" r="14" fill="${HAIR}" opacity=".6"/>
      <g class="bubbles"><circle cx="${x + 18}" cy="170" r="3" fill="#dff"/><circle cx="${x + 36}" cy="150" r="2" fill="#dff"/></g>`;
  }
  return `<rect width="360" height="400" fill="#1e2a33"/><rect y="230" width="360" height="170" fill="#2b3640"/>
    <rect y="0" width="360" height="40" fill="#162027"/>${tanks}
    ${researcherSVG(40, 300, .8)}${researcherSVG(320, 300, .8, true)}
    <g class="extra">${researcherSVG(0, 262, .6)}</g>
    <g id="front">${researcherSVG(180, 330, 1.1)}<rect x="110" y="320" width="140" height="56" rx="6" fill="#5b4d43"/><rect x="104" y="314" width="152" height="10" rx="3" fill="#7a685a"/>
    <text x="180" y="356" text-anchor="middle" font-size="12" fill="#f4e7d0">접수 · 눌러서 메뉴</text></g>`;
}

// 엔딩 정지 그림
function endingSVG(type) {
  const base = `<rect width="300" height="160" fill="#1c1f33"/>`;
  if (type === 'death') return `<svg viewBox="0 0 300 160">${base}<ellipse cx="150" cy="120" rx="70" ry="14" fill="#7fb4ff" opacity=".6"/><circle cx="130" cy="116" r="3" fill="#5a6b8c"/><circle cx="170" cy="116" r="3" fill="#5a6b8c"/></svg>`;
  if (type === 'dispose') return `<svg viewBox="0 0 300 160">${base}<rect x="120" y="20" width="60" height="120" rx="24" fill="#9fe3d8" opacity=".3" stroke="#9fe3d8"/><circle cx="150" cy="80" r="16" fill="${HAIR}" opacity=".5"/></svg>`;
  if (type === 'flee') return `<svg viewBox="0 0 300 160">${base}<rect x="200" y="30" width="60" height="110" fill="#000"/><rect x="200" y="30" width="60" height="110" fill="none" stroke="#5c4a45" stroke-width="6"/>${[0,1,2,3].map(i=>`<ellipse cx="${80+i*30}" cy="${140-i*4}" rx="6" ry="3" fill="#dfe6f2"/>`).join('')}</svg>`;
  return `<svg viewBox="0 0 300 160">${base}<rect y="120" width="300" height="40" fill="#dfe6f2"/><g transform="translate(200 128) scale(.5)">${gloomySVG('window','smile','front',false)}</g><line x1="212" y1="80" x2="226" y2="62" stroke="${SWEATER}" stroke-width="4"/></svg>`;
}

// 차를 마시는 찻잔: 무릎 위 손에서 들어 올려 입가에서 기울였다가 내려놓는다 (.teacup 애니메이션). 정화꽃 차는 푸른빛, 일반꽃 차는 호박색
function teaCupSVG(type) {
  const tea = type === 'pure' ? '#9fc8e8' : '#d9a35c';
  return `<g transform="translate(196 470)"><g class="teacup">
    <g class="steam" opacity=".7"><path d="M-3 -16 q-4 -6 0 -12 q4 -6 0 -12" stroke="#e8eef8" stroke-width="1.4" fill="none"/><path d="M4 -16 q-4 -6 0 -12 q4 -6 0 -12" stroke="#e8eef8" stroke-width="1.2" fill="none"/></g>
    <path d="M-9 -12 h18 v8 q0 8 -9 8 q-9 0 -9 -8z" fill="#f4f1ea" stroke="${LINE}" stroke-width="1"/>
    <path d="M9 -9 q6 0 5 5 q-1 4 -6 3" fill="none" stroke="${LINE}" stroke-width="1.2"/>
    <ellipse cx="0" cy="-12" rx="9" ry="2.4" fill="${tea}" stroke="${LINE}" stroke-width=".8"/></g></g>`;
}
