// ============================================================
// [던전] 원숭이 보물사원 - 본게임 연동 버전
// ============================================================

function startDungeonMini() {
  const existing = document.getElementById('cave-dungeon-overlay');
  if (existing) existing.remove();

  // 본게임 스탯 수집
  const stats = (typeof calcTotalStats === 'function') ? calcTotalStats() : {};
  const initATK   = Math.round(stats.atk  || 100);
  const initDEF   = Math.round(stats.def  || 100);
  const initCRIT  = Math.round(stats.crit || 10);
  const initMaxHP = G.maxHp || 100;
  const initRegion= Math.max(1, Math.min(11, (APP.unlockedZone||1)));

  // 오버레이 생성
  const overlay = document.createElement('div');
  overlay.id = 'cave-dungeon-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:5000;background:rgba(0,0,0,.95);display:flex;justify-content:center;align-items:center;';

  // CSS 주입
  const styleEl = document.createElement('style');
  styleEl.id = 'cave-dungeon-style';
  styleEl.textContent = "  * { box-sizing: border-box; }\n  body {\n    margin: 0; min-height: 100vh;\n    background: #0a0514;\n    color: #fff;\n    font-family: 'Segoe UI', 'Malgun Gothic', sans-serif;\n    display: flex; flex-direction: column; align-items: center;\n    padding: 20px;\n  }\n\n  /* ============================================================\n     LAUNCHER\n     ============================================================ */\n  .wrap {\n    width: 100%; max-width: 400px;\n    background: rgba(255,255,255,.04);\n    border: 1px solid rgba(255,255,255,.1);\n    border-radius: 14px; padding: 20px;\n  }\n  .wrap h1 { font-size: 18px; margin: 0 0 6px; text-align: center; }\n  .hint { font-size: 11px; color: rgba(255,255,255,.5); text-align: center; margin-bottom: 16px; line-height: 1.6; }\n  .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 10px 0; font-size: 13px; }\n  .row label { color: rgba(255,255,255,.7); flex: 0 0 90px; }\n  .row input[type=range] { flex: 1; }\n  .row .val { flex: 0 0 50px; text-align: right; color: #ffe44d; font-weight: 700; font-size: 12px; }\n  .region-select {\n    width: 100%; padding: 10px; margin-bottom: 10px;\n    background: rgba(255,255,255,.05); color: #fff;\n    border: 1px solid rgba(255,255,255,.15); border-radius: 8px; font-size: 13px;\n  }\n  .start {\n    width: 100%; padding: 14px; margin-top: 18px;\n    background: linear-gradient(135deg,#f5c842,#d4900a); color: #1a0a00;\n    border: none; border-radius: 10px; font-size: 15px; font-weight: 900; cursor: pointer;\n  }\n  .start:hover { transform: scale(1.02); }\n  .note { margin-top: 14px; padding: 10px; font-size: 11px; line-height: 1.6;\n    background: rgba(255,220,0,.08); border: 1px solid rgba(255,220,0,.2);\n    border-radius: 8px; color: rgba(255,220,0,.8); }\n\n  /* ============================================================\n     GAME FRAME (common)\n     ============================================================ */\n  #game-root {\n    position: fixed; inset: 0; z-index: 4000;\n    display: none; justify-content: center; align-items: center;\n    background: rgba(0,0,0,.92);\n    font-family: 'Segoe UI', sans-serif;\n  }\n  #game-frame {\n    width: 380px; height: 680px; position: relative;\n    border-radius: 18px; overflow: hidden;\n    box-shadow: 0 0 80px rgba(80,180,80,.3);\n  }\n  #bg-layer { position: absolute; inset: 0; z-index: 0; }\n  #map-view { position: absolute; left: 0; right: 0; top: 56px; bottom: 86px; overflow: hidden; z-index: 1; }\n  #map-container {\n    position: absolute; left: 0; right: 0; bottom: 0;\n    transition: transform 900ms cubic-bezier(.4,0,.2,1);\n    display: flex; flex-direction: column-reverse;\n  }\n\n  /* floors */\n  .floor {\n    position: relative; height: 170px;\n    display: flex; flex-direction: column; align-items: center; justify-content: center;\n    gap: 6px;\n  }\n  .floor-label {\n    position: absolute; top: 8px; left: 14px;\n    font-size: 10px; letter-spacing: 2px;\n    opacity: .55;\n  }\n  .floor-title {\n    font-size: 11px; font-weight: 800; opacity: .75;\n    letter-spacing: 1px;\n  }\n  .tiles-row { display: flex; gap: 10px; justify-content: center; align-items: center; }\n  .tile {\n    width: 72px; height: 88px; border-radius: 12px;\n    display: flex; flex-direction: column; align-items: center; justify-content: center;\n    gap: 3px; cursor: pointer;\n    font-size: 30px; font-weight: 900;\n    position: relative; overflow: hidden;\n    transition: transform .2s, box-shadow .2s;\n  }\n  .tile.blind { animation: tileBlindBreath 2s infinite alternate; }\n  .tile.revealed { cursor: default; animation: none; }\n  .tile.done { opacity: .35; filter: grayscale(1); cursor: default; animation: none; }\n  .tile.locked { opacity: .25; cursor: not-allowed; animation: none; }\n  .tile-label { font-size: 9px; font-weight: 800; opacity: .85; }\n  .tile-qmark { font-size: 36px; font-weight: 900; }\n\n  /* path lines between floors */\n  .path-seg {\n    height: 20px; width: 2px;\n    margin: 0 auto;\n    background: currentColor; opacity: .3;\n  }\n\n  /* Top bar */\n  #top-bar {\n    position: absolute; top: 0; left: 0; right: 0; height: 56px; z-index: 30;\n    display: flex; align-items: center; padding: 0 14px; gap: 10px;\n    background: linear-gradient(180deg, rgba(0,0,0,.75), rgba(0,0,0,.3));\n    backdrop-filter: blur(8px);\n  }\n  .hp-bar {\n    flex: 1; height: 26px; border-radius: 4px;\n    background: rgba(255,255,255,.08); border: 2px solid rgba(255,255,255,.2);\n    position: relative; overflow: hidden;\n    box-shadow: inset 0 2px 4px rgba(0,0,0,.4);\n  }\n  .hp-fill {\n    height: 100%;\n    background: linear-gradient(to right, #00aa44, #44ff88);\n    transition: width .6s cubic-bezier(.3,1,.3,1);\n    border-radius: 2px 0 0 2px;\n  }\n  .hp-text { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;\n    font-size: 26px; font-weight: 900; font-family: 'Arial Black','Malgun Gothic',sans-serif; color: #fff; text-shadow: none; letter-spacing: 0; }\n  .top-icon { font-size: 20px; }\n  .top-stones { font-size: 11px; font-weight: 800; color: #ffe44d; }\n\n  /* Bottom bar */\n  #bottom-bar {\n    position: absolute; bottom: 0; left: 0; right: 0; height: 86px; z-index: 30;\n    display: flex; flex-direction: column;\n    background: linear-gradient(0deg, rgba(0,0,0,.85), rgba(0,0,0,.4));\n    backdrop-filter: blur(8px);\n    font-size: 11px;\n    padding: 6px 0 8px;\n  }\n  #bottom-row1 {\n    display: flex; align-items: center; justify-content: space-between;\n    padding: 0 14px; height: 22px;\n  }\n  #bottom-row2 {\n    flex: 1; display: flex; align-items: center; padding: 0 10px; min-height: 0;\n  }\n  #loot-strip {\n    flex: 1; display: flex; gap: 5px; overflow-x: auto; overflow-y: hidden;\n    scrollbar-width: thin; padding: 2px 4px;\n    align-items: center;\n  }\n  #loot-strip::-webkit-scrollbar { height: 4px; }\n  #loot-strip::-webkit-scrollbar-thumb { background: rgba(140,80,40,.4); border-radius: 2px; }\n  .loot-chip {\n    flex-shrink: 0;\n    width: 38px; height: 44px; border-radius: 7px;\n    background: rgba(0,0,0,.35);\n    display: flex; flex-direction: column; align-items: center; justify-content: center;\n    gap: 1px;\n    font-size: 17px;\n    position: relative;\n  }\n  .loot-chip .grade-dot {\n    position: absolute; top: 2px; right: 2px;\n    width: 6px; height: 6px; border-radius: 50%;\n  }\n  .loot-empty {\n    flex: 1; text-align: center; font-size: 10px; opacity: .4; font-style: italic;\n    letter-spacing: 1px;\n  }\n  .floor-indicator { font-weight: 800; font-size: 12px; }\n  .items-indicator { font-size: 11px; opacity: .7; }\n\n  /* Overlay layer (modals, mystery, chest, etc) */\n  #overlay-layer {\n    position: absolute; inset: 0; z-index: 40; pointer-events: none;\n  }\n  .modal {\n    position: absolute; inset: 0;\n    display: flex; justify-content: center; align-items: center; padding: 20px;\n    background: rgba(0,0,0,.8); backdrop-filter: blur(6px);\n    pointer-events: auto;\n    animation: modalIn .35s ease-out;\n  }\n  .modal-inner {\n    background: linear-gradient(160deg, #1a0f2e, #0d0619);\n    border: 1px solid rgba(255,255,255,.15);\n    border-radius: 14px; padding: 22px 20px;\n    width: 100%; max-width: 310px;\n    color: #fff; text-align: center;\n    box-shadow: 0 10px 40px rgba(0,0,0,.6);\n  }\n  .modal-title { font-size: 15px; font-weight: 900; margin-bottom: 10px; }\n  .modal-body { font-size: 12px; color: rgba(255,255,255,.8); line-height: 1.7; margin-bottom: 16px; }\n  .btn {\n    width: 100%; padding: 11px; border-radius: 9px; border: none;\n    font-size: 13px; font-weight: 900; cursor: pointer; margin-top: 6px;\n    transition: transform .15s;\n  }\n  .btn:hover { transform: scale(1.02); }\n  .btn-primary { background: linear-gradient(135deg,#f5c842,#d4900a); color: #1a0a00; }\n  .btn-danger  { background: linear-gradient(135deg,#cc2222,#770000); color: #fff; }\n  .btn-sub     { background: rgba(255,255,255,.08); color: #fff; border: 1px solid rgba(255,255,255,.2); }\n\n  /* Battle layer */\n  #battle-layer {\n    position: absolute; inset: 0; z-index: 60;\n    display: none;\n  }\n\n  /* ============================================================\n     CAVE CROSS-SECTION THEME\n     ============================================================ */\n  #bg-layer {\n    background:\n      radial-gradient(ellipse at 50% 100%, rgba(60,20,10,.6), transparent 60%),\n      radial-gradient(ellipse at 30% 40%, rgba(80,30,15,.4), transparent 50%),\n      radial-gradient(ellipse at 70% 70%, rgba(40,15,5,.5), transparent 50%),\n      linear-gradient(180deg, #1a0a05 0%, #0a0402 50%, #050100 100%);\n  }\n  #bg-layer::before {\n    content:''; position: absolute; inset: 0;\n    background-image:\n      radial-gradient(circle at 15% 10%, rgba(0,0,0,.4) 0, transparent 8%),\n      radial-gradient(circle at 85% 25%, rgba(0,0,0,.35) 0, transparent 7%),\n      radial-gradient(circle at 30% 45%, rgba(0,0,0,.3) 0, transparent 6%),\n      radial-gradient(circle at 75% 60%, rgba(0,0,0,.4) 0, transparent 9%),\n      radial-gradient(circle at 20% 80%, rgba(0,0,0,.35) 0, transparent 7%),\n      radial-gradient(circle at 90% 90%, rgba(0,0,0,.4) 0, transparent 8%);\n    pointer-events: none;\n  }\n  #bg-layer::after {\n    content:''; position: absolute; inset: 0;\n    background:\n      linear-gradient(90deg, rgba(0,0,0,.5) 0%, transparent 8%, transparent 92%, rgba(0,0,0,.5) 100%);\n    pointer-events: none;\n  }\n  .floor {\n    color: rgba(230,200,150,.85);\n  }\n  .floor::before {\n    content:''; position: absolute; top: 0; left: 10%; right: 10%; height: 2px;\n    background:\n      radial-gradient(ellipse at center, rgba(120,70,30,.6), transparent 70%);\n    filter: blur(1px);\n  }\n  .floor::after {\n    content:''; position: absolute; left: 0; right: 0; top: 2px; height: 14px;\n    background:\n      repeating-linear-gradient(\n        90deg,\n        rgba(0,0,0,.2) 0px, rgba(0,0,0,.2) 3px,\n        transparent 3px, transparent 12px,\n        rgba(0,0,0,.4) 12px, rgba(0,0,0,.4) 16px,\n        transparent 16px, transparent 24px\n      );\n    opacity: .4; pointer-events: none;\n  }\n  .floor-label {\n    color: rgba(200,150,90,.75);\n    font-style: italic; font-family: Georgia, serif;\n    text-shadow: 0 1px 2px rgba(0,0,0,.8);\n  }\n  .floor-title {\n    color: rgba(230,200,150,.8);\n    text-shadow: 0 1px 2px rgba(0,0,0,.8);\n    font-family: Georgia, serif;\n  }\n  .tile {\n    background: linear-gradient(160deg, #2a1a0d 0%, #1a0f05 60%, #0d0602 100%);\n    border: 2px solid #4a2a12;\n    box-shadow:\n      0 4px 12px rgba(0,0,0,.6),\n      inset 0 2px 3px rgba(120,70,30,.25),\n      inset 0 -3px 6px rgba(0,0,0,.5);\n    color: rgba(220,180,120,.85);\n  }\n  .tile.blind {\n    background:\n      radial-gradient(circle at 30% 30%, rgba(80,40,15,.4), transparent 60%),\n      linear-gradient(160deg, #2a1a0d 0%, #1a0f05 60%, #0d0602 100%);\n  }\n  .tile.blind:hover {\n    transform: translateY(-3px);\n    box-shadow:\n      0 8px 20px rgba(0,0,0,.7), 0 0 16px rgba(255,140,40,.3),\n      inset 0 2px 3px rgba(160,100,40,.4),\n      inset 0 -3px 6px rgba(0,0,0,.5);\n    border-color: #8a4a22;\n  }\n  .tile.revealed-combat { border-color: #8a2222; box-shadow: 0 4px 14px rgba(0,0,0,.6), 0 0 18px rgba(200,60,40,.4), inset 0 1px 3px rgba(200,60,30,.2); }\n  .tile.revealed-elite   { border-color: #bb6622; box-shadow: 0 4px 14px rgba(0,0,0,.6), 0 0 22px rgba(255,120,40,.5), inset 0 1px 3px rgba(255,140,60,.25); }\n  .tile.revealed-chest   { border-color: #ccaa22; box-shadow: 0 4px 14px rgba(0,0,0,.6), 0 0 22px rgba(255,220,40,.5), inset 0 1px 3px rgba(255,220,80,.3); }\n  .tile.revealed-heal    { border-color: #44aa55; box-shadow: 0 4px 14px rgba(0,0,0,.6), 0 0 18px rgba(80,200,100,.4), inset 0 1px 3px rgba(120,220,140,.2); }\n  .tile.revealed-heal50  { border-color: #44ccaa; box-shadow: 0 4px 14px rgba(0,0,0,.6), 0 0 22px rgba(80,220,180,.5), inset 0 1px 3px rgba(120,240,200,.25); }\n  .tile.revealed-heal100 { border-color: #eeeeff; box-shadow: 0 4px 14px rgba(0,0,0,.6), 0 0 28px rgba(240,240,255,.6), inset 0 1px 4px rgba(255,255,255,.3); }\n  .tile.revealed-boss    { border-color: #cc2266; box-shadow: 0 4px 14px rgba(0,0,0,.6), 0 0 30px rgba(255,50,130,.6), inset 0 1px 3px rgba(255,80,160,.3); }\n  .path-seg {\n    color: rgba(140,80,40,.6);\n    background: linear-gradient(180deg, rgba(140,80,40,.4), rgba(80,40,20,.5));\n    width: 3px; border-radius: 2px;\n  }\n  .floor.current .floor-label {\n    color: #ffcc66;\n    text-shadow: 0 0 10px rgba(255,180,80,.7), 0 1px 2px rgba(0,0,0,.8);\n  }\n  #top-bar, #bottom-bar {\n    border-top: 1px solid rgba(80,40,20,.5);\n    border-bottom: 1px solid rgba(80,40,20,.5);\n    background: linear-gradient(180deg, rgba(20,8,3,.9), rgba(10,4,1,.6));\n  }\n\n  /* torch glow (cave only) */\n  .floor.current::before {\n    animation: torchFlicker 1.8s infinite alternate ease-in-out;\n    filter: blur(2px);\n    background: radial-gradient(ellipse at center, rgba(255,180,80,.6), rgba(255,120,30,.3) 40%, transparent 75%);\n    height: 4px;\n  }\n\n  /* ============================================================\n     ANIMATIONS\n     ============================================================ */\n  @keyframes tileBlindBreath {\n    from { opacity: .85; }\n    to   { opacity: 1; }\n  }\n  @keyframes modalIn {\n    from { opacity: 0; transform: scale(.9); }\n    to   { opacity: 1; transform: scale(1); }\n  }\n  @keyframes torchFlicker {\n    0%   { opacity: .7; }\n    30%  { opacity: .95; }\n    50%  { opacity: .8; }\n    80%  { opacity: 1; }\n    100% { opacity: .75; }\n  }\n  @keyframes currentFloorPulse {\n    from { filter: drop-shadow(0 0 0 currentColor); }\n    to   { filter: drop-shadow(0 0 6px currentColor); }\n  }\n  .floor.current { animation: currentFloorPulse 1.3s infinite alternate; }\n\n  /* Smoke particles */\n  .smoke-wrap {\n    position: absolute; inset: 0;\n    pointer-events: none; overflow: hidden;\n    border-radius: 12px;\n  }\n  .smoke-p {\n    position: absolute;\n    width: 50px; height: 50px;\n    border-radius: 50%;\n    background: radial-gradient(circle, rgba(220,220,230,.9) 0%, rgba(180,180,200,.5) 40%, transparent 70%);\n    opacity: 0; transform: scale(0);\n    filter: blur(2px);\n  }\n  .smoke-p {\n    background: radial-gradient(circle, rgba(150,130,100,.95) 0%, rgba(90,70,50,.6) 40%, transparent 70%);\n  }\n  @keyframes smokePuff {\n    0%   { opacity: 0; transform: scale(.3) translate(0,0); }\n    20%  { opacity: 1; transform: scale(1.2) translate(var(--dx1,0), var(--dy1,-6px)); }\n    60%  { opacity: .85; transform: scale(1.8) translate(var(--dx2,4px), var(--dy2,-14px)); }\n    100% { opacity: 0; transform: scale(2.6) translate(var(--dx3,8px), var(--dy3,-22px)); }\n  }\n\n  /* Reveal icon pop */\n  @keyframes iconPop {\n    0%   { opacity: 0; transform: scale(.3); }\n    60%  { opacity: 1; transform: scale(1.25); }\n    100% { opacity: 1; transform: scale(1); }\n  }\n  .tile.revealing .tile-qmark { animation: qFade .3s forwards; }\n  @keyframes qFade { to { opacity: 0; transform: scale(.5); } }\n  .tile.revealed .tile-content { animation: iconPop .5s ease-out; }\n\n  /* Camera scroll pulse when changing floor */\n  @keyframes floorArriveFlash {\n    0% { box-shadow: 0 0 0 currentColor; }\n    50% { box-shadow: 0 0 40px currentColor; }\n    100% { box-shadow: 0 0 0 currentColor; }\n  }\n\n  /* Battle scene (ported) */\n  @keyframes caveBtnPulse { from { box-shadow: 0 0 4px rgba(160,80,255,.3) } to { box-shadow: 0 0 12px rgba(160,80,255,.7) } }\n  .big-card {\n    width: 120px; height: 170px; border-radius: 14px;\n    display: flex; flex-direction: column; align-items: center; justify-content: center;\n    box-shadow: 0 0 30px rgba(0,0,0,.6);\n  }\n  .flip-card { width: 120px; height: 170px; perspective: 1000px; }\n  .flip-card-inner { position: relative; width: 100%; height: 100%; transition: transform 800ms; transform-style: preserve-3d; }\n  .flip-card-inner.flipped { transform: rotateY(180deg); }\n  .flip-card-face { position: absolute; inset: 0; border-radius: 14px;\n    display: flex; flex-direction: column; align-items: center; justify-content: center;\n    -webkit-backface-visibility: hidden; backface-visibility: hidden;\n    box-shadow: 0 0 30px rgba(0,0,0,.6);\n  }\n  .flip-card-back-face { background: linear-gradient(135deg, #2a0a5a, #100428); border: 3px solid rgba(160,80,255,.6); }\n  .flip-card-front-face { transform: rotateY(180deg); border: 3px solid #fff; }\n\n  #battle-center {\n    position: absolute; inset: 0; z-index: 70;\n    display: none; justify-content: center; align-items: center;\n  }\n\n  /* ============================================================\n     DUEL WINNER/LOSER CARD EFFECTS\n     ============================================================ */\n  .card-winner {\n    animation: cardWinPulse 1.1s cubic-bezier(.2,1.6,.4,1) forwards;\n    z-index: 5;\n  }\n  @keyframes cardWinPulse {\n    0%   { transform: scale(1) translateY(0); filter: drop-shadow(0 0 0 rgba(255,220,0,0)); }\n    25%  { transform: scale(1.18) translateY(-6px); filter: drop-shadow(0 0 24px rgba(255,220,0,.95)) drop-shadow(0 0 48px rgba(255,180,40,.6)); }\n    60%  { transform: scale(1.10) translateY(-3px); filter: drop-shadow(0 0 18px rgba(255,220,0,.8)) drop-shadow(0 0 32px rgba(255,180,40,.4)); }\n    100% { transform: scale(1.08) translateY(-2px); filter: drop-shadow(0 0 16px rgba(255,220,0,.75)) drop-shadow(0 0 28px rgba(255,180,40,.35)); }\n  }\n  .card-loser {\n    animation: cardLoseSlump 1.1s cubic-bezier(.4,0,.6,1) forwards;\n    z-index: 2;\n  }\n  @keyframes cardLoseSlump {\n    0%   { transform: scale(1) rotate(0deg) translateY(0); opacity: 1; filter: none; }\n    30%  { transform: scale(.92) rotate(-3deg) translateY(4px); opacity: .75; filter: grayscale(.3) brightness(.7); }\n    100% { transform: scale(.85) rotate(-5deg) translateY(8px); opacity: .5;  filter: grayscale(.5) brightness(.55); }\n  }\n  .win-badge {\n    position: absolute;\n    top: -14px; right: -12px;\n    background: linear-gradient(135deg, #ffe44d 0%, #ff9900 100%);\n    color: #3a1a00;\n    font-size: 11px; font-weight: 900;\n    padding: 4px 10px; border-radius: 12px;\n    box-shadow: 0 0 14px rgba(255,220,0,.9), 0 2px 6px rgba(0,0,0,.5);\n    border: 1.5px solid rgba(255,255,255,.6);\n    animation: badgePop .5s cubic-bezier(.2,1.8,.4,1) .15s backwards;\n    z-index: 6; pointer-events: none;\n    letter-spacing: 1px;\n  }\n  @keyframes badgePop {\n    0%   { transform: scale(0) rotate(-30deg); opacity: 0; }\n    70%  { transform: scale(1.4) rotate(8deg);  opacity: 1; }\n    100% { transform: scale(1)   rotate(0deg);  opacity: 1; }\n  }\n  /* Shockwave ring from winner */\n  .win-shockwave {\n    position: absolute; inset: 0;\n    border-radius: 14px;\n    pointer-events: none;\n    animation: shockwave 1s ease-out forwards;\n  }\n  @keyframes shockwave {\n    0%   { transform: scale(.8);  opacity: 0; box-shadow: 0 0 0 0px rgba(255,220,0,.6); }\n    30%  { transform: scale(1.05); opacity: 1; box-shadow: 0 0 0 8px rgba(255,220,0,.4); }\n    100% { transform: scale(1.4); opacity: 0; box-shadow: 0 0 0 40px rgba(255,220,0,0); }\n  }\n\n  /* Reward card glow (\uc601\uc6c5 \uc774\uc0c1) */\n  @keyframes rewardCardGlow {\n    0%   { filter: brightness(1) saturate(1); }\n    100% { filter: brightness(1.25) saturate(1.3); }\n  }\n\n  /* BATTLE START \ub4f1\uc7a5 \uc5f0\ucd9c (CSS keyframe\uc73c\ub85c \uc77c\uad00\uc131 \uc788\uac8c \ucc98\ub9ac) */\n  @keyframes battleStartIn {\n    0%   { opacity: 0; transform: scale(.55); }\n    22%  { opacity: 1; transform: scale(1.05); }\n    38%  { opacity: 1; transform: scale(1); }\n    72%  { opacity: 1; transform: scale(1); }\n    100% { opacity: 0; transform: scale(1.25); }\n  }\n  @keyframes battleStartSub {\n    0%   { opacity: 0; }\n    15%  { opacity: 1; }\n    72%  { opacity: 1; }\n    100% { opacity: 0; }\n  }\n\n  /* HP \uccb4\ub825\ubc14 \uc704/\uc544\ub798 \ud070 \ub370\ubbf8\uc9c0 \uc22b\uc790 */\n  .hp-dmg-pop, .hp-dmg-pop-down {\n    position: absolute;\n    left: 50%;\n    font-size: 46px;\n    font-weight: 900;\n    pointer-events: none;\n    z-index: 20;\n    text-shadow:\n      0 0 12px currentColor,\n      0 0 24px currentColor,\n      0 3px 6px rgba(0,0,0,.95),\n      -2px -2px 0 rgba(0,0,0,.8),\n      2px -2px 0 rgba(0,0,0,.8),\n      -2px 2px 0 rgba(0,0,0,.8),\n      2px 2px 0 rgba(0,0,0,.8);\n    white-space: nowrap;\n    letter-spacing: 1px;\n    transform: translate(-50%, 0);\n  }\n  .hp-dmg-pop      { top: -8px;    animation: hpDmgPop     1.6s cubic-bezier(.2,.8,.3,1) forwards; }\n  .hp-dmg-pop-down { bottom: -8px; animation: hpDmgPopDown 1.6s cubic-bezier(.2,.8,.3,1) forwards; }\n  @keyframes hpDmgPop {\n    0%   { opacity: 0; transform: translate(-50%,  30%) scale(.3)  rotate(-8deg); }\n    15%  { opacity: 1; transform: translate(-50%, -90%) scale(1.4) rotate(3deg); }\n    30%  { opacity: 1; transform: translate(-50%,-120%) scale(1.15) rotate(-1deg); }\n    75%  { opacity: 1; transform: translate(-50%,-130%) scale(1.05) rotate(0deg); }\n    100% { opacity: 0; transform: translate(-50%,-160%) scale(.95) rotate(0deg); }\n  }\n  @keyframes hpDmgPopDown {\n    0%   { opacity: 0; transform: translate(-50%, -30%) scale(.3)  rotate(-8deg); }\n    15%  { opacity: 1; transform: translate(-50%,  90%) scale(1.4) rotate(3deg); }\n    30%  { opacity: 1; transform: translate(-50%, 120%) scale(1.15) rotate(-1deg); }\n    75%  { opacity: 1; transform: translate(-50%, 130%) scale(1.05) rotate(0deg); }\n    100% { opacity: 0; transform: translate(-50%, 160%) scale(.95) rotate(0deg); }\n  }\n\n  /* \ubcf4\ubb3c\uc0c1\uc790 \ub099\ud558 */\n  @keyframes chestDrop {\n    0%   { transform: translate(-50%, -110px) scale(.5); opacity: 0; }\n    40%  { transform: translate(-50%, 6px)   scale(1.08); opacity: 1; }\n    55%  { transform: translate(-50%, -10px) scale(1.0);  opacity: 1; }\n    72%  { transform: translate(-50%, 2px)   scale(1.05); }\n    100% { transform: translate(-50%, 0)     scale(1);    opacity: 1; }\n  }\n  @keyframes sparkle {\n    0%   { opacity: .3; transform: scale(.7) rotate(0deg); }\n    100% { opacity: 1;  transform: scale(1.3) rotate(45deg); }\n  }\n</style>\n";
  overlay.appendChild(styleEl);

  // 추가 스타일 (프레임 배경)
  const styleEl2 = document.createElement('style');
  styleEl2.textContent = '#game-root{position:relative!important;width:380px!important;height:680px!important;display:flex!important;justify-content:center;align-items:center;background:none!important;}#game-frame{width:380px!important;height:680px!important;background:linear-gradient(160deg,#0a0514,#050208)!important;}';
  overlay.appendChild(styleEl2);

  // HTML 주입
  const wrapper = document.createElement('div');
  wrapper.innerHTML = "<div id=\"game-root\">\n  <div id=\"game-frame\">\n    <div id=\"bg-layer\"></div>\n    <div id=\"top-bar\">\n      <span class=\"top-icon\">\u2764\ufe0f</span>\n      <div class=\"hp-bar\">\n        <div class=\"hp-fill\" id=\"hp-fill\" style=\"width:100%;\"></div>\n        <div class=\"hp-text\" id=\"hp-text\">500/500</div>\n      </div>\n      <span class=\"top-stones\" id=\"top-stones\">\ud83e\udea8 0</span>\n    </div>\n    <div id=\"map-view\"><div id=\"map-container\"></div></div>\n    <div id=\"bottom-bar\">\n      <div id=\"bottom-row1\">\n        <div class=\"floor-indicator\" id=\"floor-indicator\">1/6\uce35</div>\n        <div class=\"items-indicator\" id=\"items-indicator\">\ud83d\udce6 0</div>\n      </div>\n      <div id=\"bottom-row2\"><div id=\"loot-strip\"></div></div>\n    </div>\n    <div id=\"overlay-layer\"></div>\n    <div id=\"battle-layer\"></div>\n    <div id=\"battle-center\"></div>\n  </div>\n</div>";
  overlay.appendChild(wrapper.firstElementChild);

  document.body.appendChild(overlay);

  // IIFE로 충돌 방지
  (function() {
    // 던전 전용 상수
    let GRADES = {
      normal: { name:'일반', icon:'⚪', color:'#aaaaaa' },
      good:   { name:'고급', icon:'🟢', color:'#44cc44' },
      rare:   { name:'희귀', icon:'🔵', color:'#4488ff' },
      hero:   { name:'영웅', icon:'🟣', color:'#cc44ff' },
      legend: { name:'전설', icon:'🟡', color:'#ffcc00' },
      mythic: { name:'신화', icon:'🔴', color:'#ff2244' },
    };
    let GRADE_ORDER = ['normal','good','rare','hero','legend','mythic'];
    let GLOW_GRADES = new Set(['hero','legend','mythic']);
    let PARTS = {
      weapon:   { icon:'⚔️',  name:'무기'   },
      head:     { icon:'🪖',  name:'머리'   },
      shoulder: { icon:'🦺',  name:'어깨'   },
      chest:    { icon:'🛡️',  name:'가슴'   },
      cape:     { icon:'🧣',  name:'망토'   },
      leg:      { icon:'👖',  name:'다리'   },
      hand:     { icon:'🧤',  name:'손'     },
      ring:     { icon:'💍',  name:'반지'   },
      necklace: { icon:'📿',  name:'목걸이' },
      earring:  { icon:'👂',  name:'귀걸이' },
    };

    // $ = 오버레이 내부에서만 탐색
    function $(id) {
      const root = document.getElementById('cave-dungeon-overlay');
      return root ? root.querySelector('#'+id) : null;
    }

    // ── 원본 던전 로직 ──
// ============================================================
// CONSTANTS
// ============================================================
const REGION_BASE = [
  { atk: 28,  hp: 96  },  // 1지역 (20% 하향)
  { atk: 48,  hp: 112 },  // 2지역 (20% 하향)
  { atk: 85,  hp: 160 },
  { atk: 125, hp: 180 },  { atk: 175, hp: 200 },  { atk: 225, hp: 220 },
  { atk: 275, hp: 250 },  { atk: 350, hp: 300 },  { atk: 450, hp: 400 },
  { atk: 600, hp: 500 },  { atk: 650, hp: 600 },
];

const STAGE_MULT = {
  normal: { atkDefMul: 0.65, hpMul: 0.7,  crit: 10, name:'일반 원숭이', icon:'🐒' },
  elite:  { atkDefMul: 1.0,  hpMul: 1.0,  crit: 15, name:'정예 원숭이', icon:'🦍' },
  boss:   { atkDefMul: 1.25, hpMul: 1.35, crit: 25, name:'대장 원숭이', icon:'🦧' },
};

// 빛나는 효과 적용 등급 (영웅 이상)


// 지역별 등장 등급 범위 (인덱스는 0부터, 지역 번호는 1부터)
function regionGrades(regionIdx) {
  const r = regionIdx + 1;
  if (r === 1)  return ['normal', 'good'];                             // 2등급
  if (r === 2)  return ['normal', 'good', 'rare'];                     // 3등급
  if (r <= 5)   return ['normal', 'good', 'rare', 'hero'];             // 4등급
  if (r <= 7)   return ['normal', 'good', 'rare', 'hero', 'legend'];   // 5등급
  if (r <= 10)  return ['good', 'rare', 'hero', 'legend', 'mythic'];   // 5등급
  return ['rare', 'hero', 'legend', 'mythic'];                         // 4등급 (11지역)
}

// 카드뒤집기 미니게임 분포 설정
// 몬스터 타입(normal/elite/boss)별 × 등급 개수(2~5)별 → 각 등급의 카드 매수
// 총합: 2등급=9, 3등급=15, 4등급=21, 5등급=25 (등급별 최소 3장 보장)
const CARD_DISTRIBUTION = {
  normal: { // 일반 원숭이: 낮은 등급 가중치
    2: [6, 3],
    3: [7, 5, 3],
    4: [8, 6, 4, 3],
    5: [9, 6, 4, 3, 3],
  },
  elite: {  // 정예 원숭이: 중간 등급 가중치
    2: [4, 5],
    3: [4, 6, 5],
    4: [4, 6, 6, 5],
    5: [3, 5, 7, 5, 5],
  },
  boss: {   // 보스 원숭이: 높은 등급 가중치
    2: [3, 6],
    3: [3, 5, 7],
    4: [3, 4, 6, 8],
    5: [3, 3, 5, 6, 8],
  },
};

// 주어진 지역/몬스터타입에 대해 카드 풀 생성 → shuffled array of grade keys
function buildRewardBoard(regionIdx, monsterType) {
  const grades = regionGrades(regionIdx);
  const dist = CARD_DISTRIBUTION[monsterType][grades.length];
  const pool = [];
  grades.forEach((g, i) => {
    for (let k = 0; k < dist[i]; k++) pool.push(g);
  });
  return shuffle(pool);
}

// 상자 드롭: 지역 등급 범위에서 선택 (최대 등급 제외 = 전설급 이하)
// 상자는 최대 등급을 주지 않음 — 최대 등급은 보스 보상/몬스터 카드뒤집기에서만
function chestRollGrade(regionIdx) {
  const grades = regionGrades(regionIdx);
  // 최대 등급 제외 (지역의 상위 1개 빼고)
  const pool = grades.slice(0, Math.max(1, grades.length - 1));
  // 상위에 가중치
  const weights = pool.map((_, i) => i + 1);
  const total = weights.reduce((a,b)=>a+b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    if ((r -= weights[i]) < 0) return pool[i];
  }
  return pool[pool.length - 1];
}

// 미지 이벤트
const MYSTERY_EVENTS = [
  { id:'bless',  e:'✨', name:'축복',  desc:'다음 전투 공격력 +10%',
    apply: ()=> {
      D.nextBuffs.atkMul *= 1.1;
      D.activeBuffs.push({ e:'✨', label:'공격 +10%', color:'#ff8844' });
    } },
  { id:'awaken', e:'🌀', name:'각성',  desc:'다음 전투 크리율 +10%p',
    apply: ()=> {
      D.nextBuffs.critAdd += 10;
      D.activeBuffs.push({ e:'🌀', label:'크리 +10%', color:'#ff44aa' });
    } },
  { id:'heal',   e:'🩹', name:'쾌유',  desc:'HP 10% 회복',
    apply: ()=> { D.myHP = Math.min(D.myMaxHP, D.myHP + Math.floor(D.myMaxHP * 0.1)); } },
  { id:'curse',  e:'☁️', name:'저주',  desc:'다음 전투 방어력 -10%',
    apply: ()=> {
      D.nextBuffs.defMul *= 0.9;
      D.activeBuffs.push({ e:'☁️', label:'방어 -10%', color:'#aa88ff' });
    } },
  { id:'weak',   e:'🕸️', name:'쇠약',  desc:'HP 10% 감소',
    apply: ()=> { D.myHP = Math.max(1, D.myHP - Math.floor(D.myMaxHP * 0.1)); } },
  { id:'stones', e:'🪨', name:'발견',  desc:'강화석 1~3개 획득',
    apply: ()=> { const n = 1 + Math.floor(Math.random()*3); D.stones += n; D.mysteryStoneGained = n; } },
];

// Battle cards (from existing, with 4 balance tweaks applied)
const CARD_DEFS = {
  attack:  { id:'attack',  e:'⚔️', n:'공격',   color:'#ff8844', desc:'기본 공격' },
  defense: { id:'defense', e:'🛡️', n:'방어',   color:'#4488ff', desc:'피해 감소 + 반사' },
  fatal:   { id:'fatal',   e:'✨', n:'필살',   color:'#ffe44d', desc:'방어 무시 공격' },
  coconut: { id:'coconut', e:'🥥', n:'코코넛', color:'#44cc44', desc:'체력 회복' },
  dodge:   { id:'dodge',   e:'💨', n:'회피',   color:'#44ddff', desc:'완전 회피' },
  aim:     { id:'aim',     e:'🎯', n:'조준',   color:'#ff44aa', desc:'회피 관통 강한공격' },
  counter: { id:'counter', e:'🪃', n:'반격',   color:'#aa88ff', desc:'피격 반사' },
};
const MY_CARD_POOL = ['attack','defense','fatal','coconut','dodge','aim','counter'];
const EN_CARD_POOL = ['attack','attack','defense','fatal','coconut','dodge','aim','counter'];

// ============================================================
// STATE
// ============================================================
const D = {
  regionIdx: 3,
  myATK: 125, myDEF: 125, myCRIT: 20,
  myHP: 180, myMaxHP: 180,
  floors: [],       // [{type, tiles:[{type, data}], selected, resolved}]
  currentFloor: 1,  // 1-6
  stones: 0,
  items: [],
  nextBuffs: { atkMul: 1.0, defMul: 1.0, critAdd: 0 },
  activeBuffs: [],  // [{e, label, color}] - 다음 전투에서 소비
  mysteryStoneGained: 0,
  running: false,
};

// Timing tweaks per floor type for mystery activation
function shouldMysteryFire() { return Math.random() < 0.20; }

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length-1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i+1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function gradeColor(g) { return GRADES[g]?.color || '#fff'; }
function gradeBg(g) { const c = gradeColor(g); return `linear-gradient(135deg, ${c}33, ${c}11)`; }
function randomEquipment(grade) {
  const keys = Object.keys(PARTS);
  const part = keys[Math.floor(Math.random()*keys.length)];
  // 본게임 ITEM_NAMES 풀 사용 (도감 연동 + 이름 통일)
  let name;
  if (typeof ITEM_NAMES !== 'undefined' && ITEM_NAMES[part] && ITEM_NAMES[part].length) {
    const pool = ITEM_NAMES[part];
    name = pool[Math.floor(Math.random()*pool.length)];
  } else {
    // 폴백: 접두사 방식
    const prefixes = {
      normal:['낡은','평범한','오래된'], good:['좋은','쓸만한','튼튼한'],
      rare:['희귀한','빛나는','정교한'], hero:['영웅의','전장의','용사의'],
      legend:['전설의','신화의','불멸의'], mythic:['신성한','태초의','창세의'],
    };
    const prefix = prefixes[grade]?.[Math.floor(Math.random()*prefixes[grade].length)] || '';
    name = `${prefix} ${PARTS[part].name}`;
  }
  return { grade, part, name };
}

// ============================================================
// LAUNCHER
// ============================================================
function $(id) { return document.getElementById(id); }







// ============================================================
// DUNGEON START
// ============================================================
function startDungeon() {
  D.running = true;
  buildMap();
  D.currentFloor = 1;
  $('game-root').style.display = 'flex';
  renderMap();
  updateHUD();
  // Start scrolled to floor 1, show entrance briefly then move to floor 2 after a beat
  setTimeout(() => scrollToFloor(1), 50);
  setTimeout(() => {
    showEntranceModal();
  }, 600);
}

function buildMap() {
  // Floor 1: entrance (no tiles, just a label)
  // Floor 2: combat (3 tiles: normal, elite, chest — shuffled)
  // Floor 3: heal (3 tiles: 30%, 50%, 100% — shuffled)
  // Floor 4: combat
  // Floor 5: heal
  // Floor 6: boss
  D.floors = [
    { idx: 1, type: 'entrance', tiles: [], resolved: true },
    { idx: 2, type: 'combat', tiles: shuffle([
        {kind: 'normal'}, {kind: 'elite'}, {kind: 'chest'}
      ]), selected: null, resolved: false },
    { idx: 3, type: 'heal', tiles: shuffle([
        {kind: 'heal30'}, {kind: 'heal50'}, {kind: 'heal100'}
      ]), selected: null, resolved: false },
    { idx: 4, type: 'combat', tiles: shuffle([
        {kind: 'normal'}, {kind: 'elite'}, {kind: 'chest'}
      ]), selected: null, resolved: false },
    { idx: 5, type: 'heal', tiles: shuffle([
        {kind: 'heal30'}, {kind: 'heal50'}, {kind: 'heal100'}
      ]), selected: null, resolved: false },
    { idx: 6, type: 'boss', tiles: [{kind: 'boss'}], selected: null, resolved: false },
  ];
}

// ============================================================
// MAP RENDER
// ============================================================
function renderMap() {
  const c = $('map-container');
  c.innerHTML = '';
  // Render floor 1 (bottom) through floor 6 (top) — but flex-direction: column-reverse reverses
  D.floors.forEach(f => {
    const el = document.createElement('div');
    el.className = 'floor' + (f.idx === D.currentFloor ? ' current' : '');
    el.id = `floor-${f.idx}`;
    el.innerHTML = renderFloorHTML(f);
    c.appendChild(el);
  });
  // Top spacer — DOM 마지막이라 column-reverse 에서 시각적 top에 배치됨
  // 덕분에 카메라가 floor 6 이상으로 더 스크롤 가능 (보스층 도달 시 위쪽 여백 연출)
  const topSpacer = document.createElement('div');
  topSpacer.id = 'top-spacer';
  topSpacer.style.cssText = `height:${MAP_TOP_SPACER}px; flex-shrink:0; pointer-events:none; position:relative;`;
  // 위쪽 어둠 깊이감 — body 배경으로 충분히 어둡지만, 살짝 vignette
  topSpacer.innerHTML = `
    <div style="position:absolute; inset:0; background:
      radial-gradient(ellipse at 50% 100%, rgba(0,0,0,.35), transparent 70%);"></div>
    <div style="position:absolute; top:30%; left:0; right:0; text-align:center;
      font-size:9px; letter-spacing:4px; opacity:.25; font-style:italic;">⇡ 사원의 정상 ⇡</div>
  `;
  c.appendChild(topSpacer);
  attachTileHandlers();
}

function renderFloorHTML(f) {
  const label = `<div class="floor-label">${f.idx}F ${floorLabelText(f)}</div>`;
  const title = `<div class="floor-title">${floorTitleText(f)}</div>`;
  if (f.type === 'entrance') {
    return `${label}${title}
      <div style="font-size:50px; filter: drop-shadow(0 0 10px currentColor);">🚪</div>
      <div style="font-size:10px; opacity:.6;">탐험의 시작</div>`;
  }
  if (f.type === 'boss') {
    const t = f.tiles[0];
    const rev = f.selected != null;
    return `${label}${title}
      <div class="tiles-row">
        ${renderTileHTML(0, t, rev, f.resolved)}
      </div>`;
  }
  // combat or heal
  return `${label}${title}
    <div class="tiles-row">
      ${f.tiles.map((t, i) => renderTileHTML(i, t, f.selected === i, f.resolved)).join('')}
    </div>`;
}

function floorLabelText(f) {
  return ({entrance:'ENTRANCE', combat:'BATTLE', heal:'SANCTUARY', boss:'FINAL'})[f.type] || '';
}
function floorTitleText(f) {
  return ({entrance:'🚪 입구', combat:'⚔️ 전투', heal:'💚 회복', boss:'👑 보스'})[f.type] || '';
}

function renderTileHTML(tileIdx, tile, revealed, resolved) {
  if (!revealed && !resolved) {
    // Blind
    return `<div class="tile blind" data-tile-idx="${tileIdx}">
      <div class="tile-qmark">?</div>
    </div>`;
  }
  // Revealed (may or may not be resolved)
  const info = tileInfo(tile.kind);
  const cls = resolved ? 'tile done revealed-' + info.themeClass : 'tile revealed revealed-' + info.themeClass;
  return `<div class="${cls}" data-tile-idx="${tileIdx}">
    <div class="tile-content" style="display:flex; flex-direction:column; align-items:center; gap:3px;">
      <div style="font-size:30px; line-height:1;">${info.icon}</div>
      <div class="tile-label">${info.label}</div>
    </div>
  </div>`;
}

function tileInfo(kind) {
  return ({
    normal:  { icon:'🐒', label:'일반',    themeClass:'combat' },
    elite:   { icon:'🦍', label:'정예',    themeClass:'elite'  },
    chest:   { icon:'🎁', label:'상자',    themeClass:'chest'  },
    heal30:  { icon:'💚', label:'+30%',    themeClass:'heal'   },
    heal50:  { icon:'💚', label:'+50%',    themeClass:'heal50' },
    heal100: { icon:'💚', label:'+100%',   themeClass:'heal100'},
    boss:    { icon:'🦧', label:'보스',    themeClass:'boss'   },
  })[kind] || { icon:'?', label:'', themeClass:'combat' };
}

function attachTileHandlers() {
  const f = D.floors[D.currentFloor - 1];
  if (!f || f.resolved) return;
  if (f.type === 'entrance') return;
  const floorEl = $(`floor-${f.idx}`);
  if (!floorEl) return;
  floorEl.querySelectorAll('.tile.blind').forEach(t => {
    t.addEventListener('click', () => {
      const idx = +t.dataset.tileIdx;
      onTilePick(idx);
    });
  });
}

// ============================================================
// CAMERA SCROLL
// ============================================================
// Map-container는 position:absolute; bottom:0; flex-direction:column-reverse
// 즉 DOM상 첫 child가 시각적 bottom (floor 1), 마지막 child가 시각적 top (floor 6)
// translateY(+X) → 엘리먼트 아래로 X px 이동 → view가 map의 위쪽을 보게 됨 (올라감)
// 상단 spacer 200px를 렌더맵에서 DOM 마지막에 append → 시각적 top에 여유 공간
const MAP_FH = 170;        // floor height
const MAP_VIEW_H = 538;    // map-view height (680 - 56 top - 86 bottom)
const MAP_TOP_SPACER = 420; // visual top extra room (floor 6 완전 스크롤 가능하도록)

function scrollToFloor(n) {
  const mapH = 6 * MAP_FH + MAP_TOP_SPACER;
  const maxT = Math.max(0, mapH - MAP_VIEW_H);
  let ty = (n - 1) * MAP_FH;
  ty = Math.max(0, Math.min(maxT, ty));
  $('map-container').style.transform = `translateY(${ty}px)`;
}

// ============================================================
// ENTRANCE MODAL
// ============================================================
function showEntranceModal() {
  openModal({
    icon: '🗿',
    title: `${D.regionIdx + 1}지역 · 원숭이 보물사원`,
    body: `6층 구조의 고대 사원.<br>
      각 층마다 3칸 중 하나를 선택하세요.<br><br>
      <span style="color:#ff8888;">패배 시 획득 장비는 모두 사라집니다.</span><br>
      <span style="color:#88ff88;">탈출 시 획득 장비는 확정됩니다.</span>`,
    buttons: [
      { label: '⚔️ 탐험 시작', cls: 'btn-primary', onClick: () => { closeModal(); advanceToFloor(2); } },
    ],
  });
}

// ============================================================
// FLOOR PROGRESSION
// ============================================================
function advanceToFloor(n) {
  D.currentFloor = n;
  renderMap();
  updateHUD();
  scrollToFloor(n);
  if (n === 6) {
    // Boss floor: auto-reveal + start boss after short pause
    setTimeout(() => {
      const f = D.floors[5];
      f.selected = 0;
      revealTile(6, 0, () => {
        setTimeout(() => startBossBattle(), 700);
      });
    }, 900);
  }
}

function onTilePick(tileIdx) {
  const f = D.floors[D.currentFloor - 1];
  if (!f || f.resolved || f.selected != null) return;
  f.selected = tileIdx;

  // Lock other tiles visually
  const floorEl = $(`floor-${f.idx}`);
  floorEl.querySelectorAll('.tile').forEach((t, i) => {
    if (i !== tileIdx) t.classList.add('locked');
  });

  revealTile(f.idx, tileIdx, () => {
    setTimeout(() => resolveTile(f, tileIdx), 500);
  });
}

function revealTile(floorIdx, tileIdx, cb) {
  const floorEl = $(`floor-${floorIdx}`);
  if (!floorEl) { cb && cb(); return; }
  const tileEls = floorEl.querySelectorAll('.tile');
  const tileEl = tileEls[tileIdx];
  if (!tileEl) { cb && cb(); return; }

  // Spawn smoke wrap
  const smoke = document.createElement('div');
  smoke.className = 'smoke-wrap';
  const cx = tileEl.clientWidth / 2;
  const cy = tileEl.clientHeight / 2;
  for (let i = 0; i < 6; i++) {
    const p = document.createElement('div');
    p.className = 'smoke-p';
    const baseX = (cx - 25) + (Math.random() - .5) * 20;
    const baseY = (cy - 25) + (Math.random() - .5) * 20;
    p.style.left = baseX + 'px';
    p.style.top  = baseY + 'px';
    const dx = (Math.random() - .5) * 60;
    const dy = -20 - Math.random() * 40;
    p.style.setProperty('--dx1', (dx * 0.3) + 'px');
    p.style.setProperty('--dy1', (dy * 0.3) + 'px');
    p.style.setProperty('--dx2', (dx * 0.7) + 'px');
    p.style.setProperty('--dy2', (dy * 0.7) + 'px');
    p.style.setProperty('--dx3', dx + 'px');
    p.style.setProperty('--dy3', dy + 'px');
    p.style.animation = `smokePuff ${900 + Math.random()*300}ms ease-out forwards`;
    p.style.animationDelay = (Math.random() * 150) + 'ms';
    smoke.appendChild(p);
  }
  tileEl.appendChild(smoke);

  // Q mark fades out
  tileEl.classList.add('revealing');

  // After smoke reaches peak, swap to revealed content
  setTimeout(() => {
    const f = D.floors[floorIdx - 1];
    const tile = f.tiles[tileIdx];
    const info = tileInfo(tile.kind);
    tileEl.classList.remove('blind','revealing');
    tileEl.classList.add('revealed', 'revealed-' + info.themeClass);
    tileEl.innerHTML = `
      <div class="tile-content" style="display:flex; flex-direction:column; align-items:center; gap:3px;">
        <div style="font-size:30px; line-height:1;">${info.icon}</div>
        <div class="tile-label">${info.label}</div>
      </div>
      ${smoke.outerHTML}
    `;
    // Remove smoke after animation ends
    setTimeout(() => {
      const w = tileEl.querySelector('.smoke-wrap');
      if (w) w.remove();
    }, 800);
  }, 420);

  setTimeout(() => cb && cb(), 1100);
}

function resolveTile(f, tileIdx) {
  const tile = f.tiles[tileIdx];
  const kind = tile.kind;
  if (kind === 'normal' || kind === 'elite') {
    startBattle(kind, (won) => onBattleDone(f, won));
  } else if (kind === 'chest') {
    showChest(f.idx >= 6 ? 'boss' : 'normal', () => { markFloorDone(f); postFloor(f); });
  } else if (kind === 'heal30' || kind === 'heal50' || kind === 'heal100') {
    const pct = { heal30: 0.3, heal50: 0.5, heal100: 1.0 }[kind];
    applyHeal(pct, () => { markFloorDone(f); postFloor(f); });
  } else if (kind === 'boss') {
    startBossBattle();
  }
}

function markFloorDone(f) {
  f.resolved = true;
  // Mark current floor visually as done (gray it out)
  const floorEl = $(`floor-${f.idx}`);
  if (floorEl) {
    floorEl.querySelectorAll('.tile').forEach(t => {
      t.classList.remove('locked','blind','revealing');
      if (!t.classList.contains('revealed')) t.classList.add('done');
      else t.classList.add('done');
    });
  }
}

function onBattleDone(f, won) {
  if (!won) {
    // Defeat: lose items, show gameover
    D.items = [];
    showDefeat();
    return;
  }
  // Combat won — 보물상자 낙하 연출 → 카드 뒤집기
  const kind = f.tiles[f.selected].kind; // 'normal' | 'elite'
  showLootDrop(kind, () => {
    showBattleRewardBoard(kind, () => {
      markFloorDone(f);
      postFloor(f);
    });
  });
}

// 승리 → 보물상자 낙하 메시지
function showLootDrop(monsterKind, cb) {
  // monsterKind: 'normal' | 'elite' | 'boss'
  const info = {
    normal: { icon:'🐒', chest:'🎁', adj:'작은',      msgColor:'#cccccc', glow:'' },
    elite:  { icon:'🦍', chest:'🎁', adj:'빛나는',    msgColor:'#ffcc44',
              glow:'filter: drop-shadow(0 0 12px rgba(255,180,60,.8));' },
    boss:   { icon:'🦧', chest:'🎁', adj:'화려하게 빛나는', msgColor:'#ff66bb',
              glow:'filter: drop-shadow(0 0 16px rgba(255,60,150,.9)) drop-shadow(0 0 32px rgba(255,220,60,.7));' },
  }[monsterKind] || { icon:'🐒', chest:'🎁', adj:'작은', msgColor:'#ccc', glow:'' };

  const isBoss = monsterKind === 'boss';
  const title = isBoss ? '👑 보스 처치!' : '⚔️ 승리!';

  openModal({
    icon: '',
    title,
    body: `
      <div style="position:relative; margin:14px 0; height:110px; display:flex; align-items:center; justify-content:center;">
        <div style="font-size:50px; opacity:.55; ${info.glow}">${info.icon}</div>
        <div style="position:absolute; left:50%; bottom:0; transform:translateX(-50%);
          font-size:62px; ${info.glow} animation: chestDrop 1.1s cubic-bezier(.2,1.4,.3,1) both;">
          ${info.chest}
        </div>
        ${isBoss ? `
          <div style="position:absolute; inset:0; pointer-events:none;">
            ${Array.from({length:8}).map((_,i)=>`
              <div style="position:absolute; left:${10+i*10}%; top:${Math.random()*60}%;
                font-size:${8+Math.random()*8}px; color:#ffcc00; opacity:.7;
                animation: sparkle ${1+Math.random()*1.5}s infinite alternate;">✨</div>
            `).join('')}
          </div>
        ` : ''}
      </div>
      <div style="font-size:13px; color:${info.msgColor}; font-weight:700; line-height:1.6;">
        ${info.icon} 원숭이가<br>
        <span style="font-size:15px; font-weight:900; ${info.glow}">${info.adj} 보물상자</span>를<br>
        떨어뜨렸다.
      </div>
    `,
    buttons: [
      { label: '🎴 상자 열기', cls: 'btn-primary', onClick: () => { closeModal(); cb && cb(); } },
    ],
  });
}

function postFloor(f) {
  if (f.idx === 2 || f.idx === 4) {
    // Escape prompt
    setTimeout(() => showEscapePrompt(f.idx), 400);
  } else if (f.idx === 3 || f.idx === 5) {
    // Mystery check, then advance
    setTimeout(() => maybeMystery(() => advanceToFloor(f.idx + 1)), 500);
  } else if (f.idx === 6) {
    // Boss done — final summary
    setTimeout(() => showVictorySummary(), 600);
  }
}

// ============================================================
// ESCAPE PROMPT (after floor 2 and 4)
// ============================================================
function showEscapePrompt(fromFloor) {
  openModal({
    icon: '🏕️',
    title: '계속 도전하시겠습니까?',
    body: `현재 ${D.items.length}개 장비, 🪨 ${D.stones} 획득.<br>
      <span style="color:#ff8888;">진행 중 패배 시 장비 소실</span><br>
      <span style="color:#88ff88;">탈출 시 보상 100% 확정</span>`,
    buttons: [
      { label: `⚔️ 다음층 진행`, cls: 'btn-danger', onClick: () => { closeModal(); maybeMystery(() => advanceToFloor(fromFloor + 1)); } },
      { label: '🌴 생존 계속하기 (보상 확정)', cls: 'btn-sub', onClick: () => { closeModal(); showEscapeSummary(); } },
    ],
  });
}

// ============================================================
// MYSTERY EVENT (20% between floors)
// ============================================================
function maybeMystery(cb) {
  if (!shouldMysteryFire()) { cb && cb(); return; }
  const ev = MYSTERY_EVENTS[Math.floor(Math.random() * MYSTERY_EVENTS.length)];
  D.mysteryStoneGained = 0;
  ev.apply();
  const desc = ev.id === 'stones' ? `강화석 ${D.mysteryStoneGained}개 획득!` : ev.desc;
  openModal({
    icon: ev.e,
    title: `미지의 효과: ${ev.name}`,
    body: `<div style="font-size:50px; margin:8px 0;">${ev.e}</div>${desc}`,
    buttons: [
      { label: '계속', cls: 'btn-primary', onClick: () => { closeModal(); updateHUD(); cb && cb(); } },
    ],
  });
}

// ============================================================
// HEAL
// ============================================================
function applyHeal(pct, cb) {
  const before = D.myHP;
  const healAmt = Math.floor(D.myMaxHP * pct);
  D.myHP = Math.min(D.myMaxHP, D.myHP + healAmt);
  const actual = D.myHP - before;
  updateHUD();
  openModal({
    icon: '💚',
    title: `${Math.round(pct * 100)}% 회복!`,
    body: `<div style="font-size:50px; margin:8px 0;">💚</div>
      HP ${before} → ${D.myHP} (<span style="color:#44ff88;">+${actual}</span>)`,
    buttons: [
      { label: '계속', cls: 'btn-primary', onClick: () => { closeModal(); cb && cb(); } },
    ],
  });
}

// ============================================================
// CHEST
// ============================================================
function showChest(tier, cb) {
  // 70% equipment, 30% stones
  const isEquipment = Math.random() < 0.7;
  let bodyHTML = '';
  if (isEquipment) {
    const grade = chestRollGrade(D.regionIdx);
    const item = randomEquipment(grade);
    D.items.push(item);
    const g = GRADES[grade];
    const isGlow = GLOW_GRADES.has(grade);
    bodyHTML = `
      <div style="font-size:54px; margin:6px 0;">🎁</div>
      <div style="font-size:13px; color:${g.color}; font-weight:900; margin-bottom:6px;
        ${isGlow ? `text-shadow: 0 0 10px ${g.color};` : ''}">${g.name} 등급!</div>
      <div style="background:${gradeBg(grade)}; border:1px solid ${g.color}88; padding:8px 10px; border-radius:8px;
        ${isGlow ? `box-shadow: 0 0 18px ${g.color}55;` : ''}">
        <div style="font-size:20px;">${PARTS[item.part].icon}</div>
        <div style="font-size:12px; color:${g.color}; font-weight:700;">${item.name}</div>
      </div>`;
  } else {
    const n = 1 + Math.floor(Math.random() * 3);
    D.stones += n;
    bodyHTML = `
      <div style="font-size:54px; margin:6px 0;">🪨</div>
      <div style="color:#ffe44d; font-size:14px; font-weight:900;">강화석 +${n}개!</div>`;
  }
  updateHUD();
  openModal({
    icon: '🎁',
    title: '보물 상자 발견!',
    body: bodyHTML,
    buttons: [
      { label: '계속', cls: 'btn-primary', onClick: () => { closeModal(); cb && cb(); } },
    ],
  });
}

// ============================================================
// BATTLE REWARD BOARD (카드 뒤집기 — 3장 매칭)
// ============================================================
function showBattleRewardBoard(stageKind, cb) {
  // monsterType: normal/elite/boss
  const monsterType = stageKind === 'normal' ? 'normal'
                    : stageKind === 'elite'  ? 'elite'
                    : 'boss';
  const pool = buildRewardBoard(D.regionIdx, monsterType);
  const totalCards = pool.length;
  // 카드가 많으면 5열, 적으면 3열
  const cols = totalCards <= 15 ? 3 : 5;
  // 25장일 때 모달 확장 + 카드 높이 축소로 스크롤바 제거
  const wide = totalCards >= 21;
  let flipped = {}, done = false;

  const bodyHTML = `
    <div style="font-size:12px; color:rgba(255,255,255,.65); margin-bottom:8px;">
      같은 등급 3장 매칭 시 획득! <span style="opacity:.6;">(${totalCards}장)</span>
    </div>
    <div id="reward-grid" style="display:grid; grid-template-columns:repeat(${cols},1fr); gap:${wide ? 4 : 5}px; padding:2px;"></div>
    <div id="reward-status" style="font-size:12px; margin-top:10px; min-height:32px;"></div>
  `;
  openModal({
    icon: '🎴',
    title: '장비 등급 결정',
    body: bodyHTML,
    buttons: [],
    wide: wide, // 340px 모달
  });

  const grid = $('reward-grid');
  // 카드 크기 (세로 확대 — 가독성·타격감 ↑)
  const cardH = cols === 5 ? 56 : 78;

  pool.forEach((grade, idx) => {
    const card = document.createElement('div');
    card.className = 'reward-card';
    card.style.cssText = `
      height: ${cardH}px; border-radius: 9px;
      background: linear-gradient(135deg,#1a0a0a,#0a0402);
      border: 2px solid rgba(140,80,40,.55);
      display: flex; align-items: center; justify-content: center;
      font-size: ${cols === 5 ? 22 : 28}px; font-weight: 900; cursor: pointer;
      color: rgba(200,150,90,.75); transition: transform .15s, box-shadow .15s;
      user-select: none;
    `;
    card.textContent = '?';
    card.dataset.grade = grade;
    card.dataset.flipped = '0';

    card.addEventListener('click', () => {
      if (card.dataset.flipped === '1' || done) return;
      card.dataset.flipped = '1';

      const g = GRADES[grade];
      const color = g.color;
      const isGlow = GLOW_GRADES.has(grade);

      // 배경은 등급색 그대로, 글씨는 자동 대비
      card.style.background = `linear-gradient(135deg, ${color} 0%, ${shadeColor(color, -25)} 100%)`;
      card.style.borderColor = shadeColor(color, -10);
      card.style.color = isContrastDark(color) ? '#1a0a00' : '#fff';
      card.style.textShadow = isContrastDark(color) ? '0 1px 1px rgba(255,255,255,.3)' : '0 1px 2px rgba(0,0,0,.6)';
      card.innerHTML = `<div style="font-size:${cols === 5 ? 14 : 17}px; font-weight:900; letter-spacing:1px;">${g.name}</div>`;

      if (isGlow) {
        card.style.boxShadow = `0 0 16px ${color}cc, 0 0 32px ${color}66, inset 0 0 8px rgba(255,255,255,.15)`;
        card.style.animation = 'rewardCardGlow 1.6s ease-in-out infinite alternate';
      }

      // 팝 효과
      card.style.transform = 'scale(1.12)';
      setTimeout(() => { if (!done) card.style.transform = 'scale(1)'; }, 150);

      flipped[grade] = (flipped[grade] || 0) + 1;

      if (flipped[grade] >= 3 && !done) {
        done = true;
        const item = randomEquipment(grade);
        D.items.push(item);
        const statusEl = $('reward-status');
        statusEl.innerHTML = `
          <div style="color:${color}; font-weight:900; font-size:14px; ${isGlow ? `text-shadow:0 0 8px ${color};` : ''}">✨ ${g.name} 등급 확정!</div>
          <div style="font-size:11px; opacity:.9; margin-top:2px;">${PARTS[item.part].icon} ${item.name}</div>
        `;
        // 모든 미공개 카드를 잠깐 공개(연출) - 너무 많을때는 일부만
        setTimeout(() => {
          const unrevealed = [...grid.children].filter(c => c.dataset.flipped === '0');
          unrevealed.forEach((c, ci) => {
            setTimeout(() => {
              const og = GRADES[c.dataset.grade];
              c.style.transition = 'all 300ms';
              c.style.background = `linear-gradient(135deg, ${og.color}88, ${og.color}44)`;
              c.style.borderColor = og.color + 'aa';
              c.style.color = '#fff';
              c.style.opacity = '.6';
              c.innerHTML = `<div style="font-size:${cols === 5 ? 12 : 14}px; font-weight:700;">${og.name}</div>`;
            }, ci * 30);
          });
        }, 300);
        updateHUD();
        setTimeout(() => {
          closeModal();
          setTimeout(() => cb && cb(), 200);
        }, 2000);
      }
    });
    grid.appendChild(card);
  });
}

// 색 보조 함수
function shadeColor(hex, percent) {
  const h = hex.replace('#','');
  const n = parseInt(h, 16);
  let r = (n >> 16) & 0xff, g = (n >> 8) & 0xff, b = n & 0xff;
  const f = 1 + percent / 100;
  r = Math.max(0, Math.min(255, Math.round(r * f)));
  g = Math.max(0, Math.min(255, Math.round(g * f)));
  b = Math.max(0, Math.min(255, Math.round(b * f)));
  return '#' + ((r<<16)|(g<<8)|b).toString(16).padStart(6,'0');
}
function isContrastDark(hex) {
  // luminance check → 밝은 배경이면 어두운 글씨
  const h = hex.replace('#','');
  const n = parseInt(h, 16);
  const r = (n >> 16) & 0xff, g = (n >> 8) & 0xff, b = n & 0xff;
  const l = 0.299*r + 0.587*g + 0.114*b;
  return l > 160;
}

// ============================================================
// BOSS BATTLE
// ============================================================
function startBossBattle() {
  startBattle('boss', (won) => {
    if (!won) { D.items = []; showDefeat(); return; }
    // 보스도 "화려한 보물상자" 연출 → 카드뒤집기
    showLootDrop('boss', () => {
      showBattleRewardBoard('boss', () => {
        showVictorySummary();
      });
    });
  });
}

// ============================================================
// GAMEOVER / SUMMARY
// ============================================================
function showDefeat() {
  const penalty = [1, 2, 5][Math.min(2, Math.floor(D.currentFloor / 2))];
  D.stones += penalty;
  openModal({
    icon: '💀',
    title: '패배',
    body: `<div style="font-size:54px; margin:8px 0; opacity:.7;">💀</div>
      <span style="color:#ff6666;">⚠️ 획득 장비 모두 소실</span><br>
      🪨 강화석 +${penalty}`,
    buttons: [
      { label: '종료', cls: 'btn-sub', onClick: () => { closeModal(); exitDungeon(false); } },
    ],
  });
  updateHUD();
}

function showEscapeSummary() {
  finalSummary('🏕️ 탈출 성공', '획득 장비·강화석 확정', false);
}
function showVictorySummary() {
  finalSummary('🏆 사원 CLEAR', '보스 처치 + 최대 보상 획득', false);
}

function finalSummary(title, subtitle, showRestart) {
  const itemsHTML = D.items.length
    ? D.items.map(i => {
        const isGlow = GLOW_GRADES.has(i.grade);
        return `
          <div style="padding:6px 8px; margin:3px 0; background:${gradeBg(i.grade)};
            border:1px solid ${gradeColor(i.grade)}88; border-radius:6px;
            display:flex; align-items:center; gap:6px;
            ${isGlow ? `box-shadow: 0 0 10px ${gradeColor(i.grade)}55;` : ''}">
            <span style="font-size:14px;">${PARTS[i.part].icon}</span>
            <span style="color:${gradeColor(i.grade)}; font-weight:900; font-size:11px;
              ${isGlow ? `text-shadow: 0 0 4px ${gradeColor(i.grade)};` : ''}">${GRADES[i.grade].name}</span>
            <span style="font-size:11px;">${i.name}</span>
          </div>`;
      }).join('')
    : '<div style="opacity:.5; padding:8px; font-size:11px;">획득 장비 없음</div>';
  const buttons = [];
  if (showRestart) {
    buttons.push({ label: '🔁 다시 도전', cls: 'btn-primary', onClick: () => { closeModal(); exitDungeon(true); } });
  }
  buttons.push({ label: '🏕️ 생존 계속하기', cls: 'btn-sub', onClick: () => { closeModal(); exitDungeon(false); } });
  openModal({
    icon: '🏕️',
    title,
    body: `
      <div style="font-size:11px; color:rgba(255,255,255,.6); margin-bottom:10px;">${subtitle}</div>
      <div style="color:#ffe44d; font-size:13px; font-weight:900; margin-bottom:8px;">🪨 강화석 총 ${D.stones}개</div>
      <div style="max-height:180px; overflow-y:auto; margin-bottom:4px;">${itemsHTML}</div>`,
    buttons,
  });
}

function exitDungeon(restart) {
  // 활성 전투 있으면 완전히 정리
  if (_activeBattle) {
    _activeBattle.alive = false;
    clearBattleTimeouts(_activeBattle);
    _activeBattle = null;
  }
  stopTimer();
  // Layer들 강제 정리
  ['battle-layer','battle-center','overlay-layer'].forEach(id => {
    const el = $(id);
    if (el) {
      el.style.display = id === 'overlay-layer' ? '' : 'none';
      el.style.opacity = '1';
      el.style.transition = '';
      if (id !== 'overlay-layer') el.innerHTML = '';
    }
  });
  D.running = false;
  _caveDone(D);
}

// ============================================================
// HUD
// ============================================================
function updateHUD() {
  const pct = Math.max(0, D.myHP / D.myMaxHP * 100);
  $('hp-fill').style.width = pct + '%';
  const hpEl = $('hp-text');
  if (hpEl) {
    const hp = Math.max(0, D.myHP);
    const [i,d] = hp.toFixed(2).split('.');
    hpEl.innerHTML = `${i}<span style="font-size:0.55em">.${d}</span>/${D.myMaxHP} <span style="font-size:0.55em">(${Math.round(pct)}%)</span>`;
  }
  $('top-stones').textContent = `🪨 ${D.stones}`;
  $('floor-indicator').textContent = `${D.currentFloor}/6층`;
  $('items-indicator').textContent = `📦 ${D.items.length}`;
  renderLootStrip();
}

// 하단 전리품 스트립 렌더링
function renderLootStrip() {
  const strip = $('loot-strip');
  if (!strip) return;
  strip.innerHTML = '';
  if (!D.items.length) {
    const empty = document.createElement('div');
    empty.className = 'loot-empty';
    empty.textContent = '— 아직 전리품 없음 —';
    strip.appendChild(empty);
    return;
  }
  // 최신 획득이 오른쪽에 오도록 순서대로 추가
  D.items.forEach(item => {
    const chip = document.createElement('div');
    chip.className = 'loot-chip';
    const g = GRADES[item.grade];
    const isGlow = GLOW_GRADES.has(item.grade);
    chip.style.border = `2px solid ${g.color}cc`;
    chip.style.background = `linear-gradient(135deg, ${g.color}22, rgba(0,0,0,.45))`;
    if (isGlow) {
      chip.style.boxShadow = `0 0 10px ${g.color}aa, inset 0 0 6px ${g.color}44`;
      chip.style.animation = 'rewardCardGlow 2s ease-in-out infinite alternate';
    }
    chip.title = `${g.name} · ${item.name}`;
    chip.innerHTML = `
      <div style="font-size:18px; line-height:1; filter: drop-shadow(0 1px 2px rgba(0,0,0,.8));">${PARTS[item.part].icon}</div>
      <div style="font-size:7.5px; font-weight:900; color:${g.color}; text-shadow:0 1px 2px rgba(0,0,0,.9); letter-spacing:.3px;">${g.name}</div>
      <div class="grade-dot" style="background:${g.color}; box-shadow:0 0 4px ${g.color};"></div>
    `;
    strip.appendChild(chip);
  });
  // 최신 전리품이 보이도록 끝까지 스크롤
  requestAnimationFrame(() => { strip.scrollLeft = strip.scrollWidth; });
}

// ============================================================
// MODAL HELPERS
// ============================================================
function openModal({ icon, title, body, buttons, wide }) {
  const layer = $('overlay-layer');
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'active-modal';
  const btnHTML = (buttons || []).map((b, i) =>
    `<button class="btn ${b.cls}" data-bi="${i}">${b.label}</button>`
  ).join('');
  const maxW = wide ? 348 : 310;
  modal.innerHTML = `
    <div class="modal-inner" style="max-width:${maxW}px;">
      <div class="modal-title">${icon ? icon + ' ' : ''}${title}</div>
      <div class="modal-body">${body}</div>
      ${btnHTML}
    </div>
  `;
  layer.appendChild(modal);
  (buttons || []).forEach((b, i) => {
    modal.querySelector(`[data-bi="${i}"]`).addEventListener('click', b.onClick);
  });
}
function closeModal() {
  const m = $('active-modal');
  if (m) m.remove();
}

// ============================================================
// BATTLE SYSTEM (ported + 4 balance tweaks applied)
// ============================================================
function startBattle(stageType, onDone) {
  // Compute monster stats from region + stage
  const base = REGION_BASE[D.regionIdx];
  const mult = STAGE_MULT[stageType];
  const mob = {
    name: mult.name,
    icon: mult.icon,
    hp:   Math.round(base.hp * mult.hpMul),
    atk:  Math.round(base.atk * mult.atkDefMul),
    def:  Math.round(base.atk * mult.atkDefMul),
    crit: mult.crit,
    color: ({normal:'#cc8855', elite:'#cc4444', boss:'#ff2277'})[stageType],
    bg:    ({normal:'linear-gradient(160deg,#1a0800,#2a1000)',
             elite: 'linear-gradient(160deg,#1a0000,#2a0505)',
             boss:  'linear-gradient(160deg,#2a0010,#3a001a)'})[stageType],
  };
  // Apply nextBuffs
  const myATK  = Math.round(D.myATK  * D.nextBuffs.atkMul);
  const myDEF  = Math.round(D.myDEF  * D.nextBuffs.defMul);
  const myCRIT = D.myCRIT + D.nextBuffs.critAdd;
  // 버프 스냅샷 보관 (전투 화면 표시용)
  const battleBuffs = [...D.activeBuffs];
  // Reset buffs after this battle
  D.nextBuffs = { atkMul: 1.0, defMul: 1.0, critAdd: 0 };
  D.activeBuffs = [];

  const B = {
    mob,
    myATK, myDEF, myCRIT,
    enHP: mob.hp, enMaxHP: mob.hp,
    myCards: shuffle5(MY_CARD_POOL),
    enCards: shuffle5(EN_CARD_POOL),
    myUsedIdx: [], enUsedIdx: [],
    round: 0,
    phase: 'battle',
    onDone, // stored so click handlers can access
    timeouts: [], // 모든 setTimeout ID 추적 — 전투 종료 시 일괄 cancel
    alive: true,  // 전투 유효성 토큰 — false면 모든 콜백 무시
    battleBuffs,  // 이 전투에 적용된 버프들 (표시용)
  };
  // Shared reference for click bindings
  _activeBattle = B;

  renderBattleScene(B);
  showBattleStart(stageType, () => startRound(B));
}

// 전투 내부 setTimeout helper — B.alive 체크 + 자동 추적
function bt(B, fn, ms) {
  const id = setTimeout(() => {
    if (!B.alive) return;
    fn();
  }, ms);
  B.timeouts.push(id);
  return id;
}
function clearBattleTimeouts(B) {
  B.timeouts.forEach(id => clearTimeout(id));
  B.timeouts = [];
}

function shuffle5(pool) { return shuffle(pool).slice(0, 5); }

function renderBattleScene(B) {
  const layer = $('battle-layer');
  layer.style.display = 'block';
  layer.innerHTML = `
    <div style="position:absolute; inset:0; background:${B.mob.bg}; z-index:1;"></div>
    <div style="position:absolute; inset:0; z-index:2; display:flex; flex-direction:column; padding:12px; gap:6px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div style="font-size:12px; font-weight:900; color:${B.mob.color};">${B.mob.icon} ${B.mob.name}</div>
        <div style="font-size:9px; color:rgba(255,255,255,.4); letter-spacing:1px;">⚔️??? 🛡️??? 💥???</div>
      </div>
      <div style="height:24px; border-radius:4px; background:rgba(255,255,255,.07); border:2px solid rgba(255,255,255,.18); position:relative; overflow:hidden; box-shadow: inset 0 2px 4px rgba(0,0,0,.4);">
        <div id="bt-en-fill" style="height:100%; background:linear-gradient(to right,#880000,#ee3333); width:100%; transition:width .6s cubic-bezier(.3,1,.3,1); border-radius:2px 0 0 2px;"></div>
        <div id="bt-en-txt" style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:900; color:#fff; text-shadow: 0 1px 2px rgba(0,0,0,.9); letter-spacing:.5px;">${B.enHP}/${B.enMaxHP} (100%)</div>
      </div>

      <div style="text-align:center; padding:6px 0;">
        <div style="font-size:48px; line-height:1; filter: drop-shadow(0 0 12px ${B.mob.color}aa);">${B.mob.icon}</div>
      </div>

      <div id="bt-en-cards" style="display:flex; gap:5px; justify-content:center;"></div>

      <div style="margin-top:2px;">
        <div style="font-size:10px; color:rgba(255,255,255,.55); margin-bottom:2px;">내 체력</div>
        <div style="height:24px; border-radius:4px; background:rgba(255,255,255,.07); border:2px solid rgba(255,255,255,.18); position:relative; overflow:hidden; box-shadow: inset 0 2px 4px rgba(0,0,0,.4);">
          <div id="bt-my-fill" style="height:100%; background:linear-gradient(to right,#00aa44,#44ff88); width:100%; transition:width .6s cubic-bezier(.3,1,.3,1); border-radius:2px 0 0 2px;"></div>
          <div id="bt-my-txt" style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:900; color:#fff; text-shadow: 0 1px 2px rgba(0,0,0,.9); letter-spacing:.5px;">${D.myHP}/${D.myMaxHP} (${Math.round(D.myHP/D.myMaxHP*100)}%)</div>
        </div>
        <div id="bt-my-buffs" style="display:flex; gap:5px; margin-top:4px; justify-content:center; flex-wrap:wrap; min-height:18px;"></div>
      </div>

      <!-- 내 스탯 디스플레이 -->
      <div style="display:flex; justify-content:space-around; align-items:center;
        padding:6px 10px; margin-top:2px;
        background: linear-gradient(135deg, rgba(60,30,10,.5), rgba(30,15,5,.7));
        border: 1px solid rgba(140,80,40,.45);
        border-radius: 8px;
        box-shadow: inset 0 1px 2px rgba(120,70,30,.2);">
        <div style="text-align:center;">
          <div style="font-size:9px; color:rgba(255,160,120,.8); letter-spacing:1px;">공격력</div>
          <div style="font-size:16px; font-weight:900; color:#ff8844; text-shadow:0 1px 3px rgba(0,0,0,.8), 0 0 6px rgba(255,120,60,.4);">⚔️ ${B.myATK}</div>
        </div>
        <div style="text-align:center;">
          <div style="font-size:9px; color:rgba(120,180,255,.8); letter-spacing:1px;">방어력</div>
          <div style="font-size:16px; font-weight:900; color:#4488ff; text-shadow:0 1px 3px rgba(0,0,0,.8), 0 0 6px rgba(80,140,255,.4);">🛡️ ${B.myDEF}</div>
        </div>
        <div style="text-align:center;">
          <div style="font-size:9px; color:rgba(255,160,200,.8); letter-spacing:1px;">크리율</div>
          <div style="font-size:16px; font-weight:900; color:#ff44aa; text-shadow:0 1px 3px rgba(0,0,0,.8), 0 0 6px rgba(255,80,170,.4);">💥 ${B.myCRIT}%</div>
        </div>
      </div>

      <div style="display:flex; justify-content:center; align-items:center; gap:14px; margin-top:2px;">
        <div style="position:relative; width:50px; height:50px;">
          <svg width="50" height="50" viewBox="0 0 50 50">
            <circle cx="25" cy="25" r="20" stroke="rgba(255,255,255,.1)" stroke-width="4" fill="none"/>
            <circle id="bt-timer-ring" cx="25" cy="25" r="20" stroke="#44ff88" stroke-width="4" fill="none"
              stroke-linecap="round" stroke-dasharray="125.66" stroke-dashoffset="0"
              transform="rotate(-90 25 25)" style="transition:stroke 0.3s;"/>
          </svg>
          <div id="bt-timer-num" style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:15px; font-weight:900; color:#88ffaa;">10</div>
        </div>
        <div>
          <div style="font-size:9px; color:rgba(255,255,255,.4);">ROUND</div>
          <div id="bt-round" style="font-size:20px; font-weight:900;">1/5</div>
        </div>
      </div>

      <div id="bt-log" style="font-size:11px; color:rgba(255,255,255,.7); text-align:center; min-height:16px; padding:5px; background:rgba(0,0,0,.3); border-radius:6px; margin-top:2px;"></div>

      <div id="bt-cards-area" style="opacity:0; transition:opacity 450ms ease-out; display:flex; flex-direction:column; gap:6px;">
      <div style="font-size:10px; color:rgba(255,255,255,.45); text-align:center;">내 카드 선택</div>
      <div id="bt-my-cards-top" style="display:flex; gap:6px; justify-content:center;"></div>
      <div id="bt-my-cards-bot" style="display:flex; gap:6px; justify-content:center;"></div>
      </div>
    </div>
  `;
  updateBattleHP(B);
  renderRound(B);
  renderMyCards(B);
  renderMonkeyCards(B);
  renderBuffBadges(B);
}

function showBattleStart(stageType, onStarted) {
  const label = { normal: '일반 전투', elite: '정예 전투', boss: '보스 전투' }[stageType];
  const c = $('battle-center');
  c.style.display = 'flex';
  c.style.opacity = '1';
  c.innerHTML = `
    <div style="position:absolute; inset:0; background:rgba(0,0,0,.6); backdrop-filter: blur(3px);"></div>
    <div style="position:relative; z-index:2; text-align:center;">
      <div style="font-size:12px; color:rgba(255,255,255,.6); letter-spacing:4px; margin-bottom:10px;
        animation: battleStartSub 1.9s ease-in-out forwards; opacity:0;">${label.toUpperCase()}</div>
      <div style="font-size:38px; font-weight:900; color:#ffe44d;
        text-shadow:0 0 20px #ff8844, 0 4px 8px rgba(0,0,0,.8); letter-spacing:5px;
        animation: battleStartIn 1.9s cubic-bezier(.25,.8,.35,1) forwards; opacity:0;
        will-change: opacity, transform;">BATTLE START</div>
    </div>`;
  const B = _activeBattle;
  bt(B, () => {
    c.style.display='none'; c.innerHTML='';
    // 카드 영역 페이드인 (깜빡임 방지 — BATTLE START 끝난 뒤에 부드럽게 등장)
    const area = $('bt-cards-area');
    if (area) area.style.opacity = '1';
    onStarted && onStarted();
  }, 1900);
}

const TIMER_DURATION = 10000;
let _timerRAF = null, _timerStart = 0;
let _activeBattle = null;

function startRound(B) {
  if (!B.alive) return;
  B.phase = 'battle';
  renderMyCards(B);
  renderMonkeyCards(B);
  renderRound(B);
  renderLog('카드를 선택하세요 (10초)');
  _timerStart = Date.now();
  function tick() {
    if (!B.alive) { _timerRAF = null; return; }
    const elapsed = Date.now() - _timerStart;
    const remaining = Math.max(0, TIMER_DURATION - elapsed);
    const ring = $('bt-timer-ring'), num = $('bt-timer-num');
    if (ring && num) {
      const frac = remaining / TIMER_DURATION;
      const circ = 2 * Math.PI * 20;
      ring.style.strokeDashoffset = (1 - frac) * circ;
      num.textContent = Math.ceil(remaining / 1000);
      if (remaining < 3000) { ring.style.stroke = '#ff4444'; num.style.color = '#ff6666'; }
      else if (remaining < 6000) { ring.style.stroke = '#ffaa00'; num.style.color = '#ffcc44'; }
      else { ring.style.stroke = '#44ff88'; num.style.color = '#88ffaa'; }
    }
    if (remaining <= 0) { _timerRAF = null; autoPickCard(B); }
    else _timerRAF = requestAnimationFrame(tick);
  }
  _timerRAF = requestAnimationFrame(tick);
}
function stopTimer() { if (_timerRAF) { cancelAnimationFrame(_timerRAF); _timerRAF = null; } }

function autoPickCard(B) {
  if (!B.alive) return;
  const rem = [0,1,2,3,4].filter(i => !B.myUsedIdx.includes(i));
  if (!rem.length) return;
  onCardPick(B, rem[Math.floor(Math.random()*rem.length)], true);
}

function onCardPick(B, myIdx, isAuto) {
  if (!B.alive) return;
  if (B.phase !== 'battle') return;
  if (B.myUsedIdx.includes(myIdx)) return;
  stopTimer();
  B.phase = 'animating';
  let enRem = [0,1,2,3,4].filter(i => !B.enUsedIdx.includes(i));
  if (B.round === 0) {
    const nonCoco = enRem.filter(i => B.enCards[i] !== 'coconut');
    if (nonCoco.length) enRem = nonCoco;
  }
  const enIdx = enRem[Math.floor(Math.random()*enRem.length)];
  B.myUsedIdx.push(myIdx);
  B.enUsedIdx.push(enIdx);
  const myC = B.myCards[myIdx], enC = B.enCards[enIdx];
  if (isAuto) renderLog('⏰ 시간 초과 — 자동 선택');
  renderMyCards(B); renderMonkeyCards(B);
  showCenterDuel(B, myC, enC, () => {
    if (!B.alive) return;
    B.round++;
    const ko = D.myHP <= 0 || B.enHP <= 0;
    if (ko || B.round >= 5) bt(B, () => endBattle(B), 400);
    else startRound(B);
  });
}

// Damage calcs (with 4 balance tweaks)
// ── 데미지 공식 (밸런스 조정 버전) ──
// 일반공격: 방어 가중치 1.5배 (기존 대비 고방어에서 데미지 더 감소)
function dNormal(atk, def) {
  const b = atk * 100 / (100 + def * 1.5);
  return Math.max(1, Math.floor(b * (.9 + Math.random() * .2)));
}
// 필살: 방어를 완전무시 → 30%만 반영 (70% 무시, 여전히 강력하지만 한방 방지)
// 크리율은 별도 확률 판정으로 처리 (compute 내부에서 applyMyCrit/applyEnCrit)
function dFatal(atk, def) {
  const b = atk * 1.3 * 100 / (100 + def * 0.3);
  return Math.max(1, Math.floor(b * (.9 + Math.random() * .2)));
}
// 조준 강한공격(회피 관통): 방어 50% 반영 (회피 뚫는 보너스는 유지, 수치는 순화)
function dAimStrong(atk, def) {
  const b = atk * 1.3 * 100 / (100 + def * 0.5);
  return Math.max(1, Math.floor(b * (.9 + Math.random() * .2)));
}
// 조준 약한공격: 일반공격과 동일한 방어 가중치 + 0.6배
function dAimWeak(atk, def) {
  const b = atk * 100 / (100 + def * 1.5) * 0.6;
  return Math.max(1, Math.floor(b * (.9 + Math.random() * .2)));
}
function heal10(max) { return Math.floor(max * 0.1); }

function compute(B, my, en) {
  const enC = CARD_DEFS[en];
  let myDmg = 0, enDmg = 0, healAmt = 0, enHealAmt = 0;
  let logs = [];
  let myCrit = false, enCrit = false;  // 크리티컬 발동 여부
  const myDodged = my === 'dodge';
  const enDodged = en === 'dodge';
  const myCoco = my === 'coconut';
  const enCoco = en === 'coconut';

  // 크리티컬 판정 헬퍼 (확률 기반, 성공 시 ×1.2)
  const applyMyCrit = (dmg) => {
    if (dmg > 0 && Math.random() * 100 < B.myCRIT) { myCrit = true; return Math.floor(dmg * 1.2); }
    return dmg;
  };
  const applyEnCrit = (dmg) => {
    if (dmg > 0 && Math.random() * 100 < B.mob.crit) { enCrit = true; return Math.floor(dmg * 1.2); }
    return dmg;
  };
  const cTag = (c) => c ? ' ⚡CRIT!' : '';

  // ---- 내 공격 → 상대 피해 ----
  if (my === 'attack') {
    if (enDodged) logs.push('⚔️ 공격 → 💨 회피! 빗나감');
    else if (enC.id === 'defense') {
      enDmg = applyMyCrit(Math.max(1, Math.floor(dNormal(B.myATK, B.mob.def) * 0.4)));
      logs.push(`⚔️ 공격 → 🛡️ 방어! ${enDmg} 피해${cTag(myCrit)}`);
    } else {
      let dmg = dNormal(B.myATK, B.mob.def);
      if (enCoco) dmg = Math.floor(dmg * 1.3);
      enDmg = applyMyCrit(dmg);
      if (enCoco) logs.push(`⚔️ 회복 방해! ${enDmg} 피해 (+30%)${cTag(myCrit)}`);
      else logs.push(`⚔️ 공격! ${enDmg} 피해${cTag(myCrit)}`);
    }
  }
  if (my === 'fatal') {
    if (enDodged) logs.push('✨ 필살 → 💨 회피! 빗나감');
    else {
      let dmg = dFatal(B.myATK, B.mob.def);
      if (enC.id === 'defense') dmg = Math.max(1, Math.floor(dmg * 0.6));
      if (enCoco) dmg = Math.floor(dmg * 1.3);
      enDmg = applyMyCrit(dmg);
      if (enCoco) logs.push(`✨ 필살 회복방해! ${enDmg} 피해! (+30%)${cTag(myCrit)}`);
      else logs.push(`✨ 필살! ${enDmg} 피해${cTag(myCrit)}`);
    }
  }
  if (my === 'coconut') {
    healAmt = heal10(D.myMaxHP);
    logs.push(`🥥 코코넛! +${healAmt}HP 회복`);
  }
  if (my === 'aim') {
    if (enDodged) {
      enDmg = applyMyCrit(dAimStrong(B.myATK, B.mob.def));
      logs.push(`🎯 조준! 회피 뚫고 ${enDmg} 피해!${cTag(myCrit)}`);
    } else if (enC.id === 'defense') {
      enDmg = applyMyCrit(Math.max(1, Math.floor(dAimWeak(B.myATK, B.mob.def) * 0.4)));
      logs.push(`🎯 조준 → 🛡️ 방어! ${enDmg} 피해${cTag(myCrit)}`);
    } else {
      enDmg = applyMyCrit(dAimWeak(B.myATK, B.mob.def));
      logs.push(`🎯 조준 약한공격 ${enDmg}${cTag(myCrit)}`);
    }
  }

  // ---- 상대 공격 → 내 피해 ----
  if (enC.id === 'attack' && !myDodged) {
    if (my === 'defense') {
      myDmg = applyEnCrit(Math.max(1, Math.floor(dNormal(B.mob.atk, B.myDEF) * 0.4)));
      logs.push(`🦍 공격 → 🛡️ 방어! ${myDmg} 피해${cTag(enCrit)}`);
    } else {
      let dmg = dNormal(B.mob.atk, B.myDEF);
      if (myCoco) dmg = Math.floor(dmg * 1.3);
      myDmg = applyEnCrit(dmg);
      if (myCoco) logs.push(`🦍 공격 회복방해! ${myDmg} 피해 (+30%)${cTag(enCrit)}`);
      else logs.push(`🦍 공격! ${myDmg} 피해${cTag(enCrit)}`);
    }
  }
  if (enC.id === 'fatal' && !myDodged) {
    let dmg = dFatal(B.mob.atk, B.myDEF);
    if (my === 'defense') dmg = Math.max(1, Math.floor(dmg * 0.6));
    if (myCoco) dmg = Math.floor(dmg * 1.3);
    myDmg = applyEnCrit(dmg);
    if (myCoco) logs.push(`🦍 필살 회복방해! ${myDmg} 피해 (+30%)${cTag(enCrit)}`);
    else logs.push(`🦍 필살! ${myDmg} 피해${cTag(enCrit)}`);
  }
  if (enC.id === 'coconut') {
    enHealAmt = heal10(B.enMaxHP);
    logs.push(`🦍 🥥 코코넛 +${enHealAmt}HP`);
  }
  if (enC.id === 'aim') {
    if (myDodged) {
      myDmg = applyEnCrit(dAimStrong(B.mob.atk, B.myDEF));
      logs.push(`🦍 조준! 회피 뚫림! ${myDmg} 피해${cTag(enCrit)}`);
    } else if (my === 'defense') {
      myDmg = applyEnCrit(Math.max(1, Math.floor(dAimWeak(B.mob.atk, B.myDEF) * 0.4)));
      logs.push(`🦍 조준 → 🛡️ 방어! ${myDmg} 피해${cTag(enCrit)}`);
    } else {
      myDmg = applyEnCrit(dAimWeak(B.mob.atk, B.myDEF));
      logs.push(`🦍 조준 약한공격 ${myDmg}${cTag(enCrit)}`);
    }
  }

  // ---- 반격 반사 (크리 미적용 — 반사는 패시브) ----
  if (my === 'counter') {
    if (enC.id === 'attack' && myDmg > 0) { const r = Math.floor(myDmg*0.1); enDmg += r; logs = [`🪃 반격! 공격 ${myDmg} 받고 ${r} 반사`]; }
    else if (enC.id === 'fatal' && myDmg > 0) { const r = Math.floor(myDmg*0.7); enDmg += r; logs = [`🪃 반격! 필살 ${myDmg} 받고 ${r} 반사!`]; }
    else if (enC.id === 'aim' && myDmg > 0) { const r = Math.floor(myDmg*0.3); enDmg += r; logs = [`🪃 반격! 조준 ${myDmg} 받고 ${r} 반사`]; }
    else logs = ['🪃 반격 (대상 없음)'];
  }
  if (enC.id === 'counter') {
    if (my === 'attack' && enDmg > 0) { const r = Math.floor(enDmg*0.1); myDmg += r; logs.push(`🦍 🪃 반격! ${r} 반사`); }
    else if (my === 'fatal' && enDmg > 0) { const r = Math.floor(enDmg*0.7); myDmg += r; logs.push(`🦍 🪃 반격! 필살 ${r} 반사!`); }
    else if (my === 'aim' && enDmg > 0) { const r = Math.floor(enDmg*0.3); myDmg += r; logs.push(`🦍 🪃 반격! 조준 ${r} 반사`); }
    else logs.push('🦍 🪃 반격 (대상 없음)');
  }

  // ---- 방어 소량 반사 (방어는 맞았을 때만 발동) ----
  if (my === 'defense' && myDmg > 0) {
    if (enC.id === 'attack') { enDmg += 8; logs.push(`🛡️ 방어 반사 +8`); }
    else if (enC.id === 'fatal') { enDmg += 13; logs.push(`🛡️ 방어 반사 +13!`); }
  }
  if (enC.id === 'defense' && enDmg > 0) {
    if (my === 'attack') { myDmg += 8; logs.push(`🦍 🛡️ 반사 +8`); }
    else if (my === 'fatal') { myDmg += 13; logs.push(`🦍 🛡️ 반사 +13!`); }
  }

  if (myDodged) {
    if (enC.id === 'attack' || enC.id === 'fatal') logs = [`💨 회피 성공! ${enC.e}${enC.n} 피함`];
    else if (enC.id !== 'aim') logs = [`💨 회피 / 상대: ${enC.e}${enC.n}`];
  }

  // 체력바에 아무 효과도 없는 경우 (데미지/회복 전부 0)
  const totalEffect = myDmg + enDmg + (healAmt || 0) + (enHealAmt || 0);
  if (totalEffect === 0) {
    logs = ['아무일도 일어나지 않았다'];
  } else if (!logs.length) {
    logs = ['아무일도 일어나지 않았다'];
  }
  return { myDmg, enDmg, healAmt, enHealAmt, logMsg: logs.join('\n'), myCrit, enCrit };
}

function applyResult(B, r) {
  B.enHP = Math.min(B.enMaxHP, Math.max(0, B.enHP - r.enDmg + (r.enHealAmt || 0)));
  D.myHP = Math.min(D.myMaxHP, Math.max(0, D.myHP - r.myDmg + r.healAmt));
  updateBattleHP(B);
  updateHUD();
}

function updateBattleHP(B) {
  const enPct = Math.max(0, B.enHP / B.enMaxHP * 100);
  const myPct = Math.max(0, D.myHP / D.myMaxHP * 100);
  const enFill = $('bt-en-fill'), myFill = $('bt-my-fill');
  const enTxt = $('bt-en-txt'), myTxt = $('bt-my-txt');
  if (enFill) enFill.style.width = enPct + '%';
  if (myFill) myFill.style.width = myPct + '%';
  if (enTxt) enTxt.textContent = `${Math.max(0, B.enHP)}/${B.enMaxHP} (${Math.round(enPct)}%)`;
  if (myTxt) myTxt.textContent = `${Math.max(0, D.myHP)}/${D.myMaxHP} (${Math.round(myPct)}%)`;
}

function renderRound(B) {
  const el = $('bt-round'); if (el) el.textContent = `${B.round + 1}/5`;
}
function renderLog(msg) {
  const el = $('bt-log'); if (el) el.textContent = msg || '';
}
function renderMyCards(B) {
  const top = $('bt-my-cards-top'), bot = $('bt-my-cards-bot');
  if (!top || !bot) return;
  top.innerHTML = ''; bot.innerHTML = '';
  const disabled = B.phase !== 'battle';
  B.myCards.forEach((cardId, idx) => {
    const used = B.myUsedIdx.includes(idx);
    const c = CARD_DEFS[cardId];
    const btn = document.createElement('div');
    const active = !used && !disabled;
    btn.style.cssText = `
      width:72px; height:92px; border-radius:11px;
      background:linear-gradient(135deg,#1a0840,#0d0522);
      border:2px solid ${used ? 'rgba(80,80,80,.3)' : c.color + '88'};
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      gap:3px; cursor:${active ? 'pointer' : 'default'};
      opacity:${used ? .3 : (disabled ? .6 : 1)};
      transition:all .15s;
      ${active ? 'animation: caveBtnPulse 1.2s infinite alternate;' : ''}
      ${used ? 'filter: grayscale(1);' : ''}
    `;
    btn.innerHTML = `
      <div style="font-size:22px; line-height:1;">${used ? '✕' : c.e}</div>
      <div style="font-size:9.5px; font-weight:900; color:${used ? 'rgba(255,255,255,.3)' : c.color};">${c.n}</div>
      <div style="font-size:6.5px; color:rgba(255,255,255,.6); text-align:center; padding:0 2px; line-height:1.1; white-space:nowrap; letter-spacing:-.2px;">${c.desc}</div>
    `;
    if (active) {
      btn.addEventListener('mouseenter', () => { btn.style.transform='scale(1.08)'; btn.style.borderColor=c.color; });
      btn.addEventListener('mouseleave', () => { btn.style.transform='scale(1)'; btn.style.borderColor=c.color+'88'; });
      btn.addEventListener('click', () => {
        if (!B.alive) return;
        onCardPick(B, idx, false);
      });
    }
    if (idx < 3) top.appendChild(btn);
    else bot.appendChild(btn);
  });
}
function renderMonkeyCards(B) {
  const row = $('bt-en-cards');
  if (!row) return;
  row.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const used = B.enUsedIdx.includes(i);
    const el = document.createElement('div');
    el.style.cssText = `
      width:46px; height:60px; border-radius:8px;
      background:linear-gradient(135deg,#2a0a5a,#100428);
      border:2px solid ${used ? 'rgba(100,100,100,.3)' : 'rgba(160,80,255,.55)'};
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      opacity:${used ? .25 : 1};
      transition:all .3s;
      ${used ? 'filter: grayscale(1);' : ''}
    `;
    el.innerHTML = used
      ? `<div style="font-size:16px; color:rgba(255,255,255,.3);">✕</div>`
      : `<div style="font-size:18px; line-height:1;">${B.mob.icon}</div><div style="font-size:13px; color:rgba(180,120,255,.9); font-weight:900; margin-top:2px;">?</div>`;
    row.appendChild(el);
  }
}

// 활성 버프 배지 (체력바 아래)
function renderBuffBadges(B) {
  const holder = $('bt-my-buffs');
  if (!holder) return;
  holder.innerHTML = '';
  if (!B.battleBuffs || !B.battleBuffs.length) return;
  B.battleBuffs.forEach(buf => {
    const b = document.createElement('div');
    b.style.cssText = `
      display: inline-flex; align-items: center; gap: 3px;
      padding: 2px 7px; border-radius: 10px;
      background: linear-gradient(135deg, ${buf.color}33, ${buf.color}11);
      border: 1px solid ${buf.color}88;
      font-size: 10px; font-weight: 800;
      color: ${buf.color};
      text-shadow: 0 0 4px ${buf.color}aa;
    `;
    b.innerHTML = `<span>${buf.e}</span><span>${buf.label}</span>`;
    holder.appendChild(b);
  });
}

// 상성 명확한 조합의 승자 판정
// returns 'my' | 'en' | null
function strategicWinner(myC, enC) {
  // 회피 > 공격/필살 (완전 회피)
  if (myC === 'dodge' && (enC === 'attack' || enC === 'fatal')) return 'my';
  if (enC === 'dodge' && (myC === 'attack' || myC === 'fatal')) return 'en';
  // 조준 > 회피 (회피 뚫고 강타)
  if (myC === 'aim' && enC === 'dodge') return 'my';
  if (enC === 'aim' && myC === 'dodge') return 'en';
  // 반격 > 공격/필살/조준 (반사)
  if (myC === 'counter' && (enC === 'attack' || enC === 'fatal' || enC === 'aim')) return 'my';
  if (enC === 'counter' && (myC === 'attack' || myC === 'fatal' || myC === 'aim')) return 'en';
  // 방어 > 공격 (큰 감소 + 반사)
  if (myC === 'defense' && enC === 'attack') return 'my';
  if (enC === 'defense' && myC === 'attack') return 'en';
  // 필살 > 방어 (방어 뚫기)
  if (myC === 'fatal' && enC === 'defense') return 'my';
  if (enC === 'fatal' && myC === 'defense') return 'en';
  // 공격/필살 > 코코넛 (힐 방해 +30%)
  if ((myC === 'attack' || myC === 'fatal') && enC === 'coconut') return 'my';
  if ((enC === 'attack' || enC === 'fatal') && myC === 'coconut') return 'en';
  return null;
}

function showCenterDuel(B, myC, enC, cb) {
  const myCard = CARD_DEFS[myC], enCard = CARD_DEFS[enC];
  const c = $('battle-center');
  c.style.display = 'flex';
  c.innerHTML = `
    <div style="position:absolute; inset:0; background:rgba(0,0,0,.7); backdrop-filter: blur(4px);"></div>
    <div style="position:relative; z-index:2; display:flex; flex-direction:column; align-items:center; gap:16px;">
      <div style="display:flex; gap:80px; padding:0 14px;">
        <div style="font-size:10px; color:rgba(255,255,255,.5); font-weight:700; letter-spacing:1px;">${B.mob.icon} 적</div>
        <div style="font-size:10px; color:rgba(255,255,255,.5); font-weight:700; letter-spacing:1px;">🧍 나</div>
      </div>
      <div style="display:flex; gap:16px; align-items:center;">
        <div class="flip-card" id="ad-en-wrap" style="opacity:0; transform:scale(.3) translateY(-40px); transition: opacity 600ms, transform 600ms; position:relative;">
          <div class="flip-card-inner" id="ad-en-inner">
            <div class="flip-card-face flip-card-back-face">
              <div style="font-size:42px;">${B.mob.icon}</div>
              <div style="font-size:26px; color:rgba(180,120,255,.9); font-weight:900;">?</div>
            </div>
            <div class="flip-card-face flip-card-front-face" style="border-color:${enCard.color}; background:linear-gradient(135deg,#2a1050,#15082a);">
              <div style="font-size:38px;">${enCard.e}</div>
              <div style="font-size:13px; color:${enCard.color}; font-weight:900; margin-top:6px;">${enCard.n}</div>
              <div style="font-size:8px; color:rgba(255,255,255,.65); margin-top:4px; text-align:center; padding:0 4px; line-height:1.15; white-space:nowrap; letter-spacing:-.2px;">${enCard.desc}</div>
            </div>
          </div>
        </div>
        <div id="ad-vs" style="color:#ffe44d; font-size:22px; font-weight:900; opacity:0; transition:opacity 400ms;">VS</div>
        <div id="ad-my" class="big-card" style="opacity:0; transform:scale(.3) translateY(40px); transition: opacity 600ms, transform 600ms; border:3px solid ${myCard.color}; background:linear-gradient(135deg,#2a1050,#15082a); color:${myCard.color}; position:relative;">
          <div style="font-size:38px;">${myCard.e}</div>
          <div style="font-size:13px; color:${myCard.color}; font-weight:900; margin-top:6px;">${myCard.n}</div>
          <div style="font-size:8px; color:rgba(255,255,255,.65); margin-top:4px; text-align:center; padding:0 4px; line-height:1.15; white-space:nowrap; letter-spacing:-.2px;">${myCard.desc}</div>
        </div>
      </div>
      <div id="ad-result" style="color:#fff; font-size:12px; font-weight:700; min-height:40px; opacity:0; transition:opacity 400ms; text-align:center; padding:10px 14px; background:rgba(0,0,0,.5); border:1px solid rgba(255,255,255,.15); border-radius:10px; max-width:280px; white-space:pre-line; line-height:1.5;"></div>
    </div>
  `;
  const myEl = $('ad-my'), enEl = $('ad-en-wrap'), vs = $('ad-vs'), inner = $('ad-en-inner'), res = $('ad-result');
  myEl.style.position = 'relative';
  enEl.style.position = 'relative';

  // 결과는 미리 계산하되 HP는 아직 반영 안 함 — 카드 사라진 뒤에 적용
  const r = compute(B, myC, enC);

  bt(B, () => { myEl.style.opacity='1'; myEl.style.transform='scale(1) translateY(0)'; }, 50);
  bt(B, () => { vs.style.opacity='1'; enEl.style.opacity='1'; enEl.style.transform='scale(1) translateY(0)'; }, 900);
  bt(B, () => { inner.classList.add('flipped'); }, 2000);

  // 2900ms: 결과 텍스트 + 상성 연출 (카드 위에 숫자 안 띄움 — 체력바 위로 옮김)
  bt(B, () => {
    res.innerHTML = r.logMsg;
    res.style.opacity = '1';
    renderLog(r.logMsg.split('\n')[0]);

    // 상성 승자 연출
    const winner = strategicWinner(myC, enC);
    if (winner) {
      const winEl  = winner === 'my' ? myEl : enEl;
      const loseEl = winner === 'my' ? enEl : myEl;
      winEl.style.transition = 'none';
      loseEl.style.transition = 'none';
      vs.style.transition = 'opacity 300ms'; vs.style.opacity = '.3';
      winEl.classList.add('card-winner');
      const badge = document.createElement('div');
      badge.className = 'win-badge';
      badge.textContent = '승!';
      winEl.appendChild(badge);
      const shock = document.createElement('div');
      shock.className = 'win-shockwave';
      winEl.appendChild(shock);
      loseEl.classList.add('card-loser');
    }
  }, 2900);

  // 4700ms: 카드 + 결과 텍스트 페이드 시작
  bt(B, () => { c.style.transition='opacity 600ms'; c.style.opacity='0'; }, 4700);

  // 5300ms: 카드 완전히 사라진 뒤 → 체력바 위에 큰 데미지 숫자 띄우고 HP 반영
  bt(B, () => {
    c.style.display='none'; c.style.opacity='1'; c.style.transition=''; c.innerHTML='';
    // 피해+회복이 같은 HP바에 동시에 뜨면 좌우로 분리 (겹쳐서 안 보이지 않게)
    const myDual = r.myDmg > 0 && r.healAmt > 0;
    const enDual = r.enDmg > 0 && r.enHealAmt > 0;
    // 체력바 위에 큰 데미지 숫자 팝업 (카드 사라진 뒤!)
    // isCrit: myDmg는 몹이 가한 것 → enCrit 확인, enDmg는 내가 가한 것 → myCrit 확인
    if (r.myDmg > 0)     spawnHPBarPop('my',  `-${r.myDmg}`,     '#ff5566', r.enCrit, myDual ? 28 : 50);
    if (r.healAmt > 0)   spawnHPBarPop('my',  `+${r.healAmt}`,   '#44ff88', false,    myDual ? 72 : 50);
    if (r.enDmg > 0)     spawnHPBarPop('en',  `-${r.enDmg}`,     '#ff5566', r.myCrit, enDual ? 28 : 50);
    if (r.enHealAmt > 0) spawnHPBarPop('en',  `+${r.enHealAmt}`, '#44ff88', false,    enDual ? 72 : 50);
    applyResult(B, r);
  }, 5300);

  // 6800ms: 다음 턴 (데미지 숫자 확인 시간 1.5s 확보)
  bt(B, () => { cb && cb(); }, 6800);
}

// 체력바 위/아래에 큰 데미지 숫자 팝업
function spawnHPBarPop(which, text, color, isCrit, leftPct) {
  // which: 'my' | 'en'  (my=위쪽, en=아래쪽 — 몹 HP바 위는 화면 밖으로 잘려서)
  // isCrit: true이면 크리티컬 스타일 (노란색 + 더 크게 + CRITICAL! 라벨)
  // leftPct: 가로 위치(%), 피해·회복이 같은 HP바에 동시 뜰 때 겹치지 않도록 분리
  const barId = which === 'my' ? 'bt-my-fill' : 'bt-en-fill';
  const bar = $(barId);
  if (!bar) return;
  const wrap = bar.parentElement;
  const pop = document.createElement('div');
  pop.className = which === 'en' ? 'hp-dmg-pop-down' : 'hp-dmg-pop';
  pop.style.left = (leftPct != null ? leftPct : 50) + '%';
  if (isCrit) {
    pop.style.color = '#ffdd44';
    pop.style.fontSize = '56px';
    // CRITICAL! 라벨을 데미지 숫자 위에 붙여서 렌더
    pop.innerHTML = `
      <div style="font-size:18px; font-weight:900; color:#ff3300; letter-spacing:2px; line-height:1; margin-bottom:-2px;
        text-shadow: 0 0 8px #ff8800, 0 0 16px #ffaa00, 0 2px 3px rgba(0,0,0,.9),
          -1.5px -1.5px 0 #000, 1.5px -1.5px 0 #000, -1.5px 1.5px 0 #000, 1.5px 1.5px 0 #000;
        transform: scale(1.05);">⚡ CRITICAL! ⚡</div>
      <div style="line-height:.9;">${text}</div>
    `;
  } else {
    pop.style.color = color;
    pop.textContent = text;
  }
  wrap.style.overflow = 'visible'; // 팝업이 바 밖으로 튀어나올 수 있게
  wrap.appendChild(pop);
  setTimeout(() => { if (pop.parentNode) pop.remove(); }, 1600);
}

function endBattle(B) {
  if (!B.alive) return; // already ended
  B.phase = 'result';
  const myDead = D.myHP <= 0, enDead = B.enHP <= 0;
  let won;
  if (myDead) won = false;
  else if (enDead) won = true;
  else {
    const myP = D.myHP / D.myMaxHP, enP = B.enHP / B.enMaxHP;
    won = myP > enP;
  }
  // 먼저 alive=false 로 후속 콜백 차단
  B.alive = false;
  clearBattleTimeouts(B);
  stopTimer();

  const layer = $('battle-layer');
  const center = $('battle-center');
  layer.style.transition = 'opacity 400ms';
  layer.style.opacity = '0';
  setTimeout(() => {
    layer.style.display = 'none';
    layer.style.opacity = '1';
    layer.style.transition = '';
    layer.innerHTML = '';
    // battle-center 도 강제 정리 (잔여 연출 방지)
    center.style.display = 'none';
    center.style.opacity = '1';
    center.style.transition = '';
    center.innerHTML = '';
    const cb = B.onDone;
    _activeBattle = null;
    cb && cb(won);
  }, 500);
}

    // ── 스탯 주입 후 시작 ──
    D.regionIdx = initRegion - 1;
    D.myATK     = initATK;
    D.myDEF     = initDEF;
    D.myCRIT    = initCRIT;
    D.myMaxHP   = initMaxHP;
    D.myHP      = initMaxHP;
    D.stones    = 0; D.items = [];
    D.nextBuffs = { atkMul:1.0, defMul:1.0, critAdd:0 };
    D.activeBuffs = [];

    startDungeon();
  })(); // IIFE 끝
} // startDungeonMini 끝

// ── 던전 종료 후 본게임 복귀 ──
function _caveDone(dungeonState) {
  const stones = dungeonState ? (dungeonState.stones||0) : 0;
  const items  = dungeonState ? (dungeonState.items||[])  : [];
  if (stones > 0) {
    G.enhanceStone = (G.enhanceStone||0) + stones;
    if (!G.alertDismissed) G.alertDismissed = {};
    G.alertDismissed.enhance = false;
  }
  // 장비 인벤 반영 - 던전 원본 이름 그대로 유지
  // 부위/등급 본게임 매핑 (10개 부위 직접 일치, mythic→myth만 변환)
  const partMap  = {};  // 이제 부위명이 본게임과 동일하므로 매핑 불필요
  const gradeMap = { mythic:'myth' };
  if (items.length > 0) {
    items.forEach(item => {
      const part  = partMap[item.part]  || item.part;
      const grade = gradeMap[item.grade]|| item.grade;
      // 옵션 생성 (등급에 맞는 수)
      const gradeData = (typeof GRADES !== 'undefined' && GRADES[grade]) ? GRADES[grade] : { optCount: 2 };
      const optCount = gradeData.optCount || 2;
      const options = [];
      for (let i = 0; i < optCount; i++) {
        if (typeof rollOption === 'function' && typeof rollOptionValue === 'function') {
          const type  = rollOption(options.map(o=>o.type));
          const value = rollOptionValue(type, grade);
          options.push({ type, value });
        }
      }
      const converted = {
        uid: Date.now() + Math.floor(Math.random() * 99999),
        name: item.name,  // 던전에서 보여준 이름 그대로
        part, grade,
        enhance: 0,
        options,
      };
      if (typeof addToInventory === 'function') addToInventory(converted);
    });
    G.newItemAlert = true;
    if (!G.alertDismissed) G.alertDismissed = {};
    G.alertDismissed.bag = false;
  }
  const ov = document.getElementById('cave-dungeon-overlay');
  if (ov) ov.remove();
  G.popup = null; G.isAuto = false; G.isSpinning = false;
  G.fgPending = false; G.tension = false;
  if (typeof saveState   === 'function') saveState();
  if (typeof render      === 'function') render();
  const stoneMsg = stones>0 ? ` · ⚒️ 강화석 +${stones}개` : '';
  const itemMsg  = items.length>0 ? ` · 📦 장비 ${items.length}개` : '';
  if (typeof renderMsg === 'function') {
    G.msg = `🗿 원숭이 보물사원 탐험 완료!${stoneMsg}${itemMsg}`;
    G.msgType = 'success'; renderMsg();
  }
  if (typeof renderAnimMsg === 'function') { G.animMsg = '자동탐험시작 버튼을 눌러 계속하세요.'; renderAnimMsg(); }
  if (typeof renderCtrl === 'function') renderCtrl();
  if (typeof renderNav  === 'function') renderNav();
}