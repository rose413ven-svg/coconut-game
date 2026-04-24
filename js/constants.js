'use strict';
// ============================================================
// constants.js  —  모든 게임 수치
// ============================================================

const ROWS = 3, COLS = 4;
const MAX_HP       = 100;
const HP_COST      = 10;
const EMTURNS      = 10;
const TAUT         = 5000;
const COL_D        = 700;
const ANIM_D       = 75;
const FG_BASE_HP   = 5;
const POPUP_SKIP_MS= 6000;
const POPUP_DELAY  = 1800;
const FG_POPUP_DELAY = 3500;
const SPIN_CD      = 1200;
const JACKPOT_RATE = 0.003;

// 튜토리얼 설정
const TUTORIAL_END_MIN = 30;
const TUTORIAL_FORCE_FG = [10, 20];
const TUTORIAL_FORCE_JACKPOT = 3;  // 3분으로 앞당김 (초반 이탈 방지)

// 코코넛 부활 비용
const REVIVE_COCO_COST = 50000;

// 사망 패널티
const DEATH_COCO_PENALTY_PCT    = 0.50; // 패널티 부활: 50% 감소
const DEATH_COCO_AD_PENALTY_PCT = 0.20; // 광고 부활: 20% 감소
const DEATH_COCO_PENALTY_MIN    = 10;   // 최소 패널티 10개

// 코코넛 상점 (물약) - 지역별 가격은 getZonePotionPrice() 사용
const POTION_HP_PCT  = 0.20;
const POTION_PRICE   = 20; // 기본값 (1~3지역)
const POTION_MAX     = 5;  // 최대 보유 5개로 변경

// 사망 시 지역별 타이머 패널티 (분)
// 11지역은 즉시 0 초기화 (별도 처리)
function getDeathTimerPenalty(zoneId) {
  if (zoneId <= 3) return 30;
  if (zoneId <= 6) return 45;
  return 60; // 7~10지역
}

// 물약 가격 지역별
function getZonePotionPrice(zoneId) {
  if (zoneId <= 1) return 20;   // 1지역
  if (zoneId <= 2) return 30;   // 2지역
  if (zoneId <= 3) return 50;   // 3지역
  if (zoneId <= 4) return 200;  // 4지역
  if (zoneId <= 5) return 300;  // 5지역
  if (zoneId <= 6) return 500;  // 6지역
  if (zoneId <= 7) return 600;  // 7지역
  if (zoneId <= 8) return 800;  // 8지역
  if (zoneId <= 9) return 1000; // 9지역
  if (zoneId <= 10) return 1500; // 10지역
  return 3000; // 11지역
}

// 지역별 기본 HP 감소량 (방어력 경감 전)
function getZoneHpCost(zoneId) {
  const costs = [0, 10, 12, 14, 17, 20, 23, 27, 31, 36, 41, 46];
  return costs[Math.min(zoneId, 11)] || 10;
}

// 방어력 적용 실제 HP 감소량 (소수점 2자리)
function calcRealHpCost(zoneId, def) {
  const base = getZoneHpCost(zoneId);
  const reduction = Math.min(0.5, (def || 0) / 1000 * 0.5);
  return Math.max(base * 0.1, base * (1 - reduction));
}

// 지역 정보
const ZONES = [
  { id:1,  name:'해변',     emoji:'🏖️', unlockCoco:0,      tip:'코코넛을 모아 다음 지역을 해금하세요! 장비를 강화할수록 유리합니다.' },
  { id:2,  name:'야자숲',   emoji:'🌴', unlockCoco:1000,   tip:'응급치료는 10스핀마다 한 번. 위급할 때 아껴두세요!' },
  { id:3,  name:'정글',     emoji:'🌿', unlockCoco:1500,   tip:'동굴에서 장비 파밍 후 강화하면 전투가 쉬워집니다!' },
  { id:4,  name:'산악',     emoji:'🏔️', unlockCoco:4000,   tip:'인벤토리 알림을 놓치지 마세요. 도감 보너스!' },
  { id:5,  name:'화산',     emoji:'🌋', unlockCoco:10000,  tip:'코코넛 추가보상 장비 옵션이 가장 희귀하고 강력합니다!' },
  { id:6,  name:'고대유적', emoji:'🕌', unlockCoco:22000,  tip:'강화 파괴구간 실패 시 장비가 사라집니다. 신중히!' },
  { id:7,  name:'어둠의숲', emoji:'🌑', unlockCoco:45000,  tip:'PVP 장비가 핵심! 최고 장비를 갖추세요!' },
  { id:8,  name:'설원',     emoji:'❄️', unlockCoco:80000,  tip:'낚시 대어를 잡으면 전설 장비가 나올 수도 있어요!' },
  { id:9,  name:'죽음의땅', emoji:'☠️', unlockCoco:120000, tip:'잭팟은 1%! 당첨 시 신화/궁극 장비 도전!' },
  { id:10, name:'탈출지점', emoji:'🏝️', unlockCoco:160000, tip:'10지역 돌파까지 포기하지 마세요!' },
  { id:11, name:'???',      emoji:'🌀', unlockCoco:200000, tip:'미지의 땅. 무한히 계속되는 세계...' },
];

// 현재 해금된 지역 번호 반환
function getCurrentZoneId() {
  return (APP && APP.unlockedZone) ? APP.unlockedZone : 1;
}

// 지역 ID로 지역 정보 반환
function getZoneById(id) {
  return ZONES.find(z => z.id === id) || ZONES[0];
}

// 하위 호환: 생존시간으로 지역 반환
function getZoneByHours(h) {
  const zoneId = getCurrentZoneId();
  return getZoneById(zoneId);
}

// 분 → "00:00" (시간:분) 포맷
function fmtTime(mins) {
  if (!mins || mins < 1) return '00:00';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}