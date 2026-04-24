'use strict';
// ============================================================
// main.js  —  화면 전환 & 앱 초기화
// ============================================================

// 서브화면에서 뒤로가기 시 돌아갈 화면 추적
let prevScreen = 'game';

// ── 화면 전환 ────────────────────────────────────────────
function showScreen(id, cb, dur=280, color='white') {
  const ov = document.getElementById('fade-overlay');
  ov.style.background    = color;
  ov.style.transition    = `opacity ${dur}ms`;
  ov.style.opacity       = '1';
  ov.style.pointerEvents = 'all';
  setTimeout(() => {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const t = document.getElementById('screen-'+id);
    if (t) t.classList.add('active');
    if (cb) cb();
    ov.style.opacity       = '0';
    ov.style.pointerEvents = 'none';
  }, dur);
}

// ── 시작화면 표시 (버튼 텍스트 조건부 업데이트) ──────────
function showStartScreen(dur=280) {
  const hasOngoing = APP.nickname && !G.over && G.hours > 0;
  const btn = document.getElementById('btn-start');
  if (btn) btn.textContent = hasOngoing ? '▶ 생존 계속하기' : '▶ 생존 시작';
  showScreen('start', null, dur);
}

// 상점 탭 전환
function switchShopTab(tab) {
  const ig = document.getElementById('shop-ingame');
  const pr = document.getElementById('shop-premium');
  const t1 = document.getElementById('shop-tab-ingame');
  const t2 = document.getElementById('shop-tab-premium');
  if (!ig) return;
  if (tab === 'ingame') {
    ig.style.display='block'; pr.style.display='none';
    t1.style.background='var(--ct-1)'; t1.style.color='white';
    t2.style.background='var(--cb)';   t2.style.color='var(--ct-2)';
  } else {
    ig.style.display='none'; pr.style.display='block';
    t1.style.background='var(--cb)';   t1.style.color='var(--ct-2)';
    t2.style.background='var(--ct-1)'; t2.style.color='white';
  }
}

// 물약 구매
function _buyPotion() {
  const zone = APP.unlockedZone || 1;
  const price = getZonePotionPrice(zone);
  if (Math.floor(G.cocoGold||0) < price) return;
  if ((G.potion||0) >= POTION_MAX) return;
  G.cocoGold = (G.cocoGold||0) - price;
  G.potion = (G.potion||0) + 1;
  saveState();
  renderCtrl();
  const subContent = document.getElementById('sub-content');
  if (subContent) subContent.innerHTML = buildSubContent('shop');
}

// ── 강화 팝업 열기 ────────────────────────────────────────
function openEnhPopup(uid) {
  const item = G.inventory.find(i => i.uid === uid)
             || Object.values(G.equipped).find(i => i && i.uid === uid);
  if (!item) return;
  enhSelectedUid = uid;

  const stones     = G.enhanceStone || 0;
  const rate       = getEnhSuccessRate(item.grade, item.enhance);
  const isDestZone = isDestroyZone(item.grade, item.enhance);
  const cost       = getEnhCost(item.grade, item.enhance);
  const hasStones  = stones >= cost;
  const preview    = previewEnhOptions(item);
  const clr        = gradeColor(item.grade);
  const clrStyle   = gradeTextStyle(item.grade);
  const isEq       = Object.values(G.equipped).some(e => e && e.uid === item.uid);

  const optRows = preview.map(o => {
    const ot = OPT_TYPES[o.type];
    return `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:0.5px solid var(--cb-t);font-size:11px;">
      <span style="color:var(--ct-2)">${ot.icon} ${ot.name}</span>
      <span style="color:var(--ct-1)">${o.value}${ot.suffix}
        <span style="color:var(--ct-success);font-weight:700">→ ${o.next}${ot.suffix}</span>
      </span>
    </div>`;
  }).join('');

  const overlay = document.createElement('div');
  overlay.id = 'enh-popup';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px);';
  overlay.innerHTML = `
    <div style="background:var(--cb);border:1.5px solid ${clr};border-radius:16px;padding:20px;width:90%;max-width:320px;font-family:var(--font);">
      <!-- 헤더 -->
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
        <span style="font-size:26px">${PARTS[item.part].icon}</span>
        <div style="flex:1;">
          <div style="font-size:13px;font-weight:700;${clrStyle}">
            ${item.enhance>0?`+${item.enhance} `:''}${item.name}
            ${isEq?`<span style="font-size:9px;background:var(--ct-success);color:white;border-radius:3px;padding:0 4px;margin-left:4px;">착용중</span>`:''}
          </div>
          <div style="font-size:10px;${clrStyle}">${gradeIcon(item.grade)} ${gradeName(item.grade)}</div>
        </div>
        <button onclick="document.getElementById('enh-popup').remove();"
          style="background:none;border:none;font-size:18px;color:var(--ct-2);cursor:pointer;padding:0 4px;">✕</button>
      </div>

      <!-- 옵션 미리보기 -->
      <div style="margin-bottom:10px;">${optRows}</div>

      <!-- 강화 정보 -->
      <div style="display:flex;justify-content:space-between;margin-bottom:5px;font-size:11px;">
        <span style="color:var(--ct-2)">성공률</span>
        <span style="font-weight:700;color:${rate>=70?'var(--ct-success)':rate>=40?'var(--ct-warning)':'var(--ct-danger)'}">${rate}%${isDestZone?' ⚠️파괴구간':''}</span>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:12px;font-size:11px;">
        <span style="color:var(--ct-2)">강화석 소모</span>
        <span style="font-weight:700;color:${hasStones?'var(--ct-1)':'var(--ct-danger)'}">${cost}개 (보유 ${stones}개)</span>
      </div>

      <!-- 강화 게이지 -->
      <div style="margin-bottom:10px;">
        <div style="font-size:10px;color:var(--ct-2);margin-bottom:4px;">강화 게이지</div>
        <div id="enh-gauge-track" style="position:relative;height:44px;border-radius:8px;overflow:hidden;background:#b91c1c;border:1px solid #991b1b;">
          <div id="enh-success-zone" style="position:absolute;height:100%;background:#1d4ed8;border-left:2px solid #3b82f6;border-right:2px solid #3b82f6;left:20%;width:${rate}%;"></div>
          <div id="enh-destroy-zone" style="display:${isDestZone?'block':'none'};position:absolute;height:100%;right:0;width:8%;background:rgba(220,38,38,.25);border-left:2px solid rgba(220,38,38,.6);"></div>
          <div id="enh-pointer" style="position:absolute;top:0;height:100%;width:3px;background:#111827;left:0%;border-radius:1px;"></div>
          <div id="enh-guide-txt" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:10px;color:#ffffff;font-weight:700;pointer-events:none;text-shadow:0 1px 3px rgba(0,0,0,.8);">강화 시작 버튼을 누르세요</div>
        </div>
      </div>

      <!-- 결과 메시지 -->
      <div id="enh-msg" style="text-align:center;font-size:12px;font-weight:600;color:var(--ct-2);min-height:18px;margin-bottom:10px;"></div>

      <!-- 강화 시작 버튼 -->
      <button id="enh-start-btn" onclick="startEnhancement()"
        ${hasStones?'':'disabled'}
        style="width:100%;padding:12px;background:${hasStones?'#ca8a04':'var(--cbp)'};
          border:0.5px solid ${hasStones?'#a16207':'var(--cb-2)'};border-radius:10px;
          font-size:14px;font-weight:700;color:${hasStones?'white':'var(--ct-2)'};
          cursor:${hasStones?'pointer':'not-allowed'};font-family:var(--font);">
        ⚒️ 강화 시작
      </button>
    </div>`;
  document.body.appendChild(overlay);
}

// 랭킹 탭 전환
// 캐릭터창 스탯 설명 하단 표시
let _lastStatTipKey = null;
function _charStatTip(key, desc) {
  const box = document.getElementById('char-stat-tip-box');
  if (!box) return;
  if (_lastStatTipKey === key) {
    box.style.display = 'none';
    _lastStatTipKey = null;
    return;
  }
  _lastStatTipKey = key;
  box.style.display = 'block';
  box.textContent = desc;
  box.scrollIntoView({ behavior:'smooth', block:'nearest' });
}

function switchRankTab(tab) {
  const pv = document.getElementById('rank-pvp');
  const pw = document.getElementById('rank-power');
  const zn = document.getElementById('rank-zone');
  const es = document.getElementById('rank-escape');
  const fi = document.getElementById('rank-fishing');
  const co = document.getElementById('rank-coco');
  const btns = document.querySelectorAll('#sub-content .rank-tab-btn');
  if (!zn) return;
  if(pv) pv.style.display = tab==='pvp'     ? 'block' : 'none';
  if(pw) pw.style.display = tab==='power'   ? 'block' : 'none';
  if(zn) zn.style.display = tab==='zone'    ? 'block' : 'none';
  if(es) es.style.display = tab==='escape'  ? 'block' : 'none';
  if(fi) fi.style.display = tab==='fishing' ? 'block' : 'none';
  if(co) co.style.display = tab==='coco'    ? 'block' : 'none';
  const tabs = ['zone','escape','power','pvp','fishing','coco'];
  btns.forEach((b,i)=>{
    const t = tabs[i];
    b.style.background = tab===t ? 'var(--ct-1)' : 'var(--cb)';
    b.style.color      = tab===t ? 'white' : 'var(--ct-2)';
  });
}

// ── 게임 화면으로 이동 ────────────────────────────────────
function goToGame() {
  showScreen('game', () => {
    initSlotScreen();
    if (G.over) {
      // 재접속 시 사망 상태면 광고없이 부활(50% 패널티) 자동 적용
      if (G.tutorialDone) {
        const curCoco = G.cocoGold || 0;
        const penalty = Math.max(10, Math.floor(curCoco * 0.5));
        G.cocoGold = Math.max(0, curCoco - penalty);
      }
      G.over = false;
      G.hp   = G.maxHp || MAX_HP;
      G.msg  = '💀 마지막 사망 패널티 적용 후 재개됩니다.';
      G.msgType = 'danger';
      saveState();
      render();
    }
  }, 320);
}

// ── 서브화면 열기 (게임 중에서) ──────────────────────────
const SUB_TITLES = {
  bag:'🎒 인벤토리', char:'👤 캐릭터', enhance:'⚒️ 강화',
  codex:'📖 장비 도감', ranking:'🏆 랭킹', shop:'🥥 코코넛 상점', setting:'⚙️ 설정',
};

function openSub(id) {
  // 팝업 중, 사망 상태에서는 메뉴 차단
  if (G.popup || G.over) return;
  // 텐션/잭팟 중에는 메뉴 차단
  if (G.tension || G.isJackpot) return;

  // 자동탐험 중이면 일시정지
  if (G.isAuto || G.isSpinning) {
    clearTs(); stopAnim(); stopFlash(); S.stopTension(); S.stopSpin();
    G.isAuto = false; G.isSpinning = false; G.tension = false;
    G.stopCD = false;
    G.colStop = [true,true,true,true];
    if (G.finalGrid) G.dGrid = G.finalGrid.map(c=>c.slice());
    renderGrid(); renderCtrl();
    G._pausedByMenu = true; // 메뉴로 인한 일시정지 표시
  }

  // 메뉴 진입 시 어떤 메뉴 방문했는지 기록
  G._lastMenu = id;
  prevScreen = 'game'; // 게임화면에서 진입 → 돌아가기 시 game으로
  document.getElementById('sub-content').innerHTML = buildSubContent(id);
  showScreen('sub', null, 260);
}

// ── 서브화면 열기 (시작 화면에서) ────────────────────────
function openSubFromStart(id) {
  prevScreen = 'start'; // ← 돌아갈 화면: 시작화면
  document.getElementById('sub-title').textContent   = SUB_TITLES[id] || '';
  document.getElementById('sub-content').innerHTML   = buildSubContent(id);
  showScreen('sub', null, 260);
}

// ── 강화 화면 상태 ────────────────────────────────────────
let enhSelectedUid = null;  // 현재 선택된 강화 대상 아이템 uid
let enhRunning     = false;  // 게이지 진행 중 여부

// 강화 아이템 선택
function selectEnhItem(uid) {
  enhSelectedUid = uid;
  openSub('enhance');
}

// 강화 시작 버튼
function startEnhancement() {
  if (enhRunning) return;
  // 인벤토리 + 착용 장비 모두에서 탐색
  const item = G.inventory.find(i => i.uid === enhSelectedUid)
            || Object.values(G.equipped).find(i => i && i.uid === enhSelectedUid);
  if (!item || !canEnhance(item)) return;

  const cost = getEnhCost(item.grade, item.enhance);
  if ((G.enhanceStone || 0) < cost) {
    document.getElementById('enh-msg').textContent = '강화석이 부족합니다!';
    document.getElementById('enh-msg').style.color = 'var(--ct-danger)';
    return;
  }

  // 강화석 소모
  G.enhanceStone -= cost;
  enhRunning = true;

  // 결과 미리 판정
  const result      = rollEnhResult(item.grade, item.enhance);
  const successRate = getEnhSuccessRate(item.grade, item.enhance);

  // 게이지 표시 업데이트 + 안내 텍스트 즉시 숨김
  document.getElementById('enh-start-btn').disabled = true;
  document.getElementById('enh-msg').textContent    = '강화 중...';
  document.getElementById('enh-msg').style.color    = 'var(--ct-2)';
  const guideEl = document.getElementById('enh-guide-txt');
  if (guideEl) guideEl.style.display = 'none';

  // 성공 구간 랜덤 배치
  const zoneStart = 5 + Math.random() * (90 - successRate);
  const zoneEnd   = zoneStart + successRate;
  const successZone = document.getElementById('enh-success-zone');
  const destroyZone = document.getElementById('enh-destroy-zone');
  if (successZone) {
    successZone.style.left  = zoneStart + '%';
    successZone.style.width = successRate + '%';
    successZone.innerHTML = '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:600;color:rgba(220,220,220,.9);text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none;text-align:center;padding:0 4px;">파란색 부분에 바가 멈추면 성공</span>';
  }
  if (destroyZone) {
    const isDestZone = isDestroyZone(item.grade, item.enhance);
    destroyZone.style.display = isDestZone ? 'block' : 'none';
  }

  // 포인터 목표 위치 계산
  let targetPos;
  if (result === 'success') {
    targetPos = zoneStart + Math.random() * successRate * 0.8;
  } else {
    const failBefore = zoneStart > 8;
    const failAfter  = zoneEnd < 92;
    if (failBefore && failAfter) {
      targetPos = Math.random() < 0.5
        ? Math.random() * zoneStart * 0.8
        : zoneEnd + Math.random() * (95 - zoneEnd);
    } else if (failBefore) {
      targetPos = Math.random() * zoneStart * 0.8;
    } else {
      targetPos = zoneEnd + Math.random() * (95 - zoneEnd);
    }
  }
  targetPos = Math.min(95, Math.max(2, targetPos));

  // 포인터 스타일 변경 (흰색 + 노란 글로우 + 두께 8px)
  const pointer = document.getElementById('enh-pointer');
  if (pointer) {
    pointer.style.width      = '3px';
    pointer.style.background = '#ffffff';
    pointer.style.boxShadow  = '0 0 4px 2px rgba(255,255,255,.9), 0 0 8px 4px rgba(200,200,200,.6)';
    pointer.style.borderRadius = '3px';
    pointer.style.zIndex     = '10';
  }

  // 좌우 왕복하다 서서히 목표위치에서 멈추는 애니메이션
  const totalTime = 2200; // 2.2초
  const interval  = 20;
  const steps     = totalTime / interval;
  let step = 0;
  // 초기 진폭: 전체 바 너비의 절반, 감쇠하면서 목표 위치로 수렴
  const amplitude = 45; // 왕복 폭 (%)
  const freq      = 3.5; // 왕복 횟수

  const timer = setInterval(() => {
    step++;
    const progress = step / steps;           // 0→1
    const decay    = 1 - Math.pow(progress, 0.6); // 진폭 감쇠 (처음엔 크게, 끝에 0)
    const oscillate = Math.sin(progress * Math.PI * freq * 2) * amplitude * decay;
    // 목표 위치로 서서히 수렴하면서 진동
    const ease = Math.pow(progress, 0.4);    // 빠르게 목표 근처로
    const pos  = targetPos * ease + oscillate;
    const clamped = Math.min(97, Math.max(1, pos));
    if (pointer) pointer.style.left = clamped + '%';

    if (step >= steps) {
      clearInterval(timer);
      if (pointer) pointer.style.left = targetPos + '%';
      setTimeout(() => _showEnhResult(item, result), 300);
    }
  }, interval);
}

// 강화 결과 표시
function _showEnhResult(item, result) {
  const actual = applyEnhancement(item, result);
  enhRunning   = false;

  const msgEl = document.getElementById('enh-msg');
  const track  = document.getElementById('enh-gauge-track');

  if (actual === 'success') {
    if (msgEl) { msgEl.textContent = `✨ 강화 성공! +${item.enhance} 달성!`; msgEl.style.color='var(--ct-warning)'; }
    if (track)  track.style.animation = 'enhSuccess .4s ease-in-out 3';
    _playEnhSound('success');
  } else if (actual === 'down') {
    if (msgEl) { msgEl.textContent = `↓ 강화 하락... +${item.enhance}으로 감소`; msgEl.style.color='var(--ct-danger)'; }
    if (track)  track.style.animation = 'enhFail .3s ease-in-out 2';
    _playEnhSound('fail');
  } else if (actual === 'destroy') {
    if (msgEl) { msgEl.textContent = '💥 장비가 파괴되었습니다!'; msgEl.style.color='var(--ct-danger)'; }
    if (track)  track.style.animation = 'enhDestroy .25s ease-in-out 4';
    _playEnhSound('destroy');
    enhSelectedUid = null;
    setTimeout(() => {
      const pop = document.getElementById('enh-popup'); if(pop) pop.remove();
      openSub('enhance');
    }, 1200);
    return;
  } else {
    if (msgEl) { msgEl.textContent = '— 강화 유지 (변화 없음)'; msgEl.style.color='var(--ct-2)'; }
    _playEnhSound('keep');
  }

  // 자동 닫힘 제거 → 닫기 버튼 활성화 + 재강화 버튼 표시
  saveState();
  const startBtn = document.getElementById('enh-start-btn');
  if (startBtn) {
    startBtn.textContent = '⚒️ 다시 강화';
    startBtn.disabled = false;
    startBtn.style.background = '#ca8a04';
    startBtn.style.color = 'white';
    startBtn.style.cursor = 'pointer';
    startBtn.onclick = () => {
      const pop = document.getElementById('enh-popup');
      if (pop) pop.remove();
      openEnhPopup(item.uid);
    };
  }
  enhRunning = false;
  openSub('enhance'); // 인벤토리 백그라운드 갱신
}

function _playEnhSound(type) {
  if (!S.ctx) return;
  if (type === 'success') S.bigWin();
  else if (type === 'fail' || type === 'destroy') S.hpDown();
  else S.colStop();
}

// 토스트 팝업 (alert 대체)
function _toast(msg, type='success', duration=2200) {
  const existing = document.getElementById('toast-popup');
  if (existing) existing.remove();
  const t = document.createElement('div');
  t.id = 'toast-popup';
  const bg = type==='success' ? 'linear-gradient(135deg,#14532d,#166534)'
           : type==='warning' ? 'linear-gradient(135deg,#78350f,#92400e)'
           : 'linear-gradient(135deg,#1e3a8a,#1d4ed8)';
  const bd = type==='success' ? '#22c55e' : type==='warning' ? '#f59e0b' : '#3b82f6';
  t.style.cssText = `position:fixed;bottom:80px;left:50%;transform:translateX(-50%);
    z-index:9999;background:${bg};border:1.5px solid ${bd};
    border-radius:12px;padding:12px 20px;max-width:300px;width:90%;
    text-align:center;font-family:var(--font);font-size:13px;font-weight:700;
    color:white;box-shadow:0 4px 20px rgba(0,0,0,.5);
    animation:toastIn .3s ease-out;`;
  t.innerHTML = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.style.animation='toastOut .3s ease-in'; setTimeout(()=>t.remove(), 300); }, duration);
}

// 도감 등록 (팝업에서 호출)
function _doCodexReg(uid) {
  const item  = G.inventory.find(i => i.uid === uid);
  const entry = item ? canRegisterForCodex(item) : null;
  if (!entry) return;
  // 확인 팝업
  const overlay = document.createElement('div');
  overlay.id = 'codex-confirm-overlay';
  overlay.style.cssText = `position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);
    display:flex;align-items:center;justify-content:center;`;
  overlay.innerHTML = `
    <div style="background:var(--cb);border:1.5px solid var(--cb-t);border-radius:16px;
      padding:24px 20px;width:280px;text-align:center;font-family:var(--font);">
      <div style="font-size:20px;margin-bottom:8px;">📖</div>
      <div style="font-size:14px;font-weight:900;color:var(--ct-1);margin-bottom:6px;">도감 등록하시겠습니까?</div>
      <div style="font-size:11px;color:var(--ct-danger);margin-bottom:18px;">도감 등록 시 장비는 사라집니다.</div>
      <div style="display:flex;gap:10px;">
        <button onclick="document.getElementById('codex-confirm-overlay').remove();openSub('bag');"
          style="flex:1;padding:10px;border-radius:8px;border:1px solid var(--cb-t);
          background:var(--cbp);color:var(--ct-2);font-size:13px;font-weight:700;cursor:pointer;font-family:var(--font);">
          취소
        </button>
        <button onclick="_doCodexRegConfirm(${uid})"
          style="flex:1;padding:10px;border-radius:8px;border:none;
          background:#15803d;color:white;font-size:13px;font-weight:700;cursor:pointer;font-family:var(--font);">
          확인
        </button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
}
function _doCodexRegConfirm(uid) {
  document.getElementById('codex-confirm-overlay')?.remove();
  const item  = G.inventory.find(i => i.uid === uid);
  const entry = item ? canRegisterForCodex(item) : null;
  if (!entry) return;
  const result = registerToCodex(uid);
  document.getElementById('item-popup')?.remove();
  if (result === 'success') {
    const done = isCodexComplete(entry.id);
    _toast(done
      ? `📖 도감 등록 완료!<br>✅ ${entry.displayName||entry.name} 달성!<br>🎁 ${entry.rewardDesc}`
      : `📖 도감 등록! (${(APP.codex||{})[entry.id]||0}/${entry.required})<br>${entry.displayName||entry.name}`, 'info', 2500);
  }
  openSub('bag');
}

// 도감 화면에서 항목 직접 등록
function _doCodexRegByEntry(entryId) {
  const entry = CODEX_LIST.find(e => e.id === entryId);
  if (!entry) return;
  // 매칭 아이템 찾기
  const item = (G.inventory||[]).find(i => {
    if (entry.isEnhance) return i.enhance >= entry.minEnhance;
    return i.name === entry.name;
  });
  if (!item) return;
  const result = registerToCodex(item.uid);
  if (result === 'success') {
    const done = isCodexComplete(entryId);
    if (done) _toast(`✅ ${entry.displayName||entry.name} 달성!<br>🎁 ${entry.rewardDesc}`, 'warning', 2500);
    else _toast(`📖 도감 등록 완료!`, 'info');
  }
  openSub('codex');
}

// ── 아이템 상세 팝업 ─────────────────────────────────────
function showItemPopup(item, source='inventory') {
  if (!item) return;
  const existing = document.getElementById('item-popup');
  if (existing) existing.remove();

  const g      = GRADES[item.grade];
  const part   = PARTS[item.part];
  const enh    = item.enhance || 0;
  const clr    = gradeColor(item.grade);

  const overlay = document.createElement('div');
  overlay.id = 'item-popup';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:3000;padding:20px;backdrop-filter:blur(4px);';

  // 옵션 실제값 계산 (강화 반영)
  const calcVal = (o, e) => e > 0 ? Math.floor(o.value * (1 + e * 0.06)) : o.value;

  const optHtml = item.options.map(o => {
    const ot = OPT_TYPES[o.type];
    const v  = calcVal(o, enh);
    return `<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:0.5px solid rgba(255,255,255,0.15);font-size:12px;">
      <span style="color:#fefe61;font-weight:600">${ot.icon} ${ot.name}</span>
      <span style="color:#fefe61;font-weight:700">+${v}${ot.suffix}</span>
    </div>`;
  }).join('');

  // 착용 장비 비교 섹션 (인벤에서 클릭 + 같은 부위 착용 중일 때)
  let compareHtml = '';
  if (source === 'inventory') {
    const worn = G.equipped[item.part];
    if (worn && worn.uid !== item.uid) {
      const wornEnh = worn.enhance || 0;
      // 두 장비의 모든 옵션 타입 합집합
      const allTypes = [...new Set([
        ...item.options.map(o => o.type),
        ...worn.options.map(o => o.type)
      ])];
      const rows = allTypes.map(type => {
        const ot      = OPT_TYPES[type];
        // 같은 타입 옵션 모두 합산
        const newOpts = item.options.filter(o => o.type === type);
        const oldOpts = worn.options.filter(o => o.type === type);
        const newVal  = newOpts.reduce((s, o) => s + calcVal(o, enh), 0);
        const oldVal  = oldOpts.reduce((s, o) => s + calcVal(o, wornEnh), 0);
        const diff    = newVal - oldVal;
        // 한쪽에만 있는 옵션 표시
        const onlyNew = newOpts.length > 0 && oldOpts.length === 0;
        const onlyOld = oldOpts.length > 0 && newOpts.length === 0;
        const diffTxt = onlyNew
          ? `<span style="color:#44ff88;font-weight:700;">▲NEW +${newVal}</span>`
          : onlyOld
          ? `<span style="color:#ff6666;font-weight:700;">▼없음</span>`
          : diff > 0
          ? `<span style="color:#44ff88;font-weight:700;">▲+${diff}</span>`
          : diff < 0
          ? `<span style="color:#ff6666;font-weight:700;">▼${diff}</span>`
          : `<span style="color:rgba(255,255,255,.4);">─</span>`;
        return `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:0.5px solid rgba(255,255,255,.1);font-size:11px;">
          <span style="color:rgba(255,255,255,.6);">${ot.icon} ${ot.name}</span>
          <span style="display:flex;align-items:center;gap:6px;">
            <span style="color:rgba(255,255,255,.4);">${onlyNew ? '-' : oldVal}</span>
            <span style="color:rgba(255,255,255,.3);">→</span>
            <span style="color:#fff;font-weight:700;">${onlyOld ? '-' : newVal}</span>
            ${diffTxt}
          </span>
        </div>`;
      }).join('');
      const wornEnhTxt = wornEnh > 0 ? `+${wornEnh} ` : '';
      compareHtml = `
        <div style="margin:10px 0 4px;background:rgba(255,255,255,.05);border-radius:8px;padding:8px 10px;border:0.5px solid rgba(255,255,255,.12);">
          <div style="font-size:10px;color:rgba(255,255,255,.5);margin-bottom:6px;font-weight:600;">
            📊 착용 중인 ${part.name}과 비교
            <span style="color:rgba(255,255,255,.35);font-weight:400;"> (${wornEnhTxt}${worn.name})</span>
          </div>
          ${rows}
        </div>`;
    }
  }

  const btnStyle = (bg, fg='white') =>
    `flex:1;padding:10px;background:${bg};border:none;border-radius:8px;color:${fg};font-size:12px;font-weight:700;cursor:pointer;font-family:var(--font);transition:transform .12s,filter .12s;`;

  const canCodex = source === 'inventory' && canRegisterForCodex(item);
  const codexBadge = canCodex ? '<span style="position:absolute;top:-4px;right:-4px;background:#ef4444;color:white;border-radius:50%;width:15px;height:15px;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center;line-height:1;">!</span>' : '';

  const btnHtml = source === 'inventory'
    ? item.isStarter
      ? `<button onclick="equipItem(${item.uid});document.getElementById('item-popup').remove();openSub('bag');"
           style="${btnStyle('#a16207')}">장착</button>
         <button onclick="G.inventory.splice(G.inventory.findIndex(i=>i.uid===0),1);G.enhanceStone=(G.enhanceStone||0)+1;saveState();_toast('⚒️ 강화석 +1개 획득!','success');document.getElementById('item-popup').remove();openSub('bag');"
           style="${btnStyle('#991b1b')}">분해</button>`
      : `<button onclick="equipItem(${item.uid});document.getElementById('item-popup').remove();openSub('bag');"
           style="${btnStyle('#a16207')}">장착</button>
         ${canCodex?`<button onclick="_doCodexReg(${item.uid})" style="${btnStyle('#15803d')}position:relative;">도감등록${codexBadge}</button>`:''}
         <button onclick="const s=disassembleItem(${item.uid});_toast('⚒️ 강화석 +'+s+'개 획득!','success');document.getElementById('item-popup').remove();openSub('bag');"
           style="${btnStyle('#991b1b')}">분해</button>`
    : item.isStarter
      ? `<div style="flex:1;padding:10px;background:var(--cbp);border:0.5px solid var(--cb-2);border-radius:8px;color:var(--ct-2);font-size:11px;text-align:center;">기본 장비 (해제 불가)</div>`
      : `<button onclick="unequipItem('${item.part}');document.getElementById('item-popup').remove();openSub('char');"
           style="${btnStyle('var(--cbp)','#111')}border:0.5px solid var(--cb-2);">해제하기</button>`;

  overlay.innerHTML = `
    <div style="${gradeStyle(item.grade)}border:1.5px solid ${clr};border-radius:14px;padding:22px;width:100%;max-width:320px;font-family:var(--font);max-height:85vh;overflow-y:auto;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
        <span style="font-size:20px">${part.icon}</span>
        <div>
          <div style="font-size:15px;font-weight:700;color:#fff">${enh>0?`+${enh} `:''}${item.name}</div>
          <div style="font-size:11px;color:rgba(255,255,255,.85);font-weight:600">${g.icon} ${g.name} · ${part.name}</div>
        </div>
      </div>
      <div style="margin:12px 0 4px;">${optHtml}</div>
      <div style="margin-top:8px;font-size:10px;color:#fff;">강화 +${enh} / 최대 +${g.maxEnhance}</div>
      ${compareHtml}
      <div style="display:flex;gap:8px;margin-top:14px;">
        ${btnHtml}
        <button onclick="document.getElementById('item-popup').remove();"
          style="padding:10px 14px;background:var(--cbp);border:0.5px solid var(--cb-t);border-radius:8px;color:var(--ct-2);font-size:13px;cursor:pointer;font-family:var(--font);">✕</button>
      </div>
    </div>`;

  overlay.onclick = e => { if(e.target===overlay) overlay.remove(); };
  document.body.appendChild(overlay);
}

// ── 서브화면 콘텐츠 ──────────────────────────────────────
function buildSubContent(id) {
  const card = (icon, title, body) => `
    <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;padding:14px;margin-bottom:8px;">
      <div style="font-size:13px;font-weight:600;color:var(--ct-1);margin-bottom:6px;">${icon} ${title}</div>
      <div style="font-size:11px;color:var(--ct-2);line-height:1.7;">${body}</div>
    </div>`;

  switch(id) {

    // ── 🎒 인벤토리 ──────────────────────────────────────
    case 'bag': {
      const inv    = G.inventory || [];
      const count  = inv.length;
      const stones = G.enhanceStone || 0;
      const slots = Array(49).fill(null).map((_,i) => {
        const item = inv[i];
        if (!item) return `<div style="aspect-ratio:1;background:var(--cb);border:0.5px solid var(--cb-t);border-radius:8px;"></div>`;
        const clr  = gradeColor(item.grade);
        const part = PARTS[item.part];
        const enh  = item.enhance > 0 ? `<div style="position:absolute;top:2px;right:3px;font-size:8px;font-weight:700;color:${clr}">+${item.enhance}</div>` : '';
        const codexBadge = canRegisterForCodex(item) ? `<div style="position:absolute;top:2px;left:3px;font-size:8px;background:#dc2626;color:white;border-radius:50%;width:10px;height:10px;display:flex;align-items:center;justify-content:center;">!</div>` : '';

        // 업그레이드 화살표: 해당 부위 미착용 OR 착용 장비보다 등급 높으면 표시
        const equipped = G.equipped[item.part];
        const gradeIdx = GRADE_ORDER.indexOf(item.grade);
        const equippedIdx = equipped ? GRADE_ORDER.indexOf(equipped.grade) : -1;
        const isUpgrade = !equipped || gradeIdx > equippedIdx;
        const upgradeBadge = isUpgrade
          ? `<div style="position:absolute;bottom:2px;left:50%;transform:translateX(-50%);
               font-size:9px;font-weight:900;color:white;background:#16a34a;
               border-radius:4px;padding:0 3px;line-height:14px;">▲UP</div>`
          : '';

        return `<div onclick="showItemPopup(G.inventory[${i}],'inventory')"
          style="aspect-ratio:1;${gradeStyle(item.grade)}border:1.5px solid ${clr};border-radius:8px;
                 display:flex;align-items:center;justify-content:center;cursor:pointer;
                 position:relative;font-size:14px;">
          ${part.icon}${enh}${codexBadge}${upgradeBadge}
        </div>`;
      }).join('');

      return `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:13px;font-weight:600;color:var(--ct-1)">🎒 인벤토리 (${count}/49)</span>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:12px;font-weight:600;color:var(--ct-1)">강화석 ${stones}개</span>
            <button onclick="sortInventory();openSub('bag')"
              style="padding:6px 12px;background:var(--cb);border:0.5px solid var(--cb-2);border-radius:7px;font-size:11px;color:var(--ct-2);cursor:pointer;font-family:var(--font);">🔀 정렬</button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;margin-bottom:8px;">
          ${slots}
        </div>
        <div style="font-size:10px;color:var(--ct-2);text-align:center;margin-bottom:4px;">아이템을 탭하면 상세 정보를 볼 수 있습니다</div>
        <div style="font-size:9px;color:var(--ct-danger);text-align:center;">⚠️ 주의 : 가방이 가득찬 후 획득하는 장비는 자동삭제 처리</div>`;
    }

    // ── 👤 캐릭터 ────────────────────────────────────────
    case 'char': {
      const stats  = calcTotalStats();
      const myPow  = calcPower(stats);
      const myHRank= calcSurvivalRank(G.hours);
      const myPRank= calcPvpRank(G.pvpScore||1000);
      const myWRank= calcPowerRank(myPow);
      const emBase   = Math.floor((G.maxHp||MAX_HP) * POTION_HP_PCT);
      const cocoBonusTotal = (stats.cocoBonus||0);
      const eq = G.equipped || {};

      const slot = (part) => {
        const item = eq[part];
        const p    = PARTS[part];
        if (item) {
          const enh = item.enhance > 0 ? `+${item.enhance}` : '';
          return `<div onclick="showItemPopup(G.equipped['${part}'],'equipped')"
            style="${gradeStyle(item.grade)}border:2px solid #111;border-radius:5px;
                   aspect-ratio:1;text-align:center;cursor:pointer;
                   display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;">
            <div style="font-size:11px;line-height:1;">${p.icon}</div>
            <div style="font-size:5px;color:#fff;font-weight:700;line-height:1.1;">${enh}${item.name.length>4?item.name.slice(0,4)+'…':item.name}</div>
          </div>`;
        }
        return `<div style="background:var(--cb);border:2px solid #555;border-radius:5px;
                 aspect-ratio:1;text-align:center;opacity:.4;
                 display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;">
          <div style="font-size:11px;line-height:1;">${p.icon}</div>
          <div style="font-size:5px;color:var(--ct-2);">${p.name}</div>
        </div>`;
      };

      // 최고 생존력 갱신
      if (myPow > (APP.bestPower||0)) { APP.bestPower = myPow; }

      return `
        <!-- 현재 현황 (4칸) -->
        <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;padding:8px 10px;margin-bottom:6px;">
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:4px;">
            <div style="background:var(--cbp);border-radius:7px;padding:7px 4px;text-align:center;">
              <div style="font-size:9px;color:var(--ct-2);margin-bottom:2px;">💪생존력</div>
              <div style="font-size:12px;font-weight:700;color:var(--ct-success);">${myPow.toLocaleString()}</div>
            </div>
            <div style="background:var(--cbp);border-radius:7px;padding:7px 4px;text-align:center;">
              <div style="font-size:9px;color:var(--ct-2);margin-bottom:2px;">⚔️PVP</div>
              <div style="font-size:12px;font-weight:700;color:var(--ct-warning);">${G.pvpScore||900}점</div>
            </div>
            <div style="background:var(--cbp);border-radius:7px;padding:7px 4px;text-align:center;">
              <div style="font-size:9px;color:var(--ct-2);margin-bottom:2px;">🎣낚시</div>
              <div style="font-size:12px;font-weight:700;color:var(--ct-info);">${APP.bestFishScore||0}HP</div>
            </div>
            <div style="background:var(--cbp);border-radius:7px;padding:7px 4px;text-align:center;">
              <div style="font-size:9px;color:var(--ct-2);margin-bottom:2px;">🥥코코넛</div>
              <div style="font-size:11px;font-weight:700;color:#a0522d;">${(G.cocoGold||0).toFixed(2)}</div>
            </div>
          </div>
        </div>

        <!-- 장착장비 + 캐릭터정보 -->
        <div style="display:flex;gap:6px;margin-bottom:6px;">
          <!-- 왼쪽: 장착 장비 -->
          <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;padding:7px;flex:1;">
            <div style="font-size:9px;color:var(--ct-2);margin-bottom:4px;font-weight:600;text-align:center;">⚔️ 장착 장비</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px;margin-bottom:2px;">
              <div></div>${slot('weapon')}<div></div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px;margin-bottom:2px;">
              ${slot('head')}${slot('chest')}${slot('shoulder')}
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px;margin-bottom:2px;">
              ${slot('hand')}${slot('leg')}${slot('cape')}
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px;">
              ${slot('ring')}${slot('necklace')}${slot('earring')}
            </div>
            <div style="font-size:7px;color:var(--ct-2);text-align:center;margin-top:3px;">탭하면 해제</div>
          </div>

          <!-- 오른쪽: 캐릭터 정보 -->
          <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;padding:7px;flex:1;min-width:0;display:flex;flex-direction:column;">
            <div style="font-size:9px;color:var(--ct-2);margin-bottom:4px;font-weight:600;">📊 캐릭터 정보</div>
            <div style="flex:1;">
            ${(()=>{
              const fmt = v => (v%1===0) ? v : parseFloat(v.toFixed(2));
              const zone = APP.unlockedZone || 1;
              const baseHpCost = getZoneHpCost(zone);
              const realHpCost = calcRealHpCost(zone, stats.def || 0);
              const hpReduction = parseFloat((baseHpCost - realHpCost).toFixed(2));
              const atkCocoBuf  = parseFloat(((stats.atk||0)/40).toFixed(2));
              const rr          = APP._rankRewards || {};
              const rankCocoBuf = (rr.power||0) + (rr.pvp||0) + (rr.escape||0);
              const totalCocoBuf = parseFloat(((stats.cocoBonus||0) + atkCocoBuf + rankCocoBuf).toFixed(2));
              const emBase = Math.floor((G.maxHp||MAX_HP) * POTION_HP_PCT);
              const tips = {
                atk:'전투 데미지 증가 · 코코넛 추가 획득',
                def:'받는 피해 감소 · 체력감소량 감소',
                hp:'최대 체력량',
                crit:'치명타 확률 · 당첨 시 코코넛 1.5배',
                potion:'물약 사용 시 체력 회복량',
                coco:'당첨마다 추가 코코넛 · 랭킹보상 포함',
                hpReduce:'체력 기본감소량 감소 · 방어력 연동',
              };
              const rows = [
                ['atk','⚔️','공격력',fmt(stats.atk||0),''],
                ['def','🛡️','방어력',fmt(stats.def||0),''],
                ['hp','❤️','최대체력',G.maxHp||MAX_HP,''],
                ['crit','💥','크리티컬',fmt(stats.crit||0),'%'],
                ['potion','💊','응급치료',emBase,'HP'],
                ['coco','🥥','코코추가',totalCocoBuf,'개'],
                ['hpReduce','🔻','감소감소',hpReduction,'/분'],
              ];
              return rows.map(([key,ic,nm,v,sf])=>`
                <div onclick="_charStatTip('${key}','${tips[key]}')"
                  style="display:flex;justify-content:space-between;align-items:center;
                  padding:5px 2px;border-bottom:0.5px solid var(--cb-t);font-size:10px;cursor:pointer;">
                  <span style="color:var(--ct-2);white-space:nowrap;">${ic} ${nm}</span>
                  <span style="color:#111;font-weight:700;font-size:10px;white-space:nowrap;">${v}${sf}</span>
                </div>`).join('');
            })()}
            </div>
            <!-- 스탯 설명 (하단 여백) -->
            <div id="char-stat-tip-box" style="display:none;margin-top:4px;padding:4px 6px;
              background:rgba(202,138,4,.1);border-left:2px solid var(--ct-warning);
              border-radius:4px;font-size:9px;color:var(--ct-2);line-height:1.4;">
            </div>
          </div>
        </div>

        <!-- 최고기록 섹션 -->
        <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;padding:8px 10px;">
          <div style="font-size:9px;color:var(--ct-2);font-weight:600;margin-bottom:5px;">🏆 내 최고기록</div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">
            <div style="background:var(--cbp);border-radius:7px;padding:6px 4px;text-align:center;">
              <div style="font-size:8px;color:var(--ct-2);margin-bottom:1px;">🕐 누적생존</div>
              <div style="font-size:10px;font-weight:700;color:var(--ct-1);">${fmtTime(APP.totalMins||0)}</div>
            </div>
            <div style="background:var(--cbp);border-radius:7px;padding:6px 4px;text-align:center;">
              <div style="font-size:8px;color:var(--ct-2);margin-bottom:1px;">⚔️ PVP최고</div>
              <div style="font-size:10px;font-weight:700;color:var(--ct-warning);">${APP.bestPvpScore||G.pvpScore||900}점</div>
            </div>
            <div style="background:var(--cbp);border-radius:7px;padding:6px 4px;text-align:center;">
              <div style="font-size:8px;color:var(--ct-2);margin-bottom:1px;">💪 최고생존력</div>
              <div style="font-size:10px;font-weight:700;color:var(--ct-success);">${(APP.bestPower||0).toLocaleString()}</div>
            </div>
            <div style="background:var(--cbp);border-radius:7px;padding:6px 4px;text-align:center;">
              <div style="font-size:8px;color:var(--ct-2);margin-bottom:1px;">🎣 낚시최고</div>
              <div style="font-size:10px;font-weight:700;color:var(--ct-info);">${APP.bestFishScore||0}HP</div>
            </div>
            <div style="background:var(--cbp);border-radius:7px;padding:6px 4px;text-align:center;">
              <div style="font-size:8px;color:var(--ct-2);margin-bottom:1px;">🌴 무인도탈출</div>
              <div style="font-size:10px;font-weight:700;color:var(--ct-success);">${APP.escapeTotalMins?fmtTime(APP.escapeTotalMins):'미달성'}</div>
            </div>
          </div>
        </div>`;
    }

    case 'enhance': {
      const inv        = G.inventory || [];
      const equippedItems = Object.values(G.equipped).filter(i => i && canEnhance(i));
      const enhanceable = [
        ...equippedItems,
        ...inv.filter(i => canEnhance(i))
      ];
      const stones = G.enhanceStone || 0;

      const gridHtml = enhanceable.length === 0
        ? `<div style="text-align:center;color:var(--ct-2);padding:20px;font-size:12px;">
             강화 가능한 장비가 없습니다.<br>미니게임으로 장비를 획득하세요!
           </div>`
        : `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-height:400px;overflow-y:auto;">
            ${enhanceable.map(item => {
              const clr  = gradeColor(item.grade);
              const part = PARTS[item.part];
              const isEq = Object.values(G.equipped).some(e => e && e.uid === item.uid);
              const enhCost = getEnhCost(item.grade, item.enhance);
              const canEnh  = stones >= enhCost;
              return `<div onclick="openEnhPopup(${item.uid})"
                style="${gradeStyle(item.grade)}border:1.5px solid ${clr};border-radius:10px;
                       padding:8px 6px;cursor:pointer;text-align:center;position:relative;">
                ${canEnh ? `<div style="position:absolute;top:4px;left:4px;width:7px;height:7px;background:#ef4444;border-radius:50%;border:1px solid white;z-index:1;"></div>` : ''}
                <div style="font-size:22px;margin-bottom:3px;">${part.icon}</div>
                <div style="font-size:9px;font-weight:700;color:#fff;line-height:1.3;">
                  ${item.enhance>0?`+${item.enhance} `:''}${item.name}
                </div>
                <div style="font-size:8px;color:#fff;opacity:0.8;margin-top:1px;">${gradeIcon(item.grade)} ${gradeName(item.grade)}</div>
                ${isEq?`<div style="position:absolute;top:2px;right:3px;font-size:7px;background:var(--ct-success);color:white;border-radius:3px;padding:0 3px;">착용</div>`:''}
              </div>`;
            }).join('')}
           </div>`;

      return `
        <div style="font-size:13px;font-weight:600;color:var(--ct-1);margin-bottom:8px;">
          💎 강화석 보유: <strong>${stones}개</strong>
        </div>
        <div style="font-size:12px;color:var(--ct-2);margin-bottom:10px;">강화할 장비를 선택하세요</div>
        ${gridHtml}
        <style>
          @keyframes enhSuccess{0%,100%{filter:brightness(1)}50%{filter:brightness(1.5) sepia(1) saturate(3) hue-rotate(-10deg)}}
          @keyframes enhFail{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
          @keyframes enhDestroy{0%,100%{opacity:1}50%{opacity:.2;filter:brightness(2) saturate(3)}}
        </style>`;
    }

    case 'codex': {
      const prog = getCodexProgress();
      const pct  = Math.round(prog.completed / prog.total * 100);
      const cb   = APP.codexBonus || {};

      // 카테고리별 분류
      const byTier = [
        { label:'일반',  icon:'⬜', entries: CODEX_LIST.filter(e=>!e.isEnhance && ITEM_NAMES[e.part]?.indexOf(e.name) < 2) },
        { label:'고급',  icon:'🟩', entries: CODEX_LIST.filter(e=>!e.isEnhance && ITEM_NAMES[e.part]?.indexOf(e.name) >= 2 && ITEM_NAMES[e.part]?.indexOf(e.name) < 4) },
        { label:'희귀+', icon:'🟦', entries: CODEX_LIST.filter(e=>!e.isEnhance && ITEM_NAMES[e.part]?.indexOf(e.name) >= 4) },
        { label:'강화',  icon:'⚒️', entries: CODEX_LIST.filter(e=>e.isEnhance) },
      ];

      const entryRow = (e) => {
        const cnt      = (APP.codex||{})[e.id] || 0;
        const done     = cnt >= e.required;
        const hasItem  = !done && (G.inventory||[]).some(i => {
          if (e.isEnhance) return i.enhance >= e.minEnhance;
          return i.name === e.name;
        });
        const partIcon = e.part ? (PARTS[e.part]?.icon||'') : '⚒️';
        const label    = e.isEnhance ? e.displayName : `${partIcon} ${e.name}`;
        return `
          <div style="display:flex;align-items:center;gap:8px;padding:7px 0;
            border-bottom:0.5px solid var(--cb-t);opacity:${done?1:.75}">
            <span style="font-size:16px">${done?'✅':'⬜'}</span>
            <div style="flex:1;min-width:0;">
              <div style="font-size:11px;font-weight:600;color:${done?'var(--ct-success)':'var(--ct-1)'};
                white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${label}</div>
              <div style="font-size:9px;color:var(--ct-2);">${e.rewardDesc}</div>
            </div>
            <div style="font-size:10px;color:var(--ct-2);white-space:nowrap;">${cnt}/${e.required}</div>
            ${hasItem&&!done?`<button onclick="_doCodexRegByEntry(${e.id})"
              style="padding:3px 7px;background:#2563eb;border:none;border-radius:5px;
                color:white;font-size:9px;font-weight:600;cursor:pointer;font-family:var(--font);">등록</button>`:''}
          </div>`;
      };

      const tierSections = byTier.map(t => {
        if (t.entries.length === 0) return '';
        const doneCnt = t.entries.filter(e => isCodexComplete(e.id)).length;
        return `
          <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;
            padding:12px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span style="font-size:12px;font-weight:600;color:var(--ct-1)">${t.icon} ${t.label}</span>
              <span style="font-size:11px;color:var(--ct-2)">${doneCnt}/${t.entries.length}</span>
            </div>
            ${t.entries.map(entryRow).join('')}
          </div>`;
      }).join('');

      return `
        <!-- 진행도 -->
        <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;padding:14px;margin-bottom:8px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:13px;font-weight:600;color:var(--ct-1)">📖 장비 도감</span>
            <span style="font-size:13px;font-weight:600;color:var(--ct-warning)">${prog.completed} / ${prog.total}</span>
          </div>
          <div style="height:8px;background:var(--cbp);border-radius:4px;overflow:hidden;">
            <div style="height:100%;width:${pct}%;background:var(--ct-warning);border-radius:4px;transition:width .4s;"></div>
          </div>
          <div style="font-size:10px;color:var(--ct-2);margin-top:6px;">달성률 ${pct}%</div>
        </div>

        <!-- 도감효과 -->
        <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;padding:12px;margin-bottom:8px;">
          <div style="font-size:12px;font-weight:600;color:var(--ct-1);margin-bottom:6px;">🎁 도감효과</div>
          ${[
            ['⚔️','공격력',           cb.atk||0,        ''],
            ['🛡️','방어력',           cb.def||0,        ''],
            ['❤️','최대체력',          cb.maxHp||0,      ''],
            ['🥥','코코넛추가보상',    cb.cocoBonus||0,  '개'],
          ].map(([ic,nm,v,sf])=>`
            <div style="display:flex;justify-content:space-between;padding:4px 0;
              border-bottom:0.5px solid var(--cb-t);font-size:11px;">
              <span style="color:var(--ct-2)">${ic} ${nm}</span>
              <span style="color:${v?'var(--ct-success)':'var(--ct-2)'};font-weight:${v?'700':'400'}">
                ${v?'+':''}${v||0}${v?sf:' (미달성)'}
              </span>
            </div>`).join('')}
        </div>

        <!-- 카테고리별 도감 목록 -->
        ${tierSections}`;
    }

    case 'ranking': {
      const myPvp   = G.pvpScore || 1000;
      const myPow   = calcPower(calcTotalStats());
      const myNick  = APP.nickname || '나';
      const myPRank = calcPvpRank(myPvp);
      const myWRank = calcPowerRank(myPow);
      const pvpList   = getTopPvp(50);
      const powerList = getTopPower(50);

      const rankTab = (id, label, active) =>
        `<button onclick="switchRankTab('${id}')" class="rank-tab-btn"
          style="flex:1;padding:8px 0;font-size:11px;font-weight:600;border:none;cursor:pointer;
            background:${active?'var(--ct-1)':'var(--cb)'};
            color:${active?'white':'var(--ct-2)'};
            border-radius:8px;font-family:var(--font);">${label}</button>`;
      const medal = r => r===1?'🥇':r===2?'🥈':r===3?'🥉':r;

      // 공통: 보상표 + 시상대 함수
      const buildRewardPodium = (top3, rewardRows, myNick) => {
        const p1 = top3[0], p2 = top3[1], p3 = top3[2];
        const podiumCard = (p, rank) => {
          if (!p) {
            const colors = {1:'#FFD700',2:'#E8E8E8',3:'#F0A050'};
            const height = {1:'68px',2:'50px',3:'44px'};
            return `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;flex:1;opacity:.35;">
              <div style="font-size:${rank===1?'20':'15'}px;">${rank===1?'🥇':rank===2?'🥈':'🥉'}</div>
              <div style="background:rgba(0,0,0,.2);border:1.5px dashed ${colors[rank]}55;border-radius:8px;
                padding:5px 6px;text-align:center;width:100%;">
                <div style="font-size:9px;color:rgba(255,255,255,.4);">공석</div>
              </div>
              <div style="width:100%;background:rgba(0,0,0,.2);border-radius:0 0 6px 6px;height:${height[rank]};"></div>
            </div>`;
          }
          const colors  = {1:'#ffd700', 2:'#e8e8e8', 3:'#f4a460'};
          const bgCols  = {1:'linear-gradient(135deg,#7a5c00,#c8960c,#7a5c00)', 2:'linear-gradient(135deg,#444,#999,#444)', 3:'linear-gradient(135deg,#5a2e00,#a0622a,#5a2e00)'};
          const podBg   = {1:'linear-gradient(180deg,#a07800,#5a4400)', 2:'linear-gradient(180deg,#666,#333)', 3:'linear-gradient(180deg,#7a4a10,#3a2005)'};
          const glows   = {1:'rgba(255,215,0,1)', 2:'rgba(220,220,220,.9)', 3:'rgba(244,164,96,.9)'};
          const anims   = {1:'podium1st 1.2s ease-in-out infinite alternate', 2:'podium2nd 1.8s ease-in-out infinite alternate', 3:'podium3rd 2s ease-in-out infinite alternate'};
          const height  = {1:'68px', 2:'50px', 3:'44px'};
          const isMe    = p.name === myNick;
          return `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;flex:1;">
            <div style="font-size:${rank===1?'20':'15'}px;">${rank===1?'🥇':rank===2?'🥈':'🥉'}</div>
            <div style="background:${bgCols[rank]};border-radius:8px;
              padding:5px 6px;text-align:center;width:100%;position:relative;overflow:hidden;
              box-shadow:0 0 16px ${glows[rank]},0 0 32px ${glows[rank]};
              animation:${anims[rank]};">
              <div style="position:absolute;top:0;left:-60%;width:40%;height:100%;
                background:linear-gradient(90deg,transparent,rgba(255,255,255,.4),transparent);
                animation:podiumShine${rank} 2.5s ease-in-out infinite;"></div>
              <div style="font-size:10px;font-weight:900;color:${colors[rank]};
                white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
                text-shadow:0 0 8px ${glows[rank]};position:relative;
                ${isMe?'text-decoration:underline;':''}">${p.name}</div>
            </div>
            <div style="width:100%;background:${podBg[rank]};border-radius:0 0 6px 6px;
              height:${height[rank]};box-shadow:inset 0 2px 6px rgba(0,0,0,.5);"></div>
          </div>`;
        };
        return `
          <div style="display:flex;gap:6px;margin-bottom:10px;">
            <!-- 보상표 30% -->
            <div style="flex:0 0 30%;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.15);
              border-radius:8px;padding:6px 5px;overflow:hidden;">
              <div style="font-size:8px;font-weight:900;color:#ffffff;margin-bottom:5px;text-align:center;letter-spacing:.5px;">🏆 랭킹보상</div>
              ${rewardRows.map(r=>`<div style="display:flex;justify-content:space-between;align-items:center;
                padding:3px 2px;border-bottom:0.5px solid rgba(255,255,255,.1);gap:2px;">
                <span style="font-size:8px;color:#ffd700;font-weight:700;white-space:nowrap;">${r.label}</span>
                <span style="font-size:9px;font-weight:900;color:#ff9900;white-space:nowrap;">${r.reward}</span>
              </div>`).join('')}
            </div>
            <!-- 시상대 70% -->
            <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;">
              <div style="display:flex;align-items:flex-end;gap:4px;justify-content:center;">
                ${podiumCard(p2,2)}
                ${podiumCard(p1,1)}
                ${podiumCard(p3,3)}
              </div>
            </div>
          </div>
          <style>
            @keyframes podium1st {
              from{box-shadow:0 0 16px rgba(255,215,0,1),0 0 32px rgba(255,200,0,.8);}
              to  {box-shadow:0 0 32px rgba(255,215,0,1),0 0 64px rgba(255,200,0,1),0 0 96px rgba(255,180,0,.6);}
            }
            @keyframes podium2nd {
              from{box-shadow:0 0 10px rgba(220,220,220,.7),0 0 20px rgba(200,200,200,.4);}
              to  {box-shadow:0 0 20px rgba(240,240,240,1),0 0 40px rgba(220,220,220,.7);}
            }
            @keyframes podium3rd {
              from{box-shadow:0 0 10px rgba(244,164,96,.7),0 0 20px rgba(200,100,50,.4);}
              to  {box-shadow:0 0 20px rgba(255,180,100,1),0 0 40px rgba(230,140,60,.7);}
            }
            @keyframes podiumShine1 { 0%{left:-60%} 50%{left:120%} 100%{left:120%} }
            @keyframes podiumShine2 { 0%{left:120%} 30%{left:120%} 80%{left:-60%} 100%{left:-60%} }
            @keyframes podiumShine3 { 0%{left:-60%} 60%{left:120%} 100%{left:120%} }
          </style>`;
      };

      // 지역 돌파 기록 - 선택 버튼 방식
      const zoneRankHtml = (() => {
        // 표시: 1지역~10지역 (실제 데이터는 zoneId 2~11 그대로 사용)
        const targetZones = ZONES.filter(z => z.id >= 2 && z.id <= 11);

        const zoneContents = targetZones.map(zone => {
          const topList = getTopZone(zone.id, 50);
          const myRecord = (APP.zoneRecords||{})[zone.id];
          const myZoneRank = myRecord ? calcZoneRank(zone.id, myRecord) : null;
          const medal = r => r===1?'🥇':r===2?'🥈':r===3?'🥉':r;
          const dispId = zone.id - 1; // 표시용: 1~10
          const zRow = p => `
            <div style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:0.5px solid var(--cb-t);font-size:12px;">
              <span style="min-width:24px;font-size:${p.rank<=3?'13':'10'}px;text-align:center;color:var(--ct-2);">${medal(p.rank)}</span>
              <span style="flex:1;color:var(--ct-1);">${p.name}</span>
              <span style="color:var(--ct-warning);font-weight:600;">${fmtTime(p.zoneMins)}</span>
            </div>`;
          const myZRow = myRecord ? `
            <div style="display:flex;align-items:center;gap:8px;padding:7px 10px;
              background:var(--cb-info-bg);border:0.5px solid var(--cb-info);font-size:12px;">
              <span style="min-width:24px;color:var(--ct-info);font-weight:700;">${myZoneRank!==null?myZoneRank+'위':'-'}</span>
              <span style="flex:1;color:var(--ct-info);font-weight:600;">👤 ${myNick} (나)</span>
              <span style="color:var(--ct-info);font-weight:600;">${fmtTime(myRecord)}</span>
            </div>` : '';

          // 유저 순위에 맞게 삽입 + 뒤 가상플레이어 rank+1
          let zRows = ''; let zIns = false;
          topList.forEach(p => {
            if(!zIns && myZoneRank !== null && myZoneRank <= 50 && p.rank >= myZoneRank){ zRows += myZRow; zIns = true; }
            zRows += zRow({...p, rank: zIns ? p.rank + 1 : p.rank});
          });
          return {
            id: zone.id,
            dispId,
            html: `${myRecord ? myZRow : ''}${zRows || `<div style="text-align:center;padding:16px;color:var(--ct-2);font-size:11px;">기록 없음</div>`}`
          };
        });

        // 선택 버튼: 1지역~10지역으로 표시
        const btns = targetZones.map(z => {
          const dispId = z.id - 1;
          const hasRecord = !!(APP.zoneRecords||{})[z.id];
          return `<button onclick="_switchZoneRank(${z.id})" id="zone-rank-btn-${z.id}"
            style="padding:6px 2px;font-size:11px;font-weight:600;border:1px solid var(--cb-t);
            border-radius:6px;cursor:pointer;background:var(--cb);color:var(--ct-2);
            font-family:var(--font);position:relative;text-align:center;">
            ${z.emoji}<br><span style="font-size:9px;">${dispId}지역</span>
            ${hasRecord?'<span style="position:absolute;top:2px;right:3px;font-size:8px;color:var(--ct-success);">✓</span>':''}
          </button>`;
        }).join('');

        const firstZone = targetZones[0];
        const allContents = zoneContents.map(z =>
          `<div id="zone-rank-content-${z.id}" style="display:${z.id===firstZone.id?'block':'none'};">
            ${z.html}
          </div>`
        ).join('');

        return `
          <div style="font-size:11px;color:var(--ct-2);margin-bottom:6px;">각 지역별 다음 지역 진입까지 걸린 생존시간 랭킹 &nbsp;·&nbsp; ✓ 내 기록 있음</div>
          <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-bottom:8px;">
            ${btns}
          </div>
          <div id="zone-rank-selected-label" style="font-size:12px;font-weight:700;color:var(--ct-1);margin-bottom:4px;">
            ${firstZone.emoji} ${firstZone.id-1}지역 돌파 기록
          </div>
          <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;overflow-y:auto;max-height:340px;">
            ${allContents}
          </div>`;
      })();

      // 내 행 생성 함수
      const myRow = (rank, nick, val, color) => rank === null
        ? `<div style="display:flex;align-items:center;gap:8px;padding:8px 12px;
            background:var(--cbp);border:0.5px solid var(--cb-t);border-radius:6px;margin:2px 4px;font-size:12px;">
            <span style="min-width:26px;color:var(--ct-2);text-align:center;">-</span>
            <span style="flex:1;color:var(--ct-2);">👤 ${nick} (나)</span>
            <span style="color:var(--ct-2);">랭킹없음</span></div>`
        : `<div style="display:flex;align-items:center;gap:8px;padding:8px 12px;
            background:var(--cb-info-bg);border:0.5px solid var(--cb-info);border-radius:6px;margin:2px 4px;font-size:12px;">
            <span style="min-width:26px;font-weight:700;color:${color};text-align:center;">${rank}위</span>
            <span style="flex:1;color:${color};font-weight:600;">👤 ${nick} (나)</span>
            <span style="color:${color};font-weight:700;">${val}</span></div>`;

      const myPRow = myRow(myPRank, myNick, myPvp+'점', 'var(--ct-info)');
      const myWRow = myRow(myWRank, myNick, myPow.toLocaleString()+'점', 'var(--ct-info)');

      const pRow = p => `<div style="display:flex;align-items:center;gap:8px;padding:8px 12px;
        border-bottom:0.5px solid var(--cb-t);font-size:12px;">
        <span style="min-width:26px;font-size:${p.rank<=3?'14':'11'}px;text-align:center;color:var(--ct-2);">${medal(p.rank)}</span>
        <span style="flex:1;color:var(--ct-1);">${p.name}</span>
        <span style="color:var(--ct-info);font-weight:600;">${p.pvp}점</span></div>`;
      const wRow = p => `<div style="display:flex;align-items:center;gap:8px;padding:8px 12px;
        border-bottom:0.5px solid var(--cb-t);font-size:12px;">
        <span style="min-width:26px;font-size:${p.rank<=3?'14':'11'}px;text-align:center;color:var(--ct-2);">${medal(p.rank)}</span>
        <span style="flex:1;color:var(--ct-1);">${p.name}</span>
        <span style="color:var(--ct-success);font-weight:600;">${p.power.toLocaleString()}점</span></div>`;

      const sorted500P = [...APP.virtualPlayers].sort((a,b)=>b.pvp-a.pvp);
      const sorted500W = [...APP.virtualPlayers].sort((a,b)=>b.power-a.power);
      const p500P = sorted500P[499];
      const p500W = sorted500W[499];

      const cutoffRow = (p, valStr, color) => p
        ? `<div style="border-top:1.5px dashed var(--cb-t);margin-top:2px;">
            <div style="display:flex;align-items:center;gap:8px;padding:8px 12px;font-size:12px;background:rgba(0,0,0,.03);">
              <span style="min-width:26px;font-size:11px;text-align:center;color:var(--ct-2);">🏅500</span>
              <span style="flex:1;color:var(--ct-2);">${p.name}</span>
              <span style="color:${color};font-weight:600;">${valStr}</span>
            </div>
          </div>` : '';

      let pRows='', wRows='';
      let pIns=false, wIns=false;
      pvpList.forEach(p=>{
        if(!pIns && myPRank!==null && p.rank >= myPRank){ pIns=true; }
        pRows += pRow({...p, rank: pIns ? p.rank+1 : p.rank});
      });
      powerList.forEach(p=>{
        if(!wIns && myWRank!==null && p.rank >= myWRank){ wIns=true; }
        wRows += wRow({...p, rank: wIns ? p.rank+1 : p.rank});
      });

      return `
        <div style="display:flex;gap:4px;margin-bottom:8px;background:var(--cbp);padding:4px;border-radius:10px;">
          ${rankTab('zone','지역탈출',true)}
          ${rankTab('escape','무인도탈출',false)}
          ${rankTab('power','생존력',false)}
          ${rankTab('pvp','PVP',false)}
          ${rankTab('fishing','낚시',false)}
          ${rankTab('coco','🥥코코넛',false)}
        </div>
        <div style="font-size:10px;color:var(--ct-2);text-align:center;margin-bottom:6px;">🔄 10분마다 자동 업데이트 · TOP 50 표시</div>

        <div id="rank-pvp" style="display:none;">
          ${buildRewardPodium(pvpList.slice(0,3), [
            {label:'1~5위',   reward:'+40🥥'},
            {label:'6~10위',  reward:'+25🥥'},
            {label:'11~30위', reward:'+15🥥'},
            {label:'31~50위', reward:'+8🥥'},
            {label:'51~100위',reward:'+3🥥'},
          ], myNick)}
          <div style="font-size:11px;color:var(--ct-info);font-weight:600;margin-bottom:6px;">
            내 순위: ${myPRank===null?'랭킹없음':myPRank+'위 ('+myPvp+'점)'}
          </div>
          <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;overflow-y:auto;max-height:380px;">
            ${myPRow}
            ${pRows}
            ${cutoffRow(p500P, (p500P?.pvp||0)+'점', 'var(--ct-info)')}
          </div>
          <div style="font-size:10px;color:var(--ct-2);text-align:center;margin-top:6px;">승리시 획득 / 패배시 손실은 상대 점수 차이에 따라 변동</div>
        </div>

        <div id="rank-power" style="display:none;">
          ${buildRewardPodium(powerList.slice(0,3), [
            {label:'1~5위',   reward:'+40🥥'},
            {label:'6~10위',  reward:'+25🥥'},
            {label:'11~30위', reward:'+15🥥'},
            {label:'31~50위', reward:'+8🥥'},
            {label:'51~100위',reward:'+3🥥'},
          ], myNick)}
          <div style="font-size:11px;color:var(--ct-success);font-weight:600;margin-bottom:6px;">
            내 순위: ${myWRank===null?'랭킹없음':myWRank+'위 ('+myPow.toLocaleString()+'점)'}
          </div>
          <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;overflow-y:auto;max-height:380px;">
            ${myWRow}
            ${wRows}
            ${cutoffRow(p500W, (p500W?.power||0).toLocaleString()+'점', 'var(--ct-success)')}
          </div>
          <div style="font-size:10px;color:var(--ct-2);text-align:center;margin-top:6px;">⚔️×100 🛡️×50 💥×50 ❤️×50 🥥×80</div>
        </div>

        <div id="rank-zone">
          ${zoneRankHtml}
        </div>

        <div id="rank-escape" style="display:none;">
          ${(() => {
            const escapeList = getTopEscape(50);
            const myEscape   = APP.escapeTotalMins || null;
            const myEscRank  = myEscape ? calcEscapeRank(myEscape) : null;
            const medal = r => r===1?'🥇':r===2?'🥈':r===3?'🥉':r;
            const top3   = escapeList.slice(0,3);
            const podium = buildRewardPodium(top3, [
              {label:'1~5위',   reward:'+40🥥'},
              {label:'6~10위',  reward:'+25🥥'},
              {label:'11~30위', reward:'+15🥥'},
              {label:'31~50위', reward:'+8🥥'},
              {label:'51~100위',reward:'+3🥥'},
            ], myNick);
            const rows = escapeList.map(p => `
              <div style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:0.5px solid var(--cb-t);font-size:12px;">
                <span style="min-width:26px;font-size:${p.rank<=3?'14':'11'}px;text-align:center;color:var(--ct-2);">${medal(p.rank)}</span>
                <span style="flex:1;color:var(--ct-1);">${p.name}</span>
                <span style="color:var(--ct-warning);font-weight:600;">${fmtTime(p.escapeTotalMins)}</span>
              </div>`).join('');
            const myRow = myEscape ? `
              <div style="display:flex;align-items:center;gap:8px;padding:7px 10px;
                background:var(--cb-info-bg);border:0.5px solid var(--cb-info);font-size:12px;">
                <span style="min-width:26px;color:var(--ct-info);font-weight:700;">${myEscRank!==null?myEscRank+'위':'-'}</span>
                <span style="flex:1;color:var(--ct-info);font-weight:600;">👤 ${myNick} (나)</span>
                <span style="color:var(--ct-info);font-weight:600;">${fmtTime(myEscape)}</span>
              </div>` : `<div style="padding:12px;text-align:center;font-size:11px;color:var(--ct-2);">10지역을 클리어하면 기록이 등록됩니다!</div>`;
            return `
              ${podium}
              <div style="font-size:11px;color:var(--ct-warning);font-weight:600;margin-bottom:6px;">무인도 탈출 — 1~10지역 합산시간</div>
              ${myEscape ? `<div style="font-size:11px;color:var(--ct-info);margin-bottom:6px;">내 기록: ${fmtTime(myEscape)} · ${myEscRank!==null?myEscRank+'위':'랭킹없음'}</div>` : ''}
              <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;overflow-y:auto;max-height:400px;">
                ${myRow}${rows || `<div style="padding:20px;text-align:center;color:var(--ct-2);font-size:11px;">기록 없음</div>`}
              </div>`;
          })()}
        </div>

        <div id="rank-fishing" style="display:none;">
          ${(() => {
            const myFish = APP.bestFishScore || 0;
            const myFishRank = calcFishRank(myFish);
            const medal = r => r===1?'🥇':r===2?'🥈':r===3?'🥉':r;
            const fishList = [...APP.virtualPlayers]
              .map((p,i) => ({name:p.name, score:p.fishScore||0, rank:0}))
              .sort((a,b) => b.score - a.score)
              .slice(0, 50)
              .map((p,i) => ({...p, rank:i+1}));
            const top3 = fishList.slice(0,3);
            const podium = buildRewardPodium(top3, [
              {label:'1~5위',   reward:'+25❤️'},
              {label:'6~10위',  reward:'+15❤️'},
              {label:'11~30위', reward:'+8❤️'},
              {label:'31~50위', reward:'+4❤️'},
              {label:'51~100위',reward:'+2❤️'},
            ], myNick);
            const rows = fishList.map(p => `
              <div style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:0.5px solid var(--cb-t);font-size:12px;">
                <span style="min-width:26px;font-size:${p.rank<=3?'14':'11'}px;text-align:center;color:var(--ct-2);">${medal(p.rank)}</span>
                <span style="flex:1;color:var(--ct-1);">${p.name}</span>
                <span style="color:var(--ct-info);font-weight:600;">+${p.score}HP</span>
              </div>`).join('');
            const myRow = myFish > 0 ? `
              <div style="display:flex;align-items:center;gap:8px;padding:7px 10px;
                background:var(--cb-info-bg);border:0.5px solid var(--cb-info);font-size:12px;">
                <span style="min-width:26px;color:var(--ct-info);font-weight:700;">${myFishRank!==null?myFishRank+'위':'-'}</span>
                <span style="flex:1;color:var(--ct-info);font-weight:600;">👤 ${myNick} (나)</span>
                <span style="color:var(--ct-info);font-weight:600;">+${myFish}HP</span>
              </div>` : `<div style="padding:12px;text-align:center;font-size:11px;color:var(--ct-2);">낚시 미니게임을 플레이하면 기록이 등록됩니다!</div>`;
            return `
              ${podium}
              <div style="font-size:11px;color:var(--ct-info);font-weight:600;margin-bottom:6px;">🎣 낚시 — 최고 체력 회복량 기준</div>
              ${myFish > 0 ? `<div style="font-size:11px;color:var(--ct-info);margin-bottom:6px;">내 최고: +${myFish}HP · ${myFishRank!==null?myFishRank+'위':'랭킹없음'}</div>` : ''}
              <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;overflow-y:auto;max-height:340px;">
                ${myRow}${rows}
              </div>`;
          })()}
        </div>

        <div id="rank-coco" style="display:none;">
          ${(() => {
            const myEscape = APP.escapeTotalMins || null;
            const myCoco   = myEscape ? Math.floor(G.cocoGold||0) : null;
            const myCocoRank = myCoco ? calcCocoRank(myCoco) : null;
            const medal = r => r===1?'🥇':r===2?'🥈':r===3?'🥉':r;
            const cocoList = [...APP.virtualPlayers]
              .filter(p => p.cocoBal !== null && p.cocoBal !== undefined && p.escapeTotalMins !== null)
              .map(p => ({name:p.name, bal:p.cocoBal}))
              .sort((a,b) => b.bal - a.bal)
              .slice(0,50)
              .map((p,i) => ({...p, rank:i+1}));
            const top3 = cocoList.slice(0,3);
            const podium = buildRewardPodium(top3, [
              {label:'1~5위',   reward:'+10❤️'},
              {label:'6~10위',  reward:'+7❤️'},
              {label:'11~30위', reward:'+4❤️'},
              {label:'31~50위', reward:'+2❤️'},
              {label:'51~100위',reward:'+1❤️'},
            ], myNick);
            const rows = cocoList.map(p => `
              <div style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:0.5px solid var(--cb-t);font-size:12px;">
                <span style="min-width:26px;font-size:${p.rank<=3?'14':'11'}px;text-align:center;color:var(--ct-2);">${medal(p.rank)}</span>
                <span style="flex:1;color:var(--ct-1);">${p.name}</span>
                <span style="color:#a0522d;font-weight:600;">🥥 ${parseFloat(p.bal).toFixed(2)}</span>
              </div>`).join('');
            const myRow = myCoco ? `
              <div style="display:flex;align-items:center;gap:8px;padding:7px 10px;
                background:var(--cb-info-bg);border:0.5px solid var(--cb-info);font-size:12px;">
                <span style="min-width:26px;color:var(--ct-info);font-weight:700;">${myCocoRank!==null?myCocoRank+'위':'-'}</span>
                <span style="flex:1;color:var(--ct-info);font-weight:600;">👤 ${myNick} (나)</span>
                <span style="color:var(--ct-info);font-weight:600;">🥥 ${parseFloat(myCoco).toFixed(2)}</span>
              </div>` : `<div style="padding:12px;text-align:center;font-size:11px;color:var(--ct-2);">11지역 진입 후 참여 가능합니다</div>`;
            return `
              ${podium}
              <div style="font-size:10px;color:var(--ct-2);margin-bottom:6px;">※ 11지역 이후 랭킹 적용 · 무인도 탈출 완료자만 참여 · 매 당첨 시 HP 추가</div>
              ${myCoco ? `<div style="font-size:11px;color:var(--ct-info);margin-bottom:6px;">내 보유: 🥥 ${myCoco.toLocaleString()}개 · ${myCocoRank!==null?myCocoRank+'위':'랭킹없음'}</div>` : ''}
              <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;overflow-y:auto;max-height:340px;">
                ${myRow}${rows || `<div style="padding:20px;text-align:center;color:var(--ct-2);font-size:11px;">기록 없음</div>`}
              </div>`;
          })()}
        </div>`;
    }


    case 'shop': {
      const gold    = G.cocoGold || 0;
      const potion  = G.potion   || 0;
      const zone    = APP.unlockedZone || 1;
      const price   = getZonePotionPrice(zone);
      const canBuy  = Math.floor(gold) >= price && potion < POTION_MAX;

      return `
        <!-- 탭 -->
        <div style="display:flex;gap:5px;margin-bottom:10px;background:var(--cbp);padding:4px;border-radius:10px;">
          <button onclick="switchShopTab('ingame')"
            style="flex:1;padding:8px 0;font-size:12px;font-weight:600;border:none;cursor:pointer;
              background:var(--ct-1);color:white;border-radius:8px;font-family:var(--font);" id="shop-tab-ingame">
            🥥 코코넛 상점
          </button>
          <button onclick="switchShopTab('premium')"
            style="flex:1;padding:8px 0;font-size:12px;font-weight:600;border:none;cursor:pointer;
              background:var(--cb);color:var(--ct-2);border-radius:8px;font-family:var(--font);" id="shop-tab-premium">
            💎 유료 상점
          </button>
        </div>

        <!-- 코코넛 상점 -->
        <div id="shop-ingame">
          <!-- 보유 재화 -->
          <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;
            padding:12px 14px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;">
            <div>
              <div style="font-size:11px;color:var(--ct-2);margin-bottom:2px;">보유 코코넛 재화</div>
              <div style="font-size:22px;font-weight:700;color:var(--ct-warning);">🥥 ${parseFloat(gold).toFixed(2)}개</div>
            </div>
            <div style="text-align:center;background:var(--cbp);border-radius:8px;padding:8px 12px;">
              <div style="font-size:10px;color:var(--ct-2);margin-bottom:2px;">💊 물약 보유</div>
              <div style="font-size:18px;font-weight:700;color:${potion>0?'var(--ct-success)':'var(--ct-2)'};">
                ${potion}/${POTION_MAX}개
              </div>
            </div>
          </div>

          <!-- 물약 안내 -->
          <div style="background:var(--cbp);border:0.5px solid var(--cb-t);border-radius:8px;
            padding:10px 12px;margin-bottom:10px;font-size:11px;color:var(--ct-2);line-height:1.7;">
            💊 <strong style="color:var(--ct-1)">체력 회복 물약</strong><br>
            응급치료 버튼을 활성화합니다.<br>
            사용 시 현재 최대체력의 20%를 즉시 회복합니다.<br>
            <span style="color:var(--ct-2);font-size:10px;">※ 최대 ${POTION_MAX}개 보유 가능 · 현재 ${potion}/${POTION_MAX}개</span>
          </div>

          <!-- 구매 버튼 -->
          <button onclick="_buyPotion()" ${canBuy?'':'disabled'}
            ontouchstart="if(this.disabled)return;this.style.transform='scale(0.95)';this.style.filter='brightness(0.85)';"
            ontouchend="this.style.transform='';this.style.filter='';"
            ontouchcancel="this.style.transform='';this.style.filter='';"
            style="width:100%;padding:14px;border-radius:10px;font-size:14px;font-weight:700;
              background:${canBuy?'var(--ct-warning)':'var(--cbp)'};
              border:0.5px solid ${canBuy?'rgba(202,138,4,.5)':'var(--cb-2)'};
              color:${canBuy?'white':'var(--ct-2)'};
              cursor:${canBuy?'pointer':'not-allowed'};font-family:var(--font);
              transition:transform .1s,filter .1s;">
            💊 체력 회복 물약 구매
            <div style="font-size:11px;font-weight:400;margin-top:3px;opacity:.85;">
              🥥 ${price.toLocaleString()}개 소모 · HP +20% 회복
            </div>
          </button>

          ${!canBuy && potion >= POTION_MAX
            ? `<div style="text-align:center;font-size:11px;color:var(--ct-2);margin-top:8px;">물약이 가득 찼습니다 (${potion}/${POTION_MAX})</div>`
            : !canBuy
            ? `<div style="text-align:center;font-size:11px;color:var(--ct-2);margin-top:8px;">코코넛 재화가 부족합니다 (보유 ${parseFloat(gold).toFixed(2)} / 필요 ${price.toLocaleString()}개)</div>`
            : ''}
        </div>

        <!-- 유료 상점 -->
        <div id="shop-premium" style="display:none;">
          <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;padding:14px;margin-bottom:8px;">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="font-size:28px;">🚫</span>
              <div style="flex:1;">
                <div style="font-size:13px;font-weight:700;color:var(--ct-1);">광고 제거</div>
                <div style="font-size:11px;color:var(--ct-2);margin-top:2px;">모든 광고를 영구적으로 제거합니다</div>
              </div>
              <div style="font-size:13px;font-weight:700;color:var(--ct-warning);">₩2,200</div>
            </div>
            <button style="width:100%;margin-top:10px;padding:10px;background:var(--ct-warning);
              border:none;border-radius:8px;color:white;font-size:13px;font-weight:600;
              cursor:pointer;font-family:var(--font);" onclick="alert('준비 중입니다!')">
              구매하기
            </button>
          </div>
          <div style="font-size:10px;color:var(--ct-2);text-align:center;margin-top:8px;">
            추가 아이템은 업데이트 예정입니다
          </div>
        </div>`;}

    case 'setting':
      return `
      ${card('🔊','사운드','<div style="display:flex;justify-content:space-between;align-items:center;"><span>효과음</span><span style="color:var(--ct-info)">ON</span></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;"><span>BGM</span><span style="color:var(--ct-2)">파일 없음</span></div>')}
      ${card('ℹ️','버전 정보','코코넛 서바이벌 v1.0<br>드림퀘스트 · 개발 진행 중')}
      <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;padding:14px;margin-bottom:8px;">
        <div style="font-size:13px;font-weight:700;color:var(--ct-1);margin-bottom:10px;">📖 게임 설명</div>
        <button onclick="_toggleGameDesc()" style="width:100%;padding:11px;background:var(--cbp);border:0.5px solid var(--cb-t);border-radius:8px;font-size:13px;font-weight:600;color:var(--ct-1);cursor:pointer;font-family:var(--font);text-align:left;">
          📋 게임 설명 보기 ▼
        </button>
        <div id="game-desc-content" style="display:none;margin-top:10px;font-size:12px;color:var(--ct-2);line-height:1.9;">
          <div style="font-weight:700;color:var(--ct-1);margin-bottom:4px;">🎯 기본 진행</div>
          슬롯을 돌려 코코넛을 획득하고 지역을 해금하며 생존하는 게임입니다.<br>
          슬롯 1회당 ❤️ -10HP 소모. 코코넛 4열 동시 등장 시 HP 회복.<br><br>
          <div style="font-weight:700;color:var(--ct-1);margin-bottom:4px;">🥥 코코넛 재화</div>
          코코넛 당첨 시 나온 개수만큼 재화 획득. 장비 코코넛추가보상으로 더 많이 획득.<br>
          재화는 지역 탈출 / 물약 구매 / PVP 배팅에 사용됩니다.<br><br>
          <div style="font-weight:700;color:var(--ct-1);margin-bottom:4px;">🗺️ 지역 탈출</div>
          코코넛을 모아 다음 지역을 탈출하세요. 탈출 시 해당 코코넛 차감.<br>
          1지역(시작) → 2지역(300개) → 3지역(500개) → ... → 11지역(10000개)<br><br>
          <div style="font-weight:700;color:var(--ct-1);margin-bottom:4px;">⚔️ 미니게임</div>
          특수 심볼 3열 이상 시 프리게임 당첨 → 낚시/PVP/필드보스/잭팟 선택.<br>
          12칸 전부 코코넛 = 잭팟(1% 확률)! 전설의 야자수로 완전 회복.<br><br>
          <div style="font-weight:700;color:var(--ct-1);margin-bottom:4px;">💀 사망 패널티</div>
          체력 0 → 사망. 코코넛 30% 감소(최소 30개) 패널티.<br>
          광고 시청 시 코코넛 유지 + 최대체력 100% 부활.<br>
          PVP 패배: HP -30 + 코코넛 -30개 / 필드보스 패배: HP -30.<br><br>
          <div style="font-weight:700;color:var(--ct-1);margin-bottom:4px;">🛡️ 장비 & 강화</div>
          장비에는 공격/방어/체력/크리티컬/코코넛추가보상 옵션이 있습니다.<br>
          강화석으로 장비 강화 시 옵션 수치 상승. 도감 등록으로 추가 보너스.<br><br>
          <div style="font-weight:700;color:var(--ct-1);margin-bottom:4px;">💊 응급치료</div>
          10스핀마다 1회 사용 가능. 코코넛 상점에서 물약 구매(🥥 30개) 필요.<br>
          사용 시 최대체력의 20% 즉시 회복.
        </div>
      </div>
      <div style="background:rgba(220,38,38,.06);border:0.5px solid rgba(220,38,38,.25);border-radius:10px;padding:14px;margin-bottom:8px;">
        <div style="font-size:12px;font-weight:700;color:var(--ct-danger);margin-bottom:6px;">⚠️ 게임 완전 초기화</div>
        <div style="font-size:11px;color:var(--ct-2);margin-bottom:10px;line-height:1.6;">모든 데이터(장비·코코넛·랭킹·지역)가 삭제되고<br>1지역부터 완전 새로 시작합니다.</div>
        <button onclick="if(confirm('정말 초기화하시겠습니까?\\n모든 데이터가 삭제됩니다!')){localStorage.clear();location.reload();}"
          style="width:100%;padding:12px;background:#dc2626;border:none;border-radius:8px;font-size:13px;font-weight:700;color:white;cursor:pointer;font-family:var(--font);">
          🔄 처음부터 다시 시작
        </button>
      </div>
      <button onclick="showStartScreen()"
        style="width:100%;margin-top:4px;padding:13px;background:var(--cb);border:0.5px solid var(--cb-2);border-radius:10px;font-size:13px;font-weight:500;color:var(--ct-2);cursor:pointer;font-family:var(--font);">
        🏠 시작화면으로 돌아가기
      </button>`;

    case 'map': {
      const currentZone  = APP.unlockedZone || 1;
      const cocoGold     = G.cocoGold || 0;
      const nextZoneId   = currentZone + 1;
      const nextZone     = ZONES.find(z => z.id === nextZoneId);
      const canUnlock    = nextZone && Math.floor(cocoGold) >= nextZone.unlockCoco;

      // 1~10지역: 2열 그리드, 11지역: 풀width
      const zone11 = ZONES.find(z=>z.id===11);
      const normalZones = ZONES.filter(z=>z.id>=1&&z.id<=10);

      const gridRows = [];
      for (let i = 0; i < normalZones.length; i += 2) {
        gridRows.push(normalZones.slice(i, i + 2));
      }

      const zoneBtn = (zone) => {
        const isCurrent   = zone.id === currentZone;
        const isNext      = zone.id === nextZoneId;
        const isLocked    = zone.id > nextZoneId;
        const isSecret    = zone.id === 11;
        const isPast      = zone.id < currentZone;
        const is11        = zone.id === 11;
        // B4-8: 11지역 입장 후에는 1~10지역 재도전 모두 가능
        const canRetry    = isPast && !is11 && (currentZone <= 10 || zone.id <= 10);
        // 현재지역: 진한 갈색 배경
        const bgCol       = isCurrent ? 'linear-gradient(135deg,#3d1a00,#2a1000)' : isPast ? 'rgba(56,189,248,.12)' : 'var(--cb)';
        const borderCol   = isCurrent ? '#a0522d' : isPast ? 'rgba(56,189,248,.4)' : 'var(--cb-t)';
        const opacity     = (isLocked || isNext) ? '0.4' : '1';
        const nameText    = isSecret ? '???' : zone.name;
        const hpCosts     = [0,10,12,14,17,20,23,27,31,36,41,46];
        const hpCost      = hpCosts[Math.min(zone.id, 11)] || 10;
        const hpText      = `-${hpCost}hp/분`;
        const glowStyle   = isCurrent ? 'box-shadow:0 0 14px rgba(160,82,45,.7),0 0 28px rgba(160,82,45,.4);animation:zoneCurGlow 1.5s ease-in-out infinite alternate;' : '';

        // 다음 지역: 진입 강조 카드
        if (isNext) {
          const needed    = zone.unlockCoco;
          const hasEnough = Math.floor(cocoGold) >= needed;
          const lack      = needed - Math.floor(cocoGold);
          return `<div onclick="${hasEnough?`_unlockZone(${zone.id})`:''}"
            style="border-radius:10px;
            background:${hasEnough?'linear-gradient(135deg,rgba(34,197,94,.15),rgba(0,100,50,.2))':'rgba(255,204,0,.06)'};
            border:1.5px ${hasEnough?'solid #22c55e':'solid rgba(234,179,8,.3)'};
            padding:10px;cursor:${hasEnough?'pointer':'default'};
            display:flex;flex-direction:column;justify-content:center;min-height:75px;
            ${hasEnough?'animation:nextZoneFlash .8s ease-in-out infinite alternate;':''}"
            >
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
              <span style="font-size:${hasEnough?'18':'24'}px;flex-shrink:0;">${hasEnough?zone.emoji:'🔒'}</span>
              <span style="font-size:13px;font-weight:800;color:var(--ct-1);flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${zone.id}지역 ${nameText}</span>
              <span style="font-size:9px;font-weight:700;color:${hasEnough?'#22c55e':'#eab308'};white-space:nowrap;flex-shrink:0;">${hasEnough?'🆕진입':''}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              ${!hasEnough
                ?`<span style="font-size:15px;font-weight:900;color:#a0522d;white-space:nowrap;">🥥 ${needed.toLocaleString()}</span>`
                :`<span style="font-size:11px;font-weight:900;color:#ffe44d;white-space:nowrap;animation:nextZoneFlash .6s ease-in-out infinite alternate;">터치하여 진입!</span>`}
              <span style="font-size:11px;color:#ef4444;font-weight:700;margin-left:auto;white-space:nowrap;">${hpText}</span>
            </div>
          </div>`;
        }

        const doneCheck = isPast ? '✅' : '';
        const minH = is11 ? '90px' : '78px';
        const nameColor   = isCurrent ? 'white' : is11 ? 'var(--ct-warning)' : 'var(--ct-1)';
        const hpColor     = isCurrent ? '#ffe44d' : '#ef4444';

        return `<button ${canRetry?`onclick="_confirmReturnZone(${zone.id})"`:'disabled'}
          style="width:100%;padding:0;border-radius:${is11?'10px':'8px'};
            background:${bgCol};border:1px solid ${borderCol};
            opacity:1;cursor:${canRetry?'pointer':'default'};
            font-family:var(--font);min-height:${minH};${glowStyle}
            position:relative;display:flex;flex-direction:column;
            align-items:center;justify-content:center;overflow:hidden;">

          <!-- N지역 좌상단 -->
          <span style="position:absolute;top:5px;left:7px;font-size:9px;font-weight:700;
            color:${isCurrent?'rgba(255,204,136,.9)':'#555'};">
            ${zone.id}지역
          </span>

          <!-- 잠금아이콘: N지역 바로 아래 왼쪽 -->
          ${isLocked?`<span style="position:absolute;top:20px;left:6px;font-size:18px;line-height:1;opacity:.5;">🔒</span>`:''}

          <!-- 클리어/재도전 뱃지 -->
          ${doneCheck?`<span style="position:absolute;top:5px;left:${zone.id>=10?'36px':'28px'};font-size:9px;">${doneCheck}</span>`:''}
          ${canRetry?`<span style="position:absolute;top:5px;right:5px;font-size:8px;font-weight:700;
            color:#94a3b8;padding:1px 4px;border:1px solid #94a3b8;
            border-radius:4px;background:rgba(148,163,184,.1);">↩재도전</span>`:''}
          ${is11&&currentZone>=11?`<span style="position:absolute;top:5px;right:5px;font-size:9px;font-weight:700;color:#22c55e;">완료✅</span>`:''}
          ${isCurrent?`<span style="position:absolute;bottom:18px;right:5px;font-size:9px;
            font-weight:900;color:#ffcc88;padding:1px 5px;
            background:rgba(160,82,45,.4);border-radius:4px;">현재</span>`:''}

          <!-- 지역이름: 중앙 -->
          <div style="opacity:${(isLocked||isNext)?'0.5':'1'};text-align:center;">
            ${!isLocked?`<div style="font-size:${is11?'20px':'18px'};line-height:1;margin-bottom:2px;">${zone.emoji}</div>`:''}
            <span style="font-size:15px;font-weight:900;color:${nameColor};white-space:nowrap;
              letter-spacing:-0.3px;text-shadow:0 1px 2px rgba(0,0,0,.15);">${nameText}</span>
          </div>

          <!-- 체력감소량: 버튼 맨 하단 고정 -->
          <div style="position:absolute;bottom:4px;left:0;right:0;text-align:center;
            font-size:13px;color:${hpColor};font-weight:900;opacity:${(isLocked||isNext)?'0.5':'1'};">${hpText}</div>

        </button>`;
      };

      return `
        <div style="background:var(--cb);border:0.5px solid var(--cb-t);border-radius:10px;padding:8px 12px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div style="font-size:10px;color:var(--ct-2);">보유 코코넛</div>
            <div style="font-size:16px;font-weight:700;color:#a0522d;">🥥 ${cocoGold.toFixed(2)}개</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:10px;color:var(--ct-2);">현재 지역</div>
            <div style="font-size:13px;font-weight:700;color:var(--ct-1);">${ZONES.find(z=>z.id===currentZone)?.emoji} ${currentZone}지역</div>
          </div>
        </div>
        <div style="font-size:10px;color:var(--ct-2);margin-bottom:6px;">🥥 코코넛을 모아 새 지역으로 탈출하세요!</div>
        ${gridRows.map(row => `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-bottom:4px;">
            ${row.map(z => zoneBtn(z)).join('')}
          </div>`).join('')}
        <!-- 11지역: 풀width -->
        <div style="margin-top:2px;">
          ${zoneBtn(zone11)}
        </div>`;
    }

    default: return `<div style="text-align:center;color:var(--ct-2);margin-top:60px;">🚧 개발 중입니다</div>`;
  }
}

// ── 게임 설명 토글 ─────────────────────────────────────────
function _toggleGameDesc() {
  const el = document.getElementById('game-desc-content');
  const btn = el?.previousElementSibling;
  if (!el) return;
  const isOpen = el.style.display !== 'none';
  el.style.display = isOpen ? 'none' : 'block';
  if (btn) btn.textContent = isOpen ? '📋 게임 설명 보기 ▼' : '📋 게임 설명 닫기 ▲';
}

// ── 이전 지역으로 돌아가기 확인 팝업 ──────────────────────────
function _confirmReturnZone(zoneId) {
  const zone = ZONES.find(z => z.id === zoneId);
  const confirmOverlay = document.createElement('div');
  confirmOverlay.id = 'zone-return-confirm';
  confirmOverlay.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;font-family:var(--font);';
  confirmOverlay.innerHTML = `
    <div style="background:var(--cb);border:1.5px solid #f97316;border-radius:16px;padding:24px;width:88%;max-width:300px;text-align:center;">
      <div style="font-size:28px;margin-bottom:8px;">↩️</div>
      <div style="font-size:16px;font-weight:900;color:#f97316;margin-bottom:12px;">${zone?.emoji} ${zoneId}지역 재도전</div>
      <div style="background:rgba(249,115,22,.08);border:0.5px solid rgba(249,115,22,.3);border-radius:10px;padding:12px;margin-bottom:16px;font-size:12px;color:var(--ct-2);line-height:1.9;text-align:left;">
        <div>⚠️ 생존시간 <strong style="color:#ef4444;">초기화</strong></div>
        <div>🥥 코코넛 <strong style="color:#ef4444;">0개로 초기화</strong></div>
        <div>⚔️ 장비 · 강화석 · 도감 유지</div>
      </div>
      <div style="display:flex;gap:8px;">
        <button onclick="document.getElementById('zone-return-confirm').remove();"
          style="flex:1;padding:12px;background:var(--cb);border:1px solid var(--cb-t);border-radius:10px;color:var(--ct-2);font-size:13px;font-weight:600;cursor:pointer;font-family:var(--font);">
          취소
        </button>
        <button onclick="_doReturnZone(${zoneId})"
          style="flex:1;padding:12px;background:linear-gradient(135deg,#f97316,#c2410c);border:none;border-radius:10px;color:white;font-size:13px;font-weight:700;cursor:pointer;font-family:var(--font);">
          돌아가기
        </button>
      </div>
    </div>`;
  document.body.appendChild(confirmOverlay);
}

function _doReturnZone(zoneId) {
  document.getElementById('zone-return-confirm')?.remove();
  APP.unlockedZone = zoneId;
  G.cocoGold  = 0;
  G.zoneHours = 0;
  G.playedMinis = [];
  G.animCombo   = 0;
  if (typeof G !== 'undefined') G.slotCombo = 0;
  updateMaxHp();
  G.hp   = G.maxHp;
  G.over = false;
  saveState();
  updateZoneBg(zoneId);
  showScreen('game', () => {
    if (typeof renderNav   === 'function') renderNav();
    if (typeof renderStats === 'function') renderStats();
    const zone = ZONES.find(z => z.id === zoneId);
    G.msg     = `↩️ ${zone?.emoji} ${zoneId}지역 재도전! 🥥 코코넛 0개 · ❤️ 최대체력으로 시작!`;
    G.msgType = 'warning';
    G.animMsg = `${zoneId}지역 탈출 랭킹 도전 시작!`;
    if (typeof renderMsg     === 'function') renderMsg();
    if (typeof renderAnimMsg === 'function') renderAnimMsg();
  }, 260);
}
function _switchZoneRank(zoneId) {
  // 모든 콘텐츠 숨기기
  document.querySelectorAll('[id^="zone-rank-content-"]').forEach(el => el.style.display = 'none');
  // 선택된 지역 표시
  const target = document.getElementById(`zone-rank-content-${zoneId}`);
  if (target) target.style.display = 'block';
  // 버튼 활성화 표시
  document.querySelectorAll('[id^="zone-rank-btn-"]').forEach(btn => {
    btn.style.background = 'var(--cb)';
    btn.style.color = 'var(--ct-2)';
    btn.style.borderColor = 'var(--cb-t)';
  });
  const activeBtn = document.getElementById(`zone-rank-btn-${zoneId}`);
  if (activeBtn) {
    activeBtn.style.background = 'var(--ct-1)';
    activeBtn.style.color = 'white';
    activeBtn.style.borderColor = 'var(--ct-1)';
  }
  // 레이블 업데이트
  const zone = ZONES.find(z => z.id === zoneId);
  const label = document.getElementById('zone-rank-selected-label');
  if (label && zone) label.textContent = `${zone.emoji} ${zone.id-1}지역 돌파 기록`;
}

function _unlockZone(zoneId) {
  const zone = ZONES.find(z => z.id === zoneId);
  if (!zone) return;
  if (Math.floor(G.cocoGold||0) < zone.unlockCoco) {
    alert(`코코넛이 부족합니다! (필요: ${zone.unlockCoco.toLocaleString()}개)`);
    return;
  }

  // B4-4: 11지역 진입 시 특수 설명 팝업 먼저
  if (zoneId === 11) {
    const overlay = document.createElement('div');
    overlay.id = 'zone11-intro-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;font-family:var(--font);';
    overlay.innerHTML = `
      <div style="background:linear-gradient(160deg,#1a0040,#0d0020);border:2px solid #7c3aed;border-radius:16px;padding:24px;width:90%;max-width:320px;text-align:center;">
        <div style="font-size:36px;margin-bottom:8px;">🌀</div>
        <div style="font-size:18px;font-weight:900;color:#a78bfa;margin-bottom:6px;">??? 미지의 영역</div>
        <div style="font-size:12px;color:rgba(255,255,255,.7);margin-bottom:14px;line-height:1.8;">
          탈출의 끝, 그 너머의 세계입니다.
        </div>
        <div style="background:rgba(124,58,237,.15);border:1px solid rgba(124,58,237,.4);border-radius:10px;padding:12px;margin-bottom:14px;text-align:left;font-size:11px;color:rgba(255,255,255,.8);line-height:2;">
          <div>🌀 코코넛, 물약, 생존시간 초기화</div>
          <div>⚔️ 장비 · 강화석 · 도감 유지</div>
          <div>🎮 미니게임 매번 자유 선택 가능</div>
          <div>💀 사망 시 코코넛·물약·시간 리셋</div>
          <div>🏆 코코넛 보유량 · 생존시간 전용 랭킹</div>
        </div>
        <button onclick="document.getElementById('zone11-intro-overlay').remove();_doEnterZone11();"
          style="width:100%;padding:13px;background:linear-gradient(135deg,#7c3aed,#4c1d95);border:none;border-radius:10px;color:white;font-size:14px;font-weight:900;cursor:pointer;font-family:var(--font);">
          🌀 11지역으로 진입!
        </button>
        <button onclick="document.getElementById('zone11-intro-overlay').remove();"
          style="width:100%;margin-top:8px;padding:10px;background:transparent;border:1px solid rgba(255,255,255,.2);border-radius:10px;color:rgba(255,255,255,.5);font-size:12px;cursor:pointer;font-family:var(--font);">
          돌아가기
        </button>
      </div>`;
    document.body.appendChild(overlay);
    return; // 실제 진입은 _doEnterZone11에서 처리
  }

  G.cocoGold = (G.cocoGold||0) - zone.unlockCoco;
  APP.unlockedZone = zoneId;

  // 현재 지역 돌파 시간 기록
  const clearedZoneId = zoneId - 1;
  const zoneMins = G.zoneHours || 0;
  const isNewRecord = recordZoneUnlock(zoneId, zoneMins);

  // 지역 돌파 랭킹
  const zoneRank = calcZoneRank(zoneId, zoneMins);
  const rankText = zoneRank ? `🏆 현재 기준 랭킹: ${zoneRank}위 / 500명 중` : '🏆 랭킹권 밖';
  const timeLabel = fmtTime(zoneMins);

  const nextZone = ZONES.find(z => z.id === zoneId + 1);
  const overlay = document.createElement('div');
  overlay.id = 'zone-unlock-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;font-family:var(--font);';
  overlay.innerHTML = `
    <div style="background:var(--cb);border:1.5px solid var(--ct-warning);border-radius:16px;padding:24px;width:90%;max-width:320px;text-align:center;">
      <div style="font-size:32px;margin-bottom:6px;">🎉</div>
      <div style="font-size:17px;font-weight:900;color:var(--ct-warning);margin-bottom:4px;">${zone.emoji} ${clearedZoneId}지역 탈출!</div>
      <div style="font-size:13px;color:var(--ct-2);margin-bottom:2px;">⏱ 돌파 시간: <strong style="color:var(--ct-1);">${timeLabel}</strong></div>
      <div style="font-size:12px;color:var(--ct-warning);margin-bottom:10px;">${rankText}</div>
      ${isNewRecord ? `<div style="font-size:11px;color:var(--ct-success);margin-bottom:10px;font-weight:700;">🆕 신기록 달성!</div>` : ''}
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${nextZone ? `
        <button onclick="_doUnlockNext(${zoneId})" style="padding:12px;background:linear-gradient(135deg,#0080ff,#0045bb);border:none;border-radius:10px;color:white;font-size:14px;font-weight:700;cursor:pointer;font-family:var(--font);">
          ➡️ ${nextZone.emoji} ${zoneId}지역으로 진입
          <div style="font-size:10px;opacity:.9;margin-top:2px;">🥥 코코넛 ${zone.unlockCoco.toLocaleString()}개 감소</div>
        </button>` : `
        <button onclick="_doUnlockNext(${zoneId})" style="padding:12px;background:linear-gradient(135deg,#f5c842,#d4900a);border:none;border-radius:10px;color:#1a0a00;font-size:14px;font-weight:700;cursor:pointer;font-family:var(--font);">
          🏝️ 무인도 탈출 완료!
        </button>`}
      </div>
    </div>`;
  document.body.appendChild(overlay);

  // 배경 업데이트
  updateZoneBg(zoneId);
  if (typeof renderStats === 'function') renderStats();
  saveState();
}

// 다음 지역으로 이동
function _doEnterZone11() {
  // 11지역 진입: 코코넛/물약/zoneHours 초기화, 장비 유지
  G.cocoGold  = (G.cocoGold||0) - 200000; // 탈출 비용 차감
  G.cocoGold  = Math.max(0, G.cocoGold);
  G.potion    = 0;
  G.zoneHours = 0;
  APP.unlockedZone = 11;
  saveState();
  showScreen('game', () => {
    if (typeof renderNav   === 'function') renderNav();
    if (typeof renderStats === 'function') renderStats();
    G.msg = `🌀 미지의 영역 진입! 새로운 도전이 시작된다!`;
    G.msgType = 'warning';
    G.animMsg = `미지의 영역에 발을 들였다!`;
    if (typeof renderMsg     === 'function') renderMsg();
    if (typeof renderAnimMsg === 'function') renderAnimMsg();
  }, 260);
}

function _doUnlockNext(fromZoneId) {
  const ol = document.getElementById('zone-unlock-overlay');
  if (ol) ol.remove();
  G.zoneHours = 0; // 지역 타이머 리셋
  G.hours += 0;    // 누적은 유지
  saveState();
  showScreen('game', () => {
    if (typeof renderNav   === 'function') renderNav();
    if (typeof renderStats === 'function') renderStats();
    const zone = ZONES.find(z => z.id === fromZoneId);
    G.msg = `🗺️ ${zone?.emoji||''} ${fromZoneId}지역 입장! ⏱ 타이머 시작!`;
    G.msgType = 'success';
    G.animMsg = `새로운 지역이 시작됐다!`;
    if (typeof renderMsg     === 'function') renderMsg();
    if (typeof renderAnimMsg === 'function') renderAnimMsg();
  }, 260);
}

// 이전 지역 재도전 - 커스텀 확인 팝업
function _doRetryZone(zoneId) {
  const confirmOverlay = document.createElement('div');
  confirmOverlay.id = 'zone-retry-confirm';
  confirmOverlay.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;font-family:var(--font);';
  confirmOverlay.innerHTML = `
    <div style="background:var(--cb);border:1.5px solid #dc2626;border-radius:16px;padding:24px;width:88%;max-width:300px;text-align:center;">
      <div style="font-size:28px;margin-bottom:8px;">🔄</div>
      <div style="font-size:16px;font-weight:900;color:#ef4444;margin-bottom:12px;">${zoneId}지역 재도전</div>
      <div style="background:rgba(220,38,38,.08);border:0.5px solid rgba(220,38,38,.3);border-radius:10px;padding:12px;margin-bottom:16px;font-size:12px;color:var(--ct-2);line-height:1.9;text-align:left;">
        <div>🥥 현재 코코넛 <strong style="color:#ef4444;">0개로 초기화</strong></div>
        <div>⚔️ 장비 · 인벤 · 강화석 · 도감 유지</div>
        <div>❤️ 최대체력으로 시작</div>
        <div>⏱ 타이머 0분부터 재시작</div>
      </div>
      <div style="display:flex;gap:8px;">
        <button onclick="document.getElementById('zone-retry-confirm').remove();"
          style="flex:1;padding:12px;background:var(--cb);border:1px solid var(--cb-t);border-radius:10px;color:var(--ct-2);font-size:13px;font-weight:600;cursor:pointer;font-family:var(--font);">
          취소
        </button>
        <button onclick="_doRetryConfirm(${zoneId})"
          style="flex:1;padding:12px;background:linear-gradient(135deg,#dc2626,#991b1b);border:none;border-radius:10px;color:white;font-size:13px;font-weight:700;cursor:pointer;font-family:var(--font);">
          재도전!
        </button>
      </div>
    </div>`;
  document.body.appendChild(confirmOverlay);
}

function _doRetryConfirm(zoneId) {
  ['zone-retry-confirm','zone-unlock-overlay'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });
  G.cocoGold   = 0;
  G.zoneHours  = 0;
  G.playedMinis = []; // 미니게임 로테이션 초기화
  APP.unlockedZone = zoneId;
  // 체력 최대로 회복
  updateMaxHp();
  G.hp = G.maxHp;
  G.over = false;
  saveState();
  updateZoneBg(zoneId);
  showScreen('game', () => {
    if (typeof renderNav   === 'function') renderNav();
    if (typeof renderStats === 'function') renderStats();
    G.msg     = `🔄 ${zoneId}지역 재도전! 🥥 코코넛 0개 · ❤️ 최대체력으로 시작!`;
    G.msgType = 'warning';
    G.animMsg = `타이머 시작! 기록 갱신에 도전하라!`;
    if (typeof renderMsg     === 'function') renderMsg();
    if (typeof renderAnimMsg === 'function') renderAnimMsg();
  }, 260);
}
document.addEventListener('DOMContentLoaded', () => {
  const status = loadSaved();

  if (status === 'resume' || status === 'new') {
    showStartScreen(0);
  } else {
    showScreen('start', null, 0);
  }

  setInterval(() => {
    updateVirtualPlayers();
    const subScreen = document.getElementById('screen-sub');
    const rankZone = document.getElementById('rank-zone');
    if (rankZone && subScreen && subScreen.style.display !== 'none' && G._lastMenu === 'ranking') {
      openSub('ranking');
    }
  }, 10 * 60 * 1000);

  // ── 이벤트 바인딩 ─────────────────────────────────────

  // 시작화면 메인 버튼 (생존 시작 / 생존 계속하기)
  document.getElementById('btn-start').onclick = () => {
    const hasOngoing = APP.nickname && !G.over && G.hours > 0;
    if (hasOngoing) {
      // 진행 중인 게임 있음 → 바로 슬롯 화면으로
      goToGame();
    } else {
      // 처음 시작 → 닉네임 입력
      showScreen('nickname', null, 280);
    }
  };

  // 시작화면 랭킹 버튼 → 랭킹 서브화면 (시작화면에서 열기)
  document.getElementById('btn-start-ranking').onclick = () => {
    openSubFromStart('ranking');
  };

  // 시작화면 설정 버튼 → 설정 서브화면 (시작화면에서 열기)
  document.getElementById('btn-start-setting').onclick = () => {
    openSubFromStart('setting');
  };

  // 닉네임 화면
  document.getElementById('btn-nick-ok').onclick  = confirmNickname;
  document.getElementById('nick-input').onkeydown = e => { if (e.key==='Enter') confirmNickname(); };

  // 서브화면 뒤로가기 → prevScreen에 따라 분기
  document.getElementById('btn-back').onclick = () => {
    const menu = G._lastMenu;
    if (menu) {
      if (!G.alertDismissed) G.alertDismissed = {};
      if (menu === 'bag')     { G.alertDismissed.bag = true; G.newItemAlert = false; }
      if (menu === 'enhance')   G.alertDismissed.enhance = true;
      if (menu === 'codex')     G.alertDismissed.codex  = true;
      if (menu === 'shop')      G.alertDismissed.shop   = true;
      G._lastMenu = null;
      saveState();
    }
    if (prevScreen === 'start') { showStartScreen(); return; }
    // 돌아가기 전 현재 생존력 저장 → 변동 감지
    const powerBefore = G._prevPower ?? calcPower(calcTotalStats());
    showScreen('game', () => {
      const powerAfter = calcPower(calcTotalStats());
      G._prevPower = powerBefore;
      G._showPowerDiff = (powerAfter !== powerBefore);
      if (typeof renderNav   === 'function') renderNav();
      if (typeof renderStats === 'function') renderStats();
      G._prevPower = powerAfter; // 다음 비교용으로 현재값 저장
      // 3초 후 변동 표시 숨김
      if (G._showPowerDiff) {
        clearTimeout(G._powerDiffTimer);
        G._powerDiffTimer = setTimeout(() => {
          G._showPowerDiff = false;
          if (typeof renderStats === 'function') renderStats();
        }, 3000);
      }
    }, 260);
    if (G._pausedByMenu) {
      G._pausedByMenu = false;
      G.msg = '⏸ 자동탐험이 일시정지됐습니다. ▶ 자동탐험시작을 눌러 재개하세요.';
      G.msgType = '';
      renderMsg();
    }
  };
});

function confirmNickname() {
  const val = document.getElementById('nick-input').value.trim();
  APP.nickname = val || '생존자';
  // 최초 시작 시 나무막대기 지급 (딱 1회)
  if(!G.starterGiven){
    G.equipped.weapon = createStarterWeapon();
    G.starterGiven = true;
    G.maxHp = MAX_HP + ((APP.codexBonus||{}).maxHp||0);
    if(typeof updateMaxHp === 'function') updateMaxHp();
    G.hp = G.maxHp;
  }
  saveState();
  showTutorialIntroPopup();
}

function showTutorialIntroPopup() {
  const overlay = document.createElement('div');
  overlay.id = 'tutorial-intro-popup';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:5000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px);font-family:var(--font);';
  overlay.innerHTML = `
    <div style="background:var(--cb);border:1.5px solid var(--ct-warning);border-radius:16px;
      padding:24px;width:90%;max-width:320px;text-align:center;">
      <div style="font-size:36px;margin-bottom:8px;">🎓</div>
      <div style="font-size:16px;font-weight:900;color:var(--ct-warning);margin-bottom:12px;">튜토리얼 안내</div>
      <div style="font-size:12px;color:var(--ct-2);line-height:2;margin-bottom:16px;text-align:left;">
        <div>⏱ <strong style="color:var(--ct-1);">처음 ${TUTORIAL_END_MIN}분은 튜토리얼</strong> 구간입니다.</div>
        <div>🎮 미니게임과 이벤트 체험 확률 UP!</div>
        <div style="color:var(--ct-success);">💀 사망 시 패널티 없음</div>
        <div style="color:var(--ct-warning);">⚠️ 30분 종료 시 장비·코코넛 초기화</div>
        <div style="color:var(--ct-danger);">🔴 종료 후부터 사망 패널티 적용</div>
        <div style="color:var(--ct-2);font-size:11px;">📖 자세한 설명은 설정 내 게임설명 참고</div>
      </div>
      <button onclick="document.getElementById('screen-nickname').style.display='none';document.getElementById('tutorial-intro-popup').remove();goToGame();"
        style="width:100%;padding:13px;background:linear-gradient(135deg,#f5c842,#d4900a);
          border:none;border-radius:10px;color:#1a0a00;font-size:15px;font-weight:900;cursor:pointer;">
        ⚔️ 생존 시작!
      </button>
    </div>`;
  document.body.appendChild(overlay);
}