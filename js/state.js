'use strict';
// ============================================================
// state.js  —  저장/불러오기 + 가상 플레이어 500명
// 생존시간: 분 단위 / PVP점수 / 생존력
// 1위: 1000분 / PVP 1150점 / 생존력 140000점
// 500위 기준, 상위 50위 표시
// ============================================================

// ── 랭킹 보상 상수 ──────────────────────────────────────────
// 생존력/PVP/무인도탈출: 매 코코넛 당첨 시 추가 코코넛
// 낚시: 최종 결과 HP 보너스 (1/2 수준)
// 코코넛보유량(11지역): 매 코코넛 당첨 시 추가 HP
const RANK_REWARD_TIERS = [
  { min:1,  max:5,   coco:40, fishHp:25, cocoHp:10 },
  { min:6,  max:10,  coco:25, fishHp:15, cocoHp:7  },
  { min:11, max:30,  coco:15, fishHp:8,  cocoHp:4  },
  { min:31, max:50,  coco:8,  fishHp:4,  cocoHp:2  },
  { min:51, max:100, coco:3,  fishHp:2,  cocoHp:1  },
];
function getRankReward(rank, type) {
  if (!rank) return null;
  const tier = RANK_REWARD_TIERS.find(t => rank >= t.min && rank <= t.max);
  if (!tier) return null;
  if (type === 'coco')    return tier.coco;
  if (type === 'fishHp')  return tier.fishHp;
  if (type === 'cocoHp')  return tier.cocoHp;
  return null;
}

const APP = {
  nickname: '',
  bestMins: 0,       // 최고 누적 생존시간(분)
  totalMins: 0,      // 누적 전체 생존시간(분)
  bestPvpScore: 0,   // PVP 최고 점수
  bestPower: 0,      // 최고 생존력
  bestRank: null,
  bestPvpRank: null,
  bestPowerRank: null,
  unlockedZone: 1,   // 현재 해금된 지역 번호
  zoneRecords: {},   // 지역별 독립 돌파시간 { 2: mins, 3: mins, ... } (0분 기준)
  escapeTotalMins: null, // 무인도 탈출 총 합산 시간 (1~10지역 합산, null=미완)
  codex: {},
  codexBonus: {},
};

// ── 이름 풀 ──────────────────────────────────────────────
const VP_NAMED = [
  '어둠의검사','빛의궁수','코코넛킹','IronWill','생존왕',
  '섬의제왕','야자나무','무인도왕','코코넛러버','서바이버',
  '정글파이터','해변전사','바다늑대','코코워리어','생존자47',
  'ShadowBlade','NightHawk','IslandKing','CocoMaster','WildSurvivor',
  '폭풍전야','모래바람','파도타기','열대우림','화산탈출자',
  '무인도생활자','정글맨','야자수쉐이크','코코아전사','밀림의왕',
  'BeachRaider','JungleFox','CoralKnight','TidalWave','StormBreaker',
  '생존의달인','야생의법칙','적도의용사','코코넛사냥꾼','섬탈출자',
  'DesertIsland','PalmWarrior','OceanDrifter','SunsetSurvivor','HeatWave',
  '코코강자','무인도왕자','생존마스터','IslandHero','UltimateSurvivor',
];
const VP_PREFIXES = ['서바이버','생존자','탐험가','코코','야자','정글','섬','모험가','전사','방랑자'];

function getVpName(i) {
  if (i < VP_NAMED.length) return VP_NAMED[i];
  const num = String(i + 1).padStart(3, '0');
  const pre = VP_PREFIXES[i % VP_PREFIXES.length];
  return `${pre}${num}`;
}

// ── 생존력 점수 계산 ────────────────────────────────────
// ATK*100 + DEF*50 + CRIT*50 + HP*50 + emHeal*10 + cocoHp*100
function calcPower(stats) {
  if (!stats) return 0;
  return Math.floor(
    (stats.atk       || 0) * 100 +
    (stats.def       || 0) * 50  +
    (stats.crit      || 0) * 50  +
    (stats.hp        || 0) * 50  +
    (stats.cocoBonus || 0) * 80
  );
}

// ── 가상 플레이어 500명 생성 ──────────────────────────────
// 생존시간: 1위=1000분, 500위≈62분
// PVP: 1위=1300점, 500위≈700점
// 생존력: 1위≈140000점, 500위≈5000점
function createVirtualPlayers() {
  const players = [];
  // 지역별 독립 돌파시간 1등 기준(분): 인덱스=지역번호
  const ZONE_BEST = [0, 0, 80, 105, 130, 160, 200, 250, 320, 460, 580, 730];
  // 500위 기준 배율 (1등 대비 약 3배)
  for (let i = 0; i < 500; i++) {
    const t = i / 499;
    const baseMins = Math.round(62 + (1000 - 62) * Math.pow(1 - t, 1.8));
    const mins = Math.max(62, baseMins + Math.floor((Math.random() - 0.5) * baseMins * 0.08));
    // PVP 1등 1150 수준으로 하향
    const basePvp = Math.round(920 + (1400 - 920) * Math.pow(1 - t, 1.4));
    const pvp = Math.max(920, basePvp + Math.floor((Math.random() - 0.5) * 30));
    const basePow = Math.round(5000 + (140000 - 5000) * Math.pow(1 - t, 1.6));
    const power = Math.max(5000, basePow + Math.floor((Math.random() - 0.5) * basePow * 0.1));

    const maxZone = Math.min(11, Math.max(1, Math.floor(1 + (1 - t) * 10)));
    const zoneRecords = {};
    let escapeTotalMins = null;
    let totalEscape = 0;
    let completedAll = maxZone >= 11;
    for (let z = 2; z <= maxZone; z++) {
      const best = ZONE_BEST[z] || 40;
      const multi = 1 + t * 2 + Math.random() * 0.5;
      const rec = Math.max(best, Math.round(best * multi + Math.random() * 10));
      zoneRecords[z] = rec;
      if (z <= 11) totalEscape += rec;
    }
    if (completedAll) escapeTotalMins = totalEscape;

    // 낚시 최고점수: 1등 195~205점, 500등 5~15점
    const baseFish = Math.round(15 + (200 - 15) * Math.pow(1 - t, 1.6));
    const fishScore = Math.max(5, baseFish + Math.floor((Math.random() - 0.5) * 10));

    // 코코넛 랭킹: 무인도 탈출 완료(11지역)한 플레이어만 보유
    // 1등 약 180,000개, 하위 약 10,000개 수준
    // 무인도 탈출 완료(10지역 클리어)한 플레이어 또는 상위 30%(t<0.3)는 코코넛 보유
    const hasEscaped = completedAll || (maxZone >= 10 && Math.random() < 0.7);
    const cocoBal = hasEscaped
      ? Math.round(10000 + (180000 - 10000) * Math.pow(1 - t, 1.5) + Math.floor(Math.random() * 5000))
      : null;

    players.push({ name: getVpName(i), mins, pvp, power, fishScore, zoneRecords, maxZone, escapeTotalMins, cocoBal });
  }
  return players;
}

// ── 10분마다 업데이트 ────────────────────────────────────
function updateVirtualPlayers() {
  if (!APP.virtualPlayers) return;

  // 랭킹 보상 등급 업데이트 (10분마다)
  if (typeof calcPowerRank === 'function') {
    const myPow    = (typeof calcPower === 'function' && typeof calcTotalStats === 'function') ? calcPower(calcTotalStats()) : 0;
    const myPvp    = (typeof G !== 'undefined') ? (G.pvpScore||900) : 900;
    const myEscape = APP.escapeTotalMins || null;
    const myFish   = APP.bestFishScore || 0;
    const myCoco   = (APP.escapeTotalMins) ? Math.floor((typeof G !== 'undefined' ? G.cocoGold||0 : 0)) : null;
    APP._rankRewards = {
      power:   getRankReward(calcPowerRank(myPow),   'coco'),
      pvp:     getRankReward(calcPvpRank(myPvp),     'coco'),
      escape:  getRankReward(calcEscapeRank(myEscape), 'coco'),
      fish:    getRankReward(calcFishRank(myFish),   'fishHp'),
      cocoHp:  getRankReward(calcCocoRank(myCoco),   'cocoHp'),
    };
  }
  const userMins = (typeof G !== 'undefined') ? (G.zoneHours || G.hours || 0) : 0;
  const boost = Math.min(3, 1 + userMins / 500);

  // 지역별 1등 기준시간 (1지역→2지역 = 40분 기준)
  const ZONE_BEST = [0, 0, 80, 105, 130, 160, 200, 250, 320, 460, 580, 730];

  APP.virtualPlayers.forEach((p, i) => {
    const t = i / 499; // 0=최상위, 1=최하위

    // ① 생존시간: 75% 확률 증가, 5% 확률 감소
    const r1 = Math.random();
    if (r1 < 0.75) {
      p.mins += Math.max(1, Math.floor((Math.random() * 3 * (1 - t * 0.6) + 1) * boost));
    } else if (r1 < 0.80 && i > 400) {
      p.mins = Math.max(62, p.mins - Math.floor(Math.random() * 10 + 5));
    }

    // ② PVP: 55%승/25%패/20%유지 (상승 속도 느리게)
    const r2 = Math.random();
    if      (r2 < 0.55) p.pvp = Math.min(1500, p.pvp + Math.floor(Math.random() * 5 + 2));
    else if (r2 < 0.80) p.pvp = Math.max(500,  p.pvp - Math.floor(Math.random() * 5 + 2));

    // ③ 생존력: 서서히 증가
    if (Math.random() < 0.3) {
      p.power = Math.min(200000, p.power + Math.floor(Math.random() * 300 + 80));
    }

    // ⑤ 코코넛 잔액: 11지역 진입자만, 10분마다 랜덤 증감
    if (p.cocoBal !== null && p.cocoBal !== undefined) {
      const rCoco = Math.random();
      if      (rCoco < 0.55) p.cocoBal = Math.min(999999, p.cocoBal + Math.floor(Math.random() * 3000 + 500));
      else if (rCoco < 0.80) p.cocoBal = Math.max(0,      p.cocoBal - Math.floor(Math.random() * 2000 + 300));
    }

    // ④ 지역돌파: 아주 가끔(3%) 조금씩 기록 단축
    if (Math.random() < 0.03 && p.zoneRecords) {
      const zones = Object.keys(p.zoneRecords).map(Number);
      if (zones.length > 0) {
        const z = zones[Math.floor(Math.random() * zones.length)];
        const best = ZONE_BEST[z] || 40;
        const cur  = p.zoneRecords[z];
        // 최소 1등 기준 105%까지만 단축 가능
        const minPossible = Math.ceil(best * (1 + t * 0.8));
        if (cur > minPossible) {
          p.zoneRecords[z] = Math.max(minPossible, cur - Math.floor(Math.random() * 5 + 1));
          // 무인도탈출 합산 재계산
          if (p.escapeTotalMins !== null) {
            const allZ = [2,3,4,5,6,7,8,9,10,11];
            if (allZ.every(z2 => p.zoneRecords[z2] !== undefined)) {
              p.escapeTotalMins = allZ.reduce((s, z2) => s + p.zoneRecords[z2], 0);
            }
          }
        }
      }
    }

    // ⑤ 무인도탈출: 아직 완료 안 한 플레이어 중 일부가 완료 (시간에 따라 인원 증가)
    if (!p.escapeTotalMins && p.maxZone >= 10 && Math.random() < 0.005) {
      const allZ = [2,3,4,5,6,7,8,9,10,11];
      // 11지역 기록이 없으면 생성
      if (!p.zoneRecords) p.zoneRecords = {};
      allZ.forEach(z => {
        if (!p.zoneRecords[z]) {
          const best = ZONE_BEST[z] || 40;
          const multi = 1 + t * 2 + Math.random() * 0.5;
          p.zoneRecords[z] = Math.round(best * multi);
        }
      });
      p.escapeTotalMins = allZ.reduce((s, z) => s + p.zoneRecords[z], 0);
      p.maxZone = 11;
    }
  });
  try { localStorage.setItem('coco_vp', JSON.stringify(APP.virtualPlayers)); } catch(e) {}
}

function loadVirtualPlayers() {
  try {
    const raw = localStorage.getItem('coco_vp');
    if (raw) {
      APP.virtualPlayers = JSON.parse(raw);
      // 구버전이거나 fishScore/power 기준 미달 시 재생성
      if (APP.virtualPlayers.length !== 500 ||
          !APP.virtualPlayers[0].power ||
          !APP.virtualPlayers[0].mins  ||
          !APP.virtualPlayers[0].zoneRecords ||
          APP.virtualPlayers[0].fishScore === undefined ||
          APP.virtualPlayers[0].cocoBal === undefined ||
          APP.virtualPlayers[0].power < 50000 ||
          APP.virtualPlayers.filter(p=>p.cocoBal!==null).length < 100) {
        APP.virtualPlayers = createVirtualPlayers();
        localStorage.setItem('coco_vp', JSON.stringify(APP.virtualPlayers));
      }
    } else {
      APP.virtualPlayers = createVirtualPlayers();
      localStorage.setItem('coco_vp', JSON.stringify(APP.virtualPlayers));
    }
  } catch(e) {
    APP.virtualPlayers = createVirtualPlayers();
  }
}

// ── 순위 계산 (500위 기준) ───────────────────────────────
function calcSurvivalRank(myMins) {
  if (!APP.virtualPlayers) return null;
  const above = APP.virtualPlayers.filter(p => p.mins > myMins).length;
  if (above >= 500) return null; // 500명 전부보다 낮음 → 랭킹없음
  return above + 1;
}
function calcPvpRank(myPvp) {
  if (!APP.virtualPlayers) return null;
  const above = APP.virtualPlayers.filter(p => p.pvp > myPvp).length;
  if (above >= 500) return null;
  return above + 1;
}
function calcPowerRank(myPower) {
  if (!APP.virtualPlayers) return null;
  const above = APP.virtualPlayers.filter(p => p.power > myPower).length;
  if (above >= 500) return null;
  return above + 1;
}
function calcFishRank(myScore) {
  if (!APP.virtualPlayers || !myScore) return null;
  const above = APP.virtualPlayers.filter(p => (p.fishScore||0) > myScore).length;
  if (above >= 500) return null;
  return above + 1;
}
function calcCocoRank(myBal) {
  if (!APP.virtualPlayers || !myBal) return null;
  const above = APP.virtualPlayers.filter(p => p.cocoBal !== null && p.cocoBal !== undefined && p.cocoBal > myBal).length;
  if (above >= 500) return null;
  return above + 1;
}

// 500위 랭킹 기준 최소 수치
function getRankCutoff(type) {
  if (!APP.virtualPlayers) return null;
  const sorted = [...APP.virtualPlayers].sort((a,b) =>
    type === 'pvp' ? b.pvp - a.pvp :
    type === 'power' ? b.power - a.power :
    b.mins - a.mins
  );
  const last = sorted[499];
  return type === 'pvp' ? last.pvp : type === 'power' ? last.power : last.mins;
}

// ── 지역 돌파 랭킹 (적은 생존시간 = 상위) ────────────────
function calcZoneRank(zoneId, myMins) {
  if (!APP.virtualPlayers || !myMins) return null;
  const above = APP.virtualPlayers.filter(p => {
    const rec = (p.zoneRecords||{})[zoneId];
    return rec !== undefined && rec < myMins;
  }).length;
  if (above >= 500) return null;
  return above + 1;
}
function getTopZone(zoneId, n=50) {
  if (!APP.virtualPlayers) return [];
  const withRecord = APP.virtualPlayers
    .filter(p => (p.zoneRecords||{})[zoneId] !== undefined)
    .map(p => ({ ...p, zoneMins: p.zoneRecords[zoneId] }))
    .sort((a,b) => a.zoneMins - b.zoneMins);
  // 공동 등수 처리
  let rank = 1;
  return withRecord.slice(0,n).map((p, i) => {
    if (i > 0 && p.zoneMins === withRecord[i-1].zoneMins) {
      // 이전과 동일 기록 → 같은 등수
    } else {
      rank = i + 1;
    }
    return {...p, rank};
  });
}

// ── 무인도 탈출 랭킹 (합산 시간 적을수록 상위) ────────────
function calcEscapeRank(myTotalMins) {
  if (!APP.virtualPlayers || !myTotalMins) return null;
  const above = APP.virtualPlayers.filter(p =>
    p.escapeTotalMins !== null && p.escapeTotalMins < myTotalMins
  ).length;
  if (above >= 500) return null;
  return above + 1;
}
function getTopEscape(n=50) {
  if (!APP.virtualPlayers) return [];
  return APP.virtualPlayers
    .filter(p => p.escapeTotalMins !== null)
    .sort((a,b) => a.escapeTotalMins - b.escapeTotalMins)
    .slice(0, n)
    .map((p, i) => ({ ...p, rank: i + 1 }));
}

// 유저 지역 돌파 기록 등록 (0분 기준 독립시간)
function recordZoneUnlock(zoneId, zoneMins) {
  if (!APP.zoneRecords) APP.zoneRecords = {};
  // 기존 기록이 없거나 더 빠르면 갱신
  if (!APP.zoneRecords[zoneId] || zoneMins < APP.zoneRecords[zoneId]) {
    APP.zoneRecords[zoneId] = zoneMins;
    // 무인도 탈출 합산 갱신 (2~11지역 모두 완료 시)
    const allZones = [2,3,4,5,6,7,8,9,10,11];
    if (allZones.every(z => APP.zoneRecords[z])) {
      APP.escapeTotalMins = allZones.reduce((s,z) => s + APP.zoneRecords[z], 0);
    }
    saveState();
    return true; // 신기록!
  }
  return false;
}
function getTopSurvival(n=50) {
  if (!APP.virtualPlayers) return [];
  return [...APP.virtualPlayers].sort((a,b)=>b.mins-a.mins).slice(0,n).map((p,i)=>({...p,rank:i+1}));
}
function getTopPvp(n=50) {
  if (!APP.virtualPlayers) return [];
  return [...APP.virtualPlayers].sort((a,b)=>b.pvp-a.pvp).slice(0,n).map((p,i)=>({...p,rank:i+1}));
}
function getTopPower(n=50) {
  if (!APP.virtualPlayers) return [];
  return [...APP.virtualPlayers].sort((a,b)=>b.power-a.power).slice(0,n).map((p,i)=>({...p,rank:i+1}));
}

// ── 저장 ────────────────────────────────────────────────
function saveState() {
  try {
    localStorage.setItem('coco_game', JSON.stringify({
      hp:G.hp, hours:G.hours, zoneHours:G.zoneHours||0, spins:G.spins, pvpScore:G.pvpScore,
      emergRdy:G.emergRdy, turnsLeft:G.turnsLeft, over:G.over, reviveUsed:G.reviveUsed,
      inventory:G.inventory||[], equipped:G.equipped||{}, enhanceStone:G.enhanceStone||0,
      playedMinis:G.playedMinis||[],
      cocoGold:G.cocoGold||0,
      comboMins:G.comboMins||0,
      comboLevel:G.comboLevel||0,
      slotCombo:G.slotCombo||0,
      potion:G.potion||0,
      tutorialDone:G.tutorialDone||false,
      tutorialFgDone:G.tutorialFgDone||[],
      tutorialJpDone:G.tutorialJpDone||false,
      starterGiven:G.starterGiven||false,
      newItemAlert:G.newItemAlert||false,
      alertDismissed:G.alertDismissed||{},
    }));
    localStorage.setItem('coco_app', JSON.stringify({
      nickname:APP.nickname,
      bestMins:APP.bestMins||0,
      totalMins:APP.totalMins||0,
      bestPvpScore:APP.bestPvpScore||0,
      bestPower:APP.bestPower||0,
      bestFishScore:APP.bestFishScore||0,
      bestRank:APP.bestRank||null,
      bestPvpRank:APP.bestPvpRank||null,
      bestPowerRank:APP.bestPowerRank||null,
      unlockedZone:APP.unlockedZone||1,
      zoneRecords:APP.zoneRecords||{},
      escapeTotalMins:APP.escapeTotalMins||null,
      codex:APP.codex||{},
      codexBonus:APP.codexBonus||{},
    }));
  } catch(e) { console.warn('저장 실패:', e); }
}

// ── 불러오기 ────────────────────────────────────────────
function loadSaved() {
  try {
    const appRaw  = localStorage.getItem('coco_app');
    const gameRaw = localStorage.getItem('coco_game');
    loadVirtualPlayers();
    if (!appRaw) return null;
    const appData = JSON.parse(appRaw);
    APP.nickname      = appData.nickname      || '';
    APP.bestMins      = appData.bestMins      || appData.bestHours || 0;
    APP.totalMins     = appData.totalMins     || 0;
    APP.bestPvpScore  = appData.bestPvpScore  || 0;
    APP.bestPower     = appData.bestPower     || 0;
    APP.bestFishScore = appData.bestFishScore || 0;
    APP.bestRank      = appData.bestRank      || null;
    APP.bestPvpRank   = appData.bestPvpRank   || null;
    APP.bestPowerRank = appData.bestPowerRank || null;
    APP.unlockedZone    = appData.unlockedZone  || 1;
    APP.zoneRecords     = appData.zoneRecords   || {};
    APP.escapeTotalMins = appData.escapeTotalMins || null;
    APP.codex           = appData.codex         || {};
    APP.codexBonus      = appData.codexBonus    || {};
    if (!APP.nickname) return 'new';
    if (gameRaw) {
      const gd = JSON.parse(gameRaw);
      G.hp            = gd.hp            ?? MAX_HP;
      G.hours         = gd.hours         ?? 0;
      G.zoneHours     = gd.zoneHours     ?? 0;
      G.spins         = gd.spins         ?? 0;
      G.pvpScore      = gd.pvpScore      ?? 900;
      G.comboMins     = gd.comboMins     || 0;
      G.comboLevel    = gd.comboLevel    || 0;
      G.slotCombo     = gd.slotCombo     || 0;
      G.emergRdy      = gd.emergRdy      ?? false;
      G.turnsLeft     = gd.turnsLeft     ?? EMTURNS;
      G.over          = gd.over          ?? false;
      G.reviveUsed    = gd.reviveUsed    ?? false;
      G.inventory     = gd.inventory     || [];
      G.equipped      = gd.equipped      || G.equipped;
      G.enhanceStone  = gd.enhanceStone  || 0;
      G.playedMinis   = gd.playedMinis   || [];
      G.cocoGold      = gd.cocoGold      || 0;
      G.potion        = gd.potion        || 0;
      G.tutorialDone  = gd.tutorialDone  || false;
      G.tutorialFgDone= gd.tutorialFgDone|| [];
      G.tutorialJpDone= gd.tutorialJpDone|| false;
      G.starterGiven  = gd.starterGiven  || false;
      G.newItemAlert    = gd.newItemAlert    || false;
      G.alertDismissed  = gd.alertDismissed  || {};
      updateMaxHp();
      G.hp = Math.min(G.hp, G.maxHp);
      return 'resume';
    }
    return 'new';
  } catch(e) {
    console.warn('불러오기 실패:', e);
    loadVirtualPlayers();
    return null;
  }
}

function clearGameSave() { try { localStorage.removeItem('coco_game'); } catch(e) {} }

function updateBest() {
  if (G.hours > APP.bestMins) { APP.bestMins = G.hours; saveState(); }
}