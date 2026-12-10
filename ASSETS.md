# 필요한 에셋 목록

대부분 도형으로 임시 조합했다 (`art.js`, 동네는 `town.js`의 `draw*` 함수).
받은 에셋은 `assets/`에 있다: 글루미 앉은 모습·눈 감은 모습, 꽃 4종, 겨울 BGM, 버튼 효과음.
실제 에셋이 나오면 아래 "교체 위치"의 함수만 이미지로 바꾸면 된다.

## 1. 글루미 캐릭터 (최우선)
기본 외모(흑백 선화풍): 헝클어진 흰 직모 단발, 작은 눈동자와 처진 눈꺼풀, 다크서클, 양쪽 눈 아래 눈물점, 가는 목, 큰 검은 반팔 티·반바지, 마른 팔다리

| 에셋 | 내용 | 교체 위치 |
|---|---|---|
| ~~앉은 정면~~ | **받음** `assets/gloomy_sit.png`, 깜빡임 `gloomy_sit_blink.png` | `gloomySVG('sit')` |
| 서 있는 정면 | 기본 자세 | `art.js` `gloomySVG('front')` |
| 카펫에 앉아 창밖 보기 | 뒷모습 | `gloomySVG('window')` |
| 침대에 누워 자기 | 밤잠·낮잠·아픔 | `gloomySVG('bed')` |
| 표정 6종 | 웃음 / 슬픔 / 무표정(무기력) / 지침(스트레스 70↑) / 아픔 / 잠 | `faceParts()` |
| 시선 피하기 | 신뢰도 낮을 때 | `faceParts()`의 `look='away'` |
| 더러움 오버레이 | 몸 주변 얼룩 | `gloomySVG()`의 `dirty` |
| 눈물 방울 | 떨어지는 연출 | `game.js` `tearAnim()` |
| 차 마시는 모습 | 컵을 든 자세 (지금은 없음) | 신규 |
| 동네용 작은 글루미 | 걷기 애니메이션 프레임 | `town.js` `drawTinyGloomy()` |

## 2. 룸
| 에셋 | 교체 위치 |
|---|---|
| 방 배경 (벽, 바닥) | `art.js` `roomBgSVG()` |
| 큰 창문 + 눈 내리는 바깥 | 같은 함수, 눈송이는 `game.js` `renderRoom()` |
| 침대, 문, 카펫 | `roomBgSVG()` |
| 목욕 비눗방울 연출 | `renderRoom()`의 `isBathing()` 분기 |
| 할 말 있음 말풍선 아이콘 | `renderRoom()`의 `talkIcon` |
| 눈물 제습기 (카펫에서 이어진 관 + 물높이 창) | `roomDeviceSVG()` |
| 상단 글루미 초상화 | `index.html` `#portrait` (지금은 앉은 그림의 얼굴 부분을 잘라 씀) |

## 3. 정원
| 에셋 | 교체 위치 |
|---|---|
| 정원 배경 (지하 정원, 둥근 채광창 빛, 자갈 바닥, 먼 밤 불빛) | `art.js` `gardenBgSVG()` |
| 정원 바닥 꽃 (그림자 + 살랑임) | `gardenFlowerSVG()`, 숨은 자리 목록은 `GARDEN_SPOTS` |
| 일반꽃 모양 6가지 (튤립·데이지·코스모스·양귀비·라벤더·미나리아재비) | `art.js` `NORMAL_LOOKS` (0번은 받은 그림, 나머지 임시 SVG) |
| ~~꽃 단계: 새싹 / 정화꽃 / 일반꽃 / 시듦~~ | **받음** `assets/flower_*.png` (`art.js` `FLOWER_IMG`) |
| 꽃 마름 상태 그림 | 지금은 그림에 누런 필터 (`town.js` `drawFlower()`) |
| 표정 바리에이션 일러스트 | 웃음 / 무표정 / 시선 피하기 / 아픔 (지금은 앉은 그림 한 장) |
| 눈물 가습기 (물높이 창 + 노즐 김) | `humidifierSVG()` |
| 차 마시는 찻잔 (김 + 들어 마시는 움직임) | `art.js` `teaCupSVG()`, 움직임은 `index.html` `.teacup` |

## 4. 동네 (아이소메트릭)
| 에셋 | 교체 위치 |
|---|---|
| 땅: 눈 / 산책로 / 공원 (정화도에 따라 회색으로 바래는 색) | `town.js` `drawGround()` |
| 주민 집 5채 (슈·노바·데이지·디·핀): 외관 + 지붕 + 실내(가구만) | `drawBuilding()` |
| 글루미 집: 외관 + 실내(룸과 같은 방) | `drawBuilding()` |
| 카페, 도서관: 외관 + 실내 | `drawBuilding()` |
| 공원 벤치 | `drawBench()` |
| 심은 꽃: 정화꽃/일반꽃 × 건강/마름/시듦 | `drawFlower()` |
| 혼잣말 말풍선 | `drawTown()` 끝부분 |
| 정화 범위 고리 (하늘색 3단계) | `town.js` `drawPurifyWaves()` |
| 지시한 장소 위 등불 | `drawVisitLanterns()` |
| 산책 중 글루미 상태 상자 | `drawGloomyStatus()` |
| 미니맵 | `drawMini()` |

## 5. 연구소
| 에셋 | 교체 위치 |
|---|---|
| 연구소 내부 배경 | `art.js` `labSVG()` |
| 생물통 여러 개 | `labSVG()` |
| 프론트 연구원 + 접수 테이블 | `labSVG()`의 `#front` |
| 서서 기록하는 연구원, 지나다니는 엑스트라 연구원 | `researcherSVG()` |

## 6. 엔딩 정지 그림 (4장)
`art.js` `endingSVG()`: 녹아내림 / 폐기 / 도망 / 독립

## 7. UI
- 상단 바, 우울도(물방울)·신뢰도(하트) 게이지 아이콘, 크레딧 아이콘: 지금은 `index.html`의 선 아이콘 SVG
- 하단 탭 아이콘 4개 (룸·정원·동네·연구소): `index.html` `#tabs`
- 관리 버튼 아이콘 4개 (목욕·산책·티·아이템): `index.html` `#actions`
- 대화창, 확인창, 산책 리포트 창
- 아이템 아이콘: 눈물촉진제, 가습기 확장

## 8. 사운드
- ~~BGM 겨울~~ **받음** `assets/bgm_winter.mp3` (모든 화면 공통), ~~버튼 효과음~~ **받음** `assets/sfx_button.wav`
- 아직 없음: 화면별 BGM(동네·연구소), 효과음(눈물 방울, 말걸기, 차 따르기, 목욕, 꽃 수확, 꽃 심기, 승급, 엔딩)
