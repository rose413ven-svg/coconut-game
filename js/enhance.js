'use strict';
// ============================================================
// enhance.js  —  강화 시스템
// 성공률 계산, 결과 판정, 아이템 강화 적용 담당
// ============================================================

// ── 단계별 성공률 (GDD 8-2) ──────────────────────────────
//    1단계  2단계  3단계  4단계  5단계  6단계  7단계  8단계  9단계
const ENH_RATES = {
  normal:   [90, 75, 55],
  good:     [90, 75, 60, 45],
  rare:     [85, 70, 55, 45, 35],
  hero:     [85, 70, 55, 40, 30, 25],
  legend:   [80, 65, 50, 40, 30, 20, 15],
  myth:     [80, 65, 50, 35, 25, 20, 15, 15],
  ultimate: [75, 60, 45, 35, 25, 18, 15, 15, 15],
};

// 파괴구간 = 각 등급의 마지막 단계
const DESTROY_STAGE = {
  normal:3, good:4, rare:5, hero:6, legend:7, myth:8, ultimate:9
};

// ── 강화 헬퍼 ─────────────────────────────────────────────
// currentEnhance: 현재 강화 수치 (0 = +0 → +1 시도)
function getEnhSuccessRate(grade, currentEnhance) {
  const r = ENH_RATES[grade];
  if (!r || currentEnhance >= r.length) return 0;
  return r[currentEnhance];
}

function isDestroyZone(grade, currentEnhance) {
  return (currentEnhance + 1) === DESTROY_STAGE[grade];
}

function canEnhance(item) {
  if (!item) return false;
  if (item.isStarter) return false; // 기본 장비는 강화 불가
  const maxE = GRADES[item.grade]?.maxEnhance || 0;
  return item.enhance < maxE;
}

// 강화석 소모량 (등급 + 현재 강화 수치 기반)
function getEnhCost(grade, enhance) {
  // 모든 등급 동일: +1강=1개, +2강=2개 ... +9강=9개
  return Math.max(1, enhance + 1);
}

// ── 결과 판정 ─────────────────────────────────────────────
function rollEnhResult(grade, currentEnhance) {
  const rate       = getEnhSuccessRate(grade, currentEnhance) / 100;
  const isDestZone = isDestroyZone(grade, currentEnhance);

  if (Math.random() < rate) return 'success';

  // 실패 시
  if (isDestZone) {
    const r = Math.random();
    if (r < 0.50) return 'destroy'; // 50%: 파괴
    if (r < 0.80) return 'down';    // 30%: 하락
    return 'keep';                   // 20%: 유지
  } else {
    return Math.random() < 0.30 ? 'down' : 'keep';
  }
}

// ── 강화 적용 ─────────────────────────────────────────────
// result: 'success' | 'keep' | 'down' | 'destroy'
// 반환: 실제 적용된 결과 ('success'|'keep'|'down'|'destroy')
function applyEnhancement(item, result) {
  if (!item) return 'keep';

  if (result === 'success') {
    const stage = item.enhance + 1; // 올라가는 단계
    // 상승폭: 초반 6%, 중반 11%, 파괴구간 20% (GDD 8-5)
    const rate = stage <= 2 ? 0.06 : stage <= 5 ? 0.11 : 0.20;
    item.enhance++;
    item.options = item.options.map(opt => ({
      ...opt,
      value: opt.type === 'cocoHp'
        ? Math.round((opt.value + opt.value * rate) * 10) / 10
        : opt.value + Math.max(1, Math.round(opt.value * rate))
    }));
    saveState();
    return 'success';
  }

  if (result === 'down') {
    if (item.enhance > 0) item.enhance--;
    saveState();
    return 'down';
  }

  if (result === 'destroy') {
    const idx = G.inventory.findIndex(i => i.uid === item.uid);
    if (idx >= 0) G.inventory.splice(idx, 1);
    // 장착 중인 경우도 해제
    for (const part of Object.keys(G.equipped)) {
      if (G.equipped[part]?.uid === item.uid) G.equipped[part] = null;
    }
    updateMaxHp();
    saveState();
    return 'destroy';
  }

  return 'keep'; // 유지
}

// ── 강화 후 예상 옵션값 계산 (UI 표시용) ─────────────────
function previewEnhOptions(item) {
  if (!item) return [];
  const stage = item.enhance + 1;
  const rate  = stage <= 2 ? 0.06 : stage <= 5 ? 0.11 : 0.20;
  return item.options.map(opt => {
    const next = opt.type === 'cocoHp'
      ? Math.round((opt.value + opt.value * rate) * 10) / 10
      : opt.value + Math.max(1, Math.round(opt.value * rate));
    return { ...opt, next };
  });
}

// ── 강화 단계 테두리 색상 (GDD 8-6) ─────────────────────
// 캐릭터 화면의 장비 슬롯 테두리에 사용
function enhanceBorderColor(enhance) {
  if (enhance === 0)            return '#9ca3af';  // 회색
  if (enhance <= 2)             return '#e5e7eb';  // 흰색
  if (enhance <= 4)             return '#22c55e';  // 초록
  if (enhance <= 6)             return '#3b82f6';  // 파랑
  if (enhance <= 8)             return '#a855f7';  // 보라
  return 'rainbow';                                 // 최종: 무지개
}