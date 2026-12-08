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

// 정원 꽃 (인큐베이터 1칸). stage: empty | baby(progress 0~1) | adult | wilted
// 꽃 그림 파일. 512px 그림의 줄기 밑동이 아래 가운데 (256, 512)
const FLOWER_IMG = { sprout: 'assets/flower_sprout.png', wilted: 'assets/flower_wilted.png', pure: 'assets/flower_pure.png', normal: 'assets/flower_normal.png' };
function flowerImage(slot) { return slot.wilted ? FLOWER_IMG.wilted : !slot.adult ? FLOWER_IMG.sprout : FLOWER_IMG[slot.type]; }

// 인큐베이터 칸. 새싹은 자라는 만큼 커진다
function slotSVG(slot) {
  let flower = '';
  if (slot) {
    const k = !slot.wilted && !slot.adult ? .5 + .5 * slot.p : 1;   // 새싹 크기
    flower = `<g transform="translate(50 92) scale(${k})"><image href="${flowerImage(slot)}" x="-40" y="-80" width="80" height="80"/></g>`;
  }
  return `<svg viewBox="0 0 100 110" width="100%"><ellipse cx="50" cy="60" rx="40" ry="46" fill="#9fc3ff" opacity=".12" stroke="#9fc3ff55"/>${flower}<rect x="30" y="90" width="40" height="16" rx="3" fill="#6b5d52"/></svg>`;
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

// 차 우리는 연출
function teaSVG() {
  return `<svg viewBox="0 0 200 120" width="200"><path d="M60 60 h70 v30 q0 20 -35 20 q-35 0 -35 -20z" fill="#f4f1ea" stroke="#999"/><path d="M130 66 q20 0 18 14 q-2 10 -18 8" fill="none" stroke="#999" stroke-width="4"/>
  <g class="bubbles"><path d="M80 50 q-6 -12 0 -24" stroke="#bbb" fill="none" stroke-width="3"/><path d="M100 50 q-6 -12 0 -24" stroke="#bbb" fill="none" stroke-width="3"/></g></svg>`;
}
