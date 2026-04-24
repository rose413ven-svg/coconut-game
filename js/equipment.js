'use strict';
// ============================================================
// equipment.js  —  장비 시스템
// 등급/부위/옵션/생성/장착/분해/스탯 계산 담당
// ============================================================

// ── 등급 정의 ─────────────────────────────────────────────
const GRADE_ORDER = ['normal','good','rare','hero','legend','myth','ultimate'];
const GRADES = {
  normal:   { name:'일반', icon:'⬜', color:'#9ca3af', maxEnhance:3, optCount:1 },
  good:     { name:'고급', icon:'🟩', color:'#86efac', maxEnhance:4, optCount:1 },
  rare:     { name:'희귀', icon:'🟦', color:'#2563eb', maxEnhance:5, optCount:2 },
  hero:     { name:'영웅', icon:'🟪', color:'#9333ea', maxEnhance:6, optCount:3 },
  legend:   { name:'전설', icon:'🟨', color:'#eab308', maxEnhance:7, optCount:4 },
  myth:     { name:'신화', icon:'🟥', color:'#dc2626', maxEnhance:8, optCount:5 },
  ultimate: { name:'궁극', icon:'🌈', color:'#ff6b6b', maxEnhance:9, optCount:6 },
};

// ── 부위 정의 ─────────────────────────────────────────────
const PARTS = {
  weapon:   { name:'무기',   icon:'⚔️' },
  head:     { name:'머리',   icon:'🪖' },
  shoulder: { name:'어깨',   icon:'🦺' },
  chest:    { name:'가슴',   icon:'🛡️' },
  cape:     { name:'망토',   icon:'🧣' },
  leg:      { name:'다리',   icon:'👖' },
  hand:     { name:'손',     icon:'🧤' },
  ring:     { name:'반지',   icon:'💍' },
  necklace: { name:'목걸이', icon:'📿' },
  earring:  { name:'귀걸이', icon:'👂' },
};
const PART_KEYS = Object.keys(PARTS);

// ── 옵션 정의 ─────────────────────────────────────────────
const OPT_TYPES = {
  atk:       { name:'공격력',       icon:'⚔️', suffix:''  },
  def:       { name:'방어력',       icon:'🛡️', suffix:''  },
  hp:        { name:'최대체력',     icon:'❤️', suffix:''  },
  crit:      { name:'크리티컬',     icon:'💥', suffix:'%' },
  cocoBonus: { name:'코코넛추가보상', icon:'🥥', suffix:''  },
};
const OPT_KEYS = Object.keys(OPT_TYPES);

// 등급별 옵션 수치 범위 [min, max]  (인덱스: normal~ultimate)
const OPT_RANGES = {
  atk:       [[3,8],[7,14],[11,20],[17,28],[24,38],[34,54],[48,72]],
  def:       [[3,8],[7,14],[11,20],[17,28],[24,38],[34,54],[48,72]],
  hp:        [[5,12],[10,22],[17,32],[27,44],[38,62],[54,86],[76,116]],
  crit:      [[1,2],[1,2],[1,2],[1,2],[1,2],[1,2],[1,2]],
  cocoBonus: [[1,1],[1,1],[1,2],[1,2],[2,3],[2,3],[3,5]],
};

// 옵션 드랍 가중치 (희귀할수록 낮음)
const OPT_WEIGHTS = [30, 28, 20, 16, 6];

// 등급 드랍 가중치
const GRADE_WEIGHTS = [40, 25, 16, 10, 6, 2, 1];

// 아이템 이름 풀
const ITEM_NAMES = {
  weapon:   ['목검','단검','장검','곡도','대검','도끼','창','해머','용사검','기사검','드래곤검','성검','불꽃검','냉기창','천둥해머'],
  head:     ['가죽모자','철투구','강철투구','기사투구','용사투구','마법사모자','드래곤투구','성기사투구'],
  shoulder: ['가죽어깨','철어깨','강철어깨','기사어깨','용사어깨','용의어깨','성기사어깨','드래곤어깨'],
  chest:    ['가죽갑옷','철갑옷','강철갑옷','기사갑옷','용사갑옷','드래곤갑옷','성기사갑옷','신의갑옷'],
  cape:     ['낡은망토','가죽망토','여행자망토','기사망토','용사망토','용의망토','성스러운망토','신화망토'],
  leg:      ['가죽바지','철바지','강철바지','기사바지','용사바지','드래곤레깅스','성기사바지','신화바지'],
  hand:     ['가죽장갑','철장갑','강철장갑','기사장갑','용사장갑','드래곤장갑','성기사장갑','신화장갑'],
  ring:     ['구리반지','은반지','금반지','루비반지','사파이어반지','에메랄드반지','다이아반지','용왕반지'],
  necklace: ['구리목걸이','은목걸이','금목걸이','용사목걸이','성기사목걸이','드래곤목걸이','성물목걸이','신화목걸이'],
  earring:  ['구리귀걸이','은귀걸이','금귀걸이','용사귀걸이','드래곤귀걸이','성기사귀걸이','천상귀걸이','신화귀걸이'],
};

// ── 드랍 로직 ─────────────────────────────────────────────
function rollGrade(maxGrade) {
  const maxIdx = GRADE_ORDER.indexOf(maxGrade);
  const w = GRADE_WEIGHTS.slice(0, maxIdx + 1);
  const total = w.reduce((a,b)=>a+b, 0);
  let r = Math.random() * total;
  for (let i = 0; i <= maxIdx; i++) { r -= w[i]; if (r <= 0) return GRADE_ORDER[i]; }
  return GRADE_ORDER[0];
}

function rollOption(usedTypes) {
  // 중복 허용: usedTypes 무시하고 가중치로만 뽑기
  const w = OPT_WEIGHTS.slice();
  const total = w.reduce((a,b)=>a+b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < OPT_KEYS.length; i++) { r -= w[i]; if (r <= 0) return OPT_KEYS[i]; }
  return OPT_KEYS[0];
}

function rollOptionValue(optType, gradeKey) {
  const gIdx = GRADE_ORDER.indexOf(gradeKey);
  const [mn, mx] = OPT_RANGES[optType][gIdx];
  const val = mn + Math.random() * (mx - mn);
  return optType === 'cocoHp' ? Math.round(val * 10) / 10 : Math.floor(val);
}

// ── 장비 생성 ─────────────────────────────────────────────
// maxGrade: 드랍 가능 최대 등급 / fixedPart: 지정 부위 / fixedGrade: 등급 고정
function generateEquipment(maxGrade = 'normal', fixedPart = null, fixedGrade = null) {
  const grade     = fixedGrade || rollGrade(maxGrade);
  const part      = fixedPart || PART_KEYS[Math.floor(Math.random() * PART_KEYS.length)];
  const gradeData = GRADES[grade];
  const names     = ITEM_NAMES[part];
  const name      = names[Math.floor(Math.random() * names.length)];

  const options = [];
  for (let i = 0; i < gradeData.optCount; i++) {
    const type  = rollOption(options.map(o=>o.type));
    const value = rollOptionValue(type, grade);
    options.push({ type, value });
  }

  return {
    uid:     Date.now() + Math.floor(Math.random() * 99999),
    name, part, grade,
    enhance: 0,
    options,
  };
}

// ── 인벤토리 추가 ─────────────────────────────────────────
function addToInventory(item) {
  if (!item) return false;
  if (G.inventory.length >= 49) return false;
  G.inventory.push(item);
  G.newItemAlert = true;
  if (!G.alertDismissed) G.alertDismissed = {};
  G.alertDismissed.bag    = false;
  G.alertDismissed.codex  = false;
  G.alertDismissed.enhance= false;
  saveState();
  // 즉시 nav 배지 갱신
  if (typeof renderNav === 'function') renderNav();
  // 장비 획득 토스트 (배치 처리)
  _equipToastQueue.push(item);
  clearTimeout(_equipToastTimer);
  _equipToastTimer = setTimeout(_flushEquipToast, 80);
  return true;
}

// 장비 토스트 큐
let _equipToastQueue = [];
let _equipToastTimer = null;
const _gradeColor = {normal:'#9ca3af',good:'#4ade80',rare:'#60a5fa',epic:'#c084fc',legendary:'#fbbf24',ultimate:'#f87171',myth:'#f43f5e'};
const _gradeNames = {normal:'일반',good:'좋음',rare:'희귀',epic:'영웅',legendary:'전설',ultimate:'궁극',myth:'신화'};

function _flushEquipToast() {
  if (!_equipToastQueue.length) return;
  const items = _equipToastQueue.splice(0);
  if (typeof _toast !== 'function') return;

  if (items.length === 1) {
    const it = items[0];
    const gCol  = _gradeColor[it.grade] || '#9ca3af';
    const gName = _gradeNames[it.grade] || it.grade || '';
    _toast(`🎒 <span style="color:${gCol};font-weight:900;">[${gName}]</span> ${it.name||'장비'} 가방에 추가됨!`, 'success', 2500);
  } else {
    _toast(`🎒 장비 ${items.length}개 가방에 추가됨!`, 'success', 2500);
  }
}

// ── 장비 장착 ─────────────────────────────────────────────
function equipItem(uid) {
  const idx = G.inventory.findIndex(i => i.uid === uid);
  if (idx < 0) return;
  const item    = G.inventory[idx];
  const oldItem = G.equipped[item.part];

  // 새 아이템 먼저 인벤에서 제거 (공간 확보)
  G.inventory.splice(idx, 1);

  // 기존 장착 아이템 → 인벤으로 반환 (공간이 생겼으므로 항상 가능)
  if (oldItem) G.inventory.push(oldItem);

  G.equipped[item.part] = item;
  updateMaxHp();
  saveState();
}

// ── 장비 해제 ─────────────────────────────────────────────
function unequipItem(part) {
  if (!G.equipped[part]) return;
  if (G.inventory.length >= 50) return;
  G.inventory.push(G.equipped[part]);
  G.equipped[part] = null;
  updateMaxHp();
  saveState();
}

// ── 장비 분해 ─────────────────────────────────────────────
function disassembleItem(uid) {
  const idx = G.inventory.findIndex(i => i.uid === uid);
  if (idx < 0) return 0;
  const item  = G.inventory[idx];
  const gIdx  = GRADE_ORDER.indexOf(item.grade);
  const enh   = item.enhance || 0;
  const stones = Math.max(1, Math.floor(Math.random() * (gIdx + 1) + enh));
  G.inventory.splice(idx, 1);
  G.enhanceStone = (G.enhanceStone || 0) + stones;
  saveState();
  return stones;
}

// ── 스탯 계산 ─────────────────────────────────────────────
function calcTotalStats() {
  const s = { atk:0, def:0, hp:0, crit:0, cocoBonus:0 };
  for (const item of Object.values(G.equipped)) {
    if (!item) continue;
    const enh = item.enhance || 0;
    for (const opt of item.options) {
      const val = opt.value * (1 + enh * 0.06);
      s[opt.type] = (s[opt.type] || 0) + Math.floor(val);
    }
  }
  // 도감 보너스 반영
  const cb = APP.codexBonus || {};
  if (cb.atk)       s.atk       = (s.atk       || 0) + cb.atk;
  if (cb.def)       s.def       = (s.def       || 0) + cb.def;
  if (cb.cocoBonus) s.cocoBonus = (s.cocoBonus || 0) + cb.cocoBonus;
  return s;
}

// 장비 변경 시 최대 체력 갱신
function updateMaxHp() {
  const s  = calcTotalStats();
  const cb = APP.codexBonus || {};
  G.maxHp  = MAX_HP + (s.hp || 0) + (cb.maxHp || 0);
  G.hp     = Math.min(G.hp, G.maxHp);
  // 체력바 즉시 갱신
  if (typeof renderHP === 'function') renderHP();
}

// ── 아이템 정렬 ───────────────────────────────────────────
function sortInventory() {
  const v = { ultimate:6, myth:5, legend:4, hero:3, rare:2, good:1, normal:0 };
  G.inventory.sort((a,b) => (v[b.grade]||0) - (v[a.grade]||0));
  saveState();
}

// ── 표시 헬퍼 ─────────────────────────────────────────────
function gradeColor(grade) { return GRADES[grade]?.color || '#9ca3af'; }
function gradeIcon(grade)  { return GRADES[grade]?.icon  || '⬜'; }
function gradeName(grade)  { return GRADES[grade]?.name  || '일반'; }

// 궁극 등급은 무지개 텍스트 스타일 반환
function gradeTextStyle(grade) {
  if (grade === 'ultimate') {
    return 'color:#e91e8c;font-weight:900;';
  }
  return `color:${gradeColor(grade)};`;
}

// 등급별 배경색 (안쪽 배경)
function gradeBg(grade) {
  switch(grade) {
    case 'normal':   return '#4b5563';
    case 'good':     return '#16a34a';
    case 'rare':     return '#1d4ed8';
    case 'hero':     return '#7e22ce';
    case 'legend':   return '#fc9611';
    case 'myth':     return '#b91c1c';
    case 'ultimate': return 'linear-gradient(135deg,#dc2626,#d97706,#16a34a,#1d4ed8,#7e22ce)';
    default:         return '#374151';
  }
}

function gradeStyle(grade) {
  const bg = grade === 'ultimate'
    ? 'linear-gradient(135deg,#dc2626,#d97706,#16a34a,#1d4ed8,#7e22ce)'
    : gradeBg(grade);
  // 전설/신화/궁극 반짝이는 애니메이션
  const anim = {
    legend:   'gradeShineOrange 2s ease-in-out infinite',
    myth:     'gradeShineRed 2s ease-in-out infinite',
    ultimate: 'gradeShineRainbow 1.5s ease-in-out infinite',
  }[grade] || '';
  const animStyle = anim ? `animation:${anim};` : '';
  return `background:${bg};${animStyle}`;
}
function itemDisplayName(item) {
  if (!item) return '';
  return (item.enhance > 0 ? `+${item.enhance} ` : '') + item.name;
}

// ── 나무막대기 (기본 시작 장비) ───────────────────────────
function createStarterWeapon() {
  return {
    uid:      0,           // 고정 uid (나무막대기 식별용)
    name:     '나무막대기',
    grade:    'normal',
    part:     'weapon',
    enhance:  0,
    isStarter: true,       // 기본 장비 플래그 (도감/강화 제한)
    options: [
      { type:'atk',  value:10 },
      { type:'def',  value:10 },
      { type:'crit', value:3  },
    ],
  };
}