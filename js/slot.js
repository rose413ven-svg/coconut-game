'use strict';
// ============================================================
// slot.js  —  슬롯 v10 완전 추출본
// ============================================================

const SYM = [
  {id:'coconut',  e:'🥥', n:'코코넛',     t:'n', img:null},
  {id:'leaf',     e:'🌿', n:'야자잎',     t:'x', img:null},
  {id:'goldcoco', e:'⭐', n:'골드코코넛', t:'f', img:null},
];

// 튜토리얼(60분 이전) 확률: 코코넛40 야자잎30 골드30
// 본게임(60분 이후) 확률: 코코넛50 야자잎32 골드18
const SYM_PROB_TUTORIAL = {coconut:.60, leaf:.27, goldcoco:.13};
const SYM_PROB_NORMAL   = {coconut:.55, leaf:.33, goldcoco:.12};

function getSymProb(id) {
  const tbl = (!G.tutorialDone) ? SYM_PROB_TUTORIAL : SYM_PROB_NORMAL;
  return tbl[id] ?? 0;
}

// 미니게임 목록 (프리게임 당첨 시 선택)
const MINI_GAMES = [
  {mg:'cave',    icon:'🗿', name:'원숭이 보물사원', reward:'장비와 강화석 획득',      color:'warning'},
  {mg:'fishing', icon:'🎣', name:'낚시터',          reward:'체력 회복',               color:'info'},
  {mg:'boss',    icon:'🐒', name:'보스원숭이',       reward:'원하는 부위의 희귀+ 장비 획득', color:'danger'},
  {mg:'pvp',     icon:'👤', name:'생존자 배틀',      reward:'PVP 점수 획득',           color:'info'},
  {mg:'race',    icon:'🐵', name:'원숭이 레이스',    reward:'코코넛 + 강화석 획득',    color:'warning'},
];

const UNIFORM = {bg:'rgba(200,200,200,.06)', bd:'rgba(200,200,200,.20)'};
const SYMCLR = {
  spin:     UNIFORM,
  coconut:  UNIFORM,
  cocoWin:  {bg:'rgba(251,191,36,.45)', bd:'rgba(251,191,36,.95)'},
  leaf:     UNIFORM,
  goldcoco: {bg:'rgba(251,191,36,.18)', bd:'rgba(251,191,36,.55)'},
  goldWin:  {bg:'rgba(251,191,36,.55)', bd:'rgba(251,191,36,.99)'},
};

const EM = SYM.map(s=>s.e);
function symIcon(sym){if(!sym)return'🥥';if(sym.img)return`<img src="${sym.img}" style="width:32px;height:32px;object-fit:contain;pointer-events:none;" alt="${sym.n}">`;return sym.e;}

// 동적 확률 적용 심볼 뽑기
function rs(){
  const r=Math.random();
  let c=0;
  for(const s of SYM){
    c+=getSymProb(s.id);
    if(r<c)return s;
  }
  return SYM[0];
}

function mkG(){return Array(COLS).fill(0).map(()=>Array(ROWS).fill(0).map(()=>rs()));}
function colHas(g,ci,id){return(g[ci]||[]).some(s=>s&&s.id===id);}
function colCnt(g,ci,id){return(g[ci]||[]).filter(s=>s&&s.id===id).length;}
function calcRank(h){ return (typeof calcSurvivalRank==='function') ? calcSurvivalRank(h) : Math.max(1,51-Math.floor(h/60)); }
function fmtR(r){return r===null?'랭킹없음':r.toLocaleString()+'위';}

function findWins(grid){
  const wins=[];

  // 잭팟: 12칸 전부 코코넛
  if(grid.every(col=>col.every(s=>s&&s.id==='coconut'))){wins.push({type:'jackpot',cnt:12});return wins;}

  // 코코넛 당첨: 4열 전부에 코코넛 1개 이상
  if([0,1,2,3].every(ci=>colHas(grid,ci,'coconut'))){
    let cnt=0;for(let ci=0;ci<COLS;ci++)cnt+=colCnt(grid,ci,'coconut');
    wins.push({type:'coconut',cnt,hp:cnt});
  }

  // 프리게임: 4열 중 3열 이상에 골드코코넛 1개 이상
  const gcCols=[0,1,2,3].filter(ci=>colHas(grid,ci,'goldcoco'));
  if(gcCols.length>=3){
    wins.push({type:'freegame'});
  }

  return wins;
}

function getTension(g3){
  // 잭팟 텐션: 1~3열 전부 코코넛만
  if(g3.slice(0,3).every(col=>col&&col.every(s=>s&&s.id==='coconut')))
    return{yes:true,sym:{id:'jackpot',e:'🥥',n:'전설의 야자수',t:'j'},cols:[0,1,2],isJP:true};
  // 프리게임 텐션: 1~3열 중 2열 이상에 골드코코넛 → 마지막열 긴장감
  const gcCount=[0,1,2].filter(ci=>colHas(g3,ci,'goldcoco')).length;
  if(gcCount>=2)
    return{yes:true,sym:{id:'goldcoco',e:'⭐',n:'골드코코넛',t:'f'},cols:[0,1,2],isJP:false};
  return{yes:false};
}

const S={
  ctx:null,spinInt:null,tensionInt:null,
  init(){if(!this.ctx)try{this.ctx=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();return this.ctx;},
  tone(freq,dur,vol=.08,type='sine',fEnd=null,delay=0){const ctx=this.init();if(!ctx)return;try{const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(ctx.destination);o.type=type;const t=ctx.currentTime+delay;o.frequency.setValueAtTime(freq,t);if(fEnd)o.frequency.exponentialRampToValueAtTime(fEnd,t+dur*.8);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.start(t);o.stop(t+dur+.01);}catch(e){}},
  startSpin(){this.stopSpin();let tg=false;this.spinInt=setInterval(()=>{tg=!tg;this.tone(tg?500:450,.04,.05,'square');},80);},
  stopSpin(){if(this.spinInt){clearInterval(this.spinInt);this.spinInt=null;}},
  colStop(){this.tone(300,.12,.12,'sine',160);},
  win(cnt){if(cnt>=10)[523,659,784,1047,1319].forEach((f,i)=>this.tone(f,.28,.13,'sine',null,i*.08));else if(cnt>=6)[523,659,784].forEach((f,i)=>this.tone(f,.22,.1,'sine',null,i*.1));else this.tone(523,.18,.09,'sine',659);},
  bigWin(){[523,659,784,1047,1319,1568].forEach((f,i)=>this.tone(f,.32,.15,'sine',null,i*.09));},
  hpDown(){this.tone(280,.28,.1,'sine',130);},
  hpUp(){this.tone(440,.18,.09,'sine',880);},
  startTension(){
    this.stopTension();
    let beat=0;
    this.tensionInt=setInterval(()=>{
      beat++;
      // 박자에 따라 점점 긴박해지는 사운드
      this.tone(65,.13,.20,'sine');
      setTimeout(()=>this.tone(60,.10,.15,'sine'),130);
      if(beat%2===0) setTimeout(()=>this.tone(80,.08,.10,'sine'),260);
      if(beat%4===0) setTimeout(()=>this.tone(100,.06,.08,'sine'),350);
    },400); // 기존 500ms → 400ms로 빠르게
  },
  stopTension(){if(this.tensionInt){clearInterval(this.tensionInt);this.tensionInt=null;}},
};

function startFlash(){const el=document.getElementById('slotBox');if(el)el.classList.add('tension-glow');}
function stopFlash(){const el=document.getElementById('slotBox');if(el)el.classList.remove('tension-glow');}

// 소수점 분리 표시: 정수부는 크게, 소수점 이하는 작게
function fmtDecimal(num, intSize='1em', decSize='0.6em') {
  const fixed = num.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  return `<span style="font-size:${intSize}">${intPart}</span><span style="font-size:${decSize}">.${decPart}</span>`;
}

function showFloat(txt,heal){
  const zone=document.getElementById('hpFloat');if(!zone)return;
  const d=document.createElement('div');
  // 숫자면 소수점 분리, 아니면 텍스트 그대로
  const numVal = parseFloat(String(txt).replace(/[^0-9.-]/g,''));
  if (!isNaN(numVal) && String(txt).includes('.')) {
    const prefix = String(txt).replace(/[\d.]+/, '');
    d.innerHTML = prefix + fmtDecimal(Math.abs(numVal));
  } else {
    d.textContent = txt;
  }
  d.style.cssText=`position:absolute;font-size:45px;font-weight:900;color:${heal?'var(--ct-success)':'var(--ct-danger)'};left:${heal?'62%':'38%'};animation:floatUp 1.4s ease-out forwards;pointer-events:none;`;
  zone.appendChild(d);setTimeout(()=>{if(d.parentNode)d.remove();},1400);
}

function showCriticalEffect(amount) {
  const container = document.getElementById('slotBox');
  if (!container) return;
  const dispAmt = parseFloat((amount||0).toFixed(2));
  const critEl = document.createElement('div');
  critEl.style.cssText = `
    position:fixed;top:50%;left:50%;transform:translate(-50%,-60%);
    z-index:9999;pointer-events:none;text-align:center;
    animation:critPop 1.8s ease-out forwards;
  `;
  critEl.innerHTML = `
    <div style="font-size:13px;font-weight:900;color:#ff3300;letter-spacing:3px;
      text-shadow:0 0 8px #ff8800,0 0 16px #ffaa00;margin-bottom:4px;">
      ⚡ CRITICAL! ⚡
    </div>
    <div style="font-size:52px;font-weight:900;color:#ffe44d;
      text-shadow:0 0 20px #ff9900,0 0 40px #ffcc00,
      -2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000,2px 2px 0 #000;">
      +${dispAmt}🥥
    </div>`;
  document.body.appendChild(critEl);
  setTimeout(() => { if (critEl.parentNode) critEl.remove(); }, 1800);

  const slotEl = document.getElementById('slotBox');
  if (slotEl) {
    slotEl.style.boxShadow = '0 0 30px rgba(255,220,0,.9), 0 0 60px rgba(255,150,0,.5)';
    setTimeout(() => { updateComboGlow(); }, 800);
  }
}


// 콤보 글로우 업데이트
// 5색 순환: 1=라임, 2=시안, 3=핑크, 4=황금, 5+순환
function getComboColor(lvl) {
  if (lvl === 0) return null;
  const colors = [
    null,
    {hex:'#a3e635', rgba:'rgba(163,230,53,', border:'rgba(163,230,53,.9)'},   // 1=라임
    {hex:'#22d3ee', rgba:'rgba(34,211,238,',  border:'rgba(34,211,238,.9)'},  // 2=시안
    {hex:'#ec4899', rgba:'rgba(236,72,153,',  border:'rgba(236,72,153,.9)'},  // 3=핑크
    {hex:'#FFD700', rgba:'rgba(255,215,0,',   border:'rgba(255,215,0,.9)'},   // 4=황금
  ];
  if (lvl <= 3) return colors[lvl];
  // 4이상: MAX 단계 (lvl-3)을 5색 중 4,1,2,3,4... 순환
  const maxN = lvl - 3; // MAX×1=1, MAX×2=2...
  const cycleIdx = ((maxN - 1) % 4) + 1; // 1~4 순환
  return colors[cycleIdx];
}
// 콤보 레벨별 코코넛 보너스 계산
function getComboBonus(lvl) {
  if (lvl <= 0) return 0;
  if (lvl === 1) return 5;   // COMBO
  if (lvl === 2) return 10;  // DOUBLE
  if (lvl === 3) return 15;  // TRIPLE
  // MAX×N (lvl=4 → MAX×1 → +20, lvl=5 → MAX×2 → +25 ...)
  const maxN = lvl - 3;
  const bonus = 20 + (maxN - 1) * 5;
  return Math.min(bonus, 505); // MAX×100=+505 상한
}

function updateComboGlow() {
  const slotEl = document.getElementById('slotBox');
  if (!slotEl) return;
  const lvl = G.comboLevel || 0;
  if (lvl === 0) {
    slotEl.style.boxShadow = '0 1px 4px rgba(0,0,0,.3)';
    slotEl.style.border = '0.5px solid #5a2d00';
    return;
  }
  const col = getComboColor(lvl);
  if (!col) return;
  slotEl.style.boxShadow = `0 0 20px ${col.rgba}.9), 0 0 40px ${col.rgba}.5), 0 0 60px ${col.rgba}.3)`;
  slotEl.style.border = `1.5px solid ${col.border}`;
}

// ── 슬롯 연속 당첨 콤보 연출 ─────────────────────────────
function getSlotComboInfo(cnt) {
  if (cnt >= 8) {
    const bonusHp = cnt - 2; // 8→6, 9→7, 10→8, 11→9, 12→10 ...
    return { label:'PERFECT', color:'#ffe44d', glow:'rgba(255,228,77,.95)', bonusHp };
  } else if (cnt >= 6) {
    const bonusHp = cnt - 2; // 6→4, 7→5
    return { label:'EXCELLENT', color:'#44ffcc', glow:'rgba(68,255,204,.9)', bonusHp };
  } else if (cnt >= 3) {
    const bonusHp = cnt - 2; // 3→1, 4→2, 5→3
    return { label:'GREAT', color:'#a78bfa', glow:'rgba(167,139,250,.9)', bonusHp };
  } else if (cnt === 2) {
    return { label:'NICE', color:'#60a5fa', glow:'rgba(96,165,250,.85)', bonusHp:0 };
  } else {
    return { label:'GOOD', color:'#86efac', glow:'rgba(134,239,172,.8)', bonusHp:0 };
  }
}

function showSlotComboEffect(cnt) {
  const info = getSlotComboInfo(cnt);
  const anchor = document.getElementById('slotBox');
  if (!anchor) return;

  document.querySelectorAll('.slot-combo-pop').forEach(e => e.remove());

  const el = document.createElement('div');
  el.className = 'slot-combo-pop';
  el.style.cssText = `
    position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
    z-index:20;pointer-events:none;text-align:center;
    animation:slotComboPop${cnt >= 8 ? 'Big' : cnt >= 3 ? 'Mid' : ''} .5s cubic-bezier(.2,1.4,.4,1) forwards;
    white-space:nowrap;`;

  const fontSize = cnt >= 8 ? '48px' : cnt >= 6 ? '42px' : cnt >= 3 ? '36px' : '30px';

  el.innerHTML = `
    <span style="
      font-size:${fontSize};font-weight:900;color:${info.color};
      text-shadow:0 0 16px ${info.glow},0 0 32px ${info.glow},0 0 48px ${info.glow};
      letter-spacing:2px;">${info.label} ×${cnt}</span>${info.bonusHp > 0
      ? `<span style="font-size:16px;font-weight:700;color:#ffe44d;
          margin-left:6px;vertical-align:middle;
          text-shadow:0 0 8px rgba(255,228,77,.8);">+${info.bonusHp}HP</span>`
      : ''}`;

  anchor.appendChild(el);
  const dur = cnt >= 8 ? 1800 : cnt >= 6 ? 1600 : 1300;
  setTimeout(() => { if (el.parentNode) el.remove(); }, dur);
}
function showComboEffect(level, bonus) {
  const baseConfigs = {
    1: { label:'COMBO!',        subLabel:'30분 연속생존 성공!',      color:'#a3e635', glow:'rgba(163,230,53,.8)',  bg:'rgba(163,230,53,.12)' },
    2: { label:'DOUBLE COMBO!', subLabel:'1시간 연속생존 성공!',     color:'#22d3ee', glow:'rgba(34,211,238,.8)',  bg:'rgba(34,211,238,.12)' },
    3: { label:'TRIPLE COMBO!', subLabel:'1시간30분 연속생존 성공!', color:'#ec4899', glow:'rgba(236,72,153,.9)',  bg:'rgba(236,72,153,.15)' },
  };
  let cfg;
  if (level <= 3) {
    cfg = { ...baseConfigs[level], duration:2500 };
  } else {
    // MAX×N
    const maxN = level - 3;
    const col = getComboColor(level);
    const hours = maxN + 1; // 2시간부터 시작
    cfg = {
      label: maxN <= 99 ? `MAX ×${maxN}` : 'MAX ×100',
      subLabel: `${hours}시간 연속생존 달성!`,
      color: col ? col.hex : '#FFD700',
      glow: col ? `${col.rgba}.9)` : 'rgba(255,215,0,.9)',
      bg: col ? `${col.rgba}.12)` : 'rgba(255,215,0,.12)',
      duration: 2500,
    };
  }

  const bg = document.createElement('div');
  bg.style.cssText = `position:fixed;inset:0;z-index:9990;pointer-events:none;
    background:${cfg.bg};animation:comboBgPulse ${cfg.duration}ms ease-out forwards;`;
  document.body.appendChild(bg);

  const el = document.createElement('div');
  el.style.cssText = `position:fixed;top:50%;left:50%;z-index:9999;pointer-events:none;
    text-align:center;animation:comboIn ${cfg.duration}ms ease-out forwards;width:320px;`;
  el.innerHTML = `
    <div style="position:relative;background:rgba(0,0,0,.75);border:2px solid ${cfg.color};
      border-radius:18px;padding:22px 20px;overflow:hidden;
      box-shadow:0 0 40px ${cfg.glow},0 0 80px ${cfg.glow},inset 0 0 30px rgba(0,0,0,.5);">
      <div style="position:absolute;top:0;left:0;width:60px;height:100%;
        background:linear-gradient(90deg,transparent,rgba(255,255,255,.25),transparent);
        animation:comboShine 1.2s ease-out forwards;"></div>
      <div style="font-size:13px;font-weight:700;color:${cfg.color};margin-bottom:6px;
        text-shadow:0 0 10px ${cfg.glow};">${cfg.subLabel}</div>
      <div style="font-size:${level===4?'30px':'26px'};font-weight:900;color:${cfg.color};
        letter-spacing:4px;margin-bottom:8px;
        text-shadow:0 0 20px ${cfg.glow},0 0 40px ${cfg.glow},0 0 60px ${cfg.glow};">
        ${cfg.label}
      </div>
      <div style="height:1px;background:linear-gradient(90deg,transparent,${cfg.color},transparent);margin:10px 0;"></div>
      <div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:6px;">
        🥥 매 당첨마다 <span style="color:${cfg.color};font-size:22px;font-weight:900;
          text-shadow:0 0 10px ${cfg.glow};">+${bonus}개</span> 추가!
      </div>
      <div style="font-size:15px;font-weight:700;color:#ff6666;margin-top:6px;
        text-shadow:0 0 8px rgba(255,100,100,.5);">
        ⚠️ 사망 시 콤보가 초기화됩니다
      </div>
    </div>`;
  document.body.appendChild(el);

  setTimeout(() => { if (bg.parentNode) bg.remove(); }, cfg.duration);
  setTimeout(() => { if (el.parentNode) el.remove(); }, cfg.duration);
}

// 콤보 상시 표시 + 카운트다운 업데이트
function updateComboDisplay() {
  const el = document.getElementById('comboDisplayBar');
  if (!el) return;
  const lvl  = G.comboLevel || 0;
  const mins = G.comboMins  || 0;

  // 기본 3단계
  const baseNames  = {1:'COMBO', 2:'DOUBLE COMBO', 3:'TRIPLE COMBO'};
  const baseNextMins = {0:30, 1:60, 2:90, 3:120};
  const baseNextName = {0:'COMBO', 1:'DOUBLE COMBO', 2:'TRIPLE COMBO', 3:'MAX ×1'};

  const col = getComboColor(lvl);
  const hexColor = col ? col.hex : '#a3e635';
  const glowColor = col ? `${col.rgba}.7)` : 'rgba(163,230,53,.7)';

  if (lvl === 0) {
    const remaining = 30 - mins;
    const c1 = getComboColor(1);
    el.innerHTML = `<span style="font-size:9px;color:#555;">COMBO까지 <strong style="font-size:14px;color:${c1.hex};text-shadow:0 1px 2px ${c1.rgba}.7);">${remaining}분</strong></span>`;
    return;
  }

  if (lvl <= 3) {
    const remaining = baseNextMins[lvl] - mins;
    el.innerHTML = `
      <span style="font-weight:900;color:${hexColor};text-shadow:0 1px 3px ${glowColor};letter-spacing:.5px;animation:comboNamePulse 1.2s ease-in-out infinite alternate;display:inline-block;">${baseNames[lvl]}</span>
      <span style="font-size:9px;color:#555;margin:0 3px;">·</span>
      <span style="font-size:9px;color:#444;">${baseNextName[lvl]}까지 <strong style="font-size:14px;color:${hexColor};text-shadow:0 1px 2px ${glowColor};">${remaining}분</strong></span>`;
    return;
  }

  // MAX×N 단계 (lvl >= 4)
  const maxN = lvl - 3;
  if (maxN >= 100) {
    // MAX×100 최고 달성
    el.innerHTML = `<span style="font-weight:900;color:${hexColor};text-shadow:0 0 6px ${glowColor};animation:comboNamePulse 0.8s ease-in-out infinite alternate;letter-spacing:1px;display:inline-block;">⭐ MAX ×100 달성!</span>`;
    return;
  }
  // 다음 MAX 단계까지 남은 시간
  const nextMaxMins = (maxN + 1) * 60 + 60; // (maxN+1)시간 + 2시간 기준
  const targetMins = 120 + maxN * 60; // 2시간 + maxN*1시간
  const remaining = targetMins - mins;
  el.innerHTML = `
    <span style="font-weight:900;color:${hexColor};text-shadow:0 1px 3px ${glowColor};letter-spacing:.5px;animation:comboNamePulse 1.2s ease-in-out infinite alternate;display:inline-block;">MAX ×${maxN}</span>
    <span style="font-size:9px;color:#555;margin:0 3px;">·</span>
    <span style="font-size:9px;color:#444;">MAX ×${maxN+1}까지 <strong style="font-size:14px;color:${hexColor};text-shadow:0 1px 2px ${glowColor};">${remaining}분</strong></span>`;
}

const G={
  hp:MAX_HP, maxHp:MAX_HP, hours:0, zoneHours:0, spins:0,
  pvpScore:900,
  playedMinis:[],
  cocoGold:0,
  potion:0,
  fgPending:false,
  comboMins:0,      // 콤보 누적 생존시간 (사망 시 리셋)
  comboLevel:0,     // 0=없음 1=COMBO 2=DOUBLE 3=TRIPLE 4=MAX
  slotCombo:0,      // 코코넛 연속 당첨 횟수
  tutorialDone:false,
  tutorialFgDone:[],
  tutorialJpDone:false,
  starterGiven:false,
  newItemAlert:false,
  alertDismissed:{bag:false, enhance:false, codex:false, shop:false},
  deathReason:'',  // 사망 원인
  _fgCdInt:null,
  _jpCdInt:null,
  _gameoverTimer:null,
  isAuto:false,isSpinning:false,
  tension:false,tensionSym:null,tensionCols:[],isJPTension:false,
  emergRdy:false,turnsLeft:EMTURNS,
  over:false,reviveUsed:false,
  finalGrid:null,colStop:[true,true,true,true],
  dGrid:Array(COLS).fill(0).map(()=>Array(ROWS).fill(0).map(()=>SYM.find(s=>s.id==='coconut'))),
  winCells:[],tensionHL:[],fgWinCells:[],isJackpot:false,tensionConfirmed:false,
  // 장비 시스템
  inventory:[],
  equipped:{weapon:null,head:null,shoulder:null,chest:null,cape:null,
            leg:null,hand:null,ring:null,necklace:null,earring:null},
  enhanceStone:0,
  msg:'코코넛 무인도에 오신 걸 환영합니다!',msgType:'',
  animMsg:'생존시작 버튼을 눌러 탐험을 시작하세요.',
  popup:null,timeouts:[],animInterval:null,popupTimeout:null,spinCD:false,stopCD:false
};

function addT(fn,ms){const id=setTimeout(fn,ms);G.timeouts.push(id);return id;}
function clearTs(){G.timeouts.forEach(clearTimeout);G.timeouts=[];}
function clearPopT(){if(G.popupTimeout){clearTimeout(G.popupTimeout);G.popupTimeout=null;}}

function startAnim(){if(G.animInterval)clearInterval(G.animInterval);S.startSpin();G.animInterval=setInterval(()=>{G.dGrid=G.dGrid.map((col,ci)=>G.colStop[ci]?col:col.map(()=>rs()));renderGrid();},ANIM_D);}
function stopAnim(){if(G.animInterval){clearInterval(G.animInterval);G.animInterval=null;}S.stopSpin();}
function lockCol(ci){G.colStop[ci]=true;G.dGrid[ci]=G.finalGrid[ci].slice();S.colStop();renderGrid();}
function calcCocoHL(grid){const hl=[];for(let ci=0;ci<COLS;ci++)for(let ri=0;ri<ROWS;ri++)if(grid[ci]&&grid[ci][ri]&&grid[ci][ri].id==='coconut')hl.push({c:ci,r:ri});return hl;}
function calcTHL(sym,cols){
  const hl=[];
  // goldcoco 텐션: 해당 열의 모든 goldcoco 셀 하이라이트
  for(const ci of cols)for(let ri=0;ri<ROWS;ri++)
    if(G.finalGrid[ci]&&G.finalGrid[ci][ri]&&G.finalGrid[ci][ri].id==='goldcoco')hl.push({c:ci,r:ri});
  return hl;
}

// 프리게임 당첨 시 해당 심볼 전체 셀 계산
function calcFGHL(sym){
  const hl=[];
  for(let ci=0;ci<COLS;ci++)for(let ri=0;ri<ROWS;ri++)
    if(G.finalGrid[ci][ri]&&G.finalGrid[ci][ri].id===sym.id)hl.push({c:ci,r:ri});
  return hl;
}
function isFGW(ci,ri){return G.fgWinCells.some(w=>w.c===ci&&w.r===ri);}

function openFgPopup(){G.popup={type:'freegame'};renderPopup();clearPopT();G.popupTimeout=setTimeout(()=>{if(G.popup&&G.popup.type==='freegame')skipPopup();},POPUP_SKIP_MS);}
function skipPopup(){
  clearPopT();
  if(G._fgCdInt){clearInterval(G._fgCdInt);G._fgCdInt=null;}
  G.popup=null;G.msg='스킵. 탐험 계속.';G.msgType='';G.animMsg='탐험을 계속한다...';
  document.getElementById('popup').style.display='none';
  renderMsg();G.isAuto=true;renderCtrl();addT(runAuto,800);
}
// 잭팟 자동/수동 스킵
function _skipJackpot(){
  if(G._jpCdInt){clearInterval(G._jpCdInt);G._jpCdInt=null;}
  G.popup=null;document.getElementById('popup').style.display='none';
  G.msg='🌴 전설의 야자수... 다음에 또 만나자!';G.msgType='warning';
  G.animMsg='탐험을 계속한다.';
  G.isAuto=true;renderMsg();renderAnimMsg();renderCtrl();addT(runAuto,800);
}

function joinMini(mg){
  clearPopT();
  if(G._fgCdInt){clearInterval(G._fgCdInt);G._fgCdInt=null;}
  if(G._jpCdInt){clearInterval(G._jpCdInt);G._jpCdInt=null;}
  // 플레이 기록 - 진입 즉시 저장 (중단 후 재실행 시 플레이한 것으로 처리)
  if(mg!=='jackpot'){
    if(!G.playedMinis.includes(mg)) G.playedMinis.push(mg);
    const normalMGs = MINI_GAMES.filter(m=>m.mg!=='boss').map(m=>m.mg);
    if(normalMGs.every(m=>G.playedMinis.includes(m))) G.playedMinis=[];
    saveState(); // 중단 시에도 플레이 기록 유지
  }
  if(mg==='fishing') { startFishingMini();  return; }
  if(mg==='pvp')     { startPvpMini();      return; }
  if(mg==='boss')    { startBossMini();     return; }
  if(mg==='jackpot') { startJackpotMini();  return; }
  if(mg==='race')    { startRaceMini();     return; }
  if(mg==='cave')    { startDungeonMini();  return; }
  G.popup={type:'minigame',mg};renderPopup();
}

// 미니게임 광고 보상 팝업
function showAdRewardPopup(msg, sub='') {
  const el = document.createElement('div');
  el.style.cssText = `position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);
    z-index:99990;background:linear-gradient(135deg,rgba(0,60,20,.97),rgba(0,30,10,.98));
    border:2px solid #22c55e;border-radius:18px;padding:22px 28px;text-align:center;
    box-shadow:0 0 30px rgba(34,197,94,.5);font-family:var(--font);pointer-events:none;
    animation:adRewardPop .35s cubic-bezier(.34,1.56,.64,1) forwards;`;
  el.innerHTML = `
    <div style="font-size:15px;font-weight:900;color:#4ade80;margin-bottom:6px;">📺 광고 보상 지급!</div>
    <div style="font-size:20px;font-weight:900;color:#fff;margin-bottom:${sub?'6px':'0'};">${msg}</div>
    ${sub ? `<div style="font-size:11px;color:rgba(255,255,255,.55);">${sub}</div>` : ''}`;
  document.body.appendChild(el);
  if (!document.getElementById('ad-reward-style')) {
    const st = document.createElement('style');
    st.id = 'ad-reward-style';
    st.textContent = `@keyframes adRewardPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.5);}100%{opacity:1;transform:translate(-50%,-50%) scale(1);}}`;
    document.head.appendChild(st);
  }
  setTimeout(() => { el.style.transition='opacity .4s'; el.style.opacity='0'; setTimeout(()=>el.remove(),400); }, 2200);
}
// 보스 미니게임 종료 콜백
function _bossDone(won) {
  G.popup = null;
  G.isJackpot = false;
  G.isSpinning = false;
  G.fgPending = false;
  G.tension = false;
  G.isAuto = false;
  // 패배 후 본게임 HP가 0 이하면 사망 처리
  if (G.hp <= 0) {
    G.over = true;
    G.deathReason = 'normal';
    G.msg = '💀 보스원숭이에게 쓰러졌다!';
    G.msgType = 'danger';
    G.animMsg = '힘이 빠진다...';
    G.comboMins = 0; G.comboLevel = 0; G.slotCombo = 0;
    updateComboGlow();
    saveState();
    render();
    G.popup = {type:'gameover'};
    renderPopup();
    return;
  }
  G.msg = won
    ? '🏆 보스원숭이 공략 완료! 장비를 확인하세요!'
    : '💀 보스원숭이 공략 실패... 다시 도전하세요!';
  G.msgType = won ? 'success' : 'danger';
  G.animMsg = '자동탐험시작 버튼을 눌러 탐험을 재개하세요.';
  saveState();
  render();
  renderMsg(); renderAnimMsg(); renderCtrl();
}

function closeMini(){
  const mg=G.popup?.mg;
  // 동굴(cave)에서만 장비 지급 - 낚시/PVP는 자체 함수로 처리
  if(mg === 'cave'){
    const item = generateEquipment('hero');
    if(addToInventory(item)){
      setTimeout(()=>alert(`🎁 ${gradeIcon(item.grade)} ${item.name} 획득!`),300);
    }
  }
  G.popup=null;G.isJackpot=false;G.isSpinning=false;G.fgPending=false;G.tension=false;
  const popEl=document.getElementById('popup');
  if(popEl)popEl.style.display='none';
  G.msg='미니게임 종료. 자동탐험시작을 눌러 재개하세요.';G.msgType='info';
  G.animMsg='자동탐험시작 버튼을 눌러 탐험을 재개하세요.';
  saveState();renderMsg();renderAnimMsg();renderCtrl();
}



function applyResult(){
  const grid=G.finalGrid;const wins=findWins(grid);let gain=0;const msgs=[];let hasFG=false;
  G.winCells=[];G.tensionHL=[];G.isJackpot=false;
  for(const w of wins){
    if(w.type==='jackpot'){
      G.isJackpot=true;gain+=G.maxHp;G.winCells=calcCocoHL(grid);
      msgs.push('🌴 전설의 야자수 발견! 완전 회복!');
      // 잭팟도 코코넛 연속당첨 콤보 이어짐
      G.slotCombo = (G.slotCombo || 0) + 1;
      G._slotComboJustHit = true;
    }
    else if(w.type==='coconut'){
      const heal = w.cnt;
      gain += heal;
      G.winCells = calcCocoHL(grid);
      const stats = calcTotalStats();
      // 크리티컬 판정 (상한 50% 캡)
      const rawCrit = (stats.crit || 0);
      const critChance = Math.min(rawCrit, 50) / 100;
      const isCrit = Math.random() < critChance;
      // 공격력 기반 추가 획득 (atk ÷ 40)
      const atkBonus = (stats.atk || 0) / 40;
      const cocoBonus = (stats.cocoBonus || 0);
      let cocoEarned = w.cnt + cocoBonus + atkBonus;
      if (isCrit) {
        cocoEarned = cocoEarned * 1.5;
        G._lastCrit = true;
        msgs.push(`🥥 코코넛 ${w.cnt}개 → +${heal}HP ⚡ CRITICAL!`);
      } else {
        G._lastCrit = false;
        msgs.push(`🥥 코코넛 ${w.cnt}개 → +${heal}HP`);
      }
      cocoEarned = parseFloat(cocoEarned.toFixed(2));

      // 콤보 레벨별 매 당첨 추가 보너스
      const comboBonus = getComboBonus(G.comboLevel || 0);
      if (comboBonus > 0) cocoEarned = parseFloat((cocoEarned + comboBonus).toFixed(2));

      // 랭킹 보상: 생존력/PVP/무인도탈출 → 코코넛 추가
      const rr = APP._rankRewards || {};
      const rankCoco = (rr.power||0) + (rr.pvp||0) + (rr.escape||0);
      if (rankCoco > 0) cocoEarned = parseFloat((cocoEarned + rankCoco).toFixed(2));

      // 랭킹 보상: 코코넛보유량 랭킹(11지역) → HP 추가
      const rankHp = (APP.unlockedZone||1) >= 11 ? (rr.cocoHp||0) : 0;
      if (rankHp > 0) {
        G.hp = parseFloat(Math.min(G.maxHp||MAX_HP, (G.hp||0) + rankHp).toFixed(2));
      }

      // ── 슬롯 연속 당첨 콤보 ──────────────────
      G.slotCombo = (G.slotCombo || 0) + 1;
      const scInfo = getSlotComboInfo(G.slotCombo);
      if (scInfo.bonusHp > 0) {
        gain += scInfo.bonusHp;
        G.hp = parseFloat(Math.min(G.maxHp||MAX_HP, (G.hp||0) + scInfo.bonusHp).toFixed(2));
      }
      G._slotComboJustHit = true; // render 후 연출 트리거용

      G.cocoGold = (G.cocoGold || 0) + cocoEarned;
      G._lastCocoEarned = cocoEarned;
      if(!G.alertDismissed) G.alertDismissed = {};
      G.alertDismissed.shop = false;
      if (typeof renderNav === 'function') renderNav();
    }
    else if(w.type==='freegame'){hasFG=true;}
  }
  if(hasFG)gain+=FG_BASE_HP;
  const zone = APP.unlockedZone || 1;
  const def = calcTotalStats().def || 0;
  // 방어력 경감 적용 HP 감소량 (소수점 2자리)
  const spinCost = parseFloat(calcRealHpCost(zone, def).toFixed(2));
  const newHp=Math.max(0,Math.min(G.maxHp,G.hp-spinCost+gain));
  showFloat('-'+spinCost.toFixed(2),false);
  if(gain>0)setTimeout(()=>showFloat('+'+gain.toFixed(2),true),150);
  if(gain>0)S.hpUp();else S.hpDown();
  G.hp=newHp;G.hours++;G.zoneHours++;G.spins++;
  // 튜토리얼 중에는 comboMins 카운트 안함 (30분 시점에 강제 발동)
  if (G.tutorialDone) {
    G.comboMins = (G.comboMins||0) + 1;
  }

  // 콤보 레벨 체크
  const prevLevel = G.comboLevel || 0;
  const mins = G.comboMins || 0;
  // 레벨 계산: 1=30분, 2=60분, 3=90분, 4=MAX×1(120분), 5=MAX×2(180분)...
  let newLevel = 0;
  if (mins >= 30)  newLevel = 1;
  if (mins >= 60)  newLevel = 2;
  if (mins >= 90)  newLevel = 3;
  if (mins >= 120) newLevel = 4 + Math.floor((mins - 120) / 60); // MAX×1~
  newLevel = Math.min(newLevel, 103); // MAX×100 = level 103

  if (newLevel > prevLevel) {
    G.comboLevel = newLevel;
    const comboBonus = getComboBonus(newLevel);
    updateComboGlow();
    setTimeout(() => showComboEffect(newLevel, comboBonus), 200);
  } else if (newLevel === prevLevel && newLevel > 0) {
    updateComboGlow();
  }
  const rem=EMTURNS-(G.spins%EMTURNS);G.turnsLeft=rem===EMTURNS?EMTURNS:rem;
  if(G.spins%EMTURNS===0)G.emergRdy=true;
  saveState();updateBest();

  // ── 튜토리얼 30분 도달 체크 ──────────────────────────
  if(!G.tutorialDone && G.hours >= TUTORIAL_END_MIN){
    G.tutorialDone = true;
    G.isAuto = false;

    // 30분 달성 → 콤보1 강제 발동
    G.comboMins = 30;
    G.comboLevel = 1;
    updateComboGlow();
    setTimeout(() => showComboEffect(1, getComboBonus(1)), 200);
    render();

    // 콤보 연출 종료 후(2.7초) 실제 초기화 처리
    setTimeout(() => {
      G.playedMinis = [];
      G.zoneHours = 0;
      G.hours = 0;
      G.spins = 0;
      G._prevPower = null;
      G._showPowerDiff = false;
      G.inventory = [];
      G.cocoGold  = 0;
      G.pvpScore  = 900;
      APP.bestMins = 0;
      APP.codex = {};
      APP.codexBonus = {};
      G.equipped = {weapon:createStarterWeapon(),head:null,shoulder:null,chest:null,cape:null,
                    leg:null,hand:null,ring:null,necklace:null,earring:null};
      G.maxHp = MAX_HP + ((APP.codexBonus||{}).maxHp||0);
      updateMaxHp();
      G.hp = G.maxHp;
      saveState();
      render();
      if (typeof updateVirtualPlayers === 'function') updateVirtualPlayers();
      G.popup = {type:'tutorialEnd'};
      renderPopup();
    }, 2700);
    return;
  }

  // ── 튜토리얼 29분 잭팟 강제 ──────────────────────────
  if(!G.tutorialDone && !G.isJackpot && G.hours === TUTORIAL_FORCE_JACKPOT && !G.tutorialJpDone){
    G.tutorialJpDone = true;
    const coco = SYM.find(s=>s.id==='coconut');
    if(coco){
      for(let ci=0;ci<COLS;ci++)
        for(let ri=0;ri<ROWS;ri++)
          G.finalGrid[ci][ri] = coco;
      G.dGrid = G.finalGrid.map(c=>c.slice());
    }
    // 잭팟 재판정 + gain에 즉시 반영
    const jackpotWins = findWins(G.finalGrid);
    const jw = jackpotWins.find(w=>w.type==='jackpot');
    if(jw){
      G.isJackpot=true;
      gain += G.maxHp;
      G.winCells = calcCocoHL(G.finalGrid);
      // newHp를 잭팟 gain 포함해서 재계산
      const zone2 = APP.unlockedZone || 1;
      const def2  = calcTotalStats().def || 0;
      const spinCost2 = parseFloat(calcRealHpCost(zone2, def2).toFixed(2));
      G.hp = Math.max(0, Math.min(G.maxHp, G.hp - spinCost2 + gain));
    }
  }
  if(newHp<=0){
    G.over=true; G.isAuto=false; G.msg='사망!'; G.msgType='danger'; G.animMsg='힘이 빠진다...';
    G.deathReason='normal';
    // 콤보 리셋
    G.comboMins = 0; G.comboLevel = 0;
    G.slotCombo = 0;
    updateComboGlow();
    // 타이머 패널티 (튜토리얼 제외)
    if (G.tutorialDone) {
      const curZone = APP.unlockedZone || 1;
      G.zoneHours = (G.zoneHours||0) + getDeathTimerPenalty(curZone);
    }
    clearTs(); clearTimeout(G._gameoverTimer); G._gameoverTimer = null;
    render();
    G.popup = {type:'gameover'};
    renderPopup();
    return;
  }
  if(G.isJackpot){
    G.isAuto=false;S.bigWin();
    G.msg='🌴 전설의 야자수 발견! 완전 회복!';G.msgType='warning';
    G.animMsg='전설의 야자수를 발견했다! 믿을 수 없다!';
    render();showJackpotEffect();
    // 잭팟 콤보 연출
    if (G._slotComboJustHit) {
      G._slotComboJustHit = false;
      if (G.slotCombo > 0) setTimeout(() => showSlotComboEffect(G.slotCombo), 200);
    }
    addT(()=>{if(!G.over){G.popup={type:'jackpot'};renderPopup();}},POPUP_DELAY);return;
  }
  if(hasFG){
    // 코코넛 없이 프리게임만 당첨 → 콤보 리셋
    if (!wins.find(w=>w.type==='coconut')) G.slotCombo = 0;
    G.fgWinCells=[];
    for(let ci=0;ci<COLS;ci++)for(let ri=0;ri<ROWS;ri++)
      if(grid[ci][ri]&&grid[ci][ri].id==='goldcoco')G.fgWinCells.push({c:ci,r:ri});
    G.isAuto=false;S.bigWin();G.fgPending=true;
    G.msg='⭐ 골드코코넛 당첨! HP +'+FG_BASE_HP;G.msgType='warning';
    G.animMsg='황금빛 코코넛이 쏟아진다! 미니게임을 선택하라!';
    render();
    // 코코넛도 동시 당첨됐으면 콤보 연출 먼저 표시
    if (G._slotComboJustHit) {
      G._slotComboJustHit = false;
      if (G.slotCombo > 0) setTimeout(() => showSlotComboEffect(G.slotCombo), 150);
    }
    addT(()=>{if(!G.over){G.fgPending=false;G.popup={type:'freegame'};renderPopup();}},FG_POPUP_DELAY);return;
  }
  if(wins.find(w=>w.type==='coconut'))S.win(gain);
  else if(!wins.find(w=>w.type==='jackpot') && !hasFG) {
    // 코코넛 미당첨 → 무조건 리셋
    G.slotCombo = 0;
  }
  G.msg=msgs.length?msgs.join(' · '):'아무것도 발견하지 못했다';
  G.msgType=gain>0?'success':'';
  G.animMsg=gain>0?`+${gain}HP! 계속 탐험한다.`:'아무것도 없었다... 계속 탐험한다.';
  render();
  // 슬롯 연속 콤보 연출
  if (G._slotComboJustHit) {
    G._slotComboJustHit = false;
    if (G.slotCombo > 0) setTimeout(() => showSlotComboEffect(G.slotCombo), 150);
  }
  // 크리티컬 연출
  if (G._lastCrit && G._lastCocoEarned) {
    setTimeout(() => showCriticalEffect(G._lastCocoEarned), 200);
    G._lastCrit = false;
  }
  if(G.isAuto)addT(runAuto,SPIN_CD);
}

function handleTension(t){
  G.tension=true;G.tensionSym=t.sym;G.tensionCols=t.cols;G.isJPTension=t.isJP;
  G.tensionConfirmed=true; // goldcoco는 1~3열 전부 있으면 항상 확정
  S.startTension();startFlash();
  // 진동 효과 (모바일)
  if(navigator.vibrate)navigator.vibrate([100,50,100,50,200]);
  G.tensionHL=calcTHL(t.sym,t.cols);
  // 텐션 오버레이 효과
  showTensionEffect(t.isJP);
  G.msg=t.isJP?'🌴 전설의 야자수?! 마지막 열 주목!!':'⭐⭐⭐ 골드코코넛!! 마지막 열 주목!';
  G.msgType='warning';
  G.animMsg=t.isJP?'전설의 야자수가 느껴진다..! 마지막 한 칸!!':'황금빛이 느껴진다..!! 마지막 한 칸!!';
  renderMsg();renderAnimMsg();renderCtrl();renderGrid();
}

// 텐션 화면 효과 (빨간/황금 테두리 + 어두워짐)
function showTensionEffect(isJP){
  document.querySelectorAll('.tension-fx').forEach(e=>e.remove());
  const ov=document.createElement('div');
  ov.className='tension-fx';
  const clr=isJP?'rgba(251,191,36,.25)':'rgba(220,38,38,.22)';
  const bClr=isJP?'rgba(251,191,36,.9)':'rgba(220,38,38,.9)';
  ov.style.cssText=`position:fixed;inset:0;z-index:50;pointer-events:none;
    box-shadow:inset 0 0 60px ${clr};
    border:3px solid ${bClr};
    border-radius:inherit;
    animation:tensionVignette .5s ease-in-out infinite alternate;`;
  const screenGame=document.getElementById('screen-game');
  if(screenGame)screenGame.appendChild(ov);
}
function hideTensionEffect(){document.querySelectorAll('.tension-fx').forEach(e=>e.remove());}
function endSpin(){
  G.tension=false;G.tensionHL=[];G.tensionSym=null;G.isSpinning=false;
  stopFlash();S.stopTension();hideTensionEffect();
  stopAnim();
  G.colStop=[true,true,true,true];
  G.dGrid=G.finalGrid.map(col=>col.slice());applyResult();renderGrid();renderCtrl();
}
function runAuto(){if(!G.isAuto||G.over||G.popup)return;doSpin();}
function doSpin(){
  if(G.isSpinning||G.over||G.popup)return;
  G.isSpinning=true;G.colStop=[false,false,false,false];
  G.winCells=[];G.tensionHL=[];G.fgWinCells=[];G.isJackpot=false;G.tension=false;G.tensionConfirmed=false;
  G.msg='탐험 중...';G.msgType='';G.animMsg='어딘가에 코코넛이 있을지도...';
  // ── 잭팟 판정: 스핀 시작 전에 결정 → 처음부터 코코넛 그리드 생성
  const coco = SYM.find(s=>s.id==='coconut');
  const grid = G.finalGrid = (Math.random() < JACKPOT_RATE)
    ? Array(COLS).fill(null).map(()=>Array(ROWS).fill(coco))
    : mkG();
  G.dGrid=G.dGrid.map(col=>col.map(()=>rs()));
  startAnim();renderCtrl();
  addT(()=>lockCol(0),COL_D);
  addT(()=>lockCol(1),COL_D*2);
  addT(()=>{lockCol(2);const t=getTension([grid[0],grid[1],grid[2],Array(ROWS).fill(null)]);if(t.yes){handleTension(t);addT(()=>{if(G.tension)endSpin();},TAUT);}else addT(endSpin,COL_D);},COL_D*3);
}
function doManConfirm(){if(!G.tension)return;clearTs();endSpin();}

// 즉시멈춤: 자동탐험 스핀 중 모든 열 즉시 정지 → 결과 바로 표시
function doInstantStop(){
  if(!G.isSpinning||!G.isAuto||G.tension||G.stopCD||G.over||G.popup)return;
  // 쿨타임 2초 설정
  G.stopCD=true;
  setTimeout(()=>{G.stopCD=false;renderCtrl();},2000);
  // 모든 타이머 취소 후 즉시 결과 표시
  clearTs();
  endSpin();
}
// 광고 부활 (패널티 없음)
function doReviveAd(){
  if(!G.tutorialDone){ doReviveFree(); return; }
  if(G.reviveUsed){ return; }
  G.reviveUsed = true;
  _doRevive('📺 광고 시청 완료! 패널티 없이 최대체력으로 부활!');
}

// 코코넛 부활 (50,000코코 차감)
function doReviveCoco(){
  if(!G.tutorialDone){ doReviveFree(); return; }
  const cost = typeof REVIVE_COCO_COST !== 'undefined' ? REVIVE_COCO_COST : 50000;
  if((G.cocoGold||0) < cost) return;
  G.cocoGold = Math.max(0, (G.cocoGold||0) - cost);
  _doRevive(`🥥 코코넛 ${cost.toLocaleString()}개 소모! 최대체력으로 부활!`);
}

// 공통 부활 처리
function _doRevive(msg){
  clearTs();clearPopT();stopAnim();stopFlash();S.stopTension();S.stopSpin();
  clearTimeout(G._gameoverTimer);G._gameoverTimer=null;
  G.emergRdy=false;G.turnsLeft=EMTURNS;G.isSpinning=false;G.isAuto=false;
  G.tension=false;G.over=false;G.popup=null;G.winCells=[];G.tensionHL=[];
  G.isJackpot=false;G.spinCD=false;G.colStop=[true,true,true,true];G.fgPending=false;
  G.maxHp = MAX_HP + ((APP.codexBonus||{}).maxHp||0);
  updateMaxHp();
  G.hp = G.maxHp;
  G.msg = msg; G.msgType = 'success';
  G.animMsg = '생존시작 버튼을 눌러 탐험을 재개하세요.';
  const coco=SYM.find(s=>s.id==='coconut');
  G.dGrid=Array(COLS).fill(0).map(()=>Array(ROWS).fill(coco));
  saveState();render();
}

// 튜토리얼 무패널티 부활
function doReviveFree(){
  clearTs();clearPopT();stopAnim();stopFlash();S.stopTension();S.stopSpin();
  clearTimeout(G._gameoverTimer);G._gameoverTimer=null;
  G.emergRdy=false;G.turnsLeft=EMTURNS;G.isSpinning=false;G.isAuto=false;
  G.tension=false;G.over=false;G.popup=null;G.winCells=[];G.tensionHL=[];
  G.isJackpot=false;G.spinCD=false;G.colStop=[true,true,true,true];G.fgPending=false;
  G.maxHp = MAX_HP + ((APP.codexBonus||{}).maxHp||0);
  updateMaxHp(); G.hp = G.maxHp;
  G.msg = '다시 도전! 튜토리얼 구간은 패널티 없음'; G.msgType = 'success';
  G.animMsg = '생존시작 버튼을 눌러 탐험을 시작하세요.';
  const coco=SYM.find(s=>s.id==='coconut');
  G.dGrid=Array(COLS).fill(0).map(()=>Array(ROWS).fill(coco));
  saveState();render();
}


// YOU DIED 전체화면 연출
function showYouDiedScreen(onConfirm) {
  const el = document.createElement('div');
  el.id = 'you-died-screen';
  el.style.cssText = `position:fixed;inset:0;z-index:99999;background:#000;
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    opacity:0;transition:opacity 1.2s ease;font-family:var(--font);`;
  el.innerHTML = `
    <div style="text-align:center;">
      <div style="font-size:64px;font-weight:900;color:#c00;letter-spacing:12px;
        text-shadow:0 0 40px rgba(200,0,0,.8),0 0 80px rgba(200,0,0,.4);
        animation:youDiedPulse 2s ease-in-out infinite alternate;margin-bottom:20px;">YOU DIED</div>
      <div style="font-size:18px;color:rgba(255,255,255,.6);margin-bottom:48px;font-style:italic;">모든 것을 잃었다...</div>
      <button onclick="document.getElementById('you-died-screen').remove();(${onConfirm.toString()})()"
        style="padding:14px 36px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);
        border-radius:10px;color:rgba(255,255,255,.85);font-size:16px;font-weight:700;cursor:pointer;
        font-family:var(--font);letter-spacing:1px;">다시 시작하기</button>
    </div>`;
  document.body.appendChild(el);
  // 애니메이션 삽입
  if(!document.getElementById('you-died-style')){
    const st = document.createElement('style');
    st.id = 'you-died-style';
    st.textContent = `@keyframes youDiedPulse{0%{text-shadow:0 0 40px rgba(200,0,0,.8);} 100%{text-shadow:0 0 80px rgba(255,0,0,1),0 0 120px rgba(200,0,0,.6);}}`;
    document.head.appendChild(st);
  }
  setTimeout(() => { el.style.opacity = '1'; }, 50);
}

// 전체 초기화 (YOU DIED)
function doHardReset(){
  showYouDiedScreen(doHardResetConfirmed);
}
function doHardResetConfirmed(){
  clearTs();clearPopT();stopAnim();stopFlash();S.stopTension();S.stopSpin();
  clearTimeout(G._gameoverTimer);G._gameoverTimer=null;

  // 최고기록 저장 후 초기화
  const curRank = calcSurvivalRank(G.hours);
  if(curRank !== null && (!APP.bestRank || curRank < APP.bestRank)) APP.bestRank = curRank;
  if(G.hours > APP.bestMins) APP.bestMins = G.hours;
  APP.totalMins = (APP.totalMins || 0) + (G.hours || 0);
  if((G.pvpScore||0) > (APP.bestPvpScore||0)) APP.bestPvpScore = G.pvpScore||0;
  if(typeof calcPowerRank==='function'){
    const pw = typeof calcTotalStats==='function' ? calcTotalStats() : {};
    const myPow = typeof calcPower==='function' ? calcPower(pw) : 0;
    const pRank = typeof calcPowerRank==='function' ? calcPowerRank(myPow) : null;
    if(pRank !== null && (!APP.bestPowerRank || pRank < APP.bestPowerRank)) APP.bestPowerRank = pRank;
  }
  if((APP.bestFishScore||0) > 0) {} // 낚시 최고기록 유지

  // 전체 초기화
  G.hp = MAX_HP; G.maxHp = MAX_HP;
  G.hours = 0; G.zoneHours = 0; G.spins = 0;
  G.cocoGold = 0; G.potion = 0; G.enhanceStone = 0;
  G.pvpScore = 900;
  G.inventory = [];
  G.equipped = {weapon:null,head:null,shoulder:null,chest:null,cape:null,leg:null,hand:null,ring:null,necklace:null,earring:null};
  G.comboMins=0; G.comboLevel=0; G.slotCombo=0;
  G.playedMinis=[]; G.tutorialJpDone=false;
  G.emergRdy=false; G.turnsLeft=EMTURNS;
  G.isSpinning=false; G.isAuto=false;
  G.tension=false; G.over=false; G.popup=null;
  G.winCells=[]; G.tensionHL=[];
  G.isJackpot=false; G.spinCD=false;
  G.colStop=[true,true,true,true]; G.fgPending=false;
  G.reviveUsed=false;
  G._prevPower=null; G._showPowerDiff=false;

  // 랭킹 초기화
  APP.unlockedZone = 1;
  APP.zoneRecords = {};
  APP.escapeTotalMins = null;
  APP.bestRank = null;
  APP.bestPvpRank = null;
  APP.bestPowerRank = null;

  // 도감 유지, 최고기록 유지 (bestMins, totalMins, bestFishScore, bestPvpScore)
  updateComboGlow();
  G.maxHp = MAX_HP + ((APP.codexBonus||{}).maxHp||0);
  updateMaxHp(); G.hp = G.maxHp;
  G.equipped.weapon = createStarterWeapon();
  G.msg = '새로운 생존을 시작합니다.'; G.msgType = 'info';
  G.animMsg = '생존시작 버튼을 눌러 탐험을 시작하세요.';
  const coco=SYM.find(s=>s.id==='coconut');
  G.dGrid=Array(COLS).fill(0).map(()=>Array(ROWS).fill(coco));
  localStorage.removeItem('coco_game');
  saveState();
  showScreen('game',()=>{ initSlotScreen(); render(); },300);
}

// 하위호환 유지
function doRestart(withPenalty){
  if(!G.tutorialDone){ doReviveFree(); return; }
  if(!withPenalty){ doReviveAd(); } else { doHardReset(); }
}
function useEmerg(){
  if(!G.potion||G.over)return;
  const healAmt = Math.floor((G.maxHp||MAX_HP) * POTION_HP_PCT);
  showFloat('+'+healAmt, true); S.hpUp();
  G.hp = Math.min(G.maxHp, G.hp + healAmt);
  G.potion = Math.max(0, (G.potion||0) - 1);
  G.msg = `💊 응급치료! HP +${healAmt} (최대체력 20% 회복)`; G.msgType='success'; G.animMsg='응급 치료 완료!';
  saveState(); render();
}

// ── 렌더링 ────────────────────────────────────────────────
function hpClr(){return(G.hp/(G.maxHp||MAX_HP))>0.30?'success':'danger';}
function isCW(ci,ri){return G.winCells.some(w=>w.c===ci&&w.r===ri);}
function isTH(ci,ri){return G.tensionHL.some(h=>h.c===ci&&h.r===ri);}

function renderGrid(){
  const el=document.getElementById('sg');if(!el)return;let h='';
  for(let ci=0;ci<COLS;ci++){
    for(let ri=0;ri<ROWS;ri++){
      const win=isCW(ci,ri),tens=G.tension&&ci===3,th=isTH(ci,ri);
      const sym=G.dGrid[ci]?G.dGrid[ci][ri]:null;const stopped=G.colStop[ci];const symId=sym?sym.id:null;
      let bg,bd,cls='sc',op='';
      if(win&&G.isJackpot){cls='sc jp-hl';}
      else if(win){bg=SYMCLR.cocoWin.bg;bd=`2px solid ${SYMCLR.cocoWin.bd}`;}
      else if(isFGW(ci,ri)){cls='sc sym-hl';}
      else if(tens){cls='sc tens-pulse';bg='rgba(185,28,28,.22)';bd='2px solid rgba(220,38,38,.80)';}
      else if(th&&G.tensionConfirmed){cls='sc sym-hl';}
      else if(symId==='goldcoco'&&stopped){bg=SYMCLR.goldcoco.bg;bd=`1.5px solid ${SYMCLR.goldcoco.bd}`;}
      else{bg=UNIFORM.bg;bd=`0.5px solid ${UNIFORM.bd}`;}

      // 텐션 중 0~2열: goldcoco는 선명하게, 나머지는 반투명
      if(G.tension&&ci<3&&symId!=='goldcoco') op='opacity:.15;filter:blur(0.8px);transition:opacity .25s,filter .25s;';
      h+=`<div class="${cls}" style="grid-column:${ci+1};grid-row:${ri+1};background:${bg};border:${bd};${op}">${symIcon(sym)}</div>`;
    }
  }
  el.innerHTML=h;
}

function renderMsg(){
  const el=document.getElementById('mb');if(!el)return;
  const t=G.msgType;
  el.style.background ='var(--cb)';       // 항상 흰색
  el.style.borderColor='var(--cb-t)';
  el.style.color      =t?`var(--ct-${t})`:'var(--ct-2)';
  el.textContent=G.msg;
}

function renderHP(){
  const el=document.getElementById('hb');if(!el)return;
  const maxHp=G.maxHp||MAX_HP;
  const pct=Math.max(0,G.hp/maxHp*100),c=hpClr();
  const txtColor=c==='success'?'rgba(255,255,255,.95)':'rgba(255,255,255,.95)';

  // 스탯 표시 업데이트
  const statEl = document.getElementById('hp-stat-disp');
  if (statEl) {
    const s = calcTotalStats();
    statEl.innerHTML = `⚔️${Math.floor(s.atk||0)} &nbsp;🛡️${Math.floor(s.def||0)} &nbsp;💥${Math.floor(s.crit||0)}%`;
  }
  el.innerHTML=`
    <div style="height:36px;border-radius:10px;background:var(--cbp);border:2px solid var(--cb-${c});overflow:hidden;position:relative;box-shadow:inset 0 2px 4px rgba(0,0,0,.1);">
      <div style="height:100%;width:${pct}%;background:var(--cb-${c}-bg);border-radius:0;transition:width .35s,background .3s;position:relative;">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.15) 0%,transparent 100%);border-radius:0;"></div>
      </div>
      <!-- 수치 바 안쪽 가운데 표시 -->
      <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
        font-size:36px;font-weight:900;font-family:'Arial Black','Malgun Gothic',sans-serif;
        color:${txtColor};text-shadow:none;letter-spacing:0;line-height:1;">
        ${fmtDecimal(G.hp)} / ${maxHp}
      </div>
      ${G.hp<=Math.floor(maxHp*0.2)&&G.hp>0
        ?`<div style="position:absolute;right:6px;top:50%;transform:translateY(-50%);font-size:9px;font-weight:700;color:#ff4444;white-space:nowrap;" class="bl">💊 물약구입 후 응급치료 가능!</div>`:''}
    </div>`;
}

function renderStats(){
  const s=document.getElementById('st');if(!s)return;

  const zoneHours = G.zoneHours || 0;

  // 생존시간 카드 업데이트
  const timeCard = s.children[0];
  if(timeCard){
    const labelEl = timeCard.children[0];
    const valEl   = timeCard.children[1];
    if(labelEl) labelEl.textContent = '생존 시간';
    if(valEl){
      valEl.style.color = 'var(--ct-1)';
      valEl.style.fontSize = '20px';
      valEl.innerHTML = fmtTime(zoneHours);
    }
  }

  const myPow=calcPower(calcTotalStats());
  const powEl=s.children[1].children[1];

  // 생존력 변동 표시
  const prevPow = G._prevPower ?? myPow;
  const diff = myPow - prevPow;
  let powHtml = myPow.toLocaleString();
  if (G._showPowerDiff && diff !== 0) {
    const arrow = diff > 0 ? '▲' : '▼';
    const color = diff > 0 ? '#22c55e' : '#ef4444';
    powHtml = `${myPow.toLocaleString()} <span style="font-size:10px;color:${color};font-weight:700;">${arrow}${Math.abs(diff).toLocaleString()}</span>`;
  }
  powEl.innerHTML = powHtml;
  powEl.style.color='var(--ct-1)';

  // 3번째 카드: 코코넛 재화 표시 + 변동 애니메이션
  const cocoEl = document.getElementById('coco-zone-disp');
  const curCoco = G.cocoGold || 0;
  if (cocoEl) {
    const prevCoco = G._prevCoco ?? curCoco;
    const cocoDiff = curCoco - prevCoco;
    const isUp = cocoDiff > 0;
    cocoEl.innerHTML = fmtDecimal(curCoco);
    // 크리티컬 발동 시엔 크리티컬 팝업만 표시 (갈색 float 억제)
    if (Math.abs(cocoDiff) >= 0.01 && G._prevCoco !== undefined && !G._lastCrit) {
      const hpZone = document.getElementById('cocoFloatZone');
      if (hpZone) {
        const floatEl = document.createElement('div');
        floatEl.style.cssText = `position:absolute;font-size:48px;font-weight:900;color:#a0522d;pointer-events:none;animation:floatUp 1.6s ease-out forwards;left:50%;transform:translateX(-50%);white-space:nowrap;`;
        floatEl.innerHTML = `${isUp?'+':'-'}${fmtDecimal(Math.abs(cocoDiff))}🥥`;
        hpZone.appendChild(floatEl);
        setTimeout(()=>floatEl.remove(), 1700);
      }
    }
    G._prevCoco = curCoco;
  }

  // 슬롯 위 현재지역 표시
  const zone = getZoneById(getCurrentZoneId());
  const zoneEl = document.getElementById('zone-display');
  if (zoneEl) zoneEl.textContent = `${zone.emoji} ${zone.id}지역 - ${zone.name}`;
  updateZoneBg(zone.id);

  // 다음 지역 진행도 표시
  const progEl = document.getElementById('zone-progress');
  if (progEl) {
    const nextZone = ZONES.find(z => z.id === zone.id + 1);
    if (nextZone && nextZone.unlockCoco > 0) {
      const floorCoco = Math.floor(curCoco);
      const need = Math.max(0, nextZone.unlockCoco - floorCoco);
      progEl.textContent = need > 0 ? `다음지역까지 🥥 ${need.toLocaleString()}개 필요` : `🔓 해금가능!`;
      progEl.style.color = need === 0 ? '#22c55e' : '#ffe44d';
    } else {
      progEl.textContent = zone.id >= 11 ? '🌀 최고지역!' : '';
    }
  }

  // 코코넛 해금 조건 체크 (Math.floor로 비교)
  if (G.tutorialDone && !G._zoneUnlockChecking) {
    const nextZoneId = (APP.unlockedZone||1) + 1;
    const nextZone = ZONES.find(z => z.id === nextZoneId);
    if (nextZone && nextZone.unlockCoco > 0 && Math.floor(G.cocoGold||0) >= nextZone.unlockCoco) {
      G._zoneUnlockChecking = true;
      setTimeout(() => {
        G._zoneUnlockChecking = false;
        if (Math.floor(G.cocoGold||0) >= nextZone.unlockCoco) {
          // 프리게임 당첨 중이면 무시하고 지역메뉴로 이동
          G.fgPending = false;
          G.popup = null;
          openSub('map');
        }
      }, 500);
    }
  }
}

function renderAnimMsg(){const el=document.getElementById('am');if(el)el.textContent=G.animMsg;}

function renderCtrl(){
  const ab=document.getElementById('ba'),mb=document.getElementById('bm'),eb=document.getElementById('be');if(!ab)return;

  // ── 자동탐험 버튼 ──────────────────────────────────────
  if(G.isAuto){
    ab.textContent='⏹ 탐험중단';
    ab.style.background ='rgba(251,146,60,.18)';
    ab.style.borderColor='rgba(251,146,60,.5)';
    ab.style.color      ='#c2410c';
  }else{
    ab.textContent='▶ 자동탐험시작';
    ab.style.background ='rgba(34,197,94,.15)';
    ab.style.borderColor='rgba(34,197,94,.45)';
    ab.style.color      ='#15803d';
  }
  ab.disabled=G.over||G.popup!=null||G.fgPending;

  // ── 즉시멈춤 버튼 ────────────────────────────────────────
  if(G.tension){
    // 텐션 중 → 여기를 터치! (기존 유지)
    mb.innerHTML='여기를 터치!';
    mb.style.background ='#991b1b';
    mb.style.borderColor='#7f1d1d';
    mb.style.color      ='white';
    mb.className='bb btn-flash';
    mb.disabled=false;
  }else if(G.stopCD){
    // 쿨타임 중 → 비활성
    mb.innerHTML='⏹ 즉시멈춤';
    mb.style.background ='var(--cbp)';
    mb.style.borderColor='var(--cb-2)';
    mb.style.color      ='var(--ct-2)';
    mb.className='bb';
    mb.disabled=true;
  }else if(G.isSpinning&&G.isAuto){
    // 자동탐험 스핀 중 → 즉시멈춤 활성
    mb.innerHTML='⏹ 즉시멈춤';
    mb.style.background ='var(--cb)';
    mb.style.borderColor='var(--cb-2)';
    mb.style.color      ='var(--ct-1)';
    mb.className='bb';
    mb.disabled=false;
  }else{
    // 그 외 → 비활성
    mb.innerHTML='⏹ 즉시멈춤';
    mb.style.background ='var(--cbp)';
    mb.style.borderColor='var(--cb-2)';
    mb.style.color      ='var(--ct-2)';
    mb.className='bb';
    mb.disabled=true;
  }

  // ── 응급치료 (물약 보유 시 활성) ──────────────────────
  const hasPotion = G.potion > 0;
  eb.disabled = !hasPotion || G.over;
  if(hasPotion){
    eb.style.background ='var(--cb)';
    eb.style.borderColor='var(--ct-danger)';
    eb.style.color      ='var(--ct-danger)';
    eb.className='bb btn-flash';
  }else{
    eb.style.background ='var(--cb)';
    eb.style.borderColor='var(--cb-2)';
    eb.style.color      ='var(--ct-2)';
    eb.className='bb';
  }
  eb.innerHTML='💊 응급치료가능<div style="font-size:9px;margin-top:1px;color:inherit;opacity:.7">'+(hasPotion?`물약 보유중 (${G.potion}/${POTION_MAX})`:'물약없음(상점)')+'</div>';
}

function renderPopup(){
  let el=document.getElementById('popup');
  // popup 요소가 없으면 body에 직접 생성 (gameover 등 긴급 상황 대비)
  if(!el&&G.popup){
    el=document.createElement('div');
    el.id='popup';
    el.style.cssText='display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.55);align-items:center;justify-content:center;z-index:9999;backdrop-filter:blur(4px);';
    const inner=document.createElement('div');
    inner.style.cssText='background:var(--cb);border:0.5px solid var(--cb-2);border-radius:14px;padding:22px;max-width:300px;width:92%;text-align:center;box-shadow:0 8px 32px rgba(0,0,0,.15);';
    el.appendChild(inner);
    document.body.appendChild(el);
  }
  if(!el)return;
  if(!G.popup){el.style.display='none';return;}
  el.style.display='flex';
  const inner=el.children[0];const p=G.popup;
  if(p.type==='freegame'){
    const played = G.playedMinis || [];
    const bossActive = G.tutorialDone && Math.random() < 0.20;
    const normalMGs = MINI_GAMES.filter(m=>m.mg!=='boss');
    const bossMG    = MINI_GAMES.find(m=>m.mg==='boss');
    // B4-3: 11지역은 자유 미니게임 (로테이션 무시)
    const is11Zone = (APP.unlockedZone||1) >= 11;

    // 보스 출현 시 WARNING 연출
    if (bossActive) {
      const warn = document.createElement('div');
      warn.style.cssText = `position:fixed;inset:0;z-index:10000;display:flex;align-items:center;
        justify-content:center;pointer-events:none;background:rgba(0,0,0,.0);`;
      warn.innerHTML = `<div style="text-align:center;animation:warnPop 1.8s ease-out forwards;">
        <div style="font-size:18px;font-weight:900;color:#ff3300;letter-spacing:6px;
          text-shadow:0 0 20px #ff0000,0 0 40px #ff4400;margin-bottom:8px;">⚠️ WARNING ⚠️</div>
        <div style="font-size:26px;font-weight:900;color:#ff6600;letter-spacing:3px;
          text-shadow:0 0 16px #ff4400,0 0 30px #ff8800;">보스원숭이 출현!</div>
      </div>`;
      document.body.appendChild(warn);
      setTimeout(() => warn.remove(), 1800);
    }

    const mkBtn = (m, active) => {
      const isDone = !active && played.includes(m.mg);
      const isBossBtn = m.mg === 'boss';
      // 버튼 배경색: 보스=진빨강, 나머지=진초록, 비활성=어두운 회색
      const activeBg   = isBossBtn ? '#7f1d1d' : '#14532d';
      const activeBd   = isBossBtn ? '#ef4444' : '#22c55e';
      const glowColor  = isBossBtn ? 'rgba(239,68,68,.9)' : 'rgba(34,197,94,.9)';
      const glowColor2 = isBossBtn ? 'rgba(239,68,68,.4)' : 'rgba(34,197,94,.4)';
      const flashAnim  = isBossBtn ? 'fgBtnFlash_boss' : 'fgBtnFlash_green';
      const flashStyle = active && !isDone ? `animation:${flashAnim} 0.7s infinite;` : '';

      return `
      <button onclick="${(active&&!isDone)?'joinMini(\''+m.mg+'\')':''}" class="pop-btn"
        ${(!active||isDone)?'disabled':''}
        style="display:flex;align-items:center;gap:8px;padding:10px 12px;
          background:${isDone?'rgba(255,255,255,.05)':active?activeBg:'rgba(255,255,255,.05)'};
          border:1.5px solid ${isDone?'rgba(255,255,255,.1)':active?activeBd:'rgba(255,255,255,.1)'};
          color:white;
          opacity:${active&&!isDone?'1':'0.35'};
          cursor:${active&&!isDone?'pointer':'not-allowed'};
          border-radius:10px;
          ${flashStyle}">
        <span style="font-size:22px">${m.icon}</span>
        <div style="text-align:left;flex:1;">
          <div style="font-size:13px;font-weight:800;color:white;">${m.name}${isDone?' ✅':''}${isBossBtn&&!active?' 🔒':''}</div>
          <div style="font-size:10px;color:rgba(255,255,255,.75);margin-top:2px;">
            ${isDone?'이미 플레이함':active?'🎁 '+m.reward:isBossBtn?'프리게임 당첨시 20% 확률 출현':'🎁 '+m.reward}
          </div>
        </div>
      </button>`;
    };

    const normalBtns = normalMGs.map(m=>mkBtn(m, is11Zone || (!bossActive && !played.includes(m.mg)))).join('');
    const bossBtn    = bossMG ? mkBtn(bossMG, bossActive) : '';

    const remaining = normalMGs.filter(m=>!played.includes(m.mg)).length;
    const cycleInfo = !is11Zone && played.length > 0
      ? `<div style="font-size:10px;color:rgba(255,255,255,.5);margin-bottom:6px;">🔄 이번 사이클: ${played.filter(m=>m!=='boss').length}/${normalMGs.length} 완료 · 남은 선택 ${remaining}개</div>`
      : is11Zone ? `<div style="font-size:10px;color:rgba(255,200,100,.7);margin-bottom:6px;">🌀 11지역 — 미니게임 자유 선택 가능!</div>`
      : '';

    inner.style.background = 'linear-gradient(160deg,#2d1200,#1a0900)';
    inner.style.border = '1.5px solid #7a3f00';
    inner.innerHTML=`
      <style>
        @keyframes fgBtnFlash_green{
          0%,100%{box-shadow:0 0 0 rgba(34,197,94,0);}
          50%{box-shadow:0 0 16px rgba(34,197,94,.9),0 0 32px rgba(34,197,94,.45),inset 0 0 8px rgba(34,197,94,.2);}
        }
        @keyframes fgBtnFlash_boss{
          0%,100%{box-shadow:0 0 0 rgba(239,68,68,0);}
          50%{box-shadow:0 0 20px rgba(239,68,68,.95),0 0 40px rgba(239,68,68,.5),inset 0 0 10px rgba(239,68,68,.25);}
        }
      </style>
      <div style="font-size:32px;margin-bottom:4px">⭐</div>
      <div style="font-size:15px;font-weight:700;color:#ffe44d;margin-bottom:2px">골드코코넛 당첨!</div>
      <div style="font-size:12px;color:#4ade80;font-weight:600;margin-bottom:8px">✅ HP +${FG_BASE_HP} 즉시 지급!</div>
      ${cycleInfo}
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span style="font-size:12px;color:white;font-weight:700;">${bossActive?'⚠️ 보스원숭이 출현!':'미니게임을 선택하세요'}</span>
        <span id="fg-countdown" style="font-size:11px;color:rgba(255,255,255,.5);">⏱ 15초</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;width:100%;margin-bottom:10px">
        ${normalBtns}
        ${bossBtn}
      </div>`;
    let cd=15;
    const cdEl=()=>document.getElementById('fg-countdown');
    const cdInt=setInterval(()=>{
      cd--;
      if(cdEl())cdEl().textContent=`⏱ ${cd}초`;
      if(cd<=0){
        clearInterval(cdInt);
        // 활성화된 미니게임 중 랜덤 진입
        if(bossActive){
          joinMini('boss');
        } else {
          const activeMgIds = normalMGs.filter(m=>!played.includes(m.mg)).map(m=>m.mg);
          if(activeMgIds.length > 0){
            const randMg = activeMgIds[Math.floor(Math.random()*activeMgIds.length)];
            joinMini(randMg);
          } else {
            skipPopup();
          }
        }
      }
    },1000);
    G._fgCdInt=cdInt;
  }else if(p.type==='minigame'){
    const m=MINI_GAMES.find(x=>x.mg===p.mg)||{icon:'🎮',name:'미니게임',desc:'준비 중...',color:'info'};
    inner.innerHTML=`
      <div style="font-size:36px;margin-bottom:6px">${m.icon}</div>
      <div style="font-size:15px;font-weight:600;color:var(--ct-1);margin-bottom:8px">${m.name}</div>
      <div style="background:var(--cbp);border:0.5px solid var(--cb-t);border-radius:8px;padding:12px;margin-bottom:12px;font-size:12px;color:var(--ct-2);line-height:1.7;">${m.desc}<br><br><span style="color:var(--ct-info);font-size:11px">[ 미니게임 개발 예정 ]</span></div>
      <button onclick="closeMini()" class="pop-btn" style="width:100%;background:var(--cb-${m.color}-bg);border-color:var(--cb-${m.color});color:var(--ct-${m.color});">미니게임 종료 →</button>`;
  }else if(p.type==='jackpot'){
    inner.innerHTML=`
      <style>
        @keyframes jpPopGlow{0%{box-shadow:0 0 10px rgba(245,200,66,.4)}50%{box-shadow:0 0 40px rgba(245,200,66,1),0 0 80px rgba(255,150,0,.5)}100%{box-shadow:0 0 10px rgba(245,200,66,.4)}}
        @keyframes jpPopTitle{0%{transform:scale(1);filter:drop-shadow(0 0 6px gold)}50%{transform:scale(1.06);filter:drop-shadow(0 0 24px gold)}100%{transform:scale(1);filter:drop-shadow(0 0 6px gold)}}
        @keyframes jpBtnFlash{0%{box-shadow:0 0 8px rgba(245,200,66,.5);transform:scale(1)}50%{box-shadow:0 0 30px rgba(245,200,66,1),0 0 60px rgba(255,100,0,.6);transform:scale(1.04)}100%{box-shadow:0 0 8px rgba(245,200,66,.5);transform:scale(1)}}
        @keyframes jpRainbow{0%{filter:hue-rotate(0deg)}100%{filter:hue-rotate(360deg)}}
        @keyframes jpPartFly{0%{opacity:1;transform:translateY(0) scale(1)}100%{opacity:0;transform:translateY(-80px) scale(0.3)}}
      </style>
      <div style="text-align:center;padding:4px 0;">
        <div style="font-size:13px;font-weight:900;color:#f5c842;letter-spacing:3px;margin-bottom:8px;animation:jpPopTitle 1.2s infinite;">✨ 축하합니다! ✨</div>
        <div style="font-size:22px;font-weight:900;text-align:center;line-height:1.4;margin-bottom:16px;animation:jpPopTitle 1s infinite;">
          <span style="background:linear-gradient(135deg,#ff4444,#f5c842,#44ff44,#44aaff,#aa44ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;animation:jpRainbow 2s linear infinite;display:inline-block;">
            🌴 전설 속 야자수 발견!! 🌴
          </span>
        </div>
        <button onclick="joinMini('jackpot')" class="pop-btn"
          style="width:100%;padding:14px;background:linear-gradient(135deg,#f5c842,#d4900a);
            border:none;border-radius:14px;color:#ffffff;font-size:15px;font-weight:900;
            letter-spacing:1px;animation:jpBtnFlash 1s infinite;cursor:pointer;margin-bottom:8px;">
          🏆 궁극의 보물획득 도전!!
        </button>
        <button onclick="_skipJackpot()" class="pop-btn"
          style="width:100%;background:var(--cb);border-color:var(--cb-2);color:var(--ct-2);font-size:11px;">
          ❌ 스킵 (<span id="jp-countdown">20</span>초)
        </button>
      </div>`;
    let jpCd = 20;
    const jpCdEl = () => document.getElementById('jp-countdown');
    const jpInt = setInterval(()=>{
      jpCd--;
      if(jpCdEl()) jpCdEl().textContent = `${jpCd}`;
      if(jpCd <= 0){ clearInterval(jpInt); _skipJackpot(); }
    }, 1000);
    G._jpCdInt = jpInt;
  }else if(p.type==='tutorialEnd'){
    inner.innerHTML=`
      <div style="font-size:30px;margin-bottom:6px">🏝️</div>
      <div style="font-size:15px;font-weight:900;color:var(--ct-warning);margin-bottom:10px">튜토리얼 완료!</div>
      <div style="font-size:11px;color:var(--ct-2);margin-bottom:10px;line-height:1.9;text-align:left;background:var(--cbp);border-radius:10px;padding:10px 12px;">
        <div>🗑️ 튜토리얼 중 획득장비 · 코코넛 초기화</div>
        <div>⚔️ 나무막대기 지급 · 지금부터 본게임 시작!</div>
        <div>🥥 코코넛을 모아 다음 지역으로 진행하세요</div>
        <div>🎮 30분 생존마다 콤보 보너스 당첨 시 추가 지급</div>
        <div style="color:var(--ct-danger);font-weight:700;">💀 사망 시 광고 1회 또는 코코넛 50,000개로 부활 가능 · 없으면 전체 초기화!</div>
        <div style="color:var(--ct-2);font-size:10px;margin-top:4px;">자세한 게임설명은 설정 내 게임설명 확인</div>
      </div>
      <button onclick="G.playedMinis=[];G.popup=null;document.getElementById('popup').style.display='none';render();"
        class="pop-btn" style="width:100%;background:linear-gradient(135deg,#f5c842,#d4900a);border-color:#b8860b;color:#1a0a00;font-weight:900;font-size:14px;">
        🥥 코코넛 무인도 탈출하기 도전
      </button>`;
  }else if(p.type==='gameover'){
    const curCoco = G.cocoGold || 0;
    const reviveCost = typeof REVIVE_COCO_COST !== 'undefined' ? REVIVE_COCO_COST : 50000;
    const canReviveCoco = G.tutorialDone && curCoco >= reviveCost;
    const canReviveAd   = G.tutorialDone && !G.reviveUsed;
    const deathMsg = G.deathReason==='pvp'  ? '다른 생존자에게 패배했다...'
                   : G.deathReason==='boss' ? '강력한 보스에게 쓰러졌다...'
                   : '체력을 모두 잃었다...';
    inner.style.background = 'white';
    inner.style.border = '1.5px solid #e5e7eb';
    inner.innerHTML=`
      <div style="font-size:32px;margin-bottom:4px">💀</div>
      <div style="font-size:28px;font-weight:900;color:#ef4444;letter-spacing:6px;margin-bottom:4px;text-shadow:0 0 20px rgba(239,68,68,.5),0 2px 0 #991b1b;">YOU DIED</div>
      <div style="font-size:11px;color:rgba(180,50,50,.8);margin-bottom:8px;font-style:italic;">${deathMsg}</div>
      <div style="font-size:12px;color:#111;margin-bottom:10px;text-align:center;">🥥 보유 코코넛 <strong>${curCoco.toFixed(2)}개</strong></div>
      <div style="display:flex;flex-direction:column;gap:7px;">
        ${!G.tutorialDone?
        `<button onclick="doReviveFree()" class="pop-btn" style="background:#16a34a;border-color:#15803d;color:white;font-weight:700;">패널티 없이 부활 (튜토리얼 구간)</button>`
        :`<button onclick="${canReviveAd?'doReviveAd()':'void 0'}" class="pop-btn"
            style="background:${canReviveAd?'#16a34a':'#9ca3af'};border-color:${canReviveAd?'#15803d':'#6b7280'};color:white;font-weight:700;cursor:${canReviveAd?'pointer':'not-allowed'};">
            📺 광고 시청 - 무료 부활${!canReviveAd?' (이미 사용됨)':''}
          </button>
          <button onclick="${canReviveCoco?'doReviveCoco()':'void 0'}" class="pop-btn"
            style="background:${canReviveCoco?'#a07800':'#9ca3af'};border-color:${canReviveCoco?'#7a5c00':'#6b7280'};color:white;font-weight:700;cursor:${canReviveCoco?'pointer':'not-allowed'};">
            🥥 코코넛 ${reviveCost.toLocaleString()}개로 부활${!canReviveCoco?` (${curCoco<reviveCost?'코코넛 부족':''})`:''}
          </button>
          <button onclick="doHardReset()" class="pop-btn"
            style="background:#374151;border-color:#1f2937;color:white;font-weight:700;">
            💀 다시 시작하기 (전체 초기화)
          </button>`}
      </div>`;
  }
}

// 지역별 배경 이미지 자동 교체
// style.css 의 --bg-zone1 ~ --bg-zone11 값을 바꾸면 자동 반영됩니다
function updateZoneBg(zoneId) {
  const game = document.getElementById('screen-game');
  const anim = document.getElementById('anim-bg');
  if (game) game.style.backgroundImage = `var(--bg-zone${zoneId})`;
  if (anim) anim.style.backgroundImage = `var(--bg-zone${zoneId})`;
}

function renderNav(){
  const el=document.getElementById('nav-bar');if(!el)return;
  const stones=G.enhanceStone||0;
  const ad=G.alertDismissed||{};
  const canEnhanceEquipped=Object.values(G.equipped).some(item=>{
    if(!item||!canEnhance(item))return false;
    return stones>=getEnhCost(item.grade,item.enhance);
  });
  const hasCodexItem=(G.inventory||[]).some(i=>typeof canRegisterForCodex==='function'&&canRegisterForCodex(i));
  const canBuyPotion=Math.floor(G.cocoGold||0)>=getZonePotionPrice(APP.unlockedZone||1)&&(G.potion||0)<POTION_MAX;
  const badges={
    bag:     G.newItemAlert && !ad.bag,
    enhance: canEnhanceEquipped && !ad.enhance,
    codex:   hasCodexItem && !ad.codex,
    shop:    canBuyPotion && !ad.shop,
  };
  el.innerHTML=[['🗺️','지역맵','map'],['🎒','가방','bag'],['👤','캐릭터','char'],['⚒️','강화','enhance'],['📖','도감','codex'],['🏆','랭킹','ranking'],['🥥','상점','shop'],['⚙️','설정','setting']].map(([ic,lb,id])=>
    `<button class="bb" onclick="openSub('${id}')"
      style="padding:5px 1px;background:var(--cb);border-color:var(--cb-t);color:#111827;display:flex;flex-direction:column;align-items:center;gap:1px;box-shadow:0 1px 3px rgba(0,0,0,.04);position:relative;">
      ${badges[id]?`<div style="position:absolute;top:2px;right:2px;width:6px;height:6px;background:#ef4444;border-radius:50%;border:1px solid white;z-index:1;"></div>`:''}
      <span style="font-size:12px">${ic}</span>
      <span style="font-size:7px;font-weight:600;">${lb}</span>
    </button>`
  ).join('');
}

function render(){renderHP();renderStats();renderAnimMsg();renderMsg();renderGrid();renderCtrl();renderPopup();renderNav();updateComboDisplay();}

// 잭팟 화면 전체 황금 폭발 연출
function showJackpotEffect() {
  document.querySelectorAll('.jackpot-fx').forEach(e=>e.remove());

  // 황금 방사 오버레이
  const overlay = document.createElement('div');
  overlay.className='jackpot-fx';
  overlay.style.cssText='position:fixed;inset:0;z-index:400;pointer-events:none;background:radial-gradient(circle at 50% 50%,rgba(251,191,36,.85) 0%,rgba(251,191,36,.4) 35%,rgba(251,191,36,.1) 65%,transparent 100%);animation:jpOverlay 1.8s ease-out forwards;';
  document.body.appendChild(overlay);

  // JACKPOT 텍스트
  const txt = document.createElement('div');
  txt.className='jackpot-fx';
  txt.textContent="🌴 전설의 야자수 발견!! 🌴";;
  txt.style.cssText='position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:401;pointer-events:none;font-size:clamp(22px,7vw,38px);font-weight:900;color:#fff;text-shadow:0 0 30px rgba(251,191,36,1),0 0 60px rgba(251,191,36,.8);animation:jpText 1.8s ease-out forwards;white-space:nowrap;font-family:var(--font);';
  document.body.appendChild(txt);

  // 코코넛 파티클
  for(let i=0;i<12;i++){
    const p=document.createElement('div');
    p.className='jackpot-fx';p.textContent='🥥';
    const x=5+Math.random()*90, delay=Math.random()*0.8;
    p.style.cssText=`position:fixed;left:${x}%;top:110%;z-index:402;pointer-events:none;font-size:${18+Math.random()*20}px;animation:jpCoco 1.5s ease-out ${delay}s forwards;`;
    document.body.appendChild(p);
  }
  setTimeout(()=>document.querySelectorAll('.jackpot-fx').forEach(e=>e.remove()),2500);
}

// ── 화면 초기화 ───────────────────────────────────────────
function initSlotScreen(){
  // 재접속 시 사망 상태 복원
  if (G.over && G.hp <= 0) {
    setTimeout(() => {
      G.popup = {type:'gameover'};
      renderPopup();
    }, 300);
  }
  // #app 자체를 flex 컨테이너로 활용 (CSS에서 이미 설정)
  document.getElementById('app').innerHTML=`

    <!-- 상태 카드 3개 -->
    <div id="st" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:6px;flex-shrink:0;">
      <div class="stat-card"><div class="stat-label">생존 시간</div><div class="stat-val" style="color:var(--ct-1)">0분</div></div>
      <div class="stat-card"><div class="stat-label">⚔️ 생존력</div><div class="stat-val">0</div></div>
      <div class="stat-card" onclick="openSub('map')" style="cursor:pointer;background:#3d1f00;border-color:#7a3f00;"><div class="stat-label" style="color:#d4a96a;">🥥 코코넛</div><div class="stat-val" id="coco-zone-disp" style="color:#ffe44d;font-size:20px;font-weight:900;">0개</div></div>
    </div>

    <!-- ★ 애니메이션 영역 — flex:1 로 남은 공간 전부 차지 -->
    <div id="anim-bg" style="
      flex:1;
      min-height:90px;
      background-color:#f0fdf4;
      background-image:var(--bg-char);
      background-size:cover;
      background-position:center bottom;
      border:0.5px solid var(--cb-t);
      border-radius:14px;
      margin-bottom:6px;
      display:flex;
      align-items:center;
      justify-content:center;
      overflow:hidden;
      position:relative;
      box-shadow:inset 0 1px 4px rgba(0,0,0,.04);
    ">
      <!-- 배경 장식 -->
      <div style="position:absolute;bottom:0;left:0;right:0;height:28px;background:linear-gradient(transparent,rgba(34,197,94,.06));border-radius:0 0 14px 14px;"></div>
      <div style="position:absolute;top:6px;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:0 8px;z-index:2;">
        <span id="zone-display" style="font-size:11px;font-weight:700;color:rgba(255,255,255,.8);background:rgba(0,0,0,.35);border-radius:10px;padding:2px 8px;">🏖️ 1지역 - 해변</span>
        <span id="zone-progress" style="font-size:10px;font-weight:700;color:#ffe44d;background:rgba(0,0,0,.35);border-radius:10px;padding:2px 8px;"></span>
      </div>
      <style>@keyframes cocoFloat{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-24px)}}</style>
      <div id="am" style="font-size:13px;color:#6b7280;text-align:center;line-height:1.7;padding:16px;z-index:1;">
        생존시작 버튼을 눌러 탐험을 시작하세요.
      </div>
      ${!G.tutorialDone ? '<div id="tutorial-badge" style="position:absolute;bottom:6px;left:50%;transform:translateX(-50%);background:rgba(234,179,8,.18);border:1px solid rgba(234,179,8,.5);border-radius:20px;padding:2px 12px;font-size:10px;font-weight:700;color:#854d0e;white-space:nowrap;z-index:3;animation:tutorialBlink 2.4s ease-in-out infinite;">🌴 튜토리얼 진행 중</div>' : ''}
    </div>

    <!-- 콤보 상시 표시 -->
    <!-- HP 바 -->
    <div style="position:relative;margin-bottom:5px;flex-shrink:0;">
      <div id="hpFloat" style="position:absolute;width:100%;bottom:100%;left:0;height:60px;pointer-events:none;overflow:visible;z-index:10;"></div>
      <div id="cocoFloatZone" style="position:absolute;width:100%;bottom:calc(100% + 60px);left:0;height:60px;pointer-events:none;overflow:visible;z-index:11;"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
        <span style="font-size:11px;font-weight:600;color:var(--ct-2)">❤️ 체력</span>
        <div id="comboDisplayBar" style="flex:1;text-align:center;padding:0 6px;"></div>
        <span id="hp-stat-disp" style="font-size:9px;color:var(--ct-2);font-weight:600;"></span>
      </div>
      <div id="hb"></div>
    </div>

    <!-- 결과 메시지 -->
    <div id="mb" style="
      background:var(--cb);border:0.5px solid var(--cb-t);border-radius:8px;
      padding:5px 10px;margin-bottom:5px;font-size:11px;color:var(--ct-2);
      text-align:center;min-height:26px;display:flex;align-items:center;justify-content:center;
      flex-shrink:0;box-shadow:0 1px 3px rgba(0,0,0,.04);
    ">코코넛 무인도에 오신 걸 환영합니다!</div>

    <!-- 슬롯 그리드 -->
    <div id="slotBox" style="
      background:#2d1200;border:0.5px solid #5a2d00;border-radius:12px;
      padding:8px;margin-bottom:5px;
      transition:background .2s,border-color .2s;
      flex-shrink:0;position:relative;overflow:visible;
      box-shadow:0 1px 4px rgba(0,0,0,.3);
    ">
      <div id="sg" style="display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,52px);gap:4px;"></div>
    </div>

    <!-- 버튼 3개 -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:5px;flex-shrink:0;">
      <button id="ba" class="bb"
        onclick="if(G.over||G.popup)return;S.init();G.isAuto=!G.isAuto;
          if(G.isAuto&&!G.isSpinning){
            addT(runAuto,100);
          }else if(!G.isAuto&&!G.isSpinning){
            clearTs();stopAnim();stopFlash();S.stopTension();
            G.isSpinning=false;G.tension=false;G.tensionHL=[];
            G.colStop=[true,true,true,true];
            if(G.finalGrid)G.dGrid=G.finalGrid.map(col=>col.slice());
            renderGrid();
          }
          renderCtrl();"
        style="padding:11px 4px;font-size:12px;background:var(--cb);border-color:var(--cb-2);color:var(--ct-1);box-shadow:0 1px 3px rgba(0,0,0,.06);">▶ 자동탐험시작</button>
      <button id="bm" class="bb"
        onclick="S.init();if(G.tension)doManConfirm();else doInstantStop();"
        style="padding:11px 4px;font-size:12px;letter-spacing:.5px;background:var(--cb);border-color:var(--cb-2);color:var(--ct-1);box-shadow:0 1px 3px rgba(0,0,0,.06);">⏹ 즉시멈춤</button>
      <button id="be" class="bb" onclick="S.init();useEmerg();" disabled
        style="padding:11px 4px;background:var(--cb);border-color:var(--cb-2);color:var(--ct-2);box-shadow:0 1px 3px rgba(0,0,0,.06);">💊 응급치료<div style="font-size:9px;margin-top:1px">${EMTURNS}턴 후</div></button>
    </div>

    <!-- 하단 네비게이션 -->
    <div id="nav-bar" style="display:grid;grid-template-columns:repeat(8,1fr);gap:2px;flex-shrink:0;"></div>

    <!-- 팝업 -->
    <div id="popup" style="display:none;position:absolute;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.45);align-items:center;justify-content:center;border-radius:12px;z-index:100;backdrop-filter:blur(4px);">
      <div style="background:var(--cb);border:0.5px solid var(--cb-2);border-radius:14px;padding:22px;max-width:340px;width:95%;text-align:center;box-shadow:0 8px 32px rgba(0,0,0,.15);"></div>
    </div>`;

  render();
}