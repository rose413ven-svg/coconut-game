'use strict';
// ============================================================
// ui.js  -  UI 렌더링 & 화면 업데이트
// 화면에 보이는 모든 요소의 업데이트를 담당합니다.
// ============================================================

// ── 화면 전환 ────────────────────────────────────────────
// screenId: 'start' | 'nickname' | 'game' | 'sub'
function showScreen(screenId, callback, duration = 300, color = 'black') {
  const overlay = document.getElementById('fade-overlay');
  overlay.style.background = color;
  overlay.style.transition = `opacity ${duration}ms`;
  overlay.style.opacity = '1';
  overlay.style.pointerEvents = 'all';

  setTimeout(() => {
    // 모든 화면 숨기기
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));

    // 대상 화면 표시
    const target = document.getElementById(`screen-${screenId}`);
    if (target) target.classList.add('active');

    if (callback) callback();

    // 페이드 인
    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
  }, duration);
}

// ── 슬롯 그리드 초기화 ──────────────────────────────────
// 게임 시작 시 1회 실행 - 빈 셀 12개 생성
function initSlotGrid() {
  const grid = document.getElementById('slot-grid');
  grid.innerHTML = '';

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const cell = document.createElement('div');
      cell.className = 'slot-cell';
      cell.id = `cell-${col}-${row}`;
      cell.innerHTML = `<span class="cell-emoji">　</span>`;
      grid.appendChild(cell);
    }
  }
}

// ── 셀 렌더링 ─────────────────────────────────────────────
// col(0~3), row(0~2), sym(심볼 객체), isWin(코코넛 당첨 강조)
function renderCell(col, row, sym, isWin = false) {
  const cell = document.getElementById(`cell-${col}-${row}`);
  if (!cell) return;

  const clr = isWin && sym.id === 'coconut'
    ? SYMCLR.cocoWin
    : SYMCLR[sym.id] || SYMCLR.spinning;

  cell.style.background = clr.bg;
  cell.style.borderColor = clr.bd;
  cell.querySelector('.cell-emoji').textContent = sym.emoji;
  cell.classList.remove('spinning', 'tension-glow', 'win-glow');
}

// ── 셀 회전 상태 ─────────────────────────────────────────
function setCellSpinning(col, row) {
  const cell = document.getElementById(`cell-${col}-${row}`);
  if (!cell) return;
  cell.style.background = SYMCLR.spinning.bg;
  cell.style.borderColor = SYMCLR.spinning.bd;
  cell.classList.add('spinning');
}

// ── 텐션 글로우 효과 ─────────────────────────────────────
function setTensionGlow(col, row) {
  const cell = document.getElementById(`cell-${col}-${row}`);
  if (!cell) return;
  cell.style.borderColor = SYMCLR.tension.bd;
  cell.style.background  = SYMCLR.tension.bg;
  cell.classList.add('tension-glow');
}

// ── HP 바 업데이트 ───────────────────────────────────────
function updateHPBar() {
  const pct = getHpPercent();
  const bar  = document.getElementById('hp-bar');
  const text = document.getElementById('hp-text');
  const warn = document.getElementById('danger-warn');

  bar.style.width = pct + '%';
  text.textContent = `${Math.max(0, gameState.hp)} / ${gameState.maxHp}`;

  // 색상 변경
  bar.classList.remove('hp-green', 'hp-yellow', 'hp-red');
  if (pct >= 60)      bar.classList.add('hp-green');
  else if (pct >= 30) bar.classList.add('hp-yellow');
  else                bar.classList.add('hp-red');

  // 10% 미만 위험 경고
  if (pct < 10) {
    warn.classList.remove('hidden');
    bar.classList.add('hp-blink');
  } else {
    warn.classList.add('hidden');
    bar.classList.remove('hp-blink');
  }
}

// ── 상태바 업데이트 (시간/랭킹/지역) ────────────────────
function updateStatusBar() {
  const zone = getCurrentZone();
  document.getElementById('stat-time').textContent  = `${gameState.survivalHours}h`;
  document.getElementById('stat-zone').textContent  = `${zone.emoji} ${zone.name}`;
  // 랭킹은 랭킹 시스템 개발 후 연동 (Step 11)
  document.getElementById('stat-rank').textContent  = '--위';
}

// ── 결과 메시지 표시 ─────────────────────────────────────
function showResultMsg(msg, type = 'normal') {
  const el = document.getElementById('result-msg');
  el.textContent = msg;
  el.className = 'result-msg';
  if (type === 'win')     el.classList.add('msg-win');
  if (type === 'jackpot') el.classList.add('msg-jackpot');
  if (type === 'danger')  el.classList.add('msg-danger');
  if (type === 'free')    el.classList.add('msg-free');
}

// ── 응급치료 버튼 상태 업데이트 ─────────────────────────
function updateEmButton() {
  const btn    = document.getElementById('btn-em');
  const status = document.getElementById('em-status');
  const ready  = isEmergencyReady();
  const cooldown = EMTURNS - (gameState.codexBonus.emCoolReduce || 0);

  btn.disabled = !ready;

  if (ready) {
    status.textContent = '💊 응급치료 준비 완료!';
    status.classList.add('em-ready');
  } else {
    const remain = cooldown - gameState.emTurns;
    status.textContent = `💊 응급치료: ${remain}턴 후`;
    status.classList.remove('em-ready');
  }
}

// ── 자동/수동 버튼 텍스트 업데이트 ──────────────────────
function updateAutoBtn() {
  const btn = document.getElementById('btn-auto');
  btn.textContent = gameState.isAutoMode ? '⏹ 중단' : '▶ 생존시작';
  btn.classList.toggle('btn-auto-active', gameState.isAutoMode);
}

// ── 팝업 표시/숨기기 ─────────────────────────────────────
function showPopup(id) {
  document.getElementById(id).classList.remove('hidden');
}
function hidePopup(id) {
  document.getElementById(id).classList.add('hidden');
}

// ── 사망 팝업 ────────────────────────────────────────────
function showDeathPopup() {
  const info = document.getElementById('death-info');
  const best = document.getElementById('death-best');

  info.textContent = `생존시간: ${gameState.survivalHours}h`;

  if (gameState.survivalHours >= gameState.bestSurvivalHours && gameState.survivalHours > 0) {
    best.textContent = '🏆 최고 기록 달성!';
    best.style.color = 'gold';
  } else {
    best.textContent = `이전 최고: ${gameState.bestSurvivalHours}h`;
    best.style.color = '#aaa';
  }

  // 부활 버튼: 이미 부활 사용 시 비활성화
  document.getElementById('btn-revive').disabled = gameState.hasRevived;

  showScreen('game', null, 0);
  showPopup('popup-death');
}

// ── 미니게임 팝업 ─────────────────────────────────────────
const MG_INFO = {
  cave:    { icon:'🕳️', title:'동굴 발견!',     desc:'동굴 탐험 미니게임에 참여하시겠습니까?' },
  fishing: { icon:'🎣', title:'낚시터 발견!',   desc:'낚시 미니게임에 참여하시겠습니까?' },
  boss:    { icon:'💀', title:'필드보스 출현!', desc:'보스와 전투하시겠습니까?' },
  pvp:     { icon:'👤', title:'생존자 발견!',   desc:'생존자와 배틀하시겠습니까?' },
};

function showMinigamePopup(symbolId, onYes, onNo) {
  const info = MG_INFO[symbolId] || MG_INFO.fishing;
  document.getElementById('mg-icon').textContent  = info.icon;
  document.getElementById('mg-title').textContent = info.title;
  document.getElementById('mg-desc').textContent  = info.desc;

  showPopup('popup-minigame');

  // 6초 카운트다운 타이머
  let count = 6;
  document.getElementById('mg-timer').textContent = count;
  const timerEl = document.getElementById('mg-timer');

  const interval = setInterval(() => {
    count--;
    timerEl.textContent = count;
    if (count <= 0) {
      clearInterval(interval);
      hidePopup('popup-minigame');
      if (onNo) onNo();
    }
  }, 1000);

  // 버튼 클릭 처리
  const yesBtn = document.getElementById('btn-mg-yes');
  const noBtn  = document.getElementById('btn-mg-no');

  const cleanup = () => {
    clearInterval(interval);
    hidePopup('popup-minigame');
    yesBtn.replaceWith(yesBtn.cloneNode(true)); // 이벤트 리스너 초기화
    noBtn.replaceWith(noBtn.cloneNode(true));
    // 재등록 필요 없음 (main.js에서 재등록)
  };

  document.getElementById('btn-mg-yes').onclick = () => { cleanup(); if (onYes) onYes(); };
  document.getElementById('btn-mg-no').onclick  = () => { cleanup(); if (onNo)  onNo();  };
}

// ── 잭팟 팝업 ────────────────────────────────────────────
function showJackpotPopup(onYes, onNo) {
  showPopup('popup-jackpot');
  document.getElementById('btn-jackpot-yes').onclick = () => {
    hidePopup('popup-jackpot');
    if (onYes) onYes();
  };
  document.getElementById('btn-jackpot-no').onclick = () => {
    hidePopup('popup-jackpot');
    if (onNo) onNo();
  };
}

// ── 서브 화면 (가방/캐릭터 등) 표시 - 추후 개발 ─────────
function showSubScreen(title, contentHtml) {
  document.getElementById('sub-title').textContent   = title;
  document.getElementById('sub-content').innerHTML   = contentHtml || '<p style="text-align:center;color:#aaa;margin-top:60px">🚧 개발 중입니다</p>';
  showScreen('sub', null, 300);
}

// ── [신규] 모든 셀 초기화 (스핀 시작 전 & 텐션 해제 후) ─
// 글로우/하이라이트를 완전히 지우고 빈 상태로 되돌립니다
function clearAllCells() {
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 3; row++) {
      const cell = document.getElementById(`cell-${col}-${row}`);
      if (!cell) continue;
      cell.style.background  = SYMCLR.spinning.bg;
      cell.style.borderColor = SYMCLR.spinning.bd;
      cell.classList.remove('spinning', 'tension-glow', 'win-glow');
      cell.querySelector('.cell-emoji').textContent = '　';
    }
  }
}

// ── 전체 UI 일괄 업데이트 ───────────────────────────────
function refreshUI() {
  updateHPBar();
  updateStatusBar();
  updateEmButton();
  updateAutoBtn();
}