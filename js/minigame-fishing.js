'use strict';
// ============================================================
// minigame-fishing.js  —  낚시 미니게임 연동 래퍼
// joinMini('fishing') 호출 시 startFishingMini() 실행
// 종료 시 HP 보상을 메인 게임 G.hp에 반영
// ============================================================

function startFishingMini() {
  // 기존 팝업 닫기
  G.popup = null;
  const popEl = document.getElementById('popup');
  if (popEl) popEl.style.display = 'none';

  // 오버레이 생성
  const overlay = document.createElement('div');
  overlay.id = 'fishing-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2000;background:#010810;display:flex;justify-content:center;align-items:center;font-family:\'Segoe UI\',sans-serif;';

  overlay.innerHTML = `
    <style id="fishing-style">
      #fishing-gw { width:360px;height:640px;position:relative;overflow:hidden;border-radius:16px;
        box-shadow:0 0 80px rgba(0,80,200,.35),0 0 30px rgba(0,0,0,.9); }
      #fishing-gw canvas { display:block;position:absolute;top:0;left:0;touch-action:none; }
      #fishing-gw #hud { position:absolute;top:0;left:0;right:0;z-index:20;pointer-events:none;display:none; }
      #fishing-gw #timerTrack { width:100%;height:7px;background:rgba(0,0,0,.55); }
      #fishing-gw #timerFill { height:7px;width:100%;background:linear-gradient(to right,#4aaeff,#0066ff);border-radius:0 4px 4px 0;transition:width .12s linear,background .4s; }
      #fishing-gw #hudRow { display:flex;justify-content:space-between;align-items:center;padding:5px 14px 3px; }
      #fishing-gw .hl { font-size:10px;color:rgba(255,255,255,.5); }
      #fishing-gw .hv { font-size:15px;font-weight:900;color:#4aaeff; }
      #fishing-gw .hv-hp { color:#66ff88; }
      #fishing-gw #slotPhase { position:absolute;inset:0;z-index:15;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px; }
      #fishing-gw #slotTitle { font-size:14px;font-weight:700;color:rgba(255,255,255,.7);letter-spacing:.5px; }
      #fishing-gw #slotRow { display:flex;gap:6px;align-items:center;justify-content:center; }
      #fishing-gw .slot-cell { width:60px;height:76px;border-radius:12px;background:rgba(0,15,50,.9);border:2px solid rgba(74,174,255,.4);box-shadow:0 0 14px rgba(74,174,255,.15),inset 0 0 12px rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;overflow:hidden;position:relative;transition:border-color .2s,box-shadow .2s; }
      #fishing-gw .slot-cell.stopped { border-color:#ffe44d;box-shadow:0 0 18px rgba(255,228,77,.5),inset 0 0 12px rgba(0,0,0,.4); }
      #fishing-gw .slot-cell.bonus { border-color:#ff88cc;box-shadow:0 0 18px rgba(255,80,180,.5),inset 0 0 12px rgba(0,0,0,.4);background:rgba(60,0,40,.9); }
      #fishing-gw .slot-emoji { font-size:34px;line-height:1; }
      #fishing-gw .slot-name { font-size:9px;color:rgba(255,255,255,.55);letter-spacing:.3px; }
      #fishing-gw .slot-num { position:absolute;top:3px;right:5px;font-size:9px;color:rgba(255,255,255,.35);font-weight:700; }
      #fishing-gw #bonusInfo { width:318px;background:rgba(0,25,60,.8);border:1px solid rgba(80,160,255,.2);border-radius:12px;padding:10px 14px;display:none; }
      #fishing-gw #bonusInfo .bonus-row { display:flex;justify-content:space-between;align-items:center;font-size:12px;color:rgba(255,255,255,.8);padding:3px 0; }
      #fishing-gw #bonusInfo .bonus-row .bval { font-weight:900;color:#66ff88; }
      #fishing-gw #bonusInfo .bonus-row .bval.bonus-on { color:#ff99ee; }
      #fishing-gw #stopBtn { width:220px;padding:15px;font-size:19px;font-weight:900;letter-spacing:2px;background:linear-gradient(135deg,#ff4444,#cc0000);color:#fff;border:none;border-radius:50px;cursor:pointer;box-shadow:0 6px 24px rgba(255,60,60,.5);transition:transform .1s;animation:fStopPulse .8s infinite alternate; }
      @keyframes fStopPulse { from{box-shadow:0 6px 18px rgba(255,60,60,.4)} to{box-shadow:0 6px 32px rgba(255,60,60,.9)} }
      #fishing-gw #stopBtn:active { transform:scale(.94); }
      #fishing-gw #stopBtn:disabled { opacity:.6;animation:none;cursor:not-allowed; }
      #fishing-gw #countdownPhase { position:absolute;inset:0;z-index:15;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px; }
      #fishing-gw #cdFishRow { display:flex;gap:8px;justify-content:center; }
      #fishing-gw .cd-fish-chip { background:rgba(0,30,70,.7);border:1px solid rgba(80,160,255,.25);border-radius:10px;padding:6px 10px;font-size:11px;color:rgba(255,255,255,.8);display:flex;flex-direction:column;align-items:center;gap:2px; }
      #fishing-gw .cd-fish-chip .cf-e { font-size:24px; }
      #fishing-gw .cd-fish-chip .cf-hp { font-size:10px;color:#66ff88;font-weight:700; }
      #fishing-gw .cd-fish-chip.cd-bonus { border-color:#ff88cc;background:rgba(60,0,40,.7); }
      #fishing-gw .cd-fish-chip .cf-hp.cd-bonus-hp { color:#ff99ee; }
      #fishing-gw #cdMsg { font-size:14px;font-weight:700;color:rgba(255,255,255,.82);text-align:center;line-height:1.7;text-shadow:0 2px 8px rgba(0,0,0,.8); }
      #fishing-gw #cdNum { font-size:110px;font-weight:900;color:#fff;line-height:1;text-shadow:0 0 40px rgba(74,174,255,.9),0 0 80px rgba(74,174,255,.4); }
      #fishing-gw #catchPhase { position:absolute;inset:0;z-index:15;display:none;flex-direction:column;align-items:center;pointer-events:none; }
      #fishing-gw #fishInfoBar { position:absolute;bottom:170px;left:0;right:0;text-align:center;pointer-events:none; }
      #fishing-gw #fishInfoText { display:inline-block;font-size:13px;font-weight:700;color:rgba(255,255,255,.9);text-shadow:0 2px 8px rgba(0,0,0,.9);background:rgba(0,0,0,.4);border-radius:20px;padding:5px 14px; }
      #fishing-gw #catchBtnArea { position:absolute;bottom:50px;left:0;right:0;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:auto; }
      #fishing-gw #catchAccum { font-size:12px;font-weight:700;color:#66ff88;text-shadow:0 2px 6px rgba(0,0,0,.8); }
      #fishing-gw #catchBtn { width:255px;padding:19px;font-size:23px;font-weight:900;background:linear-gradient(135deg,#00cc66,#008844);color:#fff;border:none;border-radius:50px;cursor:pointer;box-shadow:0 6px 28px rgba(0,200,100,.5);transition:transform .1s;animation:fCatchPulse .65s infinite alternate; }
      @keyframes fCatchPulse { from{box-shadow:0 6px 20px rgba(0,200,100,.4)} to{box-shadow:0 8px 42px rgba(0,220,110,.9)} }
      #fishing-gw #catchBtn:active { transform:scale(.93);animation:none; }
      #fishing-gw #catchBtn:disabled { background:linear-gradient(135deg,#333,#222);color:#555;box-shadow:none;animation:none;cursor:not-allowed; }
      #fishing-gw #hpPopup { position:absolute;left:50%;transform:translateX(-50%);z-index:35;pointer-events:none;display:none;font-size:40px;font-weight:900;color:#44ff88;text-shadow:0 0 30px rgba(68,255,136,.95),0 0 60px rgba(68,255,136,.5),0 3px 8px rgba(0,0,0,.9),-2px -2px 0 rgba(0,0,0,.8),2px -2px 0 rgba(0,0,0,.8); }
      #fishing-gw #flashEl { position:absolute;inset:0;z-index:30;pointer-events:none;background:rgba(255,230,50,0); }
      #fishing-gw #startScreen { position:absolute;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:13px;background:rgba(2,10,28,.93); }
      #fishing-gw #endScreen { position:absolute;inset:0;z-index:40;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(2,10,28,.97); }
      #fishing-gw #endCard { width:300px;border-radius:20px;padding:20px 18px 16px;background:rgba(5,20,50,.97);border:1.5px solid rgba(80,150,255,.25);text-align:center; }
      #fishing-gw .btn-main { padding:14px 44px;font-size:17px;font-weight:900;border:none;border-radius:50px;cursor:pointer;transition:transform .1s;letter-spacing:1px; }
      #fishing-gw .btn-main:active { transform:scale(.94); }
      #fishing-gw .btn-sub { padding:10px 32px;font-size:13px;font-weight:700;border-radius:50px;cursor:pointer;transition:transform .1s;border:none; }
      #fishing-gw .btn-sub:active { transform:scale(.94); }
      @keyframes fPopIn { 0%{opacity:0;transform:translateX(-50%) scale(.1) translateY(20px);} 40%{opacity:1;transform:translateX(-50%) scale(1.4) translateY(-20px);} 60%{transform:translateX(-50%) scale(0.9) translateY(-30px);} 80%{transform:translateX(-50%) scale(1.1) translateY(-35px);} 100%{opacity:1;transform:translateX(-50%) scale(1) translateY(-40px);} }
      @keyframes fPopOut { from{opacity:1} to{opacity:0;transform:translateX(-50%) translateY(-70px)} }
      @keyframes fFadeIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:none} }
      @keyframes fPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
      @keyframes fShake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-7px)} 75%{transform:translateX(7px)} }
      #fishing-gw .fade-in { animation:fFadeIn .3s ease-out; }
      #fishing-gw #penaltyMsg { position:absolute;top:82px;left:0;right:0;z-index:36;text-align:center;pointer-events:none;display:none;font-size:40px;font-weight:900;text-shadow:0 0 30px rgba(255,60,60,.95),0 0 60px rgba(255,60,60,.5),0 3px 8px rgba(0,0,0,.9),-2px -2px 0 rgba(0,0,0,.8),2px -2px 0 rgba(0,0,0,.8); }
      @keyframes fPenaltyPop { 0%{opacity:0;transform:scale(.2);} 25%{opacity:1;transform:scale(1.35);} 40%{transform:scale(0.88);} 55%{transform:scale(1.12);} 70%{transform:scale(1.0);} 85%{opacity:1;} 100%{opacity:0;transform:translateY(-20px) scale(.9);} }
      #fishing-gw #redFlashEl { position:absolute;inset:0;z-index:31;pointer-events:none;background:rgba(255,0,0,0); }
      #fishing-gw #startFishBtn { width:220px;padding:15px;font-size:19px;font-weight:900;letter-spacing:1px;background:linear-gradient(135deg,#00cc66,#008844);color:#fff;border:none;border-radius:50px;cursor:pointer;display:none;box-shadow:0 6px 24px rgba(0,200,100,.5);transition:transform .1s;animation:fCatchPulse .7s infinite alternate; }
      #fishing-gw #startFishBtn:active { transform:scale(.94); }
      #fishing-gw .shake-anim { animation:fShake .25s ease-out; }
      #fishing-gw .auto-cd { font-size:11px;color:rgba(255,255,255,.45);letter-spacing:.3px;margin-top:-4px; }
      #fishing-gw .auto-cd span { color:#ffcc44;font-weight:700; }
      #fishing-gw #freezeOverlay { position:absolute;inset:0;z-index:22;pointer-events:none;display:none; }
      #fishing-gw #fishAlert { position:absolute;inset:0;z-index:28;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;gap:10px; }
      #fishing-gw #fishAlert .fa-bg { position:absolute;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(2px); }
      #fishing-gw #fishAlert .fa-content { position:relative;z-index:1;text-align:center;padding:28px 40px;background:rgba(10,5,30,.85);border-radius:22px; }
      #fishing-gw #fishAlert .fa-emoji { font-size:72px;line-height:1; }
      #fishing-gw #fishAlert .fa-title { font-size:28px;font-weight:900;letter-spacing:2px;margin-top:8px;line-height:1.2;text-shadow:0 0 30px currentColor; }
      #fishing-gw #fishAlert .fa-sub { font-size:13px;color:rgba(255,255,255,.7);margin-top:6px;letter-spacing:.5px; }
      @keyframes fAlertShow { 0%{opacity:0;transform:scale(.4) translateY(20px);} 18%{opacity:1;transform:scale(1.08) translateY(0);} 30%{opacity:1;transform:scale(1);} 78%{opacity:1;transform:scale(1);} 100%{opacity:0;transform:scale(.92) translateY(-10px);} }
      #fishing-gw .alert-anim { animation:fAlertShow 2.2s cubic-bezier(.34,1.3,.64,1) forwards; }
      #fishing-gw #catchFishRow { position:absolute;top:54px;left:0;right:0;z-index:18;display:none;justify-content:center;gap:5px;padding:4px 10px; }
      #fishing-gw .cf-chip { flex:1;max-width:62px;background:rgba(0,20,60,.75);border:1px solid rgba(80,160,255,.28);border-radius:8px;padding:4px 2px;text-align:center; }
      #fishing-gw .cf-chip.cf-bonus { border-color:rgba(255,80,180,.4);background:rgba(50,0,35,.75); }
      #fishing-gw .cf-chip .cfe { font-size:20px;line-height:1.1; }
      #fishing-gw .cf-chip .cfhp { font-size:10px;font-weight:700;color:#4aaeff;margin-top:1px; }
      #fishing-gw .cf-chip.cf-bonus .cfhp { color:#ff99ee; }
      #fishing-gw #autoReturnBar { position:absolute;bottom:0;left:0;right:0;z-index:50;
        background:rgba(0,0,0,.7);padding:8px;text-align:center;
        font-size:12px;color:rgba(255,255,255,.6);display:none; }
    </style>
    <div id="fishing-gw">
      <canvas id="cv" width="360" height="640"></canvas>
      <div id="flashEl"></div>
      <div id="freezeOverlay"></div>
      <div id="redFlashEl"></div>
      <div id="fishAlert">
        <div class="fa-bg"></div>
        <div class="fa-content">
          <div class="fa-emoji" id="faEmoji">🦑</div>
          <div class="fa-title" id="faTitle">오징어 등장!</div>
          <div class="fa-sub" id="faSub">⚡ 빠르다! 타이밍에 집중!</div>
        </div>
      </div>
      <div id="penaltyMsg"></div>
      <div id="hud">
        <div id="timerTrack"><div id="timerFill"></div></div>
        <div id="hudRow">
          <div><div class="hl">남은 시간</div><div class="hv" id="hudTime">20.0</div></div>
          <div style="text-align:center"><div class="hl">🎣 낚시 미니게임</div></div>
          <div style="text-align:right"><div class="hl">획득 HP</div><div class="hv hv-hp" id="hudHP">0</div></div>
        </div>
      </div>
      <div id="catchFishRow"></div>
      <div id="hpPopup"></div>
      <div id="slotPhase">
        <div id="slotTitle">대상 어종 5마리를 결정하라!</div>
        <div id="slotRow">
          <div class="slot-cell" id="slot-cell-0"><div class="slot-num">1</div><div class="slot-emoji" id="slot-emoji-0">🦐</div><div class="slot-name" id="slot-name-0">새우</div></div>
          <div class="slot-cell" id="slot-cell-1"><div class="slot-num">2</div><div class="slot-emoji" id="slot-emoji-1">🐟</div><div class="slot-name" id="slot-name-1">물고기</div></div>
          <div class="slot-cell" id="slot-cell-2"><div class="slot-num">3</div><div class="slot-emoji" id="slot-emoji-2">🐠</div><div class="slot-name" id="slot-name-2">열대어</div></div>
          <div class="slot-cell" id="slot-cell-3"><div class="slot-num">4</div><div class="slot-emoji" id="slot-emoji-3">🐡</div><div class="slot-name" id="slot-name-3">복어</div></div>
          <div class="slot-cell" id="slot-cell-4"><div class="slot-num">5</div><div class="slot-emoji" id="slot-emoji-4">🦑</div><div class="slot-name" id="slot-name-4">오징어</div></div>
        </div>
        <div id="bonusInfo"></div>
        <button id="stopBtn">⏹ STOP!</button>
        <button id="startFishBtn">🎣 낚시 시작!</button>
        <div class="auto-cd" id="autoStartCd" style="display:none;">낚시 자동 시작: <span id="autoStartSec">10</span>초</div>
        <div class="auto-cd" id="autoStopCd">자동 진행: <span id="autoStopSec">10</span>초</div>
      </div>
      <div id="countdownPhase">
        <div id="cdMsg">대상 어종이 30초 동안 등장한다!<br><strong style="color:#ffcc44;">그물에서 잡기 버튼</strong>을 눌러 포획하라!</div>
        <div id="cdFishRow"></div>
        <div id="cdNum">3</div>
      </div>
      <div id="catchPhase">
        <div id="fishInfoBar"><div id="fishInfoText">🎯 그물 중앙에 가까울수록 체력 회복량 증가!</div></div>
        <div id="catchBtnArea">
          <button id="catchBtn">🎣 잡기!</button>
        </div>
      </div>
      <div id="startScreen">
        <div style="font-size:62px;animation:fPulse 1.8s infinite;">🎣</div>
        <div style="font-size:16px;font-weight:700;color:rgba(255,255,255,.85);text-align:center;line-height:2.2;padding:0 30px;text-shadow:0 2px 12px rgba(0,0,0,.8);">
          배가 고프다..<br>물고기를 잡아서 체력을 회복해야 해...
        </div>
        <div style="font-size:12px;color:rgba(255,255,255,.45);letter-spacing:.5px;">⏱ 제한시간 : 30초</div>
        <button class="btn-main" id="startBtn" style="background:linear-gradient(135deg,#0080ff,#0045bb);color:#fff;box-shadow:0 6px 24px rgba(0,110,255,.55);margin-top:10px;">
          🎣 낚시 시작! (<span id="fishStartCd">10</span>)
        </button>
      </div>
      <div id="endScreen">
        <div id="endCard"></div>
        <button class="btn-sub" id="exitBtn" style="background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.2);color:rgba(255,255,255,.65);">
          🌴 생존 계속하기
        </button>
        <div id="autoReturnBar">⏱ <span id="autoReturnSec">10</span>초 후 자동으로 돌아갑니다</div>
      </div>
    </div>`;

  document.body.appendChild(overlay);

  // 낚시 게임 JS 초기화 (IIFE로 스코프 분리)
  _initFishingGame();
}

// ── 낚시 게임 종료 → 메인 게임 복귀 ────────────────────
function _fishingDone(hpGain, isAd=false) {
  const overlay = document.getElementById('fishing-overlay');
  if (overlay) overlay.remove();

  // HP 보상 반영 + 낚시 최고점수 저장
  if (hpGain > 0) {
    // 낚시 랭킹 보상 HP 추가
    const fishRankHp = (APP._rankRewards||{}).fish || 0;
    const totalHp = parseFloat((hpGain + fishRankHp).toFixed(2));
    G.hp = Math.min(G.maxHp, G.hp + totalHp);
    showFloat('+' + totalHp, true);
    S.hpUp();
    const rankMsg = fishRankHp > 0 ? ` (랭킹보상 +${fishRankHp})` : '';
    G.msg = `🎣 낚시 완료! HP +${totalHp} 회복!${rankMsg}`;
    // 광고 2배 전 실제 낚시 점수만 랭킹에 반영
    const rawFishScore = isAd ? Math.round(hpGain / 2) : hpGain;
    if (!APP.bestFishScore || rawFishScore > APP.bestFishScore) {
      APP.bestFishScore = rawFishScore;
    }
  } else {
    G.msg = '🎣 낚시 완료! (아무것도 못 잡았다...)';
  }
  G.msgType = hpGain > 0 ? 'success' : '';
  G.animMsg = '탐험을 계속한다.';
  G.popup = null;
  G.isAuto = false;
  G.isSpinning = false;
  G.fgPending = false;
  G.tension = false;
  saveState();
  render();
  renderMsg(); renderAnimMsg(); renderCtrl();
}

// ── 낚시 게임 JS 초기화 ──────────────────────────────────
function _initFishingGame() {
  const GW = 360, GH = 640;
  const GAME_TIME = 30;  // 낚시 제한시간 30초
  const SLOT_COUNT = 5;
  const NET_CX = 180, NET_Y = 320, NET_W = 130, NET_H = 115;

  const FISH_TYPES = [
    { id:'shrimp',   e:'🦐', n:'새우',   score:2,  speed:210,  size:44 },
    { id:'fish',     e:'🐟', n:'물고기', score:3,  speed:320,  size:52 },
    { id:'tropical', e:'🐠', n:'열대어', score:5,  speed:460,  size:56 },
    { id:'puffer',   e:'🐡', n:'복어',   score:7,  speed:520,  size:60 },
    { id:'squid',    e:'🦑', n:'오징어', score:10, speed:720,  size:64 },
    { id:'octopus',  e:'🐙', n:'문어',   score:20, speed:950,  size:70 },
  ];
  const ALERT_FISH = new Set(['squid', 'octopus']);
  const ALERT_COLORS = {
    squid:   { title:'🦑 오징어 등장!', color:'#cc88ff', sub:'⚡ 빠르다! 타이밍에 집중!' },
    octopus: { title:'🐙 문어 등장!',  color:'#ff88cc', sub:'👁️ 눈보다 빠르다...타이밍 승부!' },
  };
  const ROCK_OBJ = { id:'rock', e:'🪨', n:'돌멩이', speed:460, size:50 };
  const ROCK_PENALTY = 5, MISS_PENALTY = 3, ROCK_COUNT = 3;

  function pickFish() { return FISH_TYPES[Math.floor(Math.random() * FISH_TYPES.length)]; }
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length-1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  }
  function calcHP(baseFish, count) { return Math.round(baseFish.score*(1+0.5*(count-1))*10)/10; }

  const FMG = {
    phase: 'start',
    slotResults:[], slotIdxes:[0,1,2,3,4], slotStopped:[false,false,false,false,false], slotInterval:null,
    fishPool:[], poolCursor:0,
    timeLeft:GAME_TIME, timerInterval:null, totalHP:0, caughtCount:0, appearedCount:0,
    fishLog:{}, rocksAppeared:0, rocksCaught:0, rockHpLost:0, missCount:0, missHpLost:0,
    currentEntry:null, currentIsRock:false, rockPositions:null, rockJustPassed:false,
    fishX:0, fishDir:1, fishActive:false, btnUsed:false,
    bubbles:[], waveT:0, netPulse:0, bgFrame:null, gameFrame:null,
    autoStopInterval:null, autoStartInterval:null,
    fishFrozen:false, freezeResult:null, cdInterval:null,
  };

  const canvas = document.getElementById('cv');
  const ctx = canvas.getContext('2d');

  function initBubbles() {
    FMG.bubbles = [];
    for (let i=0;i<22;i++) FMG.bubbles.push({x:Math.random()*GW,y:Math.random()*GH,r:Math.random()*4+1,spd:Math.random()*.55+.18,wobT:Math.random()*Math.PI*2,alpha:Math.random()*.28+.04});
  }

  function drawBackground(dt) {
    const bg=ctx.createLinearGradient(0,0,0,GH);
    bg.addColorStop(0,'#08203e'); bg.addColorStop(.45,'#0b3566'); bg.addColorStop(1,'#04121e');
    ctx.fillStyle=bg; ctx.fillRect(0,0,GW,GH);
    ctx.save();
    if(dt) FMG.waveT+=dt;
    for(const b of FMG.bubbles){
      b.wobT+=.028; b.x+=Math.sin(b.wobT)*.45; b.y-=b.spd;
      if(b.y<-10){b.y=GH+10;b.x=Math.random()*GW;}
      ctx.globalAlpha=b.alpha;
      ctx.strokeStyle='rgba(140,200,255,.6)'; ctx.lineWidth=.7;
      ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,Math.PI*2); ctx.stroke();
      ctx.fillStyle='rgba(200,235,255,.22)';
      ctx.beginPath(); ctx.arc(b.x-b.r*.3,b.y-b.r*.3,b.r*.4,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }

  function drawNet(highlight, danger) {
    const x=NET_CX-NET_W/2, y=NET_Y-NET_H/2;
    FMG.netPulse+=.07;
    const bgA=(highlight||danger)?.1+Math.abs(Math.sin(FMG.netPulse))*.1:.07;
    ctx.save();
    ctx.fillStyle=danger?`rgba(220,0,0,${bgA})`:highlight?`rgba(255,230,60,${bgA})`:`rgba(0,80,180,${bgA})`;
    ctx.fillRect(x,y,NET_W,NET_H);
    const CELL=18;
    ctx.strokeStyle=danger?'rgba(255,60,60,.35)':highlight?'rgba(255,228,77,.3)':'rgba(74,174,255,.18)';
    ctx.lineWidth=.7;
    for(let gx=x+CELL;gx<x+NET_W;gx+=CELL){ctx.beginPath();ctx.moveTo(gx,y);ctx.lineTo(gx,y+NET_H);ctx.stroke();}
    for(let gy=y+CELL;gy<y+NET_H;gy+=CELL){ctx.beginPath();ctx.moveTo(x,gy);ctx.lineTo(x+NET_W,gy);ctx.stroke();}
    if(danger){ctx.shadowColor='#ff4444';ctx.shadowBlur=20;}
    else if(highlight){ctx.shadowColor='#ffe44d';ctx.shadowBlur=20;}
    ctx.globalAlpha=(highlight||danger)?.95:.45;
    ctx.strokeStyle=danger?'#ff4444':highlight?'#ffe44d':'#4aaeff';
    ctx.lineWidth=(highlight||danger)?2.8:1.5;
    ctx.strokeRect(x,y,NET_W,NET_H);
    if(highlight||danger){ctx.globalAlpha=.22+Math.sin(FMG.netPulse)*.18;ctx.lineWidth=4;ctx.strokeRect(x-3,y-3,NET_W+6,NET_H+6);ctx.shadowBlur=0;}
    ctx.restore();
    ctx.save();
    ctx.font='bold 11px sans-serif'; ctx.textAlign='center';
    ctx.fillStyle=danger?'#ff6666':highlight?'#ffe44d':'rgba(74,174,255,.8)';
    ctx.globalAlpha=.75; ctx.fillText('🕸️ 그물',NET_CX,y-9); ctx.restore();
  }

  function drawFishOnCanvas() {
    if(!FMG.fishActive||!FMG.currentEntry) return;
    const fish=FMG.currentEntry.fish;
    ctx.save(); ctx.translate(FMG.fishX,NET_Y);
    if(FMG.fishDir<0) ctx.scale(-1,1);
    if(FMG.fishFrozen){
      if(FMG.freezeResult==='success'){ctx.shadowColor='#ffe44d';ctx.shadowBlur=30;}
      else{ctx.globalAlpha=0.7;ctx.shadowColor='#ff4444';ctx.shadowBlur=20;}
    }
    ctx.font=`${fish.size}px serif`; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(fish.e,0,0);
    if(FMG.fishFrozen){ctx.shadowBlur=0;ctx.globalAlpha=1;ctx.font='20px serif';ctx.textBaseline='alphabetic';ctx.fillText(FMG.freezeResult==='success'?'✅':'❌',0,-(fish.size/2+6));}
    ctx.restore();
  }

  function isFishInNet() {
    if(!FMG.currentEntry||!FMG.fishActive) return false;
    return FMG.fishX>=NET_CX-NET_W/2&&FMG.fishX<=NET_CX+NET_W/2;
  }

  function showFishAlert(fish, callback) {
    const info=ALERT_COLORS[fish.id]||{title:fish.e+' 등장!',color:'#ffffff',sub:''};
    const el=document.getElementById('fishAlert');
    document.getElementById('faEmoji').textContent=fish.e;
    document.getElementById('faTitle').textContent=info.title;
    document.getElementById('faTitle').style.color=info.color;
    document.getElementById('faSub').textContent=info.sub;
    el.style.display='flex';
    const content=el.querySelector('.fa-content');
    content.style.borderTop=`3px solid ${info.color}`;
    content.style.boxShadow=`0 0 40px ${info.color}55`;
    content.style.animation='none'; void content.offsetWidth;
    content.style.animation='fAlertShow 2.2s cubic-bezier(.34,1.3,.64,1) forwards';
    beep(220,.15,.12,'sawtooth'); setTimeout(()=>beep(330,.15,.1,'sawtooth'),150); setTimeout(()=>beep(440,.2,.12,'sine',600),300);
    setTimeout(()=>{el.style.display='none';},2150);
    // 알림 사라진 직후(2.15초) + 0.5~1초 랜덤 딜레이
    const randomDelay = 2150 + Math.floor(Math.random()*500+500);
    setTimeout(()=>{if(callback)callback();},randomDelay);
  }

  function triggerRedFlash() {
    const el=document.getElementById('redFlashEl');
    el.style.transition='none'; el.style.background='rgba(220,0,0,.55)';
    setTimeout(()=>{el.style.transition='background .4s ease-out';el.style.background='rgba(220,0,0,0)';},60);
    document.getElementById('fishing-gw').classList.add('shake-anim');
    setTimeout(()=>document.getElementById('fishing-gw').classList.remove('shake-anim'),260);
  }

  function showPenaltyMsg(text,color) {
    const el=document.getElementById('penaltyMsg');
    el.textContent=text; el.style.color=color||'#ff4444'; el.style.display='block';
    el.style.animation='none'; void el.offsetWidth;
    el.style.animation='fPenaltyPop 1.1s ease-out forwards';
    setTimeout(()=>{el.style.display='none';},1150);
  }

  function triggerFlash() {
    const el=document.getElementById('flashEl');
    el.style.transition='none'; el.style.background='rgba(255,230,50,.8)';
    setTimeout(()=>{el.style.transition='background .4s ease-out';el.style.background='rgba(255,230,50,0)';},60);
  }

  function showHpPopup(hp, color, baseHp, mult) {
    const el=document.getElementById('hpPopup');
    const dispHp = parseFloat(hp.toFixed(2));
    const col = color || '#44ff88';
    el.style.color = col;
    el.style.textShadow = `0 0 30px ${col},0 0 60px ${col},0 3px 8px rgba(0,0,0,.9),-2px -2px 0 rgba(0,0,0,.8),2px -2px 0 rgba(0,0,0,.8)`;
    // 배율 표시 (1배면 생략)
    const multTxt = (mult && mult > 1) ? `<div style="font-size:18px;opacity:.85;">${baseHp} × ${mult}</div>` : '';
    el.innerHTML=`<div>+${dispHp} HP</div>${multTxt}`;
    el.style.display='block';
    el.style.top=`${NET_Y-NET_H/2-10}px`; el.style.animation='none';
    void el.offsetWidth;
    el.style.animation='fPopIn .5s cubic-bezier(.22,1.8,.36,1) forwards';
    setTimeout(()=>{el.style.animation='fPopOut .5s ease-out forwards';setTimeout(()=>{el.style.display='none';},500);},900);
  }

  let AC=null;
  function getAC(){if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC;}
  function beep(freq,dur,vol=.1,type='sine',fEnd=null,delay=0){
    try{const ac=getAC(),o=ac.createOscillator(),g=ac.createGain();o.connect(g);g.connect(ac.destination);o.type=type;const t=ac.currentTime+delay;o.frequency.setValueAtTime(freq,t);if(fEnd)o.frequency.exponentialRampToValueAtTime(fEnd,t+dur*.8);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.start(t);o.stop(t+dur+.01);}catch(e){}
  }
  function playSound(t){
    if(t==='slot')beep(300,.04,.04,'square');
    else if(t==='stop')beep(660,.18,.1,'sine',440);
    else if(t==='tick')beep(440,.08,.09,'square');
    else if(t==='go')beep(880,.28,.13,'sine',1200);
    else if(t==='success')[523,659,784,1047].forEach((f,i)=>beep(f,.3,.12,'sine',null,i*.1));
    else if(t==='miss')beep(220,.2,.08,'sawtooth',150);
    else if(t==='end')[523,659,784,1047,1319].forEach((f,i)=>beep(f,.3,.1,'sine',null,i*.13));
  }

  let lastTS=0;
  function mainLoop(ts){
    const dt=Math.min((ts-lastTS)/1000,.05); lastTS=ts;
    ctx.clearRect(0,0,GW,GH); drawBackground(dt);
    if(FMG.phase==='catch'){
      if(FMG.fishActive&&FMG.currentEntry&&!FMG.fishFrozen){
        FMG.fishX+=FMG.fishDir*FMG.currentEntry.fish.speed*dt;
        const fs=FMG.currentEntry.fish.size;
        const exited=FMG.fishDir>0?FMG.fishX>GW+fs:FMG.fishX<-fs;
        if(exited){
          if(FMG.currentIsRock && !FMG.btnUsed){
            // 돌멩이가 지나갔지만 아직 클릭 안 함 → 1.2초 후 자동 다음 진행
            FMG.rockJustPassed = true;
            FMG.fishActive = false;
            document.getElementById('catchBtn').disabled = true;
            setTimeout(()=>{
              FMG.rockJustPassed = false;
              if(FMG.phase==='catch'&&FMG.timeLeft>0) spawnNextFish();
            }, 1200);
          } else {
            FMG.fishActive=false;
            document.getElementById('catchBtn').disabled=true;
            if(FMG.phase==='catch'&&FMG.timeLeft>0)setTimeout(spawnNextFish,620);
          }
        }
      }
      const _inNet=isFishInNet();
      drawNet(!FMG.currentIsRock&&_inNet,FMG.currentIsRock&&_inNet);
      drawFishOnCanvas();
    }
    FMG.gameFrame=requestAnimationFrame(mainLoop);
  }

  function startAutoStop(){
    let sec=10;
    const cdEl=document.getElementById('autoStopCd'),secEl=document.getElementById('autoStopSec');
    cdEl.style.display='block'; secEl.textContent=sec;
    FMG.autoStopInterval=setInterval(()=>{sec--;secEl.textContent=sec;if(sec<=0){clearInterval(FMG.autoStopInterval);FMG.autoStopInterval=null;cdEl.style.display='none';if(FMG.phase==='slot')document.getElementById('stopBtn').click();}},1000);
  }
  function clearAutoStop(){if(FMG.autoStopInterval){clearInterval(FMG.autoStopInterval);FMG.autoStopInterval=null;}const el=document.getElementById('autoStopCd');if(el)el.style.display='none';}
  function startAutoFishStart(){
    let sec=10;
    const cdEl=document.getElementById('autoStartCd'),secEl=document.getElementById('autoStartSec');
    cdEl.style.display='block'; secEl.textContent=sec;
    FMG.autoStartInterval=setInterval(()=>{sec--;secEl.textContent=sec;if(sec<=0){clearInterval(FMG.autoStartInterval);FMG.autoStartInterval=null;cdEl.style.display='none';if(FMG.phase==='slot_ready')document.getElementById('startFishBtn').click();}},1000);
  }
  function clearAutoFishStart(){if(FMG.autoStartInterval){clearInterval(FMG.autoStartInterval);FMG.autoStartInterval=null;}const el=document.getElementById('autoStartCd');if(el)el.style.display='none';}

  function startSlot(){
    FMG.phase='slot'; FMG.slotResults=[]; FMG.slotStopped=[false,false,false,false,false]; FMG.slotIdxes=[0,1,2,3,4];
    for(let i=0;i<SLOT_COUNT;i++){document.getElementById(`slot-cell-${i}`).className='slot-cell';document.getElementById(`slot-emoji-${i}`).textContent=FISH_TYPES[i%FISH_TYPES.length].e;document.getElementById(`slot-name-${i}`).textContent=FISH_TYPES[i%FISH_TYPES.length].n;}
    document.getElementById('bonusInfo').style.display='none'; document.getElementById('bonusInfo').innerHTML='';
    document.getElementById('startFishBtn').style.display='none'; document.getElementById('stopBtn').style.display='block';
    startAutoStop();
    const stopBtn=document.getElementById('stopBtn'); stopBtn.disabled=false; stopBtn.className=''; stopBtn.textContent='⏹ STOP!';
    showPhase('slotPhase'); document.getElementById('hud').style.display='none';
    const speeds=[70,75,80,75,70]; let ticks=[0,0,0,0,0]; let lastTick=performance.now();
    FMG.slotInterval=setInterval(()=>{
      const now=performance.now(),elapsed=now-lastTick; lastTick=now;
      for(let i=0;i<SLOT_COUNT;i++){if(FMG.slotStopped[i])continue;ticks[i]+=elapsed;if(ticks[i]>=speeds[i]){ticks[i]=0;FMG.slotIdxes[i]=(FMG.slotIdxes[i]+1)%FISH_TYPES.length;document.getElementById(`slot-emoji-${i}`).textContent=FISH_TYPES[FMG.slotIdxes[i]].e;document.getElementById(`slot-name-${i}`).textContent=FISH_TYPES[FMG.slotIdxes[i]].n;}}
    },16);
  }

  function landSlot(idx,targetFish,callback){
    const targetFishIdx=FISH_TYPES.findIndex(f=>f.id===targetFish.id);
    let curIdx=FMG.slotIdxes[idx];
    const stepsToTarget=((targetFishIdx-curIdx+FISH_TYPES.length)%FISH_TYPES.length)||FISH_TYPES.length;
    const totalSteps=FISH_TYPES.length+stepsToTarget; let steps=0;
    function step(){
      curIdx=(curIdx+1)%FISH_TYPES.length; steps++;
      document.getElementById(`slot-emoji-${idx}`).textContent=FISH_TYPES[curIdx].e;
      document.getElementById(`slot-name-${idx}`).textContent=FISH_TYPES[curIdx].n;
      playSound('slot');
      if(steps<totalSteps){setTimeout(step,steps<totalSteps-3?55:130);}
      else{FMG.slotStopped[idx]=true;FMG.slotIdxes[idx]=curIdx;playSound('stop');document.getElementById(`slot-cell-${idx}`).classList.add('stopped');if(callback)callback();}
    }
    step();
  }

  function showBonusInfo(){
    const counts={};
    FMG.slotResults.forEach(f=>{counts[f.id]=(counts[f.id]||0)+1;});
    const bonusEntries=Object.entries(counts).filter(([,c])=>c>1).map(([id,c])=>{const f=FISH_TYPES.find(x=>x.id===id);return{fish:f,count:c,hp:calcHP(f,c)};});
    FMG.fishPool=FMG.slotResults.map(f=>{const c=counts[f.id]||1;return{fish:f,hp:calcHP(f,c),count:c};});
    FMG.fishPool=shuffle(FMG.fishPool);
    const hasBonusIds=new Set(bonusEntries.map(e=>e.fish.id));
    FMG.fishPool.forEach((e,i)=>{if(hasBonusIds.has(e.fish.id)){document.getElementById(`slot-cell-${FMG.slotResults.indexOf(e.fish)}`).classList.add('bonus');}});
    for(let i=0;i<SLOT_COUNT;i++){if(hasBonusIds.has(FMG.slotResults[i].id))document.getElementById(`slot-cell-${i}`).classList.add('bonus');}
    const bi=document.getElementById('bonusInfo');
    let html='';
    FMG.fishPool.forEach(e=>{const isBonus=e.count>1;html+=`<div class="bonus-row"><span>${e.fish.e} ${e.fish.n}${isBonus?` ×${e.count}`:''}${isBonus?' 🎉':''}</span><span class="bval${isBonus?' bonus-on':''}">${isBonus?`HP×${(1+0.5*(e.count-1)).toFixed(1)}`:''} +${e.hp}HP</span></div>`;});
    if(bonusEntries.length>0)html=`<div class="bonus-row" style="color:#ff99ee;font-weight:900;font-size:11px;">🎉 중복 보너스 발생!</div>`+html;
    bi.innerHTML=html; bi.style.display='block';
    document.getElementById('stopBtn').style.display='none';
    document.getElementById('startFishBtn').style.display='block';
    FMG.phase='slot_ready';
    startAutoFishStart();
  }

  const PHASE_ELS=['slotPhase','countdownPhase','catchPhase'];
  function showPhase(...ids){PHASE_ELS.forEach(id=>{document.getElementById(id).style.display=ids.includes(id)?'flex':'none';});}

  function startCountdown(){
    const cdFishRow=document.getElementById('cdFishRow');
    cdFishRow.innerHTML=FMG.fishPool.map(e=>`<div class="cd-fish-chip${e.count>1?' cd-bonus':''}"><span class="cf-e">${e.fish.e}</span><span class="cf-hp${e.count>1?' cd-bonus-hp':''}">+${e.hp}HP</span></div>`).join('');
    const cdNum=document.getElementById('cdNum'); let n=3;
    cdNum.textContent=n; playSound('tick');
    FMG.cdInterval=setInterval(()=>{n--;if(n>0){cdNum.textContent=n;playSound('tick');}else{clearInterval(FMG.cdInterval);startCatch();}},1000);
  }

  function startCatch(){
    FMG.phase='catch'; FMG.timeLeft=GAME_TIME; FMG.totalHP=0;
    FMG.caughtCount=0; FMG.appearedCount=0; FMG.poolCursor=0;
    FMG.rocksAppeared=0;
    showPhase('catchPhase'); document.getElementById('hud').style.display='block';
    document.getElementById('catchFishRow').style.display='flex';
    document.getElementById('catchFishRow').innerHTML=FMG.fishPool.map(e=>`<div class="cf-chip${e.count>1?' cf-bonus':''}"><div class="cfe">${e.fish.e}</div><div class="cfhp">${e.count>1?'BONUS':'+'+e.hp}</div></div>`).join('');
    playSound('go'); spawnNextFish();
    let lastSec=Math.ceil(FMG.timeLeft);
    FMG.timerInterval=setInterval(()=>{
      FMG.timeLeft-=.1; FMG.timeLeft=Math.max(0,FMG.timeLeft);
      const pct=FMG.timeLeft/GAME_TIME*100;
      document.getElementById('timerFill').style.width=pct+'%';
      document.getElementById('timerFill').style.background=pct<30?'linear-gradient(to right,#ff4444,#ff8888)':pct<60?'linear-gradient(to right,#ffaa00,#ffcc44)':'linear-gradient(to right,#4aaeff,#0066ff)';
      document.getElementById('hudTime').textContent=FMG.timeLeft.toFixed(1);
      const curSec=Math.ceil(FMG.timeLeft);
      if(curSec<lastSec&&curSec<=5&&curSec>0){playSound('tick');lastSec=curSec;}
      if(FMG.timeLeft<=0){clearInterval(FMG.timerInterval);FMG.fishActive=false;document.getElementById('catchBtn').disabled=true;setTimeout(showEndScreen,600);}
    },100);
  }

  function spawnNextFish(){
    if(FMG.phase!=='catch'||FMG.timeLeft<=0) return;
    // 풀 순환 시 셔플
    if(FMG.poolCursor>=FMG.fishPool.length){
      FMG.poolCursor=0; FMG.fishPool=shuffle(FMG.fishPool);
    }
    // 50:50 랜덤으로 돌멩이 또는 물고기 결정
    const isRock = Math.random() < 0.40;
    FMG.currentIsRock=isRock;
    const entry=isRock?{fish:ROCK_OBJ,hp:0,count:1}:FMG.fishPool[FMG.poolCursor];
    if(!isRock) FMG.poolCursor++;
    function doSpawn(){
      FMG.currentEntry=entry; FMG.fishActive=true; FMG.btnUsed=false; FMG.fishFrozen=false; FMG.freezeResult=null;
      FMG.fishDir=Math.random()<.5?1:-1;
      FMG.fishX=FMG.fishDir>0?-entry.fish.size:GW+entry.fish.size;
      FMG.appearedCount++;
      if(!isRock){
        const log=FMG.fishLog[entry.fish.id]||(FMG.fishLog[entry.fish.id]={e:entry.fish.e,n:entry.fish.n,appeared:0,caught:0,hpGained:0});
        log.appeared++;
      } else { FMG.rocksAppeared++; }
      // fishInfoText는 고정 안내문 유지
      document.getElementById('catchBtn').disabled=false;
    }
    if(!isRock&&ALERT_FISH.has(entry.fish.id)){showFishAlert(entry.fish,doSpawn);}else{doSpawn();}
  }

  function handleCatch(){
    // 돌멩이가 지나간 직후 클릭 → 패널티 적용
    if(FMG.rockJustPassed && !FMG.btnUsed){
      FMG.rockJustPassed = false;
      FMG.btnUsed = true;
      FMG.fishActive = false;
      FMG.rocksCaught++; FMG.rockHpLost+=ROCK_PENALTY;
      FMG.totalHP=Math.max(0,FMG.totalHP-ROCK_PENALTY);
      document.getElementById('hudHP').textContent=parseFloat(FMG.totalHP.toFixed(2));
      document.getElementById('catchBtn').disabled=true;
      triggerRedFlash(); showPenaltyMsg(`🪨 돌멩이 건드림! -${ROCK_PENALTY}HP`,'#ff4444'); playSound('miss');
      setTimeout(()=>{if(FMG.phase==='catch'&&FMG.timeLeft>0)spawnNextFish();},600);
      return;
    }
    if(!FMG.fishActive||FMG.btnUsed||FMG.fishFrozen) return;
    FMG.btnUsed=true; FMG.fishFrozen=true;
    const inNet=isFishInNet();
    if(FMG.currentIsRock){
      if(inNet){
        FMG.freezeResult='rock';FMG.rocksCaught++;FMG.rockHpLost+=ROCK_PENALTY;FMG.totalHP=Math.max(0,FMG.totalHP-ROCK_PENALTY);
        document.getElementById('hudHP').textContent=parseFloat(FMG.totalHP.toFixed(2));
        triggerRedFlash();showPenaltyMsg(`💥 돌멩이! -${ROCK_PENALTY}HP`,'#ff4444');playSound('miss');
      } else {
        // 그물 밖에서 클릭해도 돌멩이 패널티 적용
        FMG.freezeResult='rock';FMG.rocksCaught++;FMG.rockHpLost+=ROCK_PENALTY;FMG.totalHP=Math.max(0,FMG.totalHP-ROCK_PENALTY);
        document.getElementById('hudHP').textContent=parseFloat(FMG.totalHP.toFixed(2));
        triggerRedFlash();showPenaltyMsg(`🪨 돌멩이 건드림! -${ROCK_PENALTY}HP`,'#ff4444');playSound('miss');
      }
    } else {
      if(inNet){
        FMG.freezeResult='success'; FMG.caughtCount++;
        // 그물 중앙에 가까울수록 보너스 (중앙=2배, 가장자리=1배)
        const dist = Math.abs(FMG.fishX - NET_CX);
        const halfW = NET_W / 2;
        const centerRatio = Math.max(0, 1 - dist / halfW);
        const centerBonus = 1 + centerRatio;
        const hp = Math.round(FMG.currentEntry.hp * centerBonus);
        const baseHp = FMG.currentEntry.hp;
        const grade = centerRatio >= 0.7 ? {text:'PERFECT', color:'#ffe44d'}
                    : centerRatio >= 0.4 ? {text:'GOOD',    color:'#44ffcc'}
                    : centerRatio >= 0.15? {text:'OK',      color:'#44ff88'}
                    :                      {text:'BAD',     color:'#aaaaaa'};
        const popColor = grade.color;
        const multiplier = Math.round(centerBonus * 10) / 10; // 소수 1자리
        const multInt = Math.floor(multiplier); // 정수부분만
        // 등급 텍스트 표시
        const gradeEl = document.createElement('div');
        gradeEl.style.cssText = `position:absolute;left:50%;transform:translateX(-50%);
          top:${NET_Y - NET_H/2 - 55}px;z-index:36;pointer-events:none;
          font-size:22px;font-weight:900;color:${grade.color};
          text-shadow:0 0 16px ${grade.color};
          animation:fPenaltyPop 1s ease-out forwards;`;
        gradeEl.textContent = grade.text;
        document.getElementById('fishing-gw').appendChild(gradeEl);
        setTimeout(() => gradeEl.remove(), 1000);
        FMG.totalHP+=hp;
        FMG.fishLog[FMG.currentEntry.fish.id].caught++; FMG.fishLog[FMG.currentEntry.fish.id].hpGained+=hp;
        document.getElementById('hudHP').textContent=parseFloat(FMG.totalHP.toFixed(2));
        triggerFlash(); showHpPopup(hp, popColor, baseHp, multInt); playSound('success');
      } else {
        FMG.freezeResult='miss'; FMG.missCount++; FMG.missHpLost+=MISS_PENALTY;
        FMG.totalHP=Math.max(0,FMG.totalHP-MISS_PENALTY);
        document.getElementById('hudHP').textContent=parseFloat(FMG.totalHP.toFixed(2));
        triggerRedFlash(); showPenaltyMsg(`빗나감! -${MISS_PENALTY}HP`,'#ff9944'); playSound('miss');
      }
    }
    document.getElementById('catchBtn').disabled=true;
    setTimeout(()=>{FMG.fishActive=false;if(FMG.phase==='catch'&&FMG.timeLeft>0)setTimeout(spawnNextFish,500);},600);
  }

  function showEndScreen(){
    FMG.phase='end';
    cancelAnimationFrame(FMG.gameFrame); FMG.gameFrame=null;
    document.getElementById('hud').style.display='none';
    document.getElementById('catchFishRow').style.display='none';
    showPhase();
    playSound('end');
    const totalGained=Object.values(FMG.fishLog).reduce((s,l)=>s+l.hpGained,0);
    const totalLoss=FMG.rockHpLost+FMG.missHpLost;
    const finalHP=Math.max(0,FMG.totalHP);
    let fishRows='';
    Object.values(FMG.fishLog).forEach(l=>{
      if(l.appeared===0) return;
      fishRows+=`<div style="display:flex;align-items:center;gap:0;padding:6px 10px;margin-bottom:4px;border-radius:9px;background:rgba(0,25,60,.6);border:1px solid rgba(80,160,255,.15);">
        <span style="font-size:18px;width:28px;text-align:center;">${l.e}</span>
        <span style="flex:1;font-size:12px;color:rgba(255,255,255,.85);margin-left:4px;">${l.n}</span>
        <span style="font-size:11px;color:rgba(255,255,255,.45);margin-right:8px;">${l.caught}/${l.appeared}</span>
        <span style="font-size:12px;font-weight:700;color:#66ff88;min-width:54px;text-align:right;">+${l.hpGained}HP</span>
      </div>`;
    });
    let rockRow='',missRow='';
    if(FMG.rocksAppeared>0){rockRow=`<div style="display:flex;align-items:center;gap:0;padding:6px 10px;margin-bottom:4px;border-radius:9px;background:rgba(50,10,0,.5);border:1px solid rgba(255,100,60,.2);">
      <span style="font-size:18px;width:28px;text-align:center;">🪨</span>
      <span style="flex:1;font-size:12px;color:rgba(255,200,150,.9);margin-left:4px;">돌멩이</span>
      <span style="font-size:11px;color:rgba(255,255,255,.45);margin-right:8px;">${FMG.rocksAppeared}개</span>
      <span style="font-size:11px;font-weight:700;color:${FMG.rocksCaught>0?'#ff6666':'#66ff88'};min-width:54px;text-align:right;">${FMG.rocksCaught>0?'💥 '+FMG.rocksCaught+'개 포획':'✅ 전부 회피'}</span>
      <span style="font-size:11px;font-weight:700;color:#ff6666;min-width:42px;text-align:right;">${FMG.rocksCaught>0?'-'+FMG.rockHpLost+'HP':''}</span>
    </div>`;}
    if(FMG.missCount>0){missRow=`<div style="display:flex;align-items:center;gap:0;padding:6px 10px;margin-bottom:4px;border-radius:9px;background:rgba(50,20,0,.5);border:1px solid rgba(255,140,60,.2);">
      <span style="font-size:18px;width:28px;text-align:center;">❌</span>
      <span style="flex:1;font-size:12px;color:rgba(255,200,150,.9);margin-left:4px;">빗나감</span>
      <span style="font-size:11px;color:rgba(255,255,255,.45);margin-right:8px;">${FMG.missCount}회</span>
      <span style="font-size:11px;font-weight:700;color:#ff9944;min-width:54px;text-align:right;">${FMG.missCount}회 실패</span>
      <span style="font-size:11px;font-weight:700;color:#ff9944;min-width:42px;text-align:right;">-${FMG.missHpLost}HP</span>
    </div>`;}
    const prevBest = APP.bestFishScore || 0;
    const isNewBest = finalHP > 0 && finalHP >= prevBest;
    const displayBest = isNewBest ? finalHP : prevBest;

    document.getElementById('endCard').innerHTML=`
      <div style="font-size:13px;font-weight:700;color:rgba(255,255,255,.6);margin-bottom:10px;">🎣 낚시 종료 · 물고기 ${FMG.caughtCount}마리 포획</div>
      <div style="background:rgba(0,55,115,.65);border:2px solid rgba(100,200,255,.3);border-radius:13px;padding:12px 14px;margin-bottom:12px;">
        <div style="font-size:10px;color:rgba(255,255,255,.5);margin-bottom:3px;">🎁 최종 체력 회복</div>
        <div style="font-size:32px;font-weight:900;color:#4aaeff;">❤️ +${finalHP} HP</div>
        <div style="font-size:10px;color:rgba(255,255,255,.38);margin-top:3px;">획득 +${totalGained}HP ${totalLoss>0?'/ 패널티 -'+totalLoss+'HP':''}</div>
      </div>
      <div style="background:rgba(0,30,70,.7);border:1.5px solid ${isNewBest?'#FFD700':'rgba(100,200,255,.2)'};border-radius:13px;padding:14px 14px 10px;">
        ${isNewBest
          ? `<div style="font-size:11px;font-weight:900;color:#FFD700;letter-spacing:2px;margin-bottom:6px;">🏆 최고기록 갱신!</div>`
          : `<div style="font-size:10px;color:rgba(255,255,255,.4);margin-bottom:6px;">📊 현재 최고기록</div>`}
        <div style="font-size:36px;font-weight:900;color:${isNewBest?'#FFD700':'#4aaeff'};">❤️ +${displayBest} HP</div>
        ${isNewBest && prevBest > 0
          ? `<div style="font-size:10px;color:rgba(255,255,255,.4);margin-top:4px;">이전 기록: +${prevBest} HP</div>`
          : ''}
      </div>`;
    document.getElementById('endScreen').style.display='flex';

    // 10초 자동복귀 카운트다운
    const arBar=document.getElementById('autoReturnBar');
    const arSec=document.getElementById('autoReturnSec');
    arBar.style.display='block'; let arN=10;
    const arInt=setInterval(()=>{arN--;arSec.textContent=arN;if(arN<=0){clearInterval(arInt);_fishingDone(finalHP);}},1000);
    FMG._arInt=arInt;
    // 광고 2배 버튼 추가 (finalHP 0이면 비활성화)
    const adBtn = document.createElement('button');
    const adActive = finalHP > 0;
    adBtn.style.cssText = `width:300px;padding:11px;border-radius:12px;font-size:13px;font-weight:700;
      background:${adActive ? 'linear-gradient(135deg,#16a34a,#15803d)' : '#9ca3af'};border:none;color:white;cursor:${adActive ? 'pointer' : 'not-allowed'};
      box-shadow:${adActive ? '0 4px 15px rgba(255,100,0,.4)' : 'none'};margin-top:-4px;opacity:${adActive ? '1' : '0.5'};`;
    adBtn.innerHTML = adActive ? '📺 광고 시청 - HP 회복량 2배' : '📺 광고 시청 (회복량 없음)';
    adBtn.disabled = !adActive;
    adBtn.onclick = () => {
      if (!adActive) return;
      adBtn.disabled = true;
      adBtn.style.opacity = '0.5';
      adBtn.textContent = '✅ 2배 보상 적용됨';
      if(typeof showAdRewardPopup==='function') showAdRewardPopup(`❤️ +${finalHP*2} HP 회복!`, '광고 시청으로 2배 지급');
      clearInterval(arInt);
      _fishingDone(finalHP * 2, true);
    };
    document.getElementById('endScreen').insertBefore(adBtn, document.getElementById('exitBtn'));

    // exitBtn 클릭 시 자동복귀 취소 + 즉시 복귀
    document.getElementById('exitBtn').onclick=()=>{clearInterval(arInt);_fishingDone(finalHP);};
  }

  function startGame(){
    cancelAnimationFrame(FMG.bgFrame); FMG.bgFrame=null;
    clearInterval(FMG.slotInterval); clearInterval(FMG.cdInterval); clearInterval(FMG.timerInterval);
    FMG.phase='playing'; FMG.slotResults=[]; FMG.fishPool=[]; FMG.poolCursor=0;
    FMG.timeLeft=GAME_TIME; FMG.totalHP=0; FMG.caughtCount=0; FMG.appearedCount=0;
    FMG.fishLog={}; FMG.rocksAppeared=0; FMG.rocksCaught=0; FMG.rockHpLost=0; FMG.missCount=0; FMG.missHpLost=0; FMG.rockJustPassed=false;
    FMG.fishActive=false; FMG.fishFrozen=false; FMG.freezeResult=null; FMG.btnUsed=false; FMG.currentIsRock=false;
    clearAutoStop(); clearAutoFishStart(); FMG.rockPositions=null; FMG.waveT=0; FMG.netPulse=0; FMG.currentEntry=null;
    document.getElementById('startScreen').style.display='none';
    document.getElementById('endScreen').style.display='none';
    document.getElementById('catchFishRow').style.display='none';
    document.getElementById('fishAlert').style.display='none';
    document.getElementById('freezeOverlay').style.display='none';
    document.getElementById('flashEl').style.background='rgba(255,230,50,0)';
    document.getElementById('hpPopup').style.display='none';
    initBubbles(); lastTS=performance.now(); FMG.gameFrame=requestAnimationFrame(mainLoop); startSlot();
  }

  // 이벤트 등록
  // 낚시 시작 버튼 10초 자동진행
  let _fishStartCd = 10;
  const _fishStartInt = setInterval(() => {
    _fishStartCd--;
    const cdEl = document.getElementById('fishStartCd');
    if (cdEl) cdEl.textContent = _fishStartCd;
    if (_fishStartCd <= 0) {
      clearInterval(_fishStartInt);
      try{getAC();}catch(e){}
      startGame();
    }
  }, 1000);
  document.getElementById('startBtn').addEventListener('click',()=>{
    clearInterval(_fishStartInt);
    try{getAC();}catch(e){}
    startGame();
  });
  document.getElementById('startFishBtn').addEventListener('click',()=>{if(FMG.phase!=='slot_ready')return;clearAutoFishStart();document.getElementById('startFishBtn').style.display='none';showPhase('countdownPhase');startCountdown();});
  document.getElementById('stopBtn').addEventListener('click',()=>{
    if(FMG.phase!=='slot')return;try{getAC();}catch(e){}
    FMG.phase='slot_landing'; clearAutoStop(); clearInterval(FMG.slotInterval);
    FMG.slotResults=Array.from({length:SLOT_COUNT},()=>pickFish());
    const stopBtn=document.getElementById('stopBtn'); stopBtn.disabled=true; stopBtn.textContent='...';
    let landedCount=0;
    function onSlotLanded(){landedCount++;if(landedCount===SLOT_COUNT)setTimeout(showBonusInfo,400);}
    for(let i=0;i<SLOT_COUNT;i++)setTimeout(()=>landSlot(i,FMG.slotResults[i],onSlotLanded),i*350);
  });
  document.getElementById('catchBtn').addEventListener('click',handleCatch);
  canvas.addEventListener('click',(e)=>{if(FMG.phase!=='catch')return;handleCatch();});

  // 배경 idle 루프 (시작화면)
  initBubbles();
  function idleLoop(){if(FMG.phase!=='start')return;ctx.clearRect(0,0,GW,GH);drawBackground(.016);FMG.bgFrame=requestAnimationFrame(idleLoop);}
  idleLoop();
}