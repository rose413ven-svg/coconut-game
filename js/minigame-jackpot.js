'use strict';
// ============================================================
// minigame-jackpot.js  —  전설의 야자수 잭팟 미니게임 연동
// joinMini('jackpot') → startJackpotMini() 호출
// 궁극/신화 등급 장비 → G.inventory 추가
// ============================================================

// 부위명 매핑 (잭팟 게임 한글 → 기존 게임 키)
const JP_PART_MAP = {
  '머리':'head', '무기':'weapon', '가슴':'chest', '어깨':'shoulder',
  '다리':'leg',  '손':'hand',    '망토':'cape',  '반지':'ring',
  '목걸이':'necklace', '귀걸이':'earring',
};

function startJackpotMini() {
  G.popup = null;
  const popEl = document.getElementById('popup');
  if (popEl) popEl.style.display = 'none';

  const overlay = document.createElement('div');
  overlay.id = 'jackpot-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:3000;background:#0a120a;display:flex;justify-content:center;align-items:center;font-family:\'Segoe UI\',sans-serif;';
  overlay.innerHTML = _buildJackpotHTML();
  document.body.appendChild(overlay);
  _initJackpotGame();
}

function _jackpotDone(grade, partKey) {
  const overlay = document.getElementById('jackpot-overlay');
  if (overlay) overlay.remove();

  // 고정 등급 장비 직접 생성 (rollGrade 우회)
  const gradeData = GRADES[grade];
  const names     = ITEM_NAMES[partKey] || ITEM_NAMES['weapon'];
  const name      = names[Math.floor(Math.random() * names.length)];
  const options   = [];
  for (let i = 0; i < gradeData.optCount; i++) {
    const type  = rollOption(options.map(o => o.type));
    const value = rollOptionValue(type, grade);
    options.push({ type, value });
  }
  const item = {
    uid:     Date.now() + Math.floor(Math.random() * 99999),
    name, part: partKey, grade,
    enhance: 0, options,
  };

  addToInventory(item);

  // 게임 상태 완전 초기화
  G.popup      = null;
  G.isAuto     = false;
  G.isSpinning = false;
  G.tension    = false;
  G.isJackpot  = false;
  G.fgPending  = false;
  G.over       = false;

  G.msg     = `🌴 ${grade === 'ultimate' ? '🏆 궁극' : '🔴 신화'} ${PARTS[partKey]?.name || ''} 획득! 가방을 확인하세요!`;
  G.msgType = 'warning';
  G.animMsg = grade === 'ultimate' ? '전설의 야자수가 궁극의 장비를 선물했다!' : '신화의 장비를 손에 넣었다!';

  saveState();
  render();
  renderMsg(); renderAnimMsg(); renderCtrl();

}

function _buildJackpotHTML() {
  return `
<style id="jp-style">
*{-webkit-tap-highlight-color:transparent;user-select:none;}
#jp-gw{width:360px;height:640px;position:relative;overflow:hidden;border-radius:16px;box-shadow:0 0 60px rgba(0,0,0,0.9);background:#0a120a;}
#jp-gw .jp-btn{padding:13px 36px;font-size:16px;font-weight:900;background:linear-gradient(135deg,#f5c842,#d4900a);color:#1a0a00;border:none;border-radius:50px;cursor:pointer;box-shadow:0 4px 20px rgba(245,200,66,0.45);transition:transform 0.1s;letter-spacing:1px;}
#jp-gw .jp-btn:active{transform:scale(0.95);}
#jp-gw .jp-screen{position:absolute;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(0,0,0,0.94);backdrop-filter:blur(4px);}
#jp-pickScreen{z-index:20;background:rgba(0,0,0,0.93);}
#jp-coconutGrid{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;padding:0 14px;width:100%;}
#jp-gw .jp-coco-btn{aspect-ratio:1;border-radius:50%;border:3px solid rgba(255,255,255,0.18);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;transition:all 0.15s;}
#jp-gw .jp-coco-btn:active{transform:scale(0.88);}
#jp-gw .jp-coco-btn.picked{border-color:#f5c842;box-shadow:0 0 14px rgba(245,200,66,0.7);transform:scale(1.1);}
#jp-gw .jp-coco-btn .cico{font-size:20px;line-height:1;}
#jp-gw .jp-coco-btn .cnum{font-size:11px;font-weight:900;color:#fff;margin-top:1px;}
#jp-pickInfo{font-size:12px;color:rgba(255,255,255,0.7);text-align:center;padding:0 16px;line-height:1.8;}
#jp-startRaceBtn{display:none;}
#jp-raceArea{position:absolute;inset:0;display:none;}
#jp-raceCanvas{width:360px;height:640px;}
#jp-raceHud{position:absolute;top:0;left:0;right:0;padding:7px 14px 3px;background:linear-gradient(to bottom,rgba(0,0,0,0.85),transparent);z-index:10;text-align:center;}
#jp-raceHud h3{font-size:13px;color:#f5c842;font-weight:900;}
#jp-pickedDisplay{font-size:11px;color:rgba(255,255,255,0.6);margin-top:1px;}
#jp-shakeHint{position:absolute;inset:0;z-index:15;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(0,0,0,0.72);}
#jp-shakeHint .sh-icon{font-size:58px;animation:jpTreeSway 1.2s infinite alternate ease-in-out;}
@keyframes jpTreeSway{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
#jp-shakeHint p{font-size:15px;font-weight:700;color:#f5c842;text-align:center;line-height:1.6;}
@keyframes jpScreenShake{0%,100%{transform:translate(0,0)}8%{transform:translate(-8px,5px)}16%{transform:translate(8px,-5px)}24%{transform:translate(-7px,7px)}32%{transform:translate(7px,-7px)}40%{transform:translate(-9px,4px)}48%{transform:translate(9px,-4px)}56%{transform:translate(-6px,6px)}64%{transform:translate(6px,-6px)}72%{transform:translate(-4px,4px)}80%{transform:translate(4px,-3px)}90%{transform:translate(-2px,2px)}}
#jp-gw.shaking{animation:jpScreenShake 2s ease;}
#jp-resultOvl{position:absolute;inset:0;z-index:25;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(0,0,0,0.9);backdrop-filter:blur(6px);}
#jp-resultOvl.show{display:flex;}
#jp-resultEmoji{font-size:70px;}
#jp-resultTitle{font-size:26px;font-weight:900;text-align:center;}
#jp-resultWinner{font-size:15px;font-weight:700;text-align:center;}
#jp-resultDesc{font-size:12px;color:rgba(255,255,255,0.65);text-align:center;line-height:1.8;padding:0 20px;}
#jp-resultPicked{font-size:12px;color:rgba(255,255,255,0.5);text-align:center;margin-top:2px;}
/* 궁극 결과 화면 화려한 효과 */
#jp-resultOvl.ultimate-bg{background:radial-gradient(ellipse at 50% 30%,rgba(80,40,0,0.98),rgba(0,0,0,0.95));}
#jp-resultOvl.ultimate-bg #jp-resultTitle{animation:jpUltTitlePulse 1.2s infinite alternate;}
@keyframes jpUltTitlePulse{from{filter:drop-shadow(0 0 10px rgba(255,200,50,.6))}to{filter:drop-shadow(0 0 30px rgba(255,150,0,1))}}
#jp-slotScreen{position:absolute;inset:0;z-index:30;display:none;flex-direction:column;align-items:center;justify-content:center;gap:13px;background:rgba(0,0,0,0.96);}
#jp-slotScreen.show{display:flex;}
#jp-slotGradeLabel{font-size:20px;font-weight:900;text-align:center;}
#jp-slotDesc{font-size:11px;color:rgba(255,255,255,0.6);}
#jp-equipSlotBox{width:180px;height:180px;border-radius:20px;overflow:hidden;position:relative;}
#jp-equipSlotBox::before,#jp-equipSlotBox::after{content:'';position:absolute;left:0;right:0;height:40px;z-index:2;pointer-events:none;}
#jp-equipSlotBox::before{top:0;background:linear-gradient(to bottom,rgba(0,0,0,0.95),transparent);}
#jp-equipSlotBox::after{bottom:0;background:linear-gradient(to top,rgba(0,0,0,0.95),transparent);}
#jp-equipReelIn{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;}
#jp-gw .equip-item{width:180px;height:180px;display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;gap:6px;}
#jp-gw .equip-item .ei{font-size:52px;}
#jp-gw .equip-item .el{font-size:14px;font-weight:700;color:rgba(255,255,255,0.9);}
#jp-slotTimerBar{width:220px;height:8px;background:rgba(255,255,255,0.1);border-radius:4px;overflow:hidden;}
#jp-slotTimerFill{height:100%;width:100%;background:linear-gradient(to right,#f5c842,#d4900a);transition:width 1s linear;border-radius:4px;}
#jp-stopEquipBtn{padding:11px 36px;font-size:15px;font-weight:900;background:linear-gradient(135deg,#ff4444,#cc0000);color:#fff;border:none;border-radius:50px;cursor:pointer;box-shadow:0 4px 16px rgba(255,60,60,0.5);letter-spacing:1px;}
#jp-stopEquipBtn:disabled{background:linear-gradient(135deg,#333,#222);color:#555;box-shadow:none;cursor:not-allowed;}
#jp-finalScreen{position:absolute;inset:0;z-index:35;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(0,0,0,0.97);}
#jp-finalScreen.show{display:flex;}
#jp-finalCard{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:22px 28px;border-radius:20px;min-width:220px;text-align:center;}
.jp-fc-icon{font-size:60px;}
.jp-fc-grade{font-size:16px;font-weight:900;}
.jp-fc-part{font-size:13px;color:rgba(255,255,255,0.65);}
.jp-fc-name{font-size:18px;font-weight:900;color:#fff;}
@keyframes jpUltGlow{from{box-shadow:0 0 20px rgba(255,220,0,0.5),0 0 40px rgba(255,150,0,0.3)}to{box-shadow:0 0 55px rgba(255,220,0,1),0 0 90px rgba(255,180,0,0.7),0 0 120px rgba(255,100,0,0.4)}}
@keyframes jpMythGlow{from{box-shadow:0 0 14px rgba(255,80,80,0.4)}to{box-shadow:0 0 40px rgba(255,80,80,0.9),0 0 60px rgba(200,0,0,0.4)}}
@keyframes jpRainbowText{0%{filter:hue-rotate(0deg)}100%{filter:hue-rotate(360deg)}}
#jp-gw .jp-particle{position:absolute;pointer-events:none;animation:jpPartAnim 1.8s ease-out forwards;z-index:40;}
@keyframes jpPartAnim{0%{opacity:1;transform:translateY(0) scale(1)}100%{opacity:0;transform:translateY(-130px) scale(0.2)}}
/* 복귀 바 */
#jp-returnBar{position:absolute;bottom:0;left:0;right:0;z-index:50;background:rgba(0,0,0,0.8);padding:8px;text-align:center;font-size:12px;color:rgba(255,255,255,0.6);}
</style>
<div id="jp-gw">
  <div id="jp-raceArea">
    <canvas id="jp-raceCanvas" width="360" height="640"></canvas>
    <div id="jp-raceHud">
      <h3>🌴 전설의 야자수</h3>
      <div id="jp-pickedDisplay"></div>
    </div>
    <div id="jp-shakeHint">
      <div class="sh-icon">🌴</div>
      <p>화면을 터치해서<br>야자수를 흔들어라!</p>
    </div>
  </div>

  <!-- 레이스 결과 -->
  <div id="jp-resultOvl">
    <div id="jp-resultEmoji"></div>
    <div id="jp-resultTitle"></div>
    <div id="jp-resultWinner"></div>
    <div id="jp-resultDesc"></div>
    <div id="jp-resultPicked"></div>
    <button class="jp-btn" onclick="jpGoToSlot()">장비결정</button>
  </div>

  <!-- 부위 슬롯 -->
  <div id="jp-slotScreen">
    <div id="jp-slotGradeLabel"></div>
    <div id="jp-slotDesc">장비 부위를 결정하세요!</div>
    <div id="jp-equipSlotBox"><div id="jp-equipReelIn"></div></div>
    <div id="jp-slotTimerBar"><div id="jp-slotTimerFill"></div></div>
    <button id="jp-stopEquipBtn" onclick="jpStopSlot()">■ STOP</button>
  </div>

  <!-- 최종 결과 -->
  <div id="jp-finalScreen">
    <div id="jp-finalCard">
      <div class="jp-fc-icon" id="jp-fcIcon"></div>
      <div class="jp-fc-grade" id="jp-fcGrade"></div>
      <div class="jp-fc-part" id="jp-fcPart"></div>
      <div class="jp-fc-name" id="jp-fcName"></div>
    </div>
    <button class="jp-btn" id="jp-exitBtn">🏕️ 탐험 계속하기</button>
    <div id="jp-returnBar">⏱ <span id="jp-returnSec">10</span>초 후 자동으로 돌아갑니다</div>
  </div>

  <!-- 코코넛 픽 화면 -->
  <div class="jp-screen" id="jp-pickScreen">
    <h2 style="font-size:17px;color:#f5c842;font-weight:900;text-align:center;">🥥 운명의 코코넛 3개를 선택하세요!</h2>
    <div id="jp-coconutGrid"></div>
    <div id="jp-pickInfo">
      맞히면 <span style="background:linear-gradient(135deg,#ff4444,#f5c842,#44ff44,#44aaff,#aa44ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-weight:900;">궁극</span> 등급,
      틀리면 <span style="color:#ff6666;font-weight:900;">신화</span> 등급 장비 획득!
    </div>
    <button class="jp-btn" id="jp-startRaceBtn" onclick="jpPrepareRace()" style="display:none;">🌴 야자수 흔들기!</button>
  </div>

  <!-- 시작 화면 -->
  <div class="jp-screen" id="jp-startScreen">
    <div style="font-size:60px;">🌴</div>
    <div style="font-size:18px;font-weight:900;color:#f5c842;text-align:center;line-height:1.7;text-shadow:0 0 20px rgba(245,200,66,0.6);padding:0 16px;">
      전설의 야자수를 발견했다...<br>
      <span style="font-size:13px;color:rgba(255,255,255,0.65);">궁극의 보물 획득에 도전할<br>자격을 얻었다...</span>
    </div>
    <p style="font-size:13px;color:rgba(255,255,255,0.6);text-align:center;line-height:1.9;">
      가장 먼저 떨어질<br>
      <span style="color:#f5c842;font-weight:900;">운명의 코코넛</span>을 맞혀라.
    </p>
    <button class="jp-btn" onclick="jpShowPick()">🥥 코코넛 선택!</button>
  </div>
</div>`;
}

function _initJackpotGame() {
  const COCO_COLORS=['#ff3333','#ff8800','#ffee00','#33ff33','#00ccff','#cc44ff','#ff44bb','#00ffcc','#ff6633','#aaaaff'];
  const EQUIP_PARTS=[
    {name:'머리',icon:'⛑️'},{name:'무기',icon:'⚔️'},
    {name:'가슴',icon:'🦺'},{name:'어깨',icon:'🛡️'},
    {name:'다리',icon:'👖'},{name:'손',icon:'🧤'},
    {name:'망토',icon:'🧣'},{name:'반지',icon:'💍'},
    {name:'목걸이',icon:'📿'},{name:'귀걸이',icon:'💎'},
  ];

  let pickedNums=new Set(), isUltimate=false, winnerNum=-1;
  let slotRunning=false, slotCrawling=false, slotRaf=null;
  let slotPos=0, slotSpeed=11, slotTargetPos=-1, preResult=null;
  let slotTimerInt=null, slotTimeLeft=10;
  let slotDecayStart=0, slotSpeedAtStop=11;

  const canvas=document.getElementById('jp-raceCanvas');
  const ctx=canvas.getContext('2d');
  const W=360,H=640,FINISH_Y=590,PEG_R=3.5,MARBLE_R=5;
  const GRAVITY=0.00005,FRICTION=0.9999;
  let pegs=[],bouncePads=[],coconuts=[],raceRaf=null,raceRunning=false,raceFinished=false,shakeReady=false;

  // ── 오디오 ──
  let actx=null;
  function ac(){if(!actx)actx=new(window.AudioContext||window.webkitAudioContext)();return actx;}
  function tone(f,t='sine',d=0.12,v=0.25,dl=0){
    try{const C=ac(),o=C.createOscillator(),g=C.createGain();o.type=t;o.frequency.value=f;
      g.gain.setValueAtTime(0,C.currentTime+dl);g.gain.linearRampToValueAtTime(v,C.currentTime+dl+0.02);
      g.gain.exponentialRampToValueAtTime(0.001,C.currentTime+dl+d);
      o.connect(g);g.connect(C.destination);o.start(C.currentTime+dl);o.stop(C.currentTime+dl+d+0.01);}catch(e){}
  }
  function sfxPick(){tone(660,'sine',0.1,0.25);tone(880,'sine',0.08,0.18,0.06);}
  function sfxPeg(){tone(280+Math.random()*140,'triangle',0.04,0.05);}
  function sfxShake(){[180,150,120,100].forEach((f,i)=>tone(f,'sawtooth',0.18,0.22,i*0.1));}
  function sfxWinUlt(){[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,'sine',0.35,0.4,i*0.09));}
  function sfxWinMyth(){[440,554,659,784].forEach((f,i)=>tone(f,'sine',0.22,0.28,i*0.1));}
  function sfxTick(){tone(260+Math.random()*80,'sine',0.04,0.08);}
  function sfxStop(){[550,700,880].forEach((f,i)=>tone(f,'sine',0.15,0.3,i*0.08));}

  // ── 파티클 ──
  function spawnParticles(type){
    const gw=document.getElementById('jp-gw');
    const em=type==='ultimate'?['🏆','✨','🌟','💫','⭐','🎊','🎉','💎','🌈','🔥']:['🔴','✨','💫','⭐'];
    const n=type==='ultimate'?30:12;
    for(let i=0;i<n;i++) setTimeout(()=>{
      const p=document.createElement('div'); p.className='jp-particle';
      p.textContent=em[Math.floor(Math.random()*em.length)];
      p.style.fontSize=(14+Math.random()*18)+'px';
      p.style.left=Math.random()*340+'px'; p.style.top=(60+Math.random()*450)+'px';
      p.style.animationDuration=(1+Math.random()*0.8)+'s';
      p.style.animationDelay=Math.random()*0.4+'s';
      gw.appendChild(p); setTimeout(()=>p.remove(),2200);
    },i*45);
  }

  // ── 코코넛 클래스 ──
  class Coconut{
    constructor(num,startX){
      this.num=num;this.x=startX;this.y=25+Math.random()*20;
      this.vx=(Math.random()-0.5)*0.5;this.vy=0;
      this.color=COCO_COLORS[num-1];this.finished=false;this.lastPegSound=0;
      this.lastY=this.y;this.stuckTimer=0;
    }
    update(){
      if(this.finished)return;
      if(Math.abs(this.y-this.lastY)<0.2){this.stuckTimer++;if(this.stuckTimer>60){this.vy+=0.6;this.vx=(Math.random()-0.5)*1.2;this.stuckTimer=0;}}else{this.stuckTimer=0;}
      this.lastY=this.y;this.vy+=GRAVITY;this.vx*=FRICTION;this.vy*=FRICTION;this.x+=this.vx;this.y+=this.vy;
      if(this.x<MARBLE_R+14){this.x=MARBLE_R+14;this.vx=Math.abs(this.vx)*0.8+1.0;this.vy=-Math.abs(this.vy)*0.6-1.5;}
      if(this.x>W-MARBLE_R-14){this.x=W-MARBLE_R-14;this.vx=-(Math.abs(this.vx)*0.8+1.0);this.vy=-Math.abs(this.vy)*0.6-1.5;}
      if(this.vy<0.3)this.vy=0.3;
      for(const bp of bouncePads){
        const dx=this.x-bp.x,dy=this.y-bp.y,dist=Math.sqrt(dx*dx+dy*dy),minD=MARBLE_R+bp.r;
        if(dist<minD&&dist>0.1){const nx=dx/dist,ny=dy/dist;this.vy=-Math.abs(this.vy)*1.8-7.0;this.vx+=(Math.random()-0.5)*4;this.x=bp.x+nx*(minD+1);this.y=bp.y+ny*(minD+1);
          try{const C=ac(),o=C.createOscillator(),g=C.createGain();o.type='sine';o.frequency.setValueAtTime(300,C.currentTime);o.frequency.exponentialRampToValueAtTime(150,C.currentTime+0.2);g.gain.setValueAtTime(0.15,C.currentTime);g.gain.exponentialRampToValueAtTime(0.001,C.currentTime+0.2);o.connect(g);g.connect(C.destination);o.start();o.stop(C.currentTime+0.21);}catch(e){}
        }
      }
      for(const p of pegs){
        const dx=this.x-p.x,dy=this.y-p.y,dist=Math.sqrt(dx*dx+dy*dy),minD=MARBLE_R+PEG_R+1;
        if(dist<minD&&dist>0.1){const nx=dx/dist,ny=dy/dist,dot=this.vx*nx+this.vy*ny;
          this.vx=(this.vx-1.4*dot*nx)*0.7;this.vy=(this.vy-1.4*dot*ny)*0.7;
          this.x=p.x+nx*(minD+0.5);this.y=p.y+ny*(minD+0.5);
          if(this.vy<0.4)this.vy+=0.8;const now=Date.now();if(now-this.lastPegSound>90){sfxPeg();this.lastPegSound=now;}
        }
      }
      if(this.y+MARBLE_R>=FINISH_Y){
        this.finished=true;this.y=FINISH_Y-MARBLE_R;this.vy=0;this.vx=0;
        if(!raceFinished){
          raceFinished=true;
          // 즉시 레이스 종료 - 다른 코코넛도 멈춤
          raceRunning=false;
          onRaceFinish(this.num);
        }
      }
    }
    draw(){
      const isPicked=pickedNums.has(this.num);
      ctx.save();ctx.shadowColor=this.color;ctx.shadowBlur=isPicked?18:10;
      const gr=ctx.createRadialGradient(this.x-2,this.y-2,0.5,this.x,this.y,MARBLE_R);
      gr.addColorStop(0,'rgba(255,255,255,0.9)');gr.addColorStop(0.35,this.color);gr.addColorStop(1,`${this.color}88`);
      ctx.beginPath();ctx.arc(this.x,this.y,MARBLE_R,0,Math.PI*2);ctx.fillStyle=gr;ctx.fill();
      ctx.strokeStyle=isPicked?'#f5c842':'rgba(255,255,255,0.5)';ctx.lineWidth=isPicked?2:1;ctx.stroke();ctx.restore();
      ctx.save();
      if(isPicked){ctx.font='bold 25px Segoe UI';ctx.textAlign='center';ctx.textBaseline='top';ctx.shadowColor='#f5c842';ctx.shadowBlur=12;ctx.fillStyle='#ffe066';ctx.fillText(this.num,this.x,this.y+MARBLE_R+4);}
      else{ctx.font=`bold ${this.num>=10?6:7}px Segoe UI`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='rgba(255,255,255,0.9)';ctx.fillText(this.num,this.x,this.y);}
      ctx.restore();
    }
  }

  function createPegs(){
    pegs=[];bouncePads=[];let att=0;
    while(bouncePads.length<20&&att<1000){att++;const bx=30+Math.random()*(W-60),by=80+Math.random()*(FINISH_Y-150);let ok=true;for(const bp of bouncePads){if(Math.hypot(bx-bp.x,by-bp.y)<40){ok=false;break;}}if(ok)bouncePads.push({x:bx,y:by,r:14});}
    const rows=28,cols=8,marginX=34,startY=70,gapY=17,gapX=(W-marginX*2)/(cols-1);
    for(let r=0;r<rows;r++){const offset=(r%2===0)?0:gapX/2;for(let c=0;c<cols;c++){const x=marginX+c*gapX+offset+(Math.random()*4-2),y=startY+r*gapY+(Math.random()*3-1.5);if(x<14||x>W-14||y>FINISH_Y-25)continue;let nearBp=false;for(const bp of bouncePads){if(Math.hypot(x-bp.x,y-bp.y)<40){nearBp=true;break;}}if(!nearBp)pegs.push({x,y});}}
  }

  function drawBg(){
    const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0a1a0a');bg.addColorStop(0.6,'#0a140a');bg.addColorStop(1,'#050a05');
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(80,160,80,0.22)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(14,62);ctx.lineTo(14,FINISH_Y);ctx.moveTo(W-14,62);ctx.lineTo(W-14,FINISH_Y);ctx.stroke();
    ctx.save();ctx.strokeStyle='rgba(245,200,66,0.85)';ctx.lineWidth=3;ctx.setLineDash([8,5]);ctx.beginPath();ctx.moveTo(0,FINISH_Y);ctx.lineTo(W,FINISH_Y);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#f5c842';ctx.font='bold 11px Segoe UI';ctx.textAlign='left';ctx.fillText('🏁 FINISH',8,FINISH_Y-6);ctx.restore();
    for(const p of pegs){ctx.beginPath();ctx.arc(p.x,p.y,PEG_R,0,Math.PI*2);ctx.fillStyle='rgba(180,220,180,0.55)';ctx.fill();}
    for(const bp of bouncePads){ctx.save();ctx.beginPath();ctx.arc(bp.x,bp.y,bp.r,0,Math.PI*2);ctx.fillStyle='rgba(100,255,100,0.08)';ctx.fill();ctx.strokeStyle='rgba(100,255,100,0.25)';ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle='rgba(100,255,100,0.6)';ctx.font='bold 10px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('↑',bp.x,bp.y);ctx.restore();}
  }

  function raceLoop(){
    if(!raceRunning)return;
    drawBg();
    for(const c of coconuts){c.update();c.draw();}
    raceRaf=requestAnimationFrame(raceLoop);
  }

  function onRaceFinish(num){
    winnerNum=num;
    isUltimate=pickedNums.has(num);
    // 즉시 모든 코코넛 정지
    raceRunning=false;
    if(raceRaf){cancelAnimationFrame(raceRaf);raceRaf=null;}
    // 현재 위치 그대로 그리기 (freeze)
    drawBg();
    for(const c of coconuts){
      c.vy=0;c.vx=0;c.finished=false; // 움직임 완전 정지
      c.draw();
    }
    // 1.5초 딜레이 후 결과 화면
    setTimeout(()=>showRaceResult(), 1500);
  }

  function showRaceResult(){
    raceRunning=false;drawBg();for(const c of coconuts)c.draw();
    const ovl=document.getElementById('jp-resultOvl');
    const pickedArr=[...pickedNums].sort((a,b)=>a-b);
    document.getElementById('jp-resultPicked').innerHTML=
      `내가 선택한 번호: <span style="color:#f5c842;font-weight:700;">${pickedArr.map(n=>`🥥${n}`).join('  ')}</span>`;
    if(isUltimate){
      sfxWinUlt();
      ovl.className='ultimate-bg';
      ovl.style.display='flex';
      document.getElementById('jp-resultEmoji').innerHTML='<span style="animation:jpUltTitlePulse 0.8s infinite alternate;display:inline-block;">🏆</span>';
      document.getElementById('jp-resultTitle').innerHTML=
        `<span style="background:linear-gradient(135deg,#ff4444,#f5c842,#44ff44,#44aaff,#aa44ff);
        -webkit-background-clip:text;-webkit-text-fill-color:transparent;
        font-size:30px;filter:drop-shadow(0 0 20px gold);">✨ 궁극 등급 획득! ✨</span>`;
      document.getElementById('jp-resultWinner').innerHTML=
        `<span style="color:#f5c842;font-size:18px;text-shadow:0 0 20px gold;">운명의 코코넛 : ${winnerNum}번 🎊</span>`;
      document.getElementById('jp-resultDesc').innerHTML=
        `선택한 번호 중 <b style="color:#f5c842;font-size:15px;">${winnerNum}번</b>이 먼저 떨어졌다!<br>
        <span style="color:#ffe066;font-weight:700;">궁극의 장비를 손에 넣어라!</span>`;
      for(let i=0;i<3;i++) setTimeout(()=>spawnParticles('ultimate'),i*300);
    } else {
      sfxWinMyth();
      ovl.className='';
      ovl.style.cssText='position:absolute;inset:0;z-index:25;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(0,0,0,0.93);backdrop-filter:blur(6px);';
      document.getElementById('jp-resultEmoji').textContent='🔴';
      document.getElementById('jp-resultTitle').innerHTML='<span style="color:#ff6666">궁극 장비 획득에 실패했다...</span>';
      document.getElementById('jp-resultWinner').innerHTML=`<span style="color:#aaa;font-size:15px;">운명의 코코넛 : ${winnerNum}번</span>`;
      document.getElementById('jp-resultDesc').innerHTML=`아쉽게도 당신의 코코넛은 선택받지 못했다.<br>하지만 <b style="color:#ff6666">신화 등급</b> 장비가 기다린다!`;
      spawnParticles('myth');
    }
  }

  window.jpGoToSlot=function(){
    document.getElementById('jp-resultOvl').classList.remove('show');
    document.getElementById('jp-resultOvl').style.display='none';
    document.getElementById('jp-raceArea').style.display='none';
    const ss=document.getElementById('jp-slotScreen'); ss.style.display='flex';
    if(isUltimate){
      document.getElementById('jp-slotGradeLabel').innerHTML=
        `<span style="background:linear-gradient(135deg,#ff4444,#f5c842,#44ff44,#44aaff,#aa44ff);
        -webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:24px;font-weight:900;">🏆 궁극 등급</span>`;
      document.getElementById('jp-equipSlotBox').style.cssText=
        'width:180px;height:180px;border-radius:20px;overflow:hidden;position:relative;border:3px solid rgba(255,220,0,0.7);box-shadow:0 0 30px rgba(255,200,0,0.4),inset 0 4px 20px rgba(0,0,0,0.8);background:linear-gradient(135deg,#1a1000,#0a0800)';
    } else {
      document.getElementById('jp-slotGradeLabel').innerHTML=
        '<span style="color:#ff6666;font-size:22px;font-weight:900;">🔴 신화 등급</span>';
      document.getElementById('jp-equipSlotBox').style.cssText=
        'width:180px;height:180px;border-radius:20px;overflow:hidden;position:relative;border:3px solid rgba(255,80,80,0.5);box-shadow:0 0 20px rgba(255,60,60,0.3),inset 0 4px 20px rgba(0,0,0,0.8);background:linear-gradient(135deg,#1a0505,#0a0303)';
    }
    preResult=EQUIP_PARTS[Math.floor(Math.random()*EQUIP_PARTS.length)];
    buildEquipReel();
    slotPos=0;slotSpeed=11;slotRunning=true;slotCrawling=false;slotTargetPos=-1;
    document.getElementById('jp-stopEquipBtn').disabled=false;
    document.getElementById('jp-slotTimerFill').style.width='100%';
    slotTimeLeft=10;
    slotTimerInt=setInterval(()=>{
      slotTimeLeft--;
      document.getElementById('jp-slotTimerFill').style.width=(slotTimeLeft/10*100)+'%';
      if(slotTimeLeft<=0){clearInterval(slotTimerInt);if(slotRunning&&!slotCrawling)jpStopSlot();}
    },1000);
    runSlot();
  };

  function buildEquipReel(){
    const ri=document.getElementById('jp-equipReelIn'); ri.innerHTML='';
    for(let i=0;i<100;i++){
      const p=EQUIP_PARTS[i%EQUIP_PARTS.length];
      const d=document.createElement('div'); d.className='equip-item';
      d.innerHTML=`<div class="ei">${p.icon}</div><div class="el">${p.name}</div>`;
      ri.appendChild(d);
    }
    const targetRange=60+Math.floor(Math.random()*20);
    const items=ri.querySelectorAll('.equip-item');
    items[targetRange].querySelector('.ei').textContent=preResult.icon;
    items[targetRange].querySelector('.el').textContent=preResult.name;
  }

  window.jpStopSlot=function(){
    if(slotCrawling||!slotRunning)return;
    clearInterval(slotTimerInt);
    document.getElementById('jp-stopEquipBtn').disabled=true;
    document.getElementById('jp-slotTimerFill').style.width='0%';
    const items=document.getElementById('jp-equipReelIn').querySelectorAll('.equip-item');
    let targetIdx=-1;
    for(let i=Math.ceil(slotPos/180)+2;i<items.length;i++){
      if(items[i].querySelector('.ei').textContent===preResult.icon){targetIdx=i;break;}
    }
    if(targetIdx<0)targetIdx=Math.min(Math.ceil(slotPos/180)+5,items.length-1);
    slotTargetPos=targetIdx*180;slotSpeedAtStop=slotSpeed;slotDecayStart=performance.now();slotCrawling=true;
  };

  function runSlot(){
    if(!slotRunning)return;
    if(slotCrawling){
      const dist=slotTargetPos-slotPos;
      if(dist<=0.5){
        slotPos=slotTargetPos;
        const ri=document.getElementById('jp-equipReelIn');
        ri.style.transition='transform 0.25s ease-out';
        ri.style.transform=`translateY(-${slotPos}px)`;
        slotRunning=false;slotCrawling=false;sfxStop();
        setTimeout(()=>{ri.style.transition='';},300);
        setTimeout(()=>showFinalResult(),950);
        return;
      }
      const spd=Math.max(0.15,slotSpeedAtStop*(dist/slotTargetPos)*3);
      slotPos+=Math.min(spd,slotSpeed);
      if(slotPos>slotTargetPos)slotPos=slotTargetPos;
      if(Math.floor(slotPos/180)!==Math.floor((slotPos-Math.min(spd,slotSpeed))/180))sfxTick();
    } else {
      slotPos+=slotSpeed;
      if(Math.floor(slotPos/180)!==Math.floor((slotPos-slotSpeed)/180))sfxTick();
    }
    document.getElementById('jp-equipReelIn').style.transform=`translateY(-${slotPos}px)`;
    slotRaf=requestAnimationFrame(runSlot);
  }

  function showFinalResult(){
    document.getElementById('jp-slotScreen').style.display='none';
    document.getElementById('jp-finalScreen').classList.add('show');
    document.getElementById('jp-fcIcon').textContent=preResult.icon;
    const gn=isUltimate?'궁극':'신화';
    const partKey=JP_PART_MAP[preResult.name]||'weapon';

    if(isUltimate){
      // 궁극 - 화려한 최종 화면
      document.getElementById('jp-fcGrade').innerHTML=
        `<span style="background:linear-gradient(135deg,#ff4444,#f5c842,#44ff44,#44aaff,#aa44ff);
        -webkit-background-clip:text;-webkit-text-fill-color:transparent;
        font-size:20px;font-weight:900;animation:jpRainbowText 2s linear infinite;">🏆 궁극 등급</span>`;
      document.getElementById('jp-fcPart').textContent=preResult.name;
      document.getElementById('jp-fcName').innerHTML=
        `<span style="background:linear-gradient(135deg,#ff4444,#f5c842,#44ff44,#44aaff,#aa44ff);
        -webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:20px;font-weight:900;">
        궁극 ${preResult.name}</span>`;
      const fc=document.getElementById('jp-finalCard');
      fc.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:22px 28px;border-radius:20px;min-width:220px;text-align:center;background:linear-gradient(135deg,#2a1a00,#1a1000);border:2px solid rgba(255,220,0,0.6);animation:jpUltGlow 1s infinite alternate;';
      for(let i=0;i<4;i++) setTimeout(()=>spawnParticles('ultimate'),i*400);
      sfxWinUlt();
      document.getElementById('jp-finalScreen').style.background=
        'radial-gradient(ellipse at 50% 30%,rgba(60,30,0,0.98),rgba(0,0,0,0.97))';
    } else {
      document.getElementById('jp-fcGrade').innerHTML='<span style="color:#ff6666;font-size:18px;font-weight:900;">🔴 신화 등급</span>';
      document.getElementById('jp-fcPart').textContent=preResult.name;
      document.getElementById('jp-fcName').textContent=`신화 ${preResult.name}`;
      const fc=document.getElementById('jp-finalCard');
      fc.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:22px 28px;border-radius:20px;min-width:220px;text-align:center;background:linear-gradient(135deg,#2a0808,#1a0505);border:2px solid rgba(255,80,80,0.5);animation:jpMythGlow 1s infinite alternate;';
      spawnParticles('myth'); sfxWinMyth();
    }

    // 10초 자동복귀
    const retSec=document.getElementById('jp-returnSec');
    document.getElementById('jp-returnBar').style.display='block';
    let n=10;
    const retInt=setInterval(()=>{n--;if(retSec)retSec.textContent=n;if(n<=0){clearInterval(retInt);_jackpotDone(isUltimate?'ultimate':'myth',partKey);}},1000);
    document.getElementById('jp-exitBtn').onclick=()=>{clearInterval(retInt);_jackpotDone(isUltimate?'ultimate':'myth',partKey);};
  }

  // ── 픽 화면 ──
  window.jpShowPick=function(){
    document.getElementById('jp-startScreen').style.display='none';
    document.getElementById('jp-pickScreen').style.display='flex';
    pickedNums.clear(); buildCocoGrid();
  };

  function buildCocoGrid(){
    const grid=document.getElementById('jp-coconutGrid'); grid.innerHTML='';
    for(let i=1;i<=10;i++){
      const btn=document.createElement('div'); btn.className='jp-coco-btn';
      btn.style.background=`radial-gradient(circle at 35% 35%,${COCO_COLORS[i-1]}cc,${COCO_COLORS[i-1]}44)`;
      btn.innerHTML=`<div class="cico">🥥</div><div class="cnum">${i}</div>`;
      btn.addEventListener('click',()=>togglePick(i,btn));
      btn.addEventListener('touchstart',e=>{e.preventDefault();togglePick(i,btn);},{passive:false});
      grid.appendChild(btn);
    }
  }

  function togglePick(num,btn){
    if(pickedNums.has(num)){pickedNums.delete(num);btn.classList.remove('picked');}
    else{if(pickedNums.size>=3)return;pickedNums.add(num);btn.classList.add('picked');sfxPick();}
    const left=3-pickedNums.size;
    document.getElementById('jp-pickInfo').innerHTML=
      `맞히면 <span style="background:linear-gradient(135deg,#ff4444,#f5c842,#44ff44,#44aaff,#aa44ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-weight:900;">궁극</span> 등급, 틀리면 <span style="color:#ff6666;font-weight:900;">신화</span> 등급 장비 획득!`+
      (left>0?`<br><span style="color:rgba(255,255,255,0.55);font-size:11px;">${left}개 더 선택 (${pickedNums.size}/3)</span>`:'');
    document.getElementById('jp-startRaceBtn').style.display=pickedNums.size===3?'block':'none';
  }

  window.jpPrepareRace=function(){
    document.getElementById('jp-pickScreen').style.display='none';
    document.getElementById('jp-raceArea').style.display='block';
    const nums=[...pickedNums].sort((a,b)=>a-b);
    document.getElementById('jp-pickedDisplay').textContent=`내 번호: ${nums.map(n=>`🥥${n}`).join('  ')}`;
    createPegs(); coconuts=[]; raceFinished=false;
    for(let i=1;i<=10;i++) coconuts.push(new Coconut(i,30+Math.random()*(W-60)));
    drawBg(); for(const c of coconuts)c.draw();
    shakeReady=true;
    document.getElementById('jp-shakeHint').style.display='flex';
    const ra=document.getElementById('jp-raceArea');
    function onShake(e){
      if(!shakeReady)return; e.preventDefault();
      shakeReady=false; ra.removeEventListener('touchstart',onShake); ra.removeEventListener('click',onShake);
      sfxShake();
      document.getElementById('jp-shakeHint').style.display='none';
      document.getElementById('jp-gw').classList.add('shaking');
      setTimeout(()=>document.getElementById('jp-gw').classList.remove('shaking'),2000);
      setTimeout(()=>{raceRunning=true;raceRaf=requestAnimationFrame(raceLoop);},2000);
    }
    ra.addEventListener('touchstart',onShake,{passive:false});
    ra.addEventListener('click',onShake);
  };

  // 시작 화면 표시
  document.getElementById('jp-startScreen').style.display='flex';
}