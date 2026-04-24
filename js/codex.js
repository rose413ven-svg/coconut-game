'use strict';
// ============================================================
// codex.js  —  장비 도감 시스템
// 도감 100종 정의, 등록, 보상 적용, 알림 처리
// ============================================================

// ── 도감 목록 생성 (100종) ───────────────────────────────
// 85종: 이름 기반 / 15종: 강화 달성 기반
const CODEX_LIST = (function() {
  const list = [];
  let id = 1;

  // 보상 풀 (순서대로 반복 사용)
  const RW = [
    { r:{maxHp:1},        d:'최대체력 +1'       },
    { r:{maxHp:1},        d:'최대체력 +1'       },
    { r:{maxHp:2},        d:'최대체력 +2'       },
    { r:{cocoBonus:1},    d:'코코넛추가보상 +1'  },
    { r:{maxHp:2},        d:'최대체력 +2'       },
    { r:{maxHp:3},        d:'최대체력 +3'       },
    { r:{cocoBonus:1},    d:'코코넛추가보상 +1'  },
    { r:{maxHp:3},        d:'최대체력 +3'       },
    { r:{cocoBonus:1},    d:'코코넛추가보상 +1'  },
    { r:{maxHp:4},        d:'최대체력 +4'       },
    { r:{cocoBonus:2},    d:'코코넛추가보상 +2'  },
    { r:{maxHp:4},        d:'최대체력 +4'       },
    { r:{cocoBonus:2},    d:'코코넛추가보상 +2'  },
    { r:{cocoBonus:3},    d:'코코넛추가보상 +3'  },
    { r:{maxHp:5},        d:'최대체력 +5'       },
  ];

  let ri = 0, added = 0;
  for (const part of PART_KEYS) {
    for (const name of ITEM_NAMES[part]) {
      if (added >= 85) break;
      const req = 1; // 모든 항목 1개 등록으로 달성
      const rw  = RW[ri % RW.length];
      list.push({ id:id++, name, part, required:req,
                  isEnhance:false, reward:rw.r, rewardDesc:rw.d });
      ri++; added++;
    }
    if (added >= 85) break;
  }

  // 강화 달성 도감 (15종) - 공격력/방어력만
  const ENH = [
    [3, {atk:1},  '공격력 +1' ],
    [3, {def:1},  '방어력 +1' ],
    [4, {atk:1},  '공격력 +1' ],
    [4, {def:2},  '방어력 +2' ],
    [5, {atk:2},  '공격력 +2' ],
    [5, {def:2},  '방어력 +2' ],
    [6, {atk:2},  '공격력 +2' ],
    [6, {def:3},  '방어력 +3' ],
    [7, {atk:3},  '공격력 +3' ],
    [7, {def:3},  '방어력 +3' ],
    [8, {atk:3},  '공격력 +3' ],
    [8, {def:4},  '방어력 +4' ],
    [9, {atk:3},  '공격력 +3' ],
    [9, {def:5},  '방어력 +5' ],
    [9, {atk:3},  '공격력 +3' ],
  ];
  ENH.forEach(([minEnh, reward, rewardDesc]) => {
    list.push({ id:id++, isEnhance:true, minEnhance:minEnh, required:1,
                name:null, part:null, reward, rewardDesc,
                displayName:`+${minEnh} 이상 강화 장비 등록` });
  });

  return list;
})();

// ── 도감 항목 검색 ────────────────────────────────────────
// 아이템이 매칭되는 도감 항목 반환 (없으면 null)
function getCodexEntry(item) {
  if (!item) return null;
  // 일반 이름 항목
  const byName = CODEX_LIST.find(e => !e.isEnhance && e.name === item.name);
  if (byName) return byName;
  // 강화 달성 항목
  if (item.enhance > 0) {
    const byEnh = CODEX_LIST.find(e => e.isEnhance && item.enhance >= e.minEnhance
      && !isCodexComplete(e.id));
    if (byEnh) return byEnh;
  }
  return null;
}

// ── 등록 가능 여부 ────────────────────────────────────────
function canRegisterForCodex(item) {
  if (!item) return null;
  if (item.isStarter) return null; // 기본 장비는 도감 등록 불가
  const entry = getCodexEntry(item);
  if (!entry) return null;
  if (isCodexComplete(entry.id)) return null;
  return entry;
}

// ── 도감 완료 여부 ────────────────────────────────────────
function isCodexComplete(entryId) {
  const entry = CODEX_LIST.find(e => e.id === entryId);
  if (!entry) return false;
  const cnt = (APP.codex || {})[entryId] || 0;
  return cnt >= entry.required;
}

// ── 도감 등록 ─────────────────────────────────────────────
// 인벤토리의 아이템을 도감에 등록
// 반환: 'success' | 'already' | 'no_match' | 'no_item'
function registerToCodex(uid) {
  const idx  = G.inventory.findIndex(i => i.uid === uid);
  if (idx < 0) return 'no_item';

  const item  = G.inventory[idx];
  const entry = canRegisterForCodex(item);
  if (!entry) return 'no_match';

  // 등록 처리
  if (!APP.codex) APP.codex = {};
  APP.codex[entry.id] = (APP.codex[entry.id] || 0) + 1;

  // 아이템 소멸
  G.inventory.splice(idx, 1);

  // 완료 시 보상 적용
  if (isCodexComplete(entry.id)) {
    applyCodexReward(entry.reward);
  }

  saveState();
  return 'success';
}

// ── 보상 적용 ─────────────────────────────────────────────
function applyCodexReward(reward) {
  if (!APP.codexBonus) APP.codexBonus = getEmptyCodexBonus();
  for (const [key, val] of Object.entries(reward)) {
    APP.codexBonus[key] = Math.round(((APP.codexBonus[key] || 0) + val) * 10) / 10;
  }
  // 최대체력 즉시 반영
  if (reward.maxHp) updateMaxHp();
}

// ── 전체 도감 보너스 재계산 ───────────────────────────────
// (저장 데이터 로드 후 호출)
function recalcCodexBonus() {
  APP.codexBonus = getEmptyCodexBonus();
  for (const entry of CODEX_LIST) {
    if (isCodexComplete(entry.id)) {
      for (const [key, val] of Object.entries(entry.reward)) {
        APP.codexBonus[key] = Math.round(((APP.codexBonus[key] || 0) + val) * 10) / 10;
      }
    }
  }
}

function getEmptyCodexBonus() {
  return { atk:0, def:0, maxHp:0, cocoBonus:0 };
}

// ── 알림 체크 ─────────────────────────────────────────────
// 인벤토리에서 도감 등록 가능한 아이템 uids 반환
function getCodexNotifUids() {
  return (G.inventory || [])
    .filter(item => canRegisterForCodex(item) !== null)
    .map(item => item.uid);
}

// 도감 알림 개수 (버튼 배지)
function getCodexNotifCount() {
  return getCodexNotifUids().length;
}

// ── 도감 진행도 ───────────────────────────────────────────
function getCodexProgress() {
  const total     = CODEX_LIST.length;
  const completed = CODEX_LIST.filter(e => isCodexComplete(e.id)).length;
  return { completed, total };
}