function startRaceMini() {
  const MONKEYS_DEF = [
    { id: 1,  emoji: '🐵', color: '#ffcc44', name: '번개',   bgImage: null, iconImage: null },
    { id: 2,  emoji: '🦧', color: '#ff8844', name: '태풍',   bgImage: null, iconImage: null },
    { id: 3,  emoji: '🦍', color: '#44ccff', name: '거인',   bgImage: null, iconImage: null },
    { id: 4,  emoji: '🐒', color: '#ff66aa', name: '장군',   bgImage: null, iconImage: null },
    { id: 5,  emoji: '🙊', color: '#88ff44', name: '조용이', bgImage: null, iconImage: null },
    { id: 6,  emoji: '🙈', color: '#aa88ff', name: '질주',   bgImage: null, iconImage: null },
    { id: 7,  emoji: '🙉', color: '#ff4488', name: '미르',   bgImage: null, iconImage: null },
    { id: 8,  emoji: '🐒', color: '#ffaa00', name: '레오',   bgImage: null, iconImage: null },
    { id: 9,  emoji: '🦍', color: '#66ddff', name: '다온',   bgImage: null, iconImage: null },
    { id: 10, emoji: '🐵', color: '#44ffaa', name: '하루',   bgImage: null, iconImage: null },
  ];

  // 💡 추후 이미지로 교체 시: 각 동물의 bgImage / iconImage에 경로를 넣으면 자동 적용됨
  // 예) MONKEYS_DEF[0].bgImage  = 'assets/cards/bg1.png';  // 카드 배경 전체
  //     MONKEYS_DEF[0].iconImage = 'assets/cards/icon1.png'; // 카드 중앙 아이콘
  // 둘 다 null이면 기존 기본 배경 + 이모지로 렌더됨

  const MAX_PLAYS = 3;
  let RACE = {
    phase: 'betting',
    bets: [],
    monkeys: [],
    finishOrder: [],
    announcer: '',
    lastLeader: null,
    announcerPulseKey: 0,
    playsUsed: 0,          // 이번 입장에서 사용한 횟수
    startCoco: G.cocoGold, // 입장 시점의 코코넛 (순수익 계산용)
  };

  // ── 오버레이 생성 ──
  const overlay = document.createElement('div');
  overlay.id = 'race-overlay';
  overlay.style.cssText = `
    position:fixed;inset:0;z-index:4000;display:flex;
    justify-content:center;align-items:center;
    background:rgba(0,0,0,.9);overflow:hidden;
    font-family:'Segoe UI','Malgun Gothic',sans-serif;
  `;
  overlay.innerHTML = `
<style>
#race-gw{width:360px;height:640px;position:relative;overflow:hidden;border-radius:16px;
  background:linear-gradient(160deg,#1a0e05,#0a0504);box-shadow:0 0 80px rgba(200,140,50,.3);}
#race-main{position:absolute;inset:0;z-index:10;display:flex;flex-direction:column;padding:12px;gap:6px;overflow-y:auto;}

@keyframes racerBob{0%,100%{transform:translate(-50%,var(--y)) scale(1);}50%{transform:translate(-50%,var(--y)) scale(1.12);}}
@keyframes finishFlash{0%,100%{background-position:0 0;}50%{background-position:8px 0;}}
@keyframes announcerPulse{0%{transform:scale(.92);opacity:.7;}100%{transform:scale(1);opacity:1;}}
@keyframes countPop{0%{transform:scale(.3);opacity:0;}40%{transform:scale(1.1);opacity:1;}100%{transform:scale(1);opacity:1;}}
@keyframes winnerGlow{0%,100%{filter:drop-shadow(0 0 8px currentColor);}50%{filter:drop-shadow(0 0 20px currentColor);}}
@keyframes slowMoAnnouncerPulse{
  0%,100%{transform:scale(1);text-shadow:0 0 10px #ff4444,0 0 20px #ff4444;}
  50%{transform:scale(1.08);text-shadow:0 0 20px #ff8844,0 0 40px #ff4444;}
}

/* 슬로우모션 연출 */
#race-track.slow-mo{
  transform:scale(1.15);
  transform-origin:center bottom;
  transition:transform .6s ease-out;
  filter:saturate(1.3) contrast(1.1);
}
#race-track{transition:transform .6s ease-out;}
#race-announcer.slow-mo-announcer{
  background:rgba(255,68,68,.18) !important;
  border-color:rgba(255,68,68,.6) !important;
  color:#ff6666 !important;
  font-size:14px !important;
  animation:slowMoAnnouncerPulse .6s infinite ease-in-out;
}

.bet-btn{padding:10px 4px;background:linear-gradient(135deg,#2a1a05,#1a1005);
  border:2px solid rgba(255,204,68,.25);color:#fff;border-radius:10px;
  cursor:pointer;font-size:12px;font-weight:700;transition:all .15s;}
.bet-btn:hover:not(:disabled){border-color:#ffcc44;transform:scale(1.04);}
.bet-btn.selected{border-color:#ffcc44;background:linear-gradient(135deg,#3a2a05,#2a2005);
  box-shadow:0 0 14px rgba(255,204,68,.5);}
.bet-btn:disabled{opacity:.3;cursor:not-allowed;}

.monkey-bet-btn{position:relative;aspect-ratio:2/3;padding:4px 2px;
  background:linear-gradient(135deg,#fefefe,#e8e4dc);
  border:2px solid rgba(80,60,30,.4);border-radius:8px;cursor:pointer;
  display:flex;align-items:center;justify-content:center;
  transition:all .15s;box-shadow:0 2px 4px rgba(0,0,0,.5);overflow:hidden;}
.monkey-bet-btn:hover{transform:translateY(-3px);box-shadow:0 5px 10px rgba(0,0,0,.6);}
.monkey-bet-btn.selected{
  background:linear-gradient(135deg,#fff9e0,#ffe9a8);
  border:2px solid #ffcc44;
  box-shadow:0 0 18px rgba(255,204,68,.7),0 2px 4px rgba(0,0,0,.5);
  transform:translateY(-2px);}
.card-corner-tl{position:absolute;top:2px;left:3px;font-size:11px;font-weight:900;line-height:1;text-align:center;}
.card-corner-br{position:absolute;bottom:2px;right:3px;font-size:11px;font-weight:900;line-height:1;text-align:center;transform:rotate(180deg);}
.card-center{font-size:32px;line-height:1;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3));}
.card-bet-badge{position:absolute;bottom:-4px;left:50%;transform:translateX(-50%);
  background:linear-gradient(135deg,#ffcc44,#d4900a);color:#1a0a00;
  font-size:8px;font-weight:900;padding:1px 6px;border-radius:8px;
  border:1px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.5);white-space:nowrap;}

.lane{position:relative;flex:1;min-width:26px;border-right:1px dashed rgba(255,255,255,.06);}
.lane.bet-lane{background:rgba(255,204,68,.07);
  border-right:1px dashed rgba(255,204,68,.55);
  border-left:1px dashed rgba(255,204,68,.55);
  margin-left:-1px; /* 왼쪽 경계 추가에 따른 폭 보정 */
}
.lane.after-bet{border-left:1px dashed rgba(255,204,68,.55);margin-left:-1px;}
.lane:last-child{border-right:none;}
.lane.bet-lane:last-child{border-right:1px dashed rgba(255,204,68,.55);}
.lane-num{position:absolute;top:2px;left:50%;transform:translateX(-50%);
  font-size:9px;font-weight:900;color:rgba(255,255,255,.4);text-align:center;line-height:1.1;z-index:2;white-space:nowrap;}
.lane.bet-lane .lane-num{color:#ffcc44;}
.runner{position:absolute;left:50%;top:0;--y:22px;
  transform:translate(-50%,var(--y));
  font-size:16px;line-height:1;z-index:3;
  animation:racerBob .4s infinite;
  filter:drop-shadow(0 2px 3px rgba(0,0,0,.6));}
.runner.finished{animation:winnerGlow 1s infinite;color:currentColor;}

.finish-line{position:absolute;bottom:2px;left:0;right:0;height:8px;
  background:repeating-linear-gradient(to right,#fff 0 4px,#000 4px 8px);
  animation:finishFlash .4s infinite;z-index:4;}

.count-num{font-size:110px;font-weight:900;color:#ffcc44;
  text-shadow:0 0 20px #ff8844,0 0 50px #ff4444;
  animation:countPop .5s ease-out;}

.announcer{padding:10px 12px;background:rgba(255,204,68,.1);
  border:1px solid rgba(255,204,68,.25);border-radius:8px;font-size:12px;
  text-align:center;color:#ffe44d;font-weight:700;min-height:40px;
  display:flex;align-items:center;justify-content:center;
  transition:all .3s;}
.announcer.pulse{animation:announcerPulse .4s ease-out;}
</style>
<div id="race-gw">
  <div id="race-main"></div>
</div>`;
  document.body.appendChild(overlay);

  showBettingUI();

  // ==================================================================
  // BETTING UI
  // ==================================================================
  function showBettingUI() {
    RACE.phase = 'betting';
    RACE.bets = [];

    const curZone = APP.unlockedZone || 1;
    const floorCoco = Math.floor(G.cocoGold || 0);
    const isSpectator = floorCoco === 0; // 0코코넛 구경 모드

    // 지역별 베팅 금액 옵션
    const betOptions = curZone <= 3 ? [5, 10, 25, 100]
                     : curZone <= 6 ? [10, 50, 100, 300]
                     : [25, 100, 250, 500];

    const main = document.getElementById('race-main');
    main.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:14px;font-weight:900;">🏁 코코넛배 원숭이 레이스</div>
          <div style="font-size:10px;color:rgba(255,255,255,.5);margin-top:1px;">라운드 ${RACE.playsUsed + 1}/${MAX_PLAYS} · 남은 기회 ${MAX_PLAYS - RACE.playsUsed}회</div>
        </div>
        <div style="font-size:13px;color:#ffcc44;font-weight:900;">🥥 ${(G.cocoGold||0).toFixed(2)}</div>
      </div>

      ${isSpectator ? `<div style="text-align:center;padding:8px;background:rgba(255,200,50,.1);border:1px solid rgba(255,200,50,.3);border-radius:8px;font-size:11px;color:#ffcc44;font-weight:700;">👀 코코넛 0개 — 구경 모드로 진행됩니다</div>` : ''}

      <!-- 배당표 -->
      <div style="display:flex;justify-content:space-around;padding:6px 4px;
        background:rgba(255,204,68,.08);border:1px solid rgba(255,204,68,.2);
        border-radius:8px;font-size:10px;font-weight:700;color:#ffe44d;">
        <span>🥇 5배</span><span>🥈 3배</span><span>🥉 2배</span><span>4위 1배</span><span>5위 0.5배</span>
      </div>

      ${!isSpectator ? `
      <div style="margin-top:4px;font-size:11px;color:rgba(255,255,255,.7);text-align:center;font-weight:700;">1. 베팅 코코넛 개수 선택</div>
      <div style="font-size:9.5px;color:rgba(255,204,68,.75);text-align:center;margin-top:-2px;">💡 원숭이마다 베팅 개수 각각 다르게 선택 가능</div>
      <div style="font-size:9.5px;color:rgba(255,160,120,.8);text-align:center;margin-top:-4px;">💰 한 마리에 2번 몰빵 베팅 가능</div>
      <div id="race-amounts" style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px;"></div>
      <div style="margin-top:4px;font-size:11px;color:rgba(255,255,255,.7);text-align:center;font-weight:700;">2. 베팅할 원숭이 선택 (최대 2마리)</div>
      ` : `<div style="margin-top:4px;font-size:11px;color:rgba(255,255,255,.7);text-align:center;font-weight:700;">응원할 원숭이 선택</div>`}
      <div id="race-monkeys" style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;"></div>

      <div id="race-bet-summary" style="margin-top:8px;padding:10px;background:rgba(255,204,68,.08);
        border:1px solid rgba(255,204,68,.2);border-radius:8px;
        font-size:12px;text-align:center;color:rgba(255,255,255,.6);min-height:48px;
        display:flex;flex-direction:column;justify-content:center;">
        원숭이와 금액을 선택하세요
      </div>

      <button id="race-start-btn" disabled style="margin-top:4px;padding:13px;
        background:linear-gradient(135deg,#f5c842,#d4900a);color:#1a0a00;
        border:none;border-radius:10px;font-size:14px;font-weight:900;
        cursor:pointer;opacity:.4;transition:all .15s;">
        🏁 레이스 시작
      </button>
    `;

    // 금액 상태 (각 베팅에 공통으로 적용되는 "다음에 추가할 금액")
    let pickAmount = 0;

    // 원숭이 버튼들
    const mRow = document.getElementById('race-monkeys');
    MONKEYS_DEF.forEach(m => {
      const btn = document.createElement('button');
      btn.className = 'monkey-bet-btn';
      btn.dataset.id = m.id;
      // 배경 이미지 (bgImage 있으면 사용)
      if (m.bgImage) {
        btn.style.backgroundImage = `url('${m.bgImage}')`;
        btn.style.backgroundSize = 'cover';
        btn.style.backgroundPosition = 'center';
      }
      // 중앙 아이콘 (iconImage 있으면 <img>, 없으면 이모지)
      const centerContent = m.iconImage
        ? `<img src="${m.iconImage}" alt="${m.name}" style="width:36px;height:36px;object-fit:contain;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3));">`
        : `<div class="card-center">${m.emoji}</div>`;
      btn.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;gap:2px;">
          ${centerContent}
          <div style="font-size:8px;font-weight:900;color:#1a0a00;line-height:1;">${m.name}</div>
        </div>
      `;
      btn.addEventListener('click', () => {
        if (isSpectator) {
          // 구경 모드: 베팅 없이 응원 원숭이만 선택
          RACE.bets = [{ monkeyId: m.id, amount: 0 }];
          updateMonkeyButtons();
          updateBetSummary();
          return;
        }
        if (!pickAmount) { flashSummary('먼저 금액을 선택하세요'); return; }
        const sameCount = RACE.bets.filter(b => b.monkeyId === m.id).length;
        if (sameCount >= 2) { flashSummary(`${m.id}번은 이미 2번 베팅됨`); return; }
        if (RACE.bets.length >= 2) { flashSummary('베팅 슬롯 2개 모두 사용 중'); return; }
        const totalUsed = RACE.bets.reduce((a,b)=>a+b.amount, 0);
        if (totalUsed + pickAmount > floorCoco) { flashSummary('코코넛이 부족합니다'); return; }
        RACE.bets.push({ monkeyId: m.id, amount: pickAmount });
        updateMonkeyButtons();
        updateBetSummary();
      });
      mRow.appendChild(btn);
    });

    // 금액 버튼들 (11지역은 자유 입력창)
    const aRow = document.getElementById('race-amounts');
    if (aRow && !isSpectator) {
      if (curZone >= 11) {
        // 11지역: 자유 입력창
        const inputWrap = document.createElement('div');
        inputWrap.style.cssText = 'grid-column:1/-1;display:flex;align-items:center;gap:8px;padding:6px 0;';
        inputWrap.innerHTML = `
          <input id="race-free-input" type="number" min="100" max="${floorCoco}"
            placeholder="최소 100개 이상 입력"
            style="flex:1;padding:8px;border-radius:8px;border:1px solid rgba(255,204,68,.4);
              background:rgba(255,255,255,.08);color:white;font-size:13px;font-weight:700;
              font-family:var(--font);text-align:center;">
          <button id="race-free-confirm"
            style="padding:8px 14px;border-radius:8px;border:1px solid #ffcc44;
              background:#ffcc44;color:#1a0900;font-size:12px;font-weight:900;cursor:pointer;">
            확인
          </button>`;
        aRow.appendChild(inputWrap);
        document.getElementById('race-free-confirm').addEventListener('click', () => {
          const val = parseInt(document.getElementById('race-free-input').value || '0');
          if (isNaN(val) || val < 100) { flashSummary('최소 100개 이상 입력하세요'); return; }
          if (val > floorCoco) { flashSummary('코코넛이 부족합니다'); return; }
          pickAmount = val;
          updateBetSummary();
          flashSummary(`🥥 ${val}개 베팅 선택됨`);
        });
      } else {
        betOptions.forEach(amt => {
          const btn = document.createElement('button');
          btn.className = 'bet-btn';
          btn.dataset.amt = amt;
          btn.textContent = `🥥 ${amt}`;
          if (amt > floorCoco) btn.disabled = true;
          btn.addEventListener('click', () => {
            if (btn.disabled) return;
            pickAmount = amt;
            document.querySelectorAll('.bet-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            updateBetSummary();
          });
          aRow.appendChild(btn);
        });
      }
    }
    // 구경 모드: 바로 원숭이 선택만 가능 (베팅 없이)
    if (isSpectator) pickAmount = 0;

    function updateMonkeyButtons() {
      document.querySelectorAll('.monkey-bet-btn').forEach(b => {
        const id = +b.dataset.id;
        const betsOnThis = RACE.bets.filter(x => x.monkeyId === id);
        if (betsOnThis.length > 0) {
          b.classList.add('selected');
          let badge = b.querySelector('.card-bet-badge');
          if (!badge) {
            badge = document.createElement('div');
            badge.className = 'card-bet-badge';
            b.appendChild(badge);
          }
          const total = betsOnThis.reduce((a,c)=>a+c.amount, 0);
          if (betsOnThis.length === 1) {
            badge.innerHTML = `🥥${total}`;
          } else {
            // 두 번 베팅된 경우 "2x · 총 N" 표기
            badge.innerHTML = `${betsOnThis.length}x 🥥${total}`;
          }
        } else {
          b.classList.remove('selected');
          const badge = b.querySelector('.card-bet-badge');
          if (badge) badge.remove();
        }
      });
    }

    let _flashTimer = null;
    function flashSummary(msg) {
      const sum = document.getElementById('race-bet-summary');
      if (!sum) return;
      const prev = sum.innerHTML;
      sum.innerHTML = `<div style="color:#ff8844;">⚠️ ${msg}</div>`;
      clearTimeout(_flashTimer);
      _flashTimer = setTimeout(updateBetSummary, 1500);
    }

    function updateBetSummary() {
      const sum = document.getElementById('race-bet-summary');
      const btn = document.getElementById('race-start-btn');
      if (!sum || !btn) return;
      if (RACE.bets.length > 0) {
        const lines = RACE.bets.map((b, i) => {
          const mk = MONKEYS_DEF.find(x => x.id === b.monkeyId);
          return `<div style="font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:2px 0;">
            <span><span style="color:${mk.color};font-weight:900;">${mk.emoji} ${mk.id}번 ${mk.name}</span> · <span style="color:#ffcc44;font-weight:900;">🥥 ${b.amount}</span></span>
            <button data-bet-idx="${i}" class="race-remove-bet" style="background:rgba(255,80,80,.15);border:1px solid rgba(255,80,80,.4);color:#ff8888;font-size:9px;padding:2px 6px;border-radius:4px;cursor:pointer;font-weight:700;">✕</button>
          </div>`;
        }).join('');
        const total = RACE.bets.reduce((a,b)=>a+b.amount, 0);
        sum.innerHTML = `
          ${lines}
          <div style="font-size:10px;margin-top:3px;color:rgba(255,255,255,.5);">총 베팅: 🥥 ${total} · 슬롯 ${RACE.bets.length}/2</div>
        `;
        // 개별 제거 버튼
        sum.querySelectorAll('.race-remove-bet').forEach(bt => {
          bt.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = +bt.dataset.betIdx;
            RACE.bets.splice(idx, 1);
            updateMonkeyButtons();
            updateBetSummary();
          });
        });
        btn.disabled = false;
        btn.style.opacity = '1';
      } else {
        sum.textContent = '원숭이와 금액을 선택하세요';
        btn.disabled = true;
        btn.style.opacity = '.4';
      }
    }

    document.getElementById('race-start-btn').addEventListener('click', () => {
      if (RACE.bets.length === 0) return;
      const total = RACE.bets.reduce((a,b)=>a+b.amount, 0);
      G.cocoGold -= total;
      RACE.playsUsed++;
      showCountdown(startRace);
    });
  }

  // ==================================================================
  // COUNTDOWN
  // ==================================================================
  function showCountdown(onDone) {
    RACE.phase = 'countdown';
    const main = document.getElementById('race-main');
    main.innerHTML = `
      <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;">
        <div id="race-count-num" class="count-num">3</div>
      </div>
    `;

    const step = (text, delay) => setTimeout(() => {
      const el = document.getElementById('race-count-num');
      if (!el) return;
      el.textContent = text;
      el.style.animation = 'none';
      el.offsetWidth; // force reflow
      el.style.animation = 'countPop .5s ease-out';
    }, delay);

    step(3, 0);
    step(2, 800);
    step(1, 1600);
    step('GO!', 2400);
    setTimeout(() => onDone(), 3200);
  }

  // ==================================================================
  // RACE LOOP
  // ==================================================================
  function startRace() {
    RACE.phase = 'racing';
    RACE.monkeys = MONKEYS_DEF.map(m => ({
      ...m,
      pos: 0,
      speed: 0,
      finished: false,
      finishTime: 0,
      burst: false, burstEnd: 0,
      slump: false, slumpEnd: 0,
      baseSpeed: 0.06 + Math.random() * 0.025,  // 숨겨진 능력치 (3배 느려짐)
    }));
    RACE.finishOrder = [];
    RACE.announcer = '🏁 출발!';
    RACE.lastLeader = null;

    renderRaceTrack();

    let lastFrame = performance.now();
    let announcerTimer = 0;
    let slowMotionActive = false;
    let slowMotionTriggered = false;
    let slowMotionEndAt = 0;

    function loop(now) {
      let dt = Math.min(3, (now - lastFrame) / 16.67);
      lastFrame = now;

      // ── 클라이맥스 슬로우모션 트리거 ──
      const topPos = Math.max(...RACE.monkeys.map(x => x.pos));
      if (!slowMotionTriggered && topPos >= 90 && RACE.finishOrder.length === 0) {
        slowMotionTriggered = true;
        slowMotionActive = true;
        slowMotionEndAt = now + 15000;   // 최대 15초 (안전장치)
        triggerSlowMotionVFX();
      }
      // 슬로우 종료: 1~5등까지 결정되면 or 시간 만료
      if (slowMotionActive && (RACE.finishOrder.length >= 5 || now >= slowMotionEndAt)) {
        slowMotionActive = false;
        endSlowMotionVFX();
      }

      // ── 슬로우모션 중엔 dt 축소 ──
      const speedMult = slowMotionActive ? 0.3 : 1;
      dt *= speedMult;

      // ── 원숭이 업데이트 ──
      const positions = RACE.monkeys.map(x => x.pos);
      const leaderPos = Math.max(...positions);
      const avgPos = positions.reduce((a,b) => a+b, 0) / positions.length;

      RACE.monkeys.forEach(m => {
        if (m.finished) return;
        const behind = leaderPos - m.pos;
        const progress = m.pos / 100;

        // ★ 일반 버스트: 뒤처졌을수록 확률 급증
        const burstChance = 0.008
          + (behind > 8 ? 0.006 : 0)
          + (behind > 15 ? 0.008 : 0)
          + (behind > 25 ? 0.010 : 0);
        if (!m.burst && !m.superBurst && Math.random() < burstChance) {
          m.burst = true;
          m.burstEnd = now + 500 + Math.random() * 700;
        }
        if (m.burst && now > m.burstEnd) m.burst = false;

        // ★★ 슈퍼 버스트: 하위권 극적 역전용 (더 길고 강력)
        const rank = positions.filter(p => p > m.pos).length + 1;
        const superChance = rank >= 7 ? 0.004 : rank >= 5 ? 0.002 : 0.0005;
        if (!m.superBurst && !m.burst && progress > 0.15 && Math.random() < superChance) {
          m.superBurst = true;
          m.superBurstEnd = now + 900 + Math.random() * 800;
          m.usedSuperBurst = (m.usedSuperBurst || 0) + 1;
        }
        if (m.superBurst && now > m.superBurstEnd) m.superBurst = false;

        // 슬럼프: 선두는 더 자주 (긴장감용)
        const isLeader = m.pos === leaderPos;
        const slumpChance = 0.005 + (isLeader && progress > 0.3 ? 0.008 : 0);
        if (!m.slump && !m.burst && !m.superBurst && Math.random() < slumpChance) {
          m.slump = true;
          m.slumpEnd = now + 300 + Math.random() * 500;
        }
        if (m.slump && now > m.slumpEnd) m.slump = false;

        // ★ 막판 스퍼트 (90%+ 구간): 모든 원숭이가 최후의 가속 기회
        if (progress > 0.88 && !m.finalRush && Math.random() < 0.015) {
          m.finalRush = true;
          m.finalRushEnd = now + 700;
        }
        if (m.finalRush && now > m.finalRushEnd) m.finalRush = false;

        // 기본 속도 + 변동
        let target = m.baseSpeed + (Math.random() - 0.5) * 0.04;

        // 버스트 효과 적용
        if (m.burst) target *= 2.3;
        if (m.superBurst) target *= 3.0;       // 극적 역전
        if (m.slump) target *= 0.35;
        if (m.finalRush) target *= 2.5;         // 막판 스퍼트

        // ★ 추격 보정: 크게, 자주
        if (behind > 25) target *= 1.40;
        else if (behind > 15) target *= 1.25;
        else if (behind > 8) target *= 1.12;

        // ★ 선두 견제: 막판일수록 더 크게 브레이크
        if (isLeader && m.pos > 55) {
          const lateGameFactor = Math.min(1, (m.pos - 55) / 40);
          if (Math.random() < 0.02 + lateGameFactor * 0.02) {
            target *= (0.55 + Math.random() * 0.2);
          }
        }

        m.speed = m.speed * 0.82 + target * 0.18;
        m.pos += m.speed * dt;

        if (m.pos >= 100) {
          m.pos = 100;
          m.finished = true;
          m.finishTime = now;
          RACE.finishOrder.push(m.id);
        }
      });

      // ── 중계 업데이트 ──
      announcerTimer += dt * 16.67 / speedMult;  // 실시간 기준으로 카운트
      if (slowMotionActive) {
        // 슬로우모션 중 전용 중계 (결승 진행도에 따라 변경)
        let slowMsg;
        const finished = RACE.finishOrder.length;
        if (finished === 0) {
          slowMsg = '🎬 포토 피니시!! 1등 경쟁 중!';
        } else if (finished === 1) {
          const w = MONKEYS_DEF.find(m => m.id === RACE.finishOrder[0]);
          slowMsg = `🥇 ${w.id}번 1등! 🥈🥉 경쟁 중!`;
        } else if (finished === 2) {
          slowMsg = '🥉 3등 자리 치열한 경쟁!';
        } else if (finished === 3) {
          slowMsg = '💰 4등 자리 쟁탈전!';
        } else if (finished === 4) {
          slowMsg = '😮‍💨 마지막 5등 반환 자리!';
        }
        if (slowMsg && RACE.announcer !== slowMsg) {
          RACE.announcer = slowMsg;
          RACE.announcerPulseKey++;
        }
      } else if (announcerTimer > 1000) {
        announcerTimer = 0;
        updateAnnouncer();
      }

      renderRaceFrame();

      if (RACE.finishOrder.length < 10) {
        requestAnimationFrame(loop);
      } else {
        setTimeout(showResult, 1200);
      }
    }
    requestAnimationFrame(loop);
  }

  // ── 슬로우모션 VFX ──────────────────────────────────────
  function triggerSlowMotionVFX() {
    const track = document.getElementById('race-track');
    const announcer = document.getElementById('race-announcer');
    if (track) {
      track.classList.add('slow-mo');
    }
    if (announcer) {
      announcer.classList.add('slow-mo-announcer');
    }
    // 비네트 오버레이 추가
    const gw = document.getElementById('race-gw');
    if (gw && !document.getElementById('race-vignette')) {
      const vig = document.createElement('div');
      vig.id = 'race-vignette';
      vig.style.cssText = `
        position:absolute;inset:0;z-index:20;pointer-events:none;
        background:radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,.75) 100%);
        opacity:0;transition:opacity .6s;`;
      gw.appendChild(vig);
      requestAnimationFrame(() => { vig.style.opacity = '1'; });
    }
  }
  function endSlowMotionVFX() {
    const track = document.getElementById('race-track');
    const announcer = document.getElementById('race-announcer');
    if (track) track.classList.remove('slow-mo');
    if (announcer) announcer.classList.remove('slow-mo-announcer');
    const vig = document.getElementById('race-vignette');
    if (vig) {
      vig.style.opacity = '0';
      setTimeout(() => vig.remove(), 600);
    }
  }

  function updateAnnouncer() {
    const sorted = RACE.monkeys.slice().sort((a,b) => b.pos - a.pos);
    const leader = sorted[0];
    const second = sorted[1];
    const gap = leader.pos - second.pos;
    const progress = leader.pos / 100;

    const prev = RACE.announcer;

    // ★ 슈퍼 버스트 감지: 하위권이 폭주 중이면 우선 멘트
    const superBurster = RACE.monkeys.find(m => m.superBurst && !m.finished);

    if (RACE.finishOrder.length > 0 && RACE.finishOrder.length < 10) {
      const lastFinished = MONKEYS_DEF.find(m => m.id === RACE.finishOrder[RACE.finishOrder.length-1]);
      const rankEmojis = ['🥇','🥈','🥉','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'];
      const rankEmoji = rankEmojis[RACE.finishOrder.length-1];
      RACE.announcer = `${rankEmoji} ${lastFinished.id}번 ${lastFinished.emoji} 결승!`;
    } else if (superBurster) {
      RACE.announcer = `🚀🔥 ${superBurster.id}번 ${superBurster.emoji} 폭주 중!!`;
    } else if (RACE.lastLeader && RACE.lastLeader !== leader.id) {
      RACE.announcer = `💥 역전! ${leader.id}번 ${leader.emoji} 선두 탈환!`;
    } else if (progress > 0.92) {
      RACE.announcer = `🏁 결승선 직전! ${leader.id}번 선두!`;
    } else if (progress > 0.75 && gap < 4) {
      RACE.announcer = `⚡ 끝까지 모르는 접전! ${leader.id}번 vs ${second.id}번`;
    } else if (gap < 2 && progress > 0.15) {
      RACE.announcer = `💥 초박빙! ${leader.id}번 vs ${second.id}번`;
    } else if (gap < 5 && progress > 0.3) {
      RACE.announcer = `🔥 ${leader.id}번 ${leader.emoji} 근소 리드, ${second.id}번 바짝!`;
    } else if (gap > 20) {
      RACE.announcer = `🚀 ${leader.id}번 ${leader.emoji} 압도적 리드!`;
    } else {
      RACE.announcer = `${leader.id}번 ${leader.emoji} 선두, ${second.id}번 ${second.emoji} 추격!`;
    }
    RACE.lastLeader = leader.id;

    if (prev !== RACE.announcer) {
      RACE.announcerPulseKey++;
    }
  }

  // ==================================================================
  // RENDER
  // ==================================================================
  function renderRaceTrack() {
    const main = document.getElementById('race-main');
    const betIds = RACE.bets.map(b => b.monkeyId);
    const betLabel = RACE.bets.map(b => {
      const mk = MONKEYS_DEF.find(x => x.id === b.monkeyId);
      return `<span style="color:${mk.color};">${mk.emoji}${mk.id}</span>🥥${b.amount}`;
    }).join(' · ');
    main.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-shrink:0;gap:8px;">
        <div style="font-size:12px;font-weight:900;flex-shrink:0;">🏁 레이스</div>
        <div style="font-size:10px;color:#ffcc44;text-align:right;line-height:1.4;">${betLabel}</div>
      </div>
      <div id="race-announcer" class="announcer">${RACE.announcer}</div>
      <div id="race-track" style="flex:1;position:relative;display:flex;flex-direction:row;
        background:linear-gradient(to bottom,#2a1a0a,#120805);
        border-radius:12px;border:2px solid rgba(255,255,255,.08);overflow:hidden;margin-top:2px;">
        ${MONKEYS_DEF.map((m, idx) => {
          const isBet = betIds.includes(m.id);
          const prevIsBet = idx > 0 && betIds.includes(MONKEYS_DEF[idx-1].id);
          const classes = ['lane'];
          if (isBet) classes.push('bet-lane');
          // 이전 레인이 베팅됐으면 현재 레인의 왼쪽 점선도 강조되도록 플래그
          if (prevIsBet && !isBet) classes.push('after-bet');
          return `
            <div class="${classes.join(' ')}">
              <div class="lane-num">${isBet ? '⭐<br>' : ''}${m.id}</div>
              <div id="runner-${m.id}" class="runner" style="color:${m.color};">${m.emoji}</div>
            </div>
          `;
        }).join('')}
        <div class="finish-line"></div>
      </div>
      <div id="race-positions" style="display:grid;grid-template-columns:repeat(5,1fr);gap:2px;padding:5px 4px;
        background:rgba(0,0,0,.3);border-radius:8px;font-size:10px;flex-shrink:0;"></div>
    `;
    renderRaceFrame();
  }

  let _lastPulseKey = 0;
  function renderRaceFrame() {
    const announcerEl = document.getElementById('race-announcer');
    if (announcerEl) {
      announcerEl.textContent = RACE.announcer;
      if (_lastPulseKey !== RACE.announcerPulseKey) {
        _lastPulseKey = RACE.announcerPulseKey;
        announcerEl.classList.remove('pulse');
        announcerEl.offsetWidth;
        announcerEl.classList.add('pulse');
      }
    }

    const track = document.getElementById('race-track');
    if (!track) return;
    const trackHeight = track.clientHeight;
    const startY = 22;   // 레인 번호 아래
    const endY = trackHeight - 22;   // 결승선 위
    const usableHeight = endY - startY;

    RACE.monkeys.forEach(m => {
      const el = document.getElementById('runner-' + m.id);
      if (!el) return;
      const y = startY + (m.pos / 100) * usableHeight;
      el.style.setProperty('--y', y + 'px');

      if (m.finished && !el.classList.contains('finished')) {
        el.classList.add('finished');
      }
      // 속도에 따른 bobbing 빠르기
      if (!m.finished) {
        const dur = Math.max(0.28, 0.55 - m.speed * 3);
        el.style.animationDuration = dur + 's';
      }
    });

    // 순위 표시
    const posEl = document.getElementById('race-positions');
    if (posEl) {
      const sorted = RACE.monkeys.slice().sort((a, b) => {
        if (a.finished && b.finished) return a.finishTime - b.finishTime;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.pos - a.pos;
      });
      posEl.innerHTML = sorted.map((m, i) => {
        const rank = i + 1;
        const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank;
        const isBet = RACE.bets.some(b => b.monkeyId === m.id);
        return `<div style="color:${m.color};${isBet?'font-weight:900;text-shadow:0 0 6px '+m.color:''};font-size:9px;text-align:center;padding:1px;">${medal} ${m.emoji}</div>`;
      }).join('');
    }
  }

  // ==================================================================
  // RESULT
  // ==================================================================
  function showResult() {
    RACE.phase = 'result';
    const multipliers = { 1:5, 2:3, 3:2, 4:1, 5:0.5 };

    const betResults = RACE.bets.map(b => {
      const rank = RACE.finishOrder.indexOf(b.monkeyId) + 1;
      const payout = Math.floor((multipliers[rank] || 0) * b.amount);
      return { ...b, rank, payout };
    });
    const totalBet = betResults.reduce((a,b) => a + b.amount, 0);
    const totalPayout = betResults.reduce((a,b) => a + b.payout, 0);
    const netGain = totalPayout - totalBet;

    G.cocoGold += totalPayout;
    G.enhanceStone = (G.enhanceStone || 0) + 1;
    RACE.stonesEarned = (RACE.stonesEarned || 0) + 1;
    if (typeof saveState === 'function') saveState();

    // B4-7: 내 원숭이가 5등 이내면 번쩍 연출
    const topRank = betResults.length > 0 ? Math.min(...betResults.map(b => b.rank || 99)) : 99;
    if (topRank <= 5) {
      const glowColor = topRank === 1 ? 'rgba(255,220,0,.9)' :
                        topRank === 2 ? 'rgba(200,200,255,.8)' :
                        topRank === 3 ? 'rgba(255,140,60,.8)' : 'rgba(100,255,150,.7)';
      const flashEl = document.createElement('div');
      flashEl.style.cssText = `position:absolute;inset:0;z-index:80;pointer-events:none;
        border-radius:16px;animation:raceFlash 1.2s ease-out forwards;
        background:${glowColor};`;
      const gw = document.getElementById('race-gw');
      if (gw) {
        gw.appendChild(flashEl);
        setTimeout(() => flashEl.remove(), 1200);
      }
    }

    const main = document.getElementById('race-main');
    const winner      = MONKEYS_DEF.find(m => m.id === RACE.finishOrder[0]);
    const secondPlace = MONKEYS_DEF.find(m => m.id === RACE.finishOrder[1]);
    const thirdPlace  = MONKEYS_DEF.find(m => m.id === RACE.finishOrder[2]);

    const resultColor = netGain > 0 ? '#44ff88' : netGain === 0 ? '#ffcc44' : '#ff6644';

    // 최고 등수 기준 타이틀 (더 좋은 결과 우선)
    const bestRank = Math.min(...betResults.map(b => b.rank || 99));
    const resultTitle = bestRank === 1 ? '🎉 대박 1등!' :
                        bestRank === 2 ? '✨ 준우승!' :
                        bestRank === 3 ? '👍 3등 입상!' :
                        bestRank === 4 ? '😐 본전 회수' :
                        bestRank === 5 ? '😮‍💨 휴.. 반은 건졌다' :
                        '💸 꽝...';

    // 개별 베팅 결과 HTML
    const betsHTML = betResults.map(b => {
      const mk = MONKEYS_DEF.find(x => x.id === b.monkeyId);
      const gain = b.payout - b.amount;
      const gainColor = gain > 0 ? '#44ff88' : gain === 0 ? '#ffcc44' : '#ff6644';
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;
          padding:7px 10px;background:rgba(255,255,255,.04);border-radius:6px;margin-bottom:4px;">
          <div style="font-size:11px;">
            <span style="color:${mk.color};font-weight:900;">${mk.emoji} ${mk.id}번</span>
            <span style="color:rgba(255,255,255,.5);"> → ${b.rank}등</span>
          </div>
          <div style="font-size:12px;color:${gainColor};font-weight:900;">
            ${gain >= 0 ? '+' : ''}${gain} 🥥
          </div>
        </div>`;
    }).join('');

    // 배팅한 동물들의 순위 카드 (시상대 위에 표시)
    const betRankHTML = betResults.map(b => {
      const mk = MONKEYS_DEF.find(x => x.id === b.monkeyId);
      const rank = b.rank;
      const gain = b.payout - b.amount;
      const gainColor = gain > 0 ? '#44ff88' : gain === 0 ? '#ffcc44' : '#ff6644';
      const rankBadge = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}위`;
      const rankColor = rank === 1 ? '#ffd700' : rank === 2 ? '#c0c0c0' : rank === 3 ? '#cd7f32' : rank <= 5 ? '#ffcc44' : '#888';
      return `
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
          padding:8px 6px;background:linear-gradient(135deg,rgba(255,255,255,.08),rgba(255,255,255,.02));
          border:1.5px solid ${rankColor}88;border-radius:10px;gap:4px;
          box-shadow:0 0 12px ${rankColor}33;">
          <div style="font-size:24px;line-height:1;">${mk.emoji}</div>
          <div style="font-size:10px;color:${mk.color};font-weight:900;line-height:1;">${mk.id}번 ${mk.name}</div>
          <div style="font-size:18px;font-weight:900;color:${rankColor};line-height:1;">${rankBadge}</div>
          <div style="font-size:10px;color:${gainColor};font-weight:700;">${gain >= 0 ? '+' : ''}${gain} 🥥</div>
        </div>`;
    }).join('');

    main.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;height:100%;padding:4px;">
        <!-- 내 베팅 동물 순위 (기존 타이틀 자리) -->
        <div style="display:flex;gap:6px;margin-top:4px;">
          ${betRankHTML}
        </div>

        <!-- 시상대 -->
        <div style="display:flex;justify-content:center;align-items:flex-end;gap:6px;margin:2px 0;">
          <div style="flex:1;text-align:center;">
            <div style="font-size:26px;line-height:1;margin-bottom:4px;">${secondPlace.emoji}</div>
            <div style="background:linear-gradient(to top,rgba(192,192,192,.2),rgba(192,192,192,.08));
              border:1px solid rgba(192,192,192,.4);
              border-radius:6px;padding:12px 0;">
              <div style="font-size:18px;">🥈</div>
              <div style="font-size:10px;color:${secondPlace.color};font-weight:900;margin-top:2px;">${secondPlace.id}번</div>
            </div>
          </div>
          <div style="flex:1.1;text-align:center;">
            <div style="font-size:34px;line-height:1;margin-bottom:4px;filter:drop-shadow(0 0 10px #ffd700);">${winner.emoji}</div>
            <div style="background:linear-gradient(to top,rgba(255,215,0,.25),rgba(255,215,0,.08));
              border:1.5px solid rgba(255,215,0,.55);
              border-radius:6px;padding:20px 0;box-shadow:0 0 18px rgba(255,215,0,.25);">
              <div style="font-size:24px;">🥇</div>
              <div style="font-size:11px;color:${winner.color};font-weight:900;margin-top:2px;">${winner.id}번</div>
            </div>
          </div>
          <div style="flex:1;text-align:center;">
            <div style="font-size:22px;line-height:1;margin-bottom:4px;">${thirdPlace.emoji}</div>
            <div style="background:linear-gradient(to top,rgba(205,127,50,.18),rgba(205,127,50,.06));
              border:1px solid rgba(205,127,50,.4);
              border-radius:6px;padding:8px 0;">
              <div style="font-size:16px;">🥉</div>
              <div style="font-size:10px;color:${thirdPlace.color};font-weight:900;margin-top:2px;">${thirdPlace.id}번</div>
            </div>
          </div>
        </div>

        <!-- 4~10등 -->
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;font-size:10px;color:rgba(255,255,255,.5);padding:0 4px;">
          ${RACE.finishOrder.slice(3).map((id, i) => {
            const mk = MONKEYS_DEF.find(m => m.id === id);
            const rank = i + 4;
            const isBet = RACE.bets.some(b => b.monkeyId === id);
            return `<div style="text-align:center;padding:3px;background:${isBet?'rgba(255,204,68,.15)':'rgba(255,255,255,.03)'};border-radius:4px;${isBet?'border:1px solid rgba(255,204,68,.4);':''}color:${isBet?mk.color:'rgba(255,255,255,.55)'};">${rank}위 ${mk.emoji}${id}</div>`;
          }).join('')}
        </div>

        <!-- 총 손익 -->
        <div style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);
          border-radius:10px;padding:10px;text-align:center;">
          <div style="font-size:10px;color:rgba(255,255,255,.5);margin-bottom:4px;">이번 레이스 결과</div>
          <div style="font-size:22px;color:${resultColor};font-weight:900;">
            ${netGain > 0 ? '+' : ''}${parseFloat(netGain.toFixed(2))} 🥥
          </div>
          <div style="font-size:11px;color:#a78bfa;font-weight:700;margin-top:4px;">
            ⚒️ 강화석 +1개 획득!
          </div>
          <div style="font-size:10px;color:rgba(255,255,255,.4);margin-top:2px;">
            (베팅 ${totalBet} · 회수 ${totalPayout})
          </div>
        </div>

        <div style="font-size:11px;text-align:center;color:rgba(255,255,255,.6);">
          현재 보유: <span style="color:#ffcc44;font-weight:900;">🥥 ${(G.cocoGold||0).toFixed(2)}</span>
          &nbsp;·&nbsp; <span style="color:#a78bfa;font-weight:900;">⚒️ ${G.enhanceStone||0}개</span>
        </div>

        <div style="display:flex;gap:6px;margin-top:auto;">
          <button id="race-again-btn" style="flex:1;padding:10px;
            background:linear-gradient(135deg,#f5c842,#d4900a);color:#1a0a00;
            border:none;border-radius:10px;font-size:13px;font-weight:900;cursor:pointer;
            line-height:1.3;">
            🔄 다시 베팅
            <div style="font-size:10px;color:#6b3300;font-weight:700;margin-top:2px;">${MAX_PLAYS - RACE.playsUsed}회 남음</div>
          </button>
          <button id="race-done-btn" style="flex:1;padding:12px;
            background:linear-gradient(135deg,#0080ff,#0045bb);color:#fff;
            border:none;border-radius:10px;font-size:13px;font-weight:900;cursor:pointer;">
            🚪 나가기
          </button>
        </div>
      </div>
    `;

    // 다시 베팅 버튼 — 남은 횟수 0 or 코코넛 부족 시 비활성화
    const againBtn = document.getElementById('race-again-btn');
    if (RACE.playsUsed >= MAX_PLAYS) {
      againBtn.disabled = true;
      againBtn.style.opacity = '0.4';
      againBtn.style.cursor = 'not-allowed';
      againBtn.innerHTML = '🔒 3회 플레이 완료';
    } else if (G.cocoGold < 5) {
      againBtn.disabled = true;
      againBtn.style.opacity = '0.4';
      againBtn.style.cursor = 'not-allowed';
      againBtn.innerHTML = `🥥 코코넛 부족<div style="font-size:10px;color:#6b3300;font-weight:700;margin-top:2px;">베팅 불가</div>`;
    }
    againBtn.addEventListener('click', () => {
      if (RACE.playsUsed >= MAX_PLAYS) return;
      if (G.cocoGold < 5) { alert('코코넛이 부족합니다! (최소 5개 필요)'); return; }
      showBettingUI();
    });

    document.getElementById('race-done-btn').addEventListener('click', finishRaceMini);
  }

  // ==================================================================
  // EXIT
  // ==================================================================
  function finishRaceMini() {
    const ov = document.getElementById('race-overlay');
    if (ov) ov.remove();
    showFinalStats();
  }

  function showFinalStats() {
    const totalGain = G.cocoGold - RACE.startCoco;
    const gainColor = totalGain > 0 ? '#44ff88' : totalGain === 0 ? '#ffcc44' : '#ff6644';
    const stonesEarned = RACE.stonesEarned || 0;
    const modal = document.createElement('div');
    modal.id = 'race-final-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.85);display:flex;justify-content:center;align-items:center;padding:20px;font-family:var(--font,sans-serif);';
    modal.innerHTML = `
      <div style="background:#181022;border:1px solid rgba(255,255,255,.15);padding:22px;border-radius:14px;max-width:340px;width:100%;color:#fff;text-align:center;">
        <h3 style="margin:0 0 12px;font-size:16px;">🏕️ 레이스 종료!</h3>
        <div style="font-size:11px;color:rgba(255,255,255,.5);margin-bottom:8px;">플레이 ${RACE.playsUsed}/${MAX_PLAYS}회 완료</div>
        <div style="padding:12px;background:rgba(255,255,255,.04);border-radius:8px;margin-bottom:12px;">
          <div style="font-size:10px;color:rgba(255,255,255,.5);margin-bottom:4px;">이번 레이스 총 손익</div>
          <div style="font-size:24px;color:${gainColor};font-weight:900;">${totalGain >= 0 ? '+' : ''}${parseFloat(totalGain.toFixed(2))} 🥥</div>
          <div style="font-size:13px;color:#a78bfa;font-weight:700;margin-top:6px;">⚒️ 강화석 +${stonesEarned}개 획득!</div>
          <div style="font-size:10px;color:rgba(255,255,255,.4);margin-top:4px;">최종 보유: 🥥 ${(G.cocoGold||0).toFixed(2)} · ⚒️ ${G.enhanceStone||0}개</div>
        </div>
        <button id="race-return-btn" style="width:100%;padding:13px;background:linear-gradient(135deg,#0080ff,#0045bb);color:#fff;border:none;border-radius:8px;font-weight:900;cursor:pointer;font-size:14px;">🌴 생존 계속하기</button>
      </div>`;
    document.body.appendChild(modal);
    // 광고 2배 버튼 추가 (수익 없으면 비활성화)
    const raceAdBtn = document.createElement('button');
    const raceAdActive = totalGain > 0;
    raceAdBtn.style.cssText = `width:100%;padding:11px;border-radius:8px;font-size:13px;font-weight:700;
      background:${raceAdActive ? 'linear-gradient(135deg,#16a34a,#15803d)' : '#9ca3af'};border:none;color:white;cursor:${raceAdActive ? 'pointer' : 'not-allowed'};
      box-shadow:${raceAdActive ? '0 4px 15px rgba(255,100,0,.4)' : 'none'};margin-top:8px;opacity:${raceAdActive ? '1' : '0.5'};`;
    raceAdBtn.innerHTML = raceAdActive ? '📺 광고 시청 - 코코넛 수익 2배' : '📺 광고 시청 (수익 없음)';
    raceAdBtn.disabled = !raceAdActive;
    raceAdBtn.onclick = () => {
      if (!raceAdActive) return;
      raceAdBtn.disabled = true;
      raceAdBtn.style.opacity = '0.5';
      raceAdBtn.textContent = '✅ 2배 수익 적용됨';
      if (typeof G !== 'undefined') {
        G.cocoGold = parseFloat(((G.cocoGold||0) + totalGain).toFixed(2));
        if(typeof saveState==='function') saveState();
        if(typeof showAdRewardPopup==='function') showAdRewardPopup(`🥥 +${totalGain.toFixed(2)}개 추가!`, '광고 시청으로 수익 2배 지급');
      }
    };
    const returnBtn = modal.querySelector('#race-return-btn');
    returnBtn.parentNode.insertBefore(raceAdBtn, returnBtn);

    modal.querySelector('#race-return-btn').addEventListener('click', () => {
      modal.remove();
      _raceDone();
    });
  }
}

// 경마 종료 후 게임 복귀
function _raceDone() {
  const ov = document.getElementById('race-overlay');
  if (ov) ov.remove();
  G.popup = null;
  G.isAuto = false;
  G.isSpinning = false;
  G.fgPending = false;
  G.tension = false;
  // 강화석 증가 → 강화 배지 리셋
  if (!G.alertDismissed) G.alertDismissed = {};
  G.alertDismissed.enhance = false;
  if (typeof saveState   === 'function') saveState();
  if (typeof render      === 'function') render();
  if (typeof renderMsg   === 'function') { G.msg = `🏇 원숭이 레이스 종료! 🥥 코코넛 ${(G.cocoGold||0).toFixed(2)}개 · ⚒️ 강화석 ${G.enhanceStone||0}개 보유`; G.msgType = 'success'; renderMsg(); }
  if (typeof renderAnimMsg === 'function') { G.animMsg = '자동탐험시작 버튼을 눌러 계속하세요.'; renderAnimMsg(); }
  if (typeof renderCtrl  === 'function') renderCtrl();
  if (typeof renderNav   === 'function') renderNav();
}