// minigame-pvp.js - PVP 슬롯 배틀
(function() {
'use strict';

// ── CSS 인젝션 ────────────────────────────────────────────────
function injectPvpStyles() {
  if (document.getElementById('pvp-mini-style')) return;
  const style = document.createElement('style');
  style.id = 'pvp-mini-style';
  style.textContent = `#pvp-overlay {
  position:fixed;inset:0;z-index:9100;
  display:flex;justify-content:center;
  background:
    radial-gradient(ellipse at top,rgba(60,140,50,0.28) 0%,transparent 55%),
    radial-gradient(ellipse at bottom,rgba(110,65,25,0.32) 0%,transparent 55%),
    linear-gradient(180deg,#1a2418 0%,#0a1208 45%,#1a1408 75%,#0a0805 100%);
  font-family:'Trebuchet MS',sans-serif;color:#fff;
  overflow:hidden;user-select:none;-webkit-user-select:none;
}
#pvp-app {
  width:360px;min-height:100vh;position:relative;overflow:hidden;
  background:
    repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(200,170,100,0.025) 2px,rgba(200,170,100,0.025) 4px),
    linear-gradient(180deg,rgba(30,50,25,0.35) 0%,rgba(40,30,18,0.45) 100%);
}
/* 매칭 화면 */
#pvpMatchScreen {
  display:none;position:absolute;inset:0;z-index:30;
  flex-direction:column;align-items:center;justify-content:center;
  background:rgba(0,0,0,0.92);gap:18px;
}
#pvpMatchScreen.active{display:flex;}
.pvp-match-title{font-size:20px;font-weight:900;color:#44ddff;letter-spacing:2px;}
.pvp-match-spinner{font-size:44px;animation:pvpMatchSpin 1s linear infinite;}
@keyframes pvpMatchSpin{to{transform:rotate(360deg);}}
.pvp-match-info{font-size:12px;color:#aaa;text-align:center;line-height:1.8;}
.pvp-match-found{font-size:15px;font-weight:700;color:#ffcc44;margin-top:8px;text-align:center;}

/* ======================================================
   COCONUT SURVIVAL - PVP SLOT BATTLE
   테스트 버전 (스탯 조정 패널 포함)
   ====================================================== */

* { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }

@font-face {
  font-family: 'Chakra';
  src: local('Impact'), local('Arial Black');
}

html, body {
  width: 100%;
  min-height: 100vh;
  background: #0a0805;
  color: #fff;
  font-family: 'Trebuchet MS', sans-serif;
  overflow-x: hidden;
  user-select: none;
}

body {
  display: flex;
  justify-content: center;
  background:
    radial-gradient(ellipse at top, rgba(60, 140, 50, 0.28) 0%, transparent 55%),
    radial-gradient(ellipse at bottom, rgba(110, 65, 25, 0.32) 0%, transparent 55%),
    linear-gradient(180deg, #1a2418 0%, #0a1208 45%, #1a1408 75%, #0a0805 100%);
}

#app {
  width: 360px;
  min-height: 100vh;
  position: relative;
  overflow: hidden;
  background:
    repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(200,170,100,0.025) 2px, rgba(200,170,100,0.025) 4px),
    linear-gradient(180deg, rgba(30, 50, 25, 0.35) 0%, rgba(40, 30, 18, 0.45) 100%);
}

/* ==================== BATTLE SCREEN ==================== */
#battleScreen { display: none; position: relative; padding: 0; }
#battleScreen.active { display: block; }

/* Fighter panels */
.fighter {
  padding: 10px 14px;
  position: relative;
  overflow: hidden;
}
.fighter.enemy {
  background: linear-gradient(180deg, rgba(120, 20, 40, 0.5) 0%, rgba(60, 10, 25, 0.3) 100%);
  border-bottom: 2px solid rgba(255, 70, 100, 0.6);
}
.fighter.me {
  background: linear-gradient(0deg, rgba(20, 60, 140, 0.5) 0%, rgba(10, 30, 80, 0.3) 100%);
  border-top: 2px solid rgba(70, 150, 255, 0.6);
}

.fighter-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.fighter-name {
  font-size: 14px;
  font-weight: bold;
  letter-spacing: 2px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.8);
}
.fighter.enemy .fighter-name { color: #ff7788; }
.fighter.me .fighter-name { color: #66ddff; }
.fighter-name::before { margin-right: 6px; }
.fighter.enemy .fighter-name::before { content: "☠"; }
.fighter.me .fighter-name::before { content: "⚔"; }

.stats-badge {
  display: flex;
  gap: 6px;
  font-size: 10px;
}
.stat-chip {
  background: rgba(0,0,0,0.5);
  padding: 2px 6px;
  border-radius: 3px;
  border: 1px solid rgba(255,255,255,0.15);
}
.stat-chip.atk { color: #ff9944; }
.stat-chip.def { color: #88ccff; }
.stat-chip.crit { color: #ff44bb; }

/* HP BAR */
.hp-container {
  position: relative;
  height: 32px;
  background: rgba(0,0,0,0.6);
  border: 2px solid rgba(255,255,255,0.25);
  border-radius: 2px;
  overflow: hidden;
  box-shadow: inset 0 2px 6px rgba(0,0,0,0.7);
}
.hp-bar {
  height: 100%;
  background: linear-gradient(90deg, #22dd44, #77ff88);
  transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  box-shadow: 0 0 10px rgba(34, 221, 68, 0.6);
}
.hp-bar.medium { background: linear-gradient(90deg, #ff9933, #ffcc55); box-shadow: 0 0 10px rgba(255,153,51,0.6); }
.hp-bar.low { background: linear-gradient(90deg, #dd2244, #ff5566); box-shadow: 0 0 10px rgba(221,34,68,0.8); animation: hpPulse 0.6s infinite; }
@keyframes hpPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
.hp-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 22px;
  font-weight: 900;
  color: #fff;
  text-shadow:
    -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000,
    0 2px 4px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.8);
  letter-spacing: 0.5px;
  z-index: 2;
  white-space: nowrap;
  font-family: 'Impact', 'Arial Black', sans-serif;
}
.hp-container.flash { animation: hpFlash 0.3s; }
@keyframes hpFlash { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(2.5) saturate(2); } }

/* ==================== SLOT AREA ==================== */
.slot-section {
  padding: 8px 10px;
  position: relative;
}
.slot-section.enemy-slot { background: rgba(80, 20, 40, 0.15); }
.slot-section.me-slot { background: rgba(20, 40, 100, 0.15); }

.slot-label {
  text-align: center;
  font-size: 10px;
  letter-spacing: 3px;
  color: #888;
  margin-bottom: 4px;
  font-weight: bold;
}

.reels {
  display: flex;
  gap: 6px;
  justify-content: center;
}

.reel {
  width: 100px;
  height: 100px;
  background: linear-gradient(180deg, #1f1a10 0%, #0a0806 50%, #1f1a10 100%);
  border: 3px solid #3a3020;
  border-radius: 8px;
  position: relative;
  overflow: hidden;
  box-shadow:
    inset 0 4px 8px rgba(0,0,0,0.8),
    inset 0 -4px 8px rgba(0,0,0,0.8),
    0 2px 8px rgba(0,0,0,0.6);
  cursor: pointer;
  transition: all 0.2s;
}
.reel.me-reel { border-color: #2a5080; }
.reel.enemy-reel { border-color: #80304a; cursor: default; }

/* 같은 심볼 2개 매칭 (페어) - 주황 계열 */
.reel.match-pair {
  border-color: #ff8833;
  background: linear-gradient(180deg, #4a2a12 0%, #2a1608 50%, #4a2a12 100%);
  box-shadow:
    inset 0 4px 8px rgba(0,0,0,0.7),
    inset 0 -4px 8px rgba(0,0,0,0.7),
    0 0 14px rgba(255, 136, 51, 0.85);
}

/* 같은 심볼 3개 매칭 (트리플) - 화려한 금색 + 펄스 */
.reel.match-triple {
  border-color: #ffdd33;
  background: linear-gradient(180deg, #6a4a15 0%, #3a2808 50%, #6a4a15 100%);
  animation: tripleMatchPulse 0.9s ease-in-out infinite alternate;
}
@keyframes tripleMatchPulse {
  from {
    box-shadow:
      inset 0 4px 8px rgba(0,0,0,0.7),
      inset 0 -4px 8px rgba(0,0,0,0.7),
      0 0 15px rgba(255, 200, 40, 0.7);
  }
  to {
    box-shadow:
      inset 0 4px 8px rgba(0,0,0,0.8),
      inset 0 -4px 8px rgba(0,0,0,0.8),
      0 0 28px rgba(255, 230, 80, 1),
      0 0 45px rgba(255, 170, 30, 0.5);
  }
}

/* 심볼 가림막 - 상대 결정 중 / 심볼 내용을 ?로 덮기 (잠금 표시는 독립 유지) */
.reel.symbol-hidden .reel-symbol {
  color: #aa66ee;
  font-weight: 900;
  font-family: 'Impact', 'Arial Black', sans-serif;
  text-shadow:
    0 0 10px rgba(200, 120, 255, 0.7),
    0 0 20px rgba(160, 80, 220, 0.5),
    0 2px 4px rgba(0,0,0,0.9);
  animation: mysteryPulse 1.1s ease-in-out infinite alternate;
}
@keyframes mysteryPulse {
  from { opacity: 0.4; transform: scale(0.92); }
  to   { opacity: 0.95; transform: scale(1.08); }
}

.reel.held {
  border-color: #ffcc33;
  box-shadow:
    inset 0 4px 8px rgba(0,0,0,0.8),
    inset 0 -4px 8px rgba(0,0,0,0.8),
    0 0 15px rgba(255, 204, 51, 0.8);
}
.reel.held::after {
  content: "🔒";
  position: absolute;
  top: 4px;
  right: 4px;
  font-size: 16px;
  z-index: 3;
  filter: drop-shadow(0 1px 2px #000);
}

.reel-inner {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  will-change: transform;
}
.reel-symbol {
  width: 100%;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 56px;
  line-height: 1;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.8));
}

.reel.spinning { animation: reelShake 0.1s infinite; }
@keyframes reelShake {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-1px); }
}

.reel.pop { animation: reelPop 0.4s cubic-bezier(0.25, 1.25, 0.5, 1.25); }
@keyframes reelPop {
  0% { transform: scale(1); }
  40% { transform: scale(1.12); box-shadow: 0 0 25px rgba(255,255,255,0.8); }
  100% { transform: scale(1); }
}

/* Reel scanlines */
.reel::before {
  content: "";
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: linear-gradient(180deg,
    rgba(255,255,255,0.08) 0%,
    transparent 40%,
    transparent 60%,
    rgba(0,0,0,0.4) 100%
  );
  pointer-events: none;
  z-index: 2;
}

/* ==================== MIDDLE VS ==================== */
.vs-bar {
  text-align: center;
  padding: 6px 0;
  position: relative;
  background: rgba(0,0,0,0.4);
  border-top: 1px solid rgba(255,255,255,0.1);
  border-bottom: 1px solid rgba(255,255,255,0.1);
}
.turn-indicator {
  display: inline-block;
  padding: 4px 16px;
  background: linear-gradient(90deg, #ff3388, #ff9933);
  color: #fff;
  font-weight: bold;
  font-size: 12px;
  letter-spacing: 3px;
  border-radius: 20px;
  box-shadow: 0 0 15px rgba(255, 51, 136, 0.6);
}
.turn-indicator.enemy-turn { background: linear-gradient(90deg, #aa2244, #dd3366); }
.turn-indicator.me-turn { background: linear-gradient(90deg, #2266bb, #3388ee); box-shadow: 0 0 15px rgba(51, 136, 238, 0.6); }

.turn-number {
  font-size: 13px;
  font-weight: 900;
  font-family: 'Impact', 'Arial Black', sans-serif;
  color: #ffcc33;
  letter-spacing: 3px;
  margin-top: 4px;
  text-shadow:
    -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000,
    0 0 10px rgba(255, 200, 50, 0.6);
}

/* ==================== ACTION PANEL ==================== */
.action-panel {
  padding: 12px 14px 16px;
  background: linear-gradient(180deg, rgba(0,0,0,0.3), rgba(0,0,0,0.6));
  border-top: 1px solid rgba(255,255,255,0.1);
}

.hint-text {
  text-align: center;
  font-size: 11px;
  color: #ffaa66;
  margin-bottom: 8px;
  min-height: 14px;
  letter-spacing: 1px;
}

/* 잠금 안내 강조 번쩍 연출 */
.hint-text.flash-lock {
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 2px;
  animation: flashLockAttention 0.55s ease-in-out infinite alternate;
  color: #ffee44;
}
@keyframes flashLockAttention {
  0% {
    color: #ffaa22;
    text-shadow: 0 0 4px rgba(255, 180, 50, 0.5);
    transform: scale(1);
    filter: brightness(1);
  }
  100% {
    color: #ffffff;
    text-shadow:
      0 0 10px rgba(255, 230, 100, 1),
      0 0 20px rgba(255, 180, 50, 0.9),
      0 0 30px rgba(255, 150, 30, 0.7);
    transform: scale(1.08);
    filter: brightness(1.3);
  }
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.btn-spin, .btn-respin, .btn-confirm {
  flex: 1;
  padding: 14px 8px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: bold;
  letter-spacing: 2px;
  cursor: pointer;
  color: #fff;
  text-shadow: 0 1px 2px rgba(0,0,0,0.7);
  transition: all 0.15s;
  position: relative;
  overflow: hidden;
}

.btn-spin {
  background: linear-gradient(180deg, #ffcc33 0%, #ff9933 50%, #dd7722 100%);
  box-shadow: 0 4px 0 #aa5511, 0 0 20px rgba(255, 153, 51, 0.5);
  color: #3a1a00;
  text-shadow: 0 1px 0 rgba(255,255,255,0.3);
}
.btn-spin:active { transform: translateY(3px); box-shadow: 0 1px 0 #aa5511, 0 0 20px rgba(255, 153, 51, 0.5); }
.btn-spin:disabled { background: #555; box-shadow: none; color: #888; cursor: not-allowed; }

.btn-respin {
  background: linear-gradient(180deg, #9955dd 0%, #7733bb 50%, #551199 100%);
  box-shadow: 0 4px 0 #330066;
}
.btn-respin:active { transform: translateY(3px); box-shadow: 0 1px 0 #330066; }
.btn-respin:disabled { background: #555; box-shadow: none; color: #888; cursor: not-allowed; }

.btn-confirm {
  background: linear-gradient(180deg, #44dd55 0%, #22bb33 50%, #118822 100%);
  box-shadow: 0 4px 0 #005511;
}
.btn-confirm:active { transform: translateY(3px); box-shadow: 0 1px 0 #005511; }
.btn-confirm:disabled { background: #555; box-shadow: none; color: #888; cursor: not-allowed; }

/* ==================== DAMAGE NUMBERS ==================== */
.damage-layer {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  pointer-events: none;
  z-index: 100;
  overflow: hidden;
}

.dmg-float {
  position: absolute;
  font-size: 72px;
  font-weight: 900;
  font-family: 'Impact', 'Arial Black', sans-serif;
  letter-spacing: -1px;
  text-shadow:
    -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000,
    0 4px 8px rgba(0,0,0,0.9);
  animation: dmgFloat 1.4s cubic-bezier(0.4, 0, 0.2, 1) forwards;
  pointer-events: none;
  white-space: nowrap;
}
.dmg-float.damage { color: #ff3355; }
.dmg-float.crit { color: #ffcc33; font-size: 104px; animation: dmgCrit 1.5s cubic-bezier(0.4, 0, 0.2, 1) forwards; }
.dmg-float.heal { color: #44ff66; }
.dmg-float.block { color: #66aaff; font-size: 44px; }
.dmg-float.self { color: #cc44ff; }

@keyframes dmgFloat {
  0% { transform: translate(-50%, 0) scale(0.4); opacity: 0; }
  15% { transform: translate(-50%, -10px) scale(1.2); opacity: 1; }
  30% { transform: translate(-50%, -20px) scale(1); opacity: 1; }
  100% { transform: translate(-50%, -90px) scale(0.9); opacity: 0; }
}
@keyframes dmgCrit {
  0% { transform: translate(-50%, 0) scale(0.2) rotate(-15deg); opacity: 0; }
  20% { transform: translate(-50%, -20px) scale(1.5) rotate(5deg); opacity: 1; }
  40% { transform: translate(-50%, -30px) scale(1.1) rotate(-3deg); opacity: 1; }
  100% { transform: translate(-50%, -110px) scale(0.8) rotate(2deg); opacity: 0; }
}

.crit-banner {
  position: absolute;
  top: 40%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 48px;
  font-weight: 900;
  font-family: 'Impact', sans-serif;
  color: #ffcc33;
  text-shadow: -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 3px 3px 0 #000, 0 0 30px #ff9933;
  letter-spacing: 4px;
  z-index: 200;
  pointer-events: none;
  animation: critBannerAnim 1.2s ease-out forwards;
}
@keyframes critBannerAnim {
  0% { transform: translate(-50%, -50%) scale(0.2) rotate(-10deg); opacity: 0; }
  30% { transform: translate(-50%, -50%) scale(1.4) rotate(5deg); opacity: 1; }
  60% { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(1.5) rotate(0deg); opacity: 0; }
}

/* ==================== SCREEN SHAKE ==================== */
#battleScreen.shake { animation: screenShake 0.4s; }
@keyframes screenShake {
  0%, 100% { transform: translate(0, 0); }
  10% { transform: translate(-6px, -3px); }
  20% { transform: translate(6px, 3px); }
  30% { transform: translate(-5px, 2px); }
  40% { transform: translate(5px, -2px); }
  50% { transform: translate(-3px, -1px); }
  60% { transform: translate(3px, 1px); }
  70% { transform: translate(-2px, 1px); }
  80% { transform: translate(2px, -1px); }
  90% { transform: translate(-1px, 0); }
}
#battleScreen.shake-heavy { animation: screenShakeHeavy 0.6s; }
@keyframes screenShakeHeavy {
  0%, 100% { transform: translate(0, 0); }
  10% { transform: translate(-12px, -6px); }
  20% { transform: translate(12px, 6px); }
  30% { transform: translate(-10px, 4px); }
  40% { transform: translate(10px, -4px); }
  50% { transform: translate(-8px, -3px); }
  60% { transform: translate(8px, 3px); }
  70% { transform: translate(-5px, 2px); }
  80% { transform: translate(5px, -2px); }
  90% { transform: translate(-2px, 0); }
}

/* ==================== GAME OVER ==================== */
.gameover-overlay {
  position: fixed;
  top: 0; left: 50%;
  transform: translateX(-50%);
  width: 360px;
  height: 100vh;
  background: rgba(0,0,0,0.85);
  display: none;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}
.gameover-overlay.active { display: flex; }

.gameover-panel {
  width: 300px;
  padding: 30px 24px;
  background: linear-gradient(180deg, #2a1530 0%, #1a0824 100%);
  border: 3px solid;
  border-radius: 12px;
  text-align: center;
  animation: overlayPop 0.5s cubic-bezier(0.25, 1.25, 0.5, 1.25);
}
.gameover-panel.win { border-color: #ffcc33; box-shadow: 0 0 40px rgba(255, 204, 51, 0.6); }
.gameover-panel.lose { border-color: #ff3366; box-shadow: 0 0 40px rgba(255, 51, 102, 0.6); }

@keyframes overlayPop {
  0% { transform: scale(0.3) rotate(-10deg); opacity: 0; }
  60% { transform: scale(1.1) rotate(2deg); opacity: 1; }
  100% { transform: scale(1) rotate(0deg); opacity: 1; }
}

.gameover-title {
  font-size: 42px;
  font-weight: 900;
  font-family: 'Impact', sans-serif;
  letter-spacing: 6px;
  margin-bottom: 12px;
  text-shadow: 0 3px 10px rgba(0,0,0,0.8);
}
.gameover-panel.win .gameover-title { color: #ffdd44; }
.gameover-panel.lose .gameover-title { color: #ff4466; }

.gameover-sub {
  font-size: 12px;
  color: #aaa;
  margin-bottom: 16px;
  letter-spacing: 0.5px;
  line-height: 1.5;
  word-break: keep-all;
}

.reward-box {
  background: rgba(0,0,0,0.5);
  padding: 12px;
  border-radius: 6px;
  margin: 12px 0;
  font-size: 12px;
  line-height: 1.8;
  color: #ddd;
  border: 1px solid rgba(255,255,255,0.1);
}
.reward-box strong { color: #ffcc33; }

.gameover-btn {
  width: 100%;
  padding: 12px;
  margin-top: 8px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: bold;
  letter-spacing: 2px;
  cursor: pointer;
  color: #fff;
  text-shadow: 0 1px 2px rgba(0,0,0,0.5);
  transition: all 0.12s;
  position: relative;
}
.gameover-btn.exit {
  background: linear-gradient(180deg, #888 0%, #666 50%, #555 100%);
  box-shadow: 0 4px 0 #222;
  margin-top: 8px;
}
.gameover-btn.exit:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 #222;
}

/* ==================== INTRO SCREEN ==================== */
#introScreen {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background:
    radial-gradient(ellipse at top, rgba(80, 160, 60, 0.35) 0%, transparent 55%),
    radial-gradient(ellipse at bottom, rgba(140, 75, 25, 0.35) 0%, transparent 55%),
    linear-gradient(180deg, #1a2818 0%, #0a1810 35%, #1a1608 70%, #0a0805 100%);
  z-index: 500;
  overflow-y: auto;
  display: none;
  flex-direction: column;
  padding: 20px 18px;
}
#introScreen.active {
  display: flex;
  justify-content: center; /* 콘텐츠를 세로 가운데로 */
}

.intro-title {
  text-align: center;
  font-family: 'Impact', 'Arial Black', sans-serif;
  font-size: 58px;
  font-weight: 900;
  letter-spacing: 8px;
  background: linear-gradient(180deg, #ffdd66 0%, #ff6644 50%, #cc2244 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-shadow: 0 0 40px rgba(255, 80, 80, 0.4);
  margin-top: 10px;
  margin-bottom: 4px;
  filter: drop-shadow(0 3px 8px rgba(0,0,0,0.8));
  animation: titlePulse 2s ease-in-out infinite;
}
@keyframes titlePulse {
  0%, 100% { transform: scale(1); filter: drop-shadow(0 3px 8px rgba(255,80,80,0.3)); }
  50% { transform: scale(1.03); filter: drop-shadow(0 3px 16px rgba(255,80,80,0.7)); }
}

.intro-subtitle {
  text-align: center;
  font-size: 10px;
  letter-spacing: 4px;
  color: #ff8866;
  margin-bottom: 18px;
  opacity: 0.8;
}

.intro-story {
  text-align: center;
  padding: 8px 0 12px;
  margin-bottom: 12px;
}
.intro-story .story-line {
  font-size: 10.5px;
  line-height: 1.9;
  color: #ffccbb;
  letter-spacing: 1px;
  text-shadow: 0 2px 6px rgba(0,0,0,0.7);
}
.intro-story .story-final {
  font-size: 16.5px;
  font-weight: 900;
  color: #ffee88;
  letter-spacing: 2px;
  margin-top: 8px;
  text-shadow:
    0 0 20px rgba(255, 180, 60, 0.6),
    0 3px 6px rgba(0,0,0,0.8);
  font-family: 'Impact', 'Arial Black', sans-serif;
  animation: finalPulse 1.8s ease-in-out infinite;
}
@keyframes finalPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.intro-rules {
  background: rgba(20,20,40,0.5);
  border: 1px solid rgba(100,150,255,0.2);
  border-radius: 4px;
  padding: 8px 10px;
  margin: 0 auto 14px;
  max-width: 240px;
  width: 100%;
}
.intro-rules-title {
  font-size: 11px;
  letter-spacing: 3px;
  color: #88bbff;
  text-align: center;
  margin-bottom: 6px;
  font-weight: bold;
}
.intro-rules-title::before { content: "━━ "; }
.intro-rules-title::after { content: " ━━"; }

.symbol-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px 4px;
  font-size: 10.5px;
  color: #ddd;
  border-bottom: 1px dashed rgba(255,255,255,0.06);
  white-space: nowrap;
  overflow: hidden;
  line-height: 1.3;
}
.symbol-row:last-child { border-bottom: none; }
.symbol-row .sym {
  font-size: 16px;
  width: 24px;
  text-align: center;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.8));
  flex-shrink: 0;
}
.symbol-row .name {
  width: 40px;
  font-weight: bold;
  font-size: 10.5px;
  flex-shrink: 0;
}
.symbol-row .desc {
  flex: 1;
  color: #aaa;
  font-size: 10.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.symbol-row.atk .name { color: #ff9944; }
.symbol-row.def .name { color: #88ccff; }
.symbol-row.crit .name { color: #ff44bb; }
.symbol-row.heal .name { color: #44dd66; }
.symbol-row.skull .name { color: #cc66ff; }

.intro-tip {
  background: rgba(255,200,50,0.08);
  border: 1px solid rgba(255,200,50,0.25);
  padding: 10px 12px;
  border-radius: 3px;
  font-size: 11px;
  color: #ffcc88;
  line-height: 1.5;
  margin-bottom: 16px;
  text-align: center;
}
.intro-tip strong { color: #ffdd44; }

.intro-start-btn {
  display: block;
  width: 60%;
  max-width: 180px;
  margin: 0 auto;
  padding: 9px 6px;
  background: linear-gradient(180deg, #ff5566 0%, #cc2244 50%, #aa1133 100%);
  color: #fff;
  border: 2px solid #ff7788;
  border-radius: 5px;
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 2px;
  cursor: pointer;
  box-shadow: 0 3px 0 #660022, 0 0 18px rgba(255,70,90,0.5);
  text-shadow: 0 2px 4px rgba(0,0,0,0.7);
  transition: all 0.15s;
  font-family: 'Impact', 'Arial Black', sans-serif;
  position: relative;
}
.intro-start-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #660022, 0 0 18px rgba(255,70,90,0.5); }
.intro-start-btn .countdown {
  display: inline-block;
  margin-left: 6px;
  font-size: 11px;
  color: #ffddaa;
  font-family: monospace;
  font-weight: bold;
}

.auto-hint {
  text-align: center;
  font-size: 10px;
  color: #888;
  margin-top: 8px;
  letter-spacing: 1px;
}

/* ==================== DRAW SCREEN (선공 결정) ==================== */
#drawScreen {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background:
    radial-gradient(ellipse at top, rgba(70, 150, 55, 0.32) 0%, transparent 55%),
    radial-gradient(ellipse at bottom, rgba(120, 65, 25, 0.32) 0%, transparent 55%),
    linear-gradient(180deg, #182818 0%, #0a180a 50%, #1a1208 100%);
  z-index: 500;
  display: none;
  flex-direction: column;
  justify-content: center;
  padding: 20px 18px;
}
#drawScreen.active { display: flex; }

.draw-title {
  text-align: center;
  font-family: 'Impact', 'Arial Black', sans-serif;
  font-size: 36px;
  font-weight: 900;
  letter-spacing: 6px;
  color: #ffcc55;
  text-shadow: 0 0 20px rgba(255, 180, 50, 0.5), 0 3px 6px rgba(0,0,0,0.9);
  margin-bottom: 2px;
}
.draw-subtitle {
  text-align: center;
  font-size: 11px;
  letter-spacing: 2px;
  color: #ffaa66;
  margin-bottom: 20px;
}

.rps-board {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  margin-bottom: 16px;
}
.rps-label-top {
  color: #ff7788;
  font-size: 12px;
  font-weight: bold;
  letter-spacing: 4px;
  margin-bottom: 4px;
  text-shadow: 0 1px 2px rgba(0,0,0,0.8);
}
.rps-label-bottom {
  color: #66ddff;
  font-size: 12px;
  font-weight: bold;
  letter-spacing: 4px;
  margin-top: 4px;
  text-shadow: 0 1px 2px rgba(0,0,0,0.8);
}
.rps-cards {
  display: flex;
  gap: 8px;
}
.rps-card {
  width: 72px;
  height: 96px;
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 44px;
  line-height: 1;
  box-shadow: 0 4px 10px rgba(0,0,0,0.7), inset 0 2px 4px rgba(255,255,255,0.15);
  transition: transform 0.25s, opacity 0.3s, box-shadow 0.3s;
  position: relative;
}

/* 내 선택 카드 */
#myRpsCards .rps-card.rps-choice {
  background: linear-gradient(135deg, #2a4080 0%, #1a2860 50%, #0a1840 100%);
  border: 2px solid #4488dd;
  cursor: pointer;
}
#myRpsCards .rps-card.rps-choice:active:not(.selected):not(.faded):not(.back) {
  transform: translateY(2px) scale(0.96);
}

/* 내 카드 뒷면 (파란 계열, 상대 뒷면과 대칭) */
#myRpsCards .rps-card.back {
  background:
    repeating-linear-gradient(45deg, #1a2860 0px, #1a2860 6px, #0a1840 6px, #0a1840 12px),
    linear-gradient(135deg, #2a4080 0%, #1a2860 50%, #0a1840 100%);
  cursor: default;
  font-size: 0; /* 이모지 공간 완전 제거 */
}
#myRpsCards .rps-card.back::before {
  content: "?";
  font-family: 'Impact', sans-serif;
  font-size: 38px;
  font-weight: 900;
  color: rgba(255,255,255,0.28);
  text-shadow: 0 2px 4px rgba(0,0,0,0.8);
}
/* 공개 시 뒤집기 애니메이션 (내 쪽) */
#myRpsCards .rps-card.selected:not(.back) {
  animation: rpsFlip 0.5s ease-out;
}

/* 상대 카드 뒷면 */
#enRpsCards .rps-card {
  background:
    repeating-linear-gradient(45deg, #5a1a30 0px, #5a1a30 6px, #401020 6px, #401020 12px),
    linear-gradient(135deg, #80304a 0%, #5a1a30 50%, #3a0820 100%);
  border: 2px solid #dd4466;
  color: transparent;
}
#enRpsCards .rps-card.back::before {
  content: "?";
  font-family: 'Impact', sans-serif;
  font-size: 38px;
  font-weight: 900;
  color: rgba(255,255,255,0.25);
  text-shadow: 0 2px 4px rgba(0,0,0,0.8);
}
#enRpsCards .rps-card:not(.back) {
  background: linear-gradient(135deg, #80304a 0%, #5a1a30 50%, #3a0820 100%);
  color: #fff;
  animation: rpsFlip 0.5s ease-out;
}
#enRpsCards .rps-card:not(.back)::before { content: none; }

@keyframes rpsFlip {
  0% { transform: rotateY(0deg) scale(0.9); }
  50% { transform: rotateY(90deg) scale(1.05); }
  100% { transform: rotateY(0deg) scale(1); }
}

/* 선택 / 흐림 / 승자 */
.rps-card.selected {
  transform: scale(1.1);
  box-shadow: 0 6px 16px rgba(0,0,0,0.8), 0 0 20px rgba(255, 230, 80, 0.7);
  z-index: 2;
}
.rps-card.faded {
  opacity: 0.2;
  transform: scale(0.85);
}
.rps-card.winner {
  animation: rpsWinnerGlow 1.2s ease-in-out infinite alternate;
}
@keyframes rpsWinnerGlow {
  from { box-shadow: 0 6px 16px rgba(0,0,0,0.8), 0 0 15px rgba(255, 200, 50, 0.5); }
  to   { box-shadow: 0 6px 16px rgba(0,0,0,0.8), 0 0 35px rgba(255, 230, 80, 1), 0 0 55px rgba(255, 150, 30, 0.6); }
}

.rps-vs {
  font-family: 'Impact', sans-serif;
  font-size: 22px;
  font-weight: 900;
  color: #ff5577;
  text-shadow: 0 0 15px rgba(255, 80, 100, 0.6), 0 2px 4px rgba(0,0,0,0.9);
  letter-spacing: 3px;
  margin: 6px 0;
}

.draw-result {
  text-align: center;
  min-height: 24px;
  padding: 4px 12px;
  margin: 4px 0 14px;
  font-size: 14px;
  font-weight: bold;
  letter-spacing: 2px;
  color: #fff;
}
.draw-result.timer { color: #ffcc55; text-shadow: 0 0 8px rgba(255, 180, 50, 0.5); }

/* ==================== 가위바위보 카운트다운 팝업 ==================== */
.rps-countdown {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0.5);
  font-family: 'Impact', 'Arial Black', sans-serif;
  font-size: 86px;
  font-weight: 900;
  color: #ffdd44;
  text-shadow:
    -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 3px 3px 0 #000,
    0 0 30px rgba(255, 220, 50, 1),
    0 0 60px rgba(255, 160, 30, 0.7);
  letter-spacing: 4px;
  white-space: nowrap;
  z-index: 600;
  pointer-events: none;
  opacity: 0;
}
.rps-countdown.show {
  animation: rpsCountdownPop 0.4s ease-out forwards;
}
@keyframes rpsCountdownPop {
  0%   { transform: translate(-50%, -50%) scale(0.4); opacity: 0; }
  30%  { transform: translate(-50%, -50%) scale(1.25); opacity: 1; }
  80%  { transform: translate(-50%, -50%) scale(1.05); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(1.15); opacity: 0; }
}

/* ==================== 결과 팝업 ==================== */
.rps-result-popup {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0.3);
  font-family: 'Impact', 'Arial Black', sans-serif;
  font-size: 42px;
  font-weight: 900;
  letter-spacing: 4px;
  padding: 14px 26px;
  background: rgba(10, 5, 20, 0.85);
  border: 3px solid;
  border-radius: 8px;
  z-index: 600;
  pointer-events: none;
  opacity: 0;
  white-space: nowrap;
}
.rps-result-popup.show {
  animation: rpsResultPop 1.5s ease-out forwards;
}
.rps-result-popup.player-first  { color: #888888; border-color: #555555; box-shadow: 0 0 30px rgba(100, 100, 100, 0.5); }
.rps-result-popup.player-second { color: #ffdd66; border-color: #ddaa22; box-shadow: 0 0 40px rgba(255, 200, 50, 0.8); }
.rps-result-popup.draw          { color: #aaaaaa; border-color: #666; box-shadow: 0 0 30px rgba(150, 150, 150, 0.5); }

@keyframes rpsResultPop {
  0%   { transform: translate(-50%, -50%) scale(0.3) rotate(-8deg); opacity: 0; }
  20%  { transform: translate(-50%, -50%) scale(1.15) rotate(3deg); opacity: 1; }
  40%  { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
  70%  { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(1.1) rotate(0deg); opacity: 0; }
}

.draw-start-btn {
  display: block;
  width: 70%;
  max-width: 200px;
  margin: 0 auto;
  padding: 12px 6px;
  background: linear-gradient(180deg, #55dd77 0%, #33bb55 50%, #22aa44 100%);
  color: #fff;
  border: 2px solid #77ee99;
  border-radius: 5px;
  font-size: 14px;
  font-weight: 900;
  letter-spacing: 2px;
  cursor: pointer;
  box-shadow: 0 4px 0 #115533, 0 0 18px rgba(50, 200, 100, 0.5);
  text-shadow: 0 2px 4px rgba(0,0,0,0.7);
  font-family: 'Impact', sans-serif;
}
.draw-start-btn:active { transform: translateY(3px); box-shadow: 0 1px 0 #115533, 0 0 18px rgba(50, 200, 100, 0.5); }
.draw-start-btn:disabled { background: #555; box-shadow: none; color: #999; cursor: not-allowed; border-color: #666; }

/* ==================== AUTO-PLAY INDICATOR ==================== */
.auto-timer-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 3px;
  background: linear-gradient(90deg, #ffcc33, #ff6633);
  box-shadow: 0 0 8px rgba(255, 150, 50, 0.8);
  width: 100%;
  transform-origin: right center;
  pointer-events: none;
  border-radius: 0 0 6px 6px;
}
.btn-spin, .btn-respin, .btn-confirm { position: relative; }

.auto-countdown {
  display: inline-block;
  margin-left: 6px;
  font-size: 12px;
  opacity: 0.85;
  font-family: monospace;
  font-weight: bold;
}

/* ==================== FIGHT! 배너 (전투 시작 연출) ==================== */
.fight-banner {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0.3);
  font-family: 'Impact', 'Arial Black', sans-serif;
  font-size: 94px;
  font-weight: 900;
  color: #ff3355;
  text-shadow:
    -4px -4px 0 #000, 4px -4px 0 #000, -4px 4px 0 #000, 4px 4px 0 #000,
    0 0 35px rgba(255, 60, 100, 0.95),
    0 0 70px rgba(255, 30, 80, 0.7);
  letter-spacing: 6px;
  z-index: 700;
  pointer-events: none;
  opacity: 0;
  white-space: nowrap;
}
.fight-banner.show {
  animation: fightBannerAnim 1.2s ease-out forwards;
}
@keyframes fightBannerAnim {
  0%   { transform: translate(-50%, -50%) scale(0.3) rotate(-15deg); opacity: 0; }
  25%  { transform: translate(-50%, -50%) scale(1.5) rotate(8deg); opacity: 1; }
  45%  { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
  75%  { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(1.35) rotate(0deg); opacity: 0; }
}

/* ==================== COMBAT FLASH ==================== */
.combat-flash {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(255,255,255,0.4);
  pointer-events: none;
  opacity: 0;
  z-index: 50;
}
.combat-flash.active { animation: combatFlash 0.25s; }
@keyframes combatFlash {
  0% { opacity: 0; }
  30% { opacity: 0.7; }
  100% { opacity: 0; }
}

/* ==================== COMBO READOUT ==================== */
.combo-readout {
  text-align: center;
  font-size: 11px;
  color: #ffaa44;
  margin-top: 4px;
  min-height: 14px;
  letter-spacing: 1px;
  font-weight: bold;
}
.combo-readout.hidden { visibility: hidden; }
`;
  document.head.appendChild(style);
}

// ── PVP 컨텍스트 ──────────────────────────────────────────────
let PVP_CTX = {};

// ── $ 헬퍼 ───────────────────────────────────────────────────
const $ = id => document.getElementById(id);

// ── 스탯 보간 ─────────────────────────────────────────────────
function _lerpStat(score, s1, v1, s2, v2) {
  const t = Math.max(0, Math.min(1, (score-s1)/(s2-s1)));
  return Math.round(v1 + (v2-v1)*t);
}
function _getStatByScore(score) {
  let atk, def, crit;
  if (score <= 950) {
    // 900~950: 공10→30, 방10→30, 크리3→5%
    atk  = _lerpStat(score, 900, 10,  950, 30);
    def  = _lerpStat(score, 900, 10,  950, 30);
    crit = _lerpStat(score, 900, 3,   950, 5);
  } else if (score <= 980) {
    // 950~980: 공30→50, 방30→50, 크리5→7%
    atk  = _lerpStat(score, 950, 30,  980, 50);
    def  = _lerpStat(score, 950, 30,  980, 50);
    crit = _lerpStat(score, 950, 5,   980, 7);
  } else if (score <= 1000) {
    // 980~1000: 공50→90, 방50→90, 크리7→10%
    atk  = _lerpStat(score, 980, 50,  1000, 90);
    def  = _lerpStat(score, 980, 50,  1000, 90);
    crit = _lerpStat(score, 980, 7,   1000, 10);
  } else if (score <= 1200) {
    // 1000~1200: 공90→1300, 방90→1000, 크리10→30%
    atk  = _lerpStat(score, 1000, 90,   1200, 1300);
    def  = _lerpStat(score, 1000, 90,   1200, 1000);
    crit = _lerpStat(score, 1000, 10,   1200, 30);
  } else {
    // 1200~1500: 공1300→2000, 방1000→2000, 크리30→40%
    atk  = _lerpStat(score, 1200, 1300, 1500, 2000);
    def  = _lerpStat(score, 1200, 1000, 1500, 2000);
    crit = _lerpStat(score, 1200, 30,   1500, 40);
  }
  const jitter = v => Math.max(1, Math.round(v*(0.9+Math.random()*0.2)));
  return { atk:jitter(atk), def:jitter(def), crit:jitter(crit) };
}

// ── 진입점 ────────────────────────────────────────────────────
window.startPvpMini = function() {
  injectPvpStyles();
  const prev = document.getElementById('pvp-overlay');
  if (prev) prev.remove();

  const myScore = (typeof G !== 'undefined' && G.pvpScore) ? G.pvpScore : 900;

  // ① 상대 매칭
  let enScore = myScore, enNick = '탐험가';
  if (typeof APP !== 'undefined' && APP.virtualPlayers && APP.virtualPlayers.length > 0) {
    // 20% 확률로 -30~+50점 범위, 80%는 ±10점 범위 매칭
    const useWideRange = Math.random() < 0.2;
    let candidates;
    if (useWideRange) {
      candidates = APP.virtualPlayers.filter(p => p.pvp >= myScore - 30 && p.pvp <= myScore + 50);
    } else {
      candidates = APP.virtualPlayers.filter(p => Math.abs(p.pvp - myScore) <= 10);
    }
    const pool = candidates.length > 0 ? candidates
      : APP.virtualPlayers.slice().sort((a,b)=>Math.abs(a.pvp-myScore)-Math.abs(b.pvp-myScore)).slice(0,5);
    const picked = pool[Math.floor(Math.random()*pool.length)];
    enScore = picked.pvp; enNick = picked.name;
  }

  // ② 상대 스탯
  const enStats = _getStatByScore(enScore);
  // 점수대별 최대체력
  let enMaxHp;
  if (enScore <= 950)       enMaxHp = Math.round(100 + _lerpStat(enScore, 900, 0, 950, 20)  + Math.random()*10);
  else if (enScore <= 980)  enMaxHp = Math.round(120 + _lerpStat(enScore, 950, 0, 980, 30)  + Math.random()*20);
  else if (enScore <= 1000) enMaxHp = Math.round(150 + _lerpStat(enScore, 980, 0, 1000, 20) + Math.random()*20);
  else if (enScore <= 1200) enMaxHp = Math.round(_lerpStat(enScore, 1000, 170, 1200, 700)   + Math.random()*50);
  else                      enMaxHp = Math.round(_lerpStat(enScore, 1200, 700, 1500, 1000)  + Math.random()*80);
  enMaxHp = Math.max(100, enMaxHp);

  // ③ 엘로 점수
  const diff = enScore - myScore;
  const absDiff = Math.abs(diff);
  const diffBonus = Math.floor(absDiff/50);
  let winGain, loseLoss;
  if (diff > 10)       { winGain=Math.min(25,10+diffBonus); loseLoss=Math.max(1,5-Math.floor(diffBonus/2)); }
  else if (diff < -10) { winGain=Math.max(3,10-diffBonus);  loseLoss=Math.min(15,5+Math.floor(diffBonus/2)); }
  else                 { winGain=10; loseLoss=5; }

  PVP_CTX = { enNick, enScore, enATK:enStats.atk, enDEF:enStats.def, enCRIT:enStats.crit, enMaxHp, winGain, loseLoss, died:false, _lastWon:false };

  // 오버레이 생성
  const overlay = document.createElement('div');
  overlay.id = 'pvp-overlay';
  overlay.innerHTML = PVP_HTML_TEMPLATE(myScore, enNick, enScore);
  document.body.appendChild(overlay);

  // 매칭 연출 (1.5초 후 상대 발견 → 0.8초 후 배틀 시작)
  setTimeout(() => {
    const foundEl = document.getElementById('pvpMatchFound');
    if (foundEl) foundEl.innerHTML = `🎯 상대 발견!<br><span style="color:#ff7788;font-weight:900;">${enNick}</span> (${enScore}점)`;
    setTimeout(() => {
      const ms = document.getElementById('pvpMatchScreen');
      if (ms) ms.classList.remove('active');
      _bindPvpEvents();
      startBattle();
    }, 800);
  }, 1500);
};

// ── HTML 템플릿 ───────────────────────────────────────────────
function PVP_HTML_TEMPLATE(myScore, enNick, enScore) {
  return `<div id="pvp-app">
    <div id="pvpMatchScreen" class="active">
      <div class="pvp-match-title">⚔️ 상대 탐색 중...</div>
      <div class="pvp-match-spinner">🔍</div>
      <div class="pvp-match-info">상대를 찾고 있습니다...</div>
      <div class="pvp-match-found" id="pvpMatchFound"></div>
    </div>
<div id="battleScreen">

    <div class="damage-layer" id="damageLayer"></div>
    <div class="combat-flash" id="combatFlash"></div>
    <div id="fightBanner" class="fight-banner"></div>

    <!-- ENEMY FIGHTER -->
    <div class="fighter enemy">
      <div class="fighter-top">
        <div class="fighter-name" id="pvpEnName">적 전사</div>
        <div class="stats-badge">
          <span class="stat-chip atk" id="enAtkDisp">⚔80</span>
          <span class="stat-chip def" id="enDefDisp">🛡40</span>
          <span class="stat-chip crit" id="enCritDisp">💥30</span>
        </div>
      </div>
      <div class="hp-container" id="enHpContainer">
        <div class="hp-bar" id="enHpBar" style="width: 100%;"></div>
        <div class="hp-text" id="enHpText">100 / 100</div>
      </div>
    </div>

    <!-- ENEMY SLOT -->
    <div class="slot-section enemy-slot">
      <div class="slot-label">◆ 적 슬롯 ◆</div>
      <div class="reels" id="enemyReels">
        <div class="reel enemy-reel" data-reel="0"><div class="reel-inner"><div class="reel-symbol">❓</div></div></div>
        <div class="reel enemy-reel" data-reel="1"><div class="reel-inner"><div class="reel-symbol">❓</div></div></div>
        <div class="reel enemy-reel" data-reel="2"><div class="reel-inner"><div class="reel-symbol">❓</div></div></div>
      </div>
      <div class="combo-readout hidden" id="enemyCombo"></div>
    </div>

    <!-- VS BAR -->
    <div class="vs-bar">
      <div class="turn-indicator" id="turnIndicator">배틀 준비 중</div>
      <div class="turn-number" id="turnNumber">TURN 1</div>
    </div>

    <!-- MY SLOT -->
    <div class="slot-section me-slot">
      <div class="slot-label">◆ 내 슬롯 ◆</div>
      <div class="reels" id="myReels">
        <div class="reel me-reel" data-reel="0"><div class="reel-inner"><div class="reel-symbol">❓</div></div></div>
        <div class="reel me-reel" data-reel="1"><div class="reel-inner"><div class="reel-symbol">❓</div></div></div>
        <div class="reel me-reel" data-reel="2"><div class="reel-inner"><div class="reel-symbol">❓</div></div></div>
      </div>
      <div class="combo-readout hidden" id="myCombo"></div>
    </div>

    <!-- MY FIGHTER -->
    <div class="fighter me">
      <div class="fighter-top">
        <div class="fighter-name" id="pvpMyName">나</div>
        <div class="stats-badge">
          <span class="stat-chip atk" id="myAtkDisp">⚔80</span>
          <span class="stat-chip def" id="myDefDisp">🛡40</span>
          <span class="stat-chip crit" id="myCritDisp">💥30</span>
        </div>
      </div>
      <div class="hp-container" id="myHpContainer">
        <div class="hp-bar" id="myHpBar" style="width: 100%;"></div>
        <div class="hp-text" id="myHpText">100 / 100</div>
      </div>
    </div>

    <!-- ACTION PANEL -->
    <div class="action-panel">
      <div class="hint-text" id="hintText">스핀 버튼을 눌러 시작하세요</div>
      <div class="action-buttons">
        <button class="btn-spin" id="btnSpin">스핀</button>
        <button class="btn-respin" id="btnRespin" disabled>다시돌리기 (1)</button>
        <button class="btn-confirm" id="btnConfirm" disabled>확정</button>
      </div>
    </div>

  </div>
<!-- INTRO SCREEN (battleScreen 밖으로 빼서 display 상태와 독립) -->
  <div id="introScreen">
    <div class="intro-title">PVP</div>
    <div class="intro-subtitle">PLAYER VS PLAYER</div>

    <div class="intro-story">
      <p class="story-line">다른 생존자가 내 앞에 나타났다...</p>
      <p class="story-line">내 코코넛을 노린다...</p>
      <p class="story-final">싸워서 이겨야 한다!</p>
    </div>

    <div class="intro-rules">
      <div class="intro-rules-title">전투 규칙</div>
      <div class="symbol-row atk">
        <span class="sym">⚔️</span>
        <span class="name">공격</span>
        <span class="desc">적에게 피해를 입힙니다</span>
      </div>
      <div class="symbol-row def">
        <span class="sym">🛡️</span>
        <span class="name">방어</span>
        <span class="desc">들어오는 피해를 막습니다</span>
      </div>
      <div class="symbol-row crit">
        <span class="sym">💥</span>
        <span class="name">크리</span>
        <span class="desc">타 효과 증폭, 3개시 필살기 발동</span>
      </div>
      <div class="symbol-row heal">
        <span class="sym">💚</span>
        <span class="name">회복</span>
        <span class="desc">내 체력을 회복합니다</span>
      </div>
      <div class="symbol-row skull">
        <span class="sym">💀</span>
        <span class="name">저주</span>
        <span class="desc">내가 피해를 입습니다</span>
      </div>
    </div>

    <button class="intro-start-btn" id="introStartBtn">
      전투 시작<span class="countdown" id="introCountdown">(20)</span>
    </button>
    <div class="auto-hint">20초 후 자동으로 시작됩니다</div>
  </div>
<!-- DRAW SCREEN (선공 결정: 가위바위보) -->
  <div id="drawScreen">
    <div class="draw-title">선후공 결정</div>
    <div class="draw-subtitle">이기는 쪽이 후공!</div>

    <div class="rps-board">
      <div class="rps-label-top">상대</div>
      <div class="rps-cards" id="enRpsCards">
        <div class="rps-card back" data-rps="rock"></div>
        <div class="rps-card back" data-rps="paper"></div>
        <div class="rps-card back" data-rps="scissors"></div>
      </div>

      <div class="rps-vs">VS</div>

      <div class="rps-cards" id="myRpsCards">
        <div class="rps-card rps-choice" data-rps="rock">✊</div>
        <div class="rps-card rps-choice" data-rps="paper">✋</div>
        <div class="rps-card rps-choice" data-rps="scissors">✌</div>
      </div>
      <div class="rps-label-bottom">나</div>
    </div>

    <div class="draw-result" id="drawResult"></div>

    <button class="draw-start-btn" id="drawStartBtn" disabled>전투 시작</button>

    <!-- 가위바위보 카운트다운 팝업 -->
    <div id="rpsCountdown" class="rps-countdown"></div>

    <!-- 결과 팝업 (1.5초 페이드) -->
    <div id="rpsResultPopup" class="rps-result-popup"></div>
  </div>
<!-- GAME OVER OVERLAY -->
  <div class="gameover-overlay" id="gameoverOverlay">
    <div class="gameover-panel" id="gameoverPanel">
      <div class="gameover-title" id="gameoverTitle">VICTORY</div>
      <div class="gameover-sub" id="gameoverSub">적을 쓰러뜨렸습니다!</div>
      <div class="reward-box" id="rewardBox"></div>
      <button class="gameover-btn exit" id="btnExit">🏝️ 생존 계속하기</button>
    </div>
  </div>
  </div>`;
}

// ── 이벤트 바인딩 ─────────────────────────────────────────────
function _bindPvpEvents() {
  $('introStartBtn').addEventListener('click', () => { sfxClick(); closeIntroAndStart(); });
  document.querySelectorAll('#myRpsCards .rps-card').forEach(card => {
    card.addEventListener('click', () => { selectRps(card.dataset.rps, card); });
  });
  $('drawStartBtn').addEventListener('click',  () => { sfxClick(); closeDrawAndStartBattle(); });
  $('btnSpin').addEventListener('click',    () => { if(G_STATE.phase!=='playerSpin') return; sfxClick(); doPlayerSpin(false); });
  $('btnRespin').addEventListener('click',  () => { if(G_STATE.phase!=='playerChoose') return; sfxClick(); doRespin(); });
  $('btnConfirm').addEventListener('click', () => { if(G_STATE.phase!=='playerChoose') return; sfxClick(); doConfirm(); });
  const myReelEls = [...document.querySelectorAll('#myReels .reel')];
  myReelEls.forEach((el,i) => { el.addEventListener('click', ()=>toggleHold(i)); });
  // 광고 2배 코코넛 버튼
  const pvpAdBtn = document.createElement('button');
  pvpAdBtn.id = 'pvpAdBtn';
  pvpAdBtn.style.cssText = `width:100%;padding:11px;border-radius:10px;font-size:13px;font-weight:700;
    background:linear-gradient(135deg,#16a34a,#15803d);border:none;color:white;cursor:pointer;
    box-shadow:0 4px 15px rgba(255,100,0,.4);margin-top:6px;display:none;`;
  pvpAdBtn.innerHTML = '📺 광고 시청 - 코코넛 보상 2배';
  pvpAdBtn.onclick = () => {
    pvpAdBtn.disabled = true;
    pvpAdBtn.style.opacity = '0.5';
    pvpAdBtn.textContent = '✅ 2배 보상 적용됨';
    // 승리 코코넛 추가 지급
    if (PVP_CTX._lastWon && typeof G !== 'undefined') {
      const extra = parseFloat(Math.max(10, (G.cocoGold||0) * 0.1).toFixed(2));
      G.cocoGold = parseFloat(((G.cocoGold||0) + extra).toFixed(2));
      if(typeof saveState==='function') saveState();
      if(typeof showAdRewardPopup==='function') showAdRewardPopup(`🥥 +${extra.toFixed(2)}개 추가!`, '광고 시청으로 코코넛 보상 2배');
    }
  };
  const gameoverPanel = $('gameoverPanel');
  if (gameoverPanel) gameoverPanel.appendChild(pvpAdBtn);

  $('btnExit').addEventListener('click',  () => { sfxClick(); _pvpDone(PVP_CTX._lastWon||false); });
}

// ── 종료 ─────────────────────────────────────────────────────
function _pvpDone(won) {
  const overlay = document.getElementById('pvp-overlay');
  if (overlay) overlay.remove();
  const styleEl = document.getElementById('pvp-mini-style');
  if (styleEl) styleEl.remove();
  if (typeof G === 'undefined') return;

  const finalScore = G.pvpScore || 1000;
  if (typeof calcPvpRank === 'function' && typeof APP !== 'undefined') {
    const r = calcPvpRank(finalScore);
    if (r !== null && (!APP.bestPvpRank || r < APP.bestPvpRank)) APP.bestPvpRank = r;
  }

  G.popup=null; G.isAuto=false; G.isSpinning=false; G.fgPending=false; G.tension=false;

  if (PVP_CTX.died) {
    G.hp=0; G.over=true; G.deathReason='pvp';
    if (G.tutorialDone && typeof getDeathTimerPenalty==='function') {
      const z=(typeof APP!=='undefined'&&APP.unlockedZone)||1;
      G.zoneHours=(G.zoneHours||0)+getDeathTimerPenalty(z);
    }
    G.msg=`⚔️ PVP 패배... 사망!`; G.msgType='danger'; G.animMsg='쓰라린 패배...';
    if(typeof saveState==='function') saveState();
    if(typeof render==='function') render();
    clearTimeout(G._gameoverTimer);
    G._gameoverTimer=setTimeout(()=>{G.popup={type:'gameover'};if(typeof renderPopup==='function')renderPopup();},600);
    return;
  }

  G.msg = won
    ? `⚔️ PVP 승리! HP +20 · 🥥 +10% · PVP +${PVP_CTX.winGain}점`
    : `⚔️ PVP 패배... HP -20 · 🥥 -10% · PVP -${PVP_CTX.loseLoss}점`;
  G.msgType = won ? 'success' : 'danger';
  G.animMsg = won ? '승리의 기쁨이 넘친다!' : '간신히 살아남았다...';
  if(typeof saveState==='function') saveState();
  if(typeof render==='function') render();
  if(typeof renderMsg==='function') renderMsg();
  if(typeof renderAnimMsg==='function') renderAnimMsg();
  if(typeof renderCtrl==='function') renderCtrl();
}

// ── 게임 로직 ─────────────────────────────────────────────────

/* =================================================================
   COCONUT SURVIVAL - PVP SLOT BATTLE
   메인게임 연동 시 minigame-pvp.js로 이 스크립트를 옮기고,
   [TEST] 표시된 블록만 제거하면 됩니다.
   ================================================================= */

// ===================== 게임 상수 =====================
const MAX_TURNS = 10; // 이 턴 이내에 승부 안 나면 체력 비율로 판정

// ===================== 효과음 시스템 (Web Audio API, 파일 없음) =====================
// 나중에 실제 음원 파일로 교체 시 각 sfx* 함수 내부만 수정하면 됨
let _audioCtx = null;
function getAudioCtx() {
  if (!_audioCtx) {
    _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (_audioCtx.state === 'suspended') _audioCtx.resume();
  return _audioCtx;
}

function playTone(freq, duration, type = 'sine', volume = 0.2, freqEnd = null) {
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
}

function playNoise(duration, volume = 0.2, highpassHz = 0) {
  try {
    const ctx = getAudioCtx();
    const bufSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / bufSize * 4);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    if (highpassHz > 0) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = highpassHz;
      noise.connect(filter);
      filter.connect(gain);
    } else {
      noise.connect(gain);
    }
    gain.connect(ctx.destination);
    noise.start();
  } catch (e) {}
}

// 개별 효과음 — 나중에 교체할 때 이 함수들만 바꾸면 됨
function sfxClick()          { playTone(800, 0.08, 'square',  0.12); }
function sfxTapCard()        { playTone(600, 0.10, 'triangle', 0.18); }
function sfxCountdown()      { playTone(900, 0.12, 'square',  0.18); }
function sfxCountdownFinal() { playTone(1400, 0.20, 'square', 0.25); }
function sfxReelStop()       { playTone(400, 0.10, 'square',  0.15, 150); }
function sfxMatchPair()      {
  [700, 900].forEach((f, i) => setTimeout(() => playTone(f, 0.15, 'triangle', 0.18), i * 60));
}
function sfxMatchTriple()    {
  [700, 900, 1200, 1500].forEach((f, i) => setTimeout(() => playTone(f, 0.20, 'triangle', 0.22), i * 50));
}
function sfxHit() {
  playNoise(0.15, 0.18);
  playTone(120, 0.15, 'sawtooth', 0.28, 40);
}
function sfxCritical() {
  playNoise(0.20, 0.22, 2000);
  playTone(100, 0.15, 'sawtooth', 0.32, 30);
  setTimeout(() => playTone(600, 0.30, 'sawtooth', 0.20, 1400), 40);
}
function sfxBlock()          { playTone(250, 0.20, 'square',  0.22, 200); }
function sfxHeal() {
  [659, 880, 1100].forEach((f, i) => setTimeout(() => playTone(f, 0.30, 'sine', 0.15), i * 60));
}
function sfxSkull()          { playTone(250, 0.30, 'sawtooth', 0.20, 80); }
function sfxFight() {
  playNoise(0.40, 0.14, 3000);
  playTone(60,  0.40, 'sawtooth', 0.40, 35);
  setTimeout(() => playTone(100, 0.30, 'square', 0.28, 50), 50);
}
function sfxResultWin() {
  [523, 659, 784].forEach((f, i) => setTimeout(() => playTone(f, 0.25, 'triangle', 0.22), i * 70));
}
function sfxResultLose() {
  [400, 300, 220].forEach((f, i) => setTimeout(() => playTone(f, 0.25, 'sawtooth', 0.18), i * 90));
}
function sfxDraw()           { playTone(500, 0.30, 'sine', 0.18); }
function sfxVictory() {
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => playTone(f, 0.40, 'triangle', 0.25), i * 90));
}
function sfxDefeat() {
  [523, 440, 349, 262].forEach((f, i) => setTimeout(() => playTone(f, 0.50, 'sawtooth', 0.20), i * 130));
}
function sfxTurnChange()     { playTone(600, 0.15, 'sine', 0.14, 900); }
function sfxLock()           { playTone(1100, 0.06, 'square', 0.14); }

// ===================== 심볼 정의 =====================
const SYMBOLS = {
  ATK:  { emoji: '⚔️', key: 'ATK'  },
  DEF:  { emoji: '🛡️', key: 'DEF'  },
  CRIT: { emoji: '💥', key: 'CRIT' },
  HEAL: { emoji: '💚', key: 'HEAL' },
  SKULL:{ emoji: '💀', key: 'SKULL'}
};
const SYMBOL_LIST = [SYMBOLS.ATK, SYMBOLS.DEF, SYMBOLS.CRIT, SYMBOLS.HEAL, SYMBOLS.SKULL];

// ===================== 게임 상태 =====================
let G_STATE = {
  turn: 1,
  phase: 'idle', // idle | playerSpin | playerChoose | enemyTurn | resolving | done
  respinLeft: 1,
  my: {
    hp: 100, maxHp: 100,
    atk: 80, def: 40, crit: 30,
    reels: [null, null, null],
    holds: [false, false, false],
    spun: false
  },
  en: {
    hp: 100, maxHp: 100,
    atk: 80, def: 40, crit: 30,
    reels: [null, null, null],
    holds: [false, false, false],
    spun: false
  }
};

// ===================== DOM =====================
// $ - 전역정의
let myReelEls = [];
let enReelEls = [];

// ===================== 심볼 확률 계산 =====================
function buildWeightedPool(stats) {
  // 모든 심볼 균등 확률 20%씩 (스탯은 데미지/방어/크리율 수치에만 영향)
  // - 이중 스노볼링 방지 (심볼 확률까지 스탯 연동되면 밸런스 극단화)
  // - 저스펙도 운 좋은 릴로 반격 기회 확보
  const weights = {
    ATK:   20,
    DEF:   20,
    CRIT:  20,
    HEAL:  20,
    SKULL: 20
  };
  const pool = [];
  for (const key in weights) {
    const w = Math.round(weights[key]);
    for (let i = 0; i < w; i++) pool.push(SYMBOLS[key]);
  }
  return pool;
}

function pickRandomSymbol(pool) {
  return pool[Math.floor(Math.random() * pool.length)];
}

// ===================== 릴 스핀 애니메이션 =====================
function spinReels(side, targetSymbols, holds, onComplete) {
  const reels = side === 'me' ? myReelEls : enReelEls;
  const spinDurations = [800, 1100, 1400]; // 각 릴 정지 시간 차이

  // 실제로 스핀할 릴 개수
  const spinCount = holds.filter(h => !h).length;

  // 모든 릴이 홀드된 경우 바로 완료
  if (spinCount === 0) {
    setTimeout(() => onComplete && onComplete(), 100);
    return;
  }

  let completedCount = 0;

  reels.forEach((reel, idx) => {
    if (holds[idx]) return;

    reel.classList.add('spinning');
    const inner = reel.querySelector('.reel-inner');
    const duration = spinDurations[idx];

    // 빠르게 심볼 롤링 (시각 효과용)
    const rollInterval = setInterval(() => {
      // 가림막 상태면 ? 유지 (실제 심볼 노출 방지)
      if (reel.classList.contains('symbol-hidden')) {
        inner.innerHTML = `<div class="reel-symbol">?</div>`;
      } else {
        const rand = SYMBOL_LIST[Math.floor(Math.random() * 5)];
        inner.innerHTML = `<div class="reel-symbol">${rand.emoji}</div>`;
      }
    }, 60);

    setTimeout(() => {
      clearInterval(rollInterval);
      // 가림막 상태면 최종 심볼도 ?로 유지 (나중에 finalizeEnemyTurn에서 공개)
      if (reel.classList.contains('symbol-hidden')) {
        inner.innerHTML = `<div class="reel-symbol">?</div>`;
      } else {
        inner.innerHTML = `<div class="reel-symbol">${targetSymbols[idx].emoji}</div>`;
      }
      reel.classList.remove('spinning');
      reel.classList.add('pop');
      setTimeout(() => reel.classList.remove('pop'), 400);
      sfxReelStop(); // 릴 정지 효과음

      completedCount++;
      // 스핀한 모든 릴이 정지하면 콜백 호출 (마지막 릴 홀드 시에도 안전)
      if (completedCount === spinCount) {
        setTimeout(() => onComplete && onComplete(), 200);
      }
    }, duration);
  });
}

// ===================== 조합 분석 =====================
function analyzeSpin(reels) {
  const counts = { ATK: 0, DEF: 0, CRIT: 0, HEAL: 0, SKULL: 0 };
  reels.forEach(s => counts[s.key]++);
  return counts;
}

// ===================== 데미지 계산 =====================
// 심볼 카운트별 효과 룩업 (밸런스 튜닝용 - 여기 숫자만 바꾸면 끝)
const ATK_BASE_MULT    = [0,    0.35, 0.90, 1.65]; // ⚔️ 개수별 기본 공격 배수
const CRIT_AMPLIFY     = [1.0,  1.05, 1.10      ]; // 💥 0/1/2개 → 다른 심볼 효과 증폭률
const CRIT_TRIPLE_MULT = 2.0;                      // 💥×3 → 순수 단일 공격 (⚔️×3=1.65 대비 +21%)
const SHIELD_BLOCK     = [0,    0.22, 0.48, 0.75]; // 🛡️ 개수별 흡수율
const HEAL_PERCENT     = [0,    0.05, 0.10, 0.30]; // 💚 1개5% / 2개10% / 3개30%
const SKULL_AMOUNT     = [0,    6,    15,   28  ]; // 💀 개수별 자해 (고정값)

// 크리 스탯 기반 치명타 (매 공격마다 확률로 발동)
const CRIT_STAT_DIVISOR = 300; // 확률 = CRIT / (CRIT + 300). 작을수록 확률 ↑
const CRIT_STAT_MULT    = 1.5; // 발동 시 공격 데미지 배수

/**
 * 한 라운드 액션 계산
 * - 💥×3: 순수 최강 단일 공격 (다른 효과 없음)
 * - 💥×1,2: 다른 심볼 효과(공격/방어/회복/자해) 전부 +5% / +10% 증폭
 * - 💥×0: 증폭 없이 기본 수치
 * - 크리 스탯: 매 공격마다 확률 판정으로 치명타(×1.5) 추가 발동 (자해/회복 제외)
 *
 * 반환값:
 * - offense: 공격 데미지
 * - shield: 방어 흡수율 (0~1)
 * - healAmt: 자기 회복량
 * - selfDmg: 자기 피해량
 * - isCrit: 크리 연출(노란 큰 폰트) 여부 (💥×3 OR 크리 스탯 발동)
 * - isMegaCrit: CRITICAL! 배너 + 큰 스크린 셰이크 여부 (💥×3만)
 */
function calculateAction(actor, counts) {
  const atk   = counts.ATK;
  const crit  = counts.CRIT;
  const def   = counts.DEF;
  const heal  = counts.HEAL;
  const skull = counts.SKULL;

  // 크리 스탯 치명타 판정 (offense > 0 일 때만 최종 적용)
  const critChance = actor.crit / (actor.crit + CRIT_STAT_DIVISOR);
  const luckyCrit  = Math.random() < critChance;

  // ★ 💥×3: 다른 심볼 자리 없음 → 순수 단일 공격 (최강 피니셔)
  if (crit === 3) {
    let offense = Math.round(actor.atk * CRIT_TRIPLE_MULT);
    if (luckyCrit) offense = Math.round(offense * CRIT_STAT_MULT); // 더블 크리티컬
    return {
      offense,
      shield:     Math.min(0.9, actor.def / (actor.def + 120)), // 일반 케이스와 동일한 90% 상한
      healAmt:    0,
      selfDmg:    0,
      isCrit:     true,
      isMegaCrit: true
    };
  }

  // 💥×0, 1, 2: 일반 계산 - 기본 수치 산출 후 증폭 적용
  const amplify = CRIT_AMPLIFY[crit]; // 1.0, 1.05, 1.10

  // 공격 (기본 배수에 증폭 적용)
  let offense = Math.round(actor.atk * ATK_BASE_MULT[atk] * amplify);

  // 크리 스탯 치명타 적용 (공격이 있을 때만)
  const critFired = luckyCrit && offense > 0;
  if (critFired) offense = Math.round(offense * CRIT_STAT_MULT);

  // 회복 / 자해 (증폭 적용) — 치명타 영향 없음
  const healAmt = Math.round(actor.maxHp * HEAL_PERCENT[heal] * amplify);
  const selfDmg = Math.round(SKULL_AMOUNT[skull] * amplify);

  // 방어 흡수: 방패 카운트 흡수율 × 증폭 → 스탯 감쇠와 합성
  const shieldBlock = Math.min(0.9, SHIELD_BLOCK[def] * amplify);
  const statReduce  = actor.def / (actor.def + 120); // 분모 낮을수록 방어 스탯 효과 ↑
  const combined    = 1 - (1 - shieldBlock) * (1 - statReduce);
  const shield      = Math.min(0.9, Math.max(0, combined));

  return {
    offense, shield, healAmt, selfDmg,
    isCrit:     critFired, // 치명타 발동 시 노란색 큰 폰트
    isMegaCrit: false
  };
}

// ===================== 조합 읽기 (UI 표시) =====================
function readoutText(counts) {
  const TIER  = ['', '(소)', '(중)', '(대)'];
  const NAME  = { ATK: '공격', CRIT: '크리', DEF: '방어', HEAL: '회복', SKULL: '저주' };
  const EMOJI = { ATK: '⚔️',  CRIT: '💥',   DEF: '🛡️',  HEAL: '💚',   SKULL: '💀'   };
  const ORDER = ['ATK', 'CRIT', 'DEF', 'HEAL', 'SKULL'];

  const parts = [];
  for (const key of ORDER) {
    const n = counts[key];
    if (n >= 1 && n <= 3) {
      // CRIT 3개는 특수 연출: 필살기 시전
      if (key === 'CRIT' && n === 3) {
        parts.push(`💥 필살기 시전!`);
      } else {
        parts.push(`${EMOJI[key]}${TIER[n]}${NAME[key]}`);
      }
    }
  }
  return parts.join(' · ');
}

// ===================== 상대 AI =====================
/**
 * 상대의 홀드 전략 결정
 * - HP 상황, 현재 릴 결과를 분석
 * - 좋은 심볼은 홀드, 나쁜 심볼은 리스핀
 * - myReels이 제공되면 (상대가 후공일 때) 플레이어 패 보고 대응 조정
 */
function enemyDecideHolds(en, my, initialReels, myReels) {
  const hpRatio = en.hp / en.maxHp;
  const myHpRatio = my.hp / my.maxHp;
  const holds = [false, false, false];

  // 심볼별 가치 평가
  const valueMap = {
    ATK: 3,
    CRIT: 3,
    DEF: hpRatio < 0.4 ? 4 : 2,
    HEAL: hpRatio < 0.5 ? 4 : 1,
    SKULL: -2
  };

  // 내 HP가 적에 비해 낮으면 공격 가치 상승
  if (myHpRatio < 0.3) {
    valueMap.ATK = 5;
    valueMap.CRIT = 5;
  }

  // ★ 후공 AI: 플레이어 패 분석해서 대응
  if (myReels && myReels[0] && myReels[1] && myReels[2]) {
    const pc = analyzeSpin(myReels);
    const playerBigAtk = pc.ATK >= 2 || pc.CRIT === 3;         // 강한 공격 온다
    const playerBigDef = pc.DEF >= 2;                          // 방어 벽
    const playerBigHeal = pc.HEAL >= 2;                        // 회복
    const playerWeak = pc.ATK === 0 && pc.CRIT < 3 && pc.DEF === 0; // 공격/방어 모두 약함

    if (playerBigAtk) {
      // 플레이어가 강공격 → 방어/회복 최우선
      valueMap.DEF  = 6;
      valueMap.HEAL = 5;
      valueMap.ATK  = 2; // 공격 가치 낮춤
      valueMap.CRIT = 2;
    }
    if (playerBigDef) {
      // 플레이어가 방어 벽 → 공격 무용지물, 회복/자기관리
      valueMap.ATK  = 1;
      valueMap.CRIT = 1;
      valueMap.HEAL = 5;
    }
    if (playerBigHeal) {
      // 플레이어 회복 → 더 강한 공격으로 뚫어야 함
      valueMap.ATK  = 5;
      valueMap.CRIT = 5;
    }
    if (playerWeak) {
      // 플레이어 공격 약함 → 방어 필요 없음, 공격 집중
      valueMap.ATK  = 5;
      valueMap.CRIT = 5;
      valueMap.DEF  = 1;
    }
  }

  const counts = analyzeSpin(initialReels);

  // 트리플이면 전부 홀드 (단 SKULL 등 음수 가치는 제외)
  for (const key in counts) {
    if (counts[key] === 3 && valueMap[key] > 0) {
      return [true, true, true];
    }
  }

  // 페어면 해당 심볼 홀드
  for (const key in counts) {
    if (counts[key] === 2 && valueMap[key] >= 3) {
      initialReels.forEach((s, i) => {
        if (s.key === key) holds[i] = true;
      });
      return holds;
    }
  }

  // 전부 다르면 가치 높은 심볼만 홀드 (가치 3 이상)
  initialReels.forEach((s, i) => {
    if (valueMap[s.key] >= 3) holds[i] = true;
  });

  return holds;
}

// ===================== 턴 진행 =====================

function startBattle() {
  const stats   = (typeof calcTotalStats === 'function') ? calcTotalStats() : {atk:10, def:10, crit:0};
  const myMaxHp = (typeof G !== 'undefined' && G.maxHp) ? G.maxHp : 100;
  const myHp    = myMaxHp; // 최대체력에서 시작
  myReelEls = [...document.querySelectorAll('#myReels .reel')];
  enReelEls = [...document.querySelectorAll('#enemyReels .reel')];
  G_STATE = {
    turn:1, phase:'idle', isPlayerFirst:true, respinLeft:1,
    my: {
      hp:myHp, maxHp:myMaxHp,
      atk: Math.max(10, Math.round(stats.atk||10)),
      def: Math.max(10, Math.round(stats.def||10)),
      crit: Math.max(0, Math.round(stats.crit||0)),
      reels:[null,null,null], holds:[false,false,false], spun:false
    },
    en: {
      hp:PVP_CTX.enMaxHp, maxHp:PVP_CTX.enMaxHp,
      atk:PVP_CTX.enATK, def:PVP_CTX.enDEF, crit:PVP_CTX.enCRIT,
      reels:[null,null,null], holds:[false,false,false], spun:false
    }
  };
  $('gameoverOverlay').classList.remove('active');
  $('drawScreen').classList.remove('active');
  $('introScreen').classList.add('active');
  $('battleScreen').classList.add('active');
  updateStatsDisplay();
  updateHPBars(true);
  resetReelsVisual();
  showIntroScreen();
}

// ===================== 인트로 화면 =====================
let introTimer = null;
let introCountdownLeft = 0;
const INTRO_SECONDS = 20;

function showIntroScreen() {
  $('introScreen').classList.add('active');
  introCountdownLeft = INTRO_SECONDS;
  $('introCountdown').textContent = `(${introCountdownLeft})`;

  clearInterval(introTimer);
  introTimer = setInterval(() => {
    introCountdownLeft--;
    $('introCountdown').textContent = `(${introCountdownLeft})`;
    if (introCountdownLeft <= 0) {
      clearInterval(introTimer);
      introTimer = null;
      closeIntroAndStart();
    }
  }, 1000);
}

function closeIntroAndStart() {
  clearInterval(introTimer);
  introTimer = null;
  $('introScreen').classList.remove('active');
  showDrawScreen(); // 인트로 → 선공 결정 화면
}

// ===================== 선후공 결정 가위바위보 =====================
let rpsLocked = false;                 // 중복 탭 방지
let rpsAiChoice = null;                // AI가 미리 고른 값 (은밀히 저장)
let rpsSelectionTimer = null;          // 3초 선택 카운트다운 timer
let rpsSelectionLeft = 0;
let rpsDrawCount = 0;                  // 연속 무승부 횟수 - 2번 연속이면 다음엔 강제 승부

const RPS_EMOJI = { rock: '✊', paper: '✋', scissors: '✌' };
const RPS_WINS  = { rock: 'scissors', paper: 'rock', scissors: 'paper' }; // key가 value를 이김

function showDrawScreen() {
  $('drawScreen').classList.add('active');
  rpsDrawCount = 0; // 새 배틀 진입 - 무승부 카운트 초기화
  resetRpsBoard();
}

function resetRpsBoard() {
  rpsLocked = false;
  cancelSelectionTimer();

  // AI 선택을 미리 결정해놓음 (공개는 나중에)
  // 공개 위치는 data-rps에 고정돼 있으므로 별도 계산 불필요 (바위-보-가위 순)
  const options = ['rock', 'paper', 'scissors'];
  rpsAiChoice = options[Math.floor(Math.random() * 3)];

  // UI 초기화
  $('drawResult').textContent = '';
  $('drawResult').className = 'draw-result';
  $('drawStartBtn').disabled = true;

  $('rpsCountdown').className = 'rps-countdown';
  $('rpsCountdown').textContent = '';
  $('rpsResultPopup').className = 'rps-result-popup';
  $('rpsResultPopup').textContent = '';

  document.querySelectorAll('#myRpsCards .rps-card').forEach(c => {
    c.classList.remove('selected', 'faded', 'winner', 'back');
    c.textContent = RPS_EMOJI[c.dataset.rps]; // 이모지 복구
  });
  document.querySelectorAll('#enRpsCards .rps-card').forEach(c => {
    c.classList.remove('selected', 'faded', 'winner');
    c.classList.add('back');
    c.textContent = '';
  });

  // 3초 선택 타이머 시작
  startSelectionTimer();
}

function startSelectionTimer() {
  rpsSelectionLeft = 3;
  $('drawResult').textContent = `카드 선택 (${rpsSelectionLeft})`;
  $('drawResult').className = 'draw-result timer';

  rpsSelectionTimer = setInterval(() => {
    rpsSelectionLeft--;
    if (rpsSelectionLeft > 0) {
      $('drawResult').textContent = `카드 선택 (${rpsSelectionLeft})`;
    } else {
      cancelSelectionTimer();
      if (!rpsLocked) autoSelectRps(); // 0초 도달 - 랜덤 자동 선택
    }
  }, 1000);
}

function cancelSelectionTimer() {
  if (rpsSelectionTimer) {
    clearInterval(rpsSelectionTimer);
    rpsSelectionTimer = null;
  }
}

function autoSelectRps() {
  const cards = document.querySelectorAll('#myRpsCards .rps-card');
  const idx = Math.floor(Math.random() * 3);
  const card = cards[idx];
  selectRps(card.dataset.rps, card);
}

function selectRps(myChoice, clickedCard) {
  if (rpsLocked) return;
  rpsLocked = true;
  cancelSelectionTimer();
  sfxTapCard();

  // ★ 2번 연속 무승부 후 3번째 라운드 → AI가 내 선택과 다른 것을 고르도록 강제 (조작)
  //   무한 무승부 루프 방지. 내가 고른 카드는 알 수 없는 상태로 이미 결정돼 있지만
  //   이 시점에 덮어써서 반드시 승부가 나게 만듦
  if (rpsDrawCount >= 2) {
    const others = ['rock', 'paper', 'scissors'].filter(o => o !== myChoice);
    rpsAiChoice = others[Math.floor(Math.random() * others.length)];
  }

  // 내 카드 3장 모두 뒷면으로 전환 - 선택 정보 숨김
  document.querySelectorAll('#myRpsCards .rps-card').forEach(c => {
    c.textContent = '';
    c.classList.add('back');
  });

  // 선택 완료 → 타이머 텍스트 제거
  $('drawResult').textContent = '';
  $('drawResult').className = 'draw-result';

  // "가위 → 바위 → 보" 카운트다운 팝업 시작 (양쪽 6장 모두 뒷면 상태)
  runRpsCountdown(() => {
    // "보!" + 0.3초 긴장감 후 양쪽 동시 공개
    setTimeout(() => revealBothCards(myChoice, clickedCard), 300);
  });
}

function runRpsCountdown(onComplete) {
  const words = ['가위!', '바위!', '보!'];
  let idx = 0;

  const showWord = () => {
    if (idx >= words.length) { onComplete(); return; }
    const el = $('rpsCountdown');
    // 클래스 리셋하여 애니메이션 재시작 가능하게
    el.classList.remove('show');
    el.textContent = words[idx];
    void el.offsetWidth; // reflow (애니메이션 재실행 강제)
    el.classList.add('show');
    // 효과음: "보!"만 강한 비프, 나머지는 짧은 비프
    if (idx === 2) sfxCountdownFinal();
    else           sfxCountdown();
    idx++;
    setTimeout(showWord, 400); // 각 단어 0.4초
  };
  showWord();
}

function revealBothCards(myChoice, myChoiceCard) {
  // 내 카드: 선택한 것만 앞면 복구 + 강조, 나머지 2장은 뒷면 유지 + 페이드
  document.querySelectorAll('#myRpsCards .rps-card').forEach(c => {
    if (c === myChoiceCard) {
      c.classList.remove('back');
      c.textContent = RPS_EMOJI[c.dataset.rps]; // 원래 이모지 복구
      c.classList.add('selected');
    } else {
      c.classList.add('faded'); // .back은 유지 (뒷면 그대로)
    }
  });

  // 상대 카드: data-rps 속성으로 AI 선택 카드 탐색 (위치 고정 - 바위/보/가위 순)
  document.querySelectorAll('#enRpsCards .rps-card').forEach(c => {
    if (c.dataset.rps === rpsAiChoice) {
      c.classList.remove('back');
      c.classList.add('selected');
      c.textContent = RPS_EMOJI[rpsAiChoice];
    } else {
      c.classList.add('faded');
    }
  });

  // 카드 공개 애니메이션 후 판정
  setTimeout(() => judgeAndShowResult(myChoice, rpsAiChoice), 500);
}

function judgeAndShowResult(myChoice, aiChoice) {
  const popup = $('rpsResultPopup');
  let result;
  if (myChoice === aiChoice) result = 'draw';
  else                       result = (RPS_WINS[myChoice] === aiChoice ? 'win' : 'lose');

  // 팝업 재생을 위해 클래스 리셋 + reflow
  popup.className = 'rps-result-popup';
  void popup.offsetWidth;

  if (result === 'draw') {
    rpsDrawCount++; // 연속 무승부 카운트 증가
    popup.textContent = '무승부';
    popup.classList.add('show', 'draw');
    sfxDraw();
    // 팝업 사라진 후 보드 리셋
    setTimeout(() => resetRpsBoard(), 1600);
  } else if (result === 'win') {
    rpsDrawCount = 0; // 승부 났으니 초기화
    G_STATE.isPlayerFirst = false; // 이긴 쪽 = 후공
    popup.textContent = '내가 후공!';
    popup.classList.add('show', 'player-second');
    document.querySelector('#myRpsCards .selected').classList.add('winner');
    sfxResultWin();
    // 팝업 중간(1.2초)에 전투시작 버튼 활성화 (페이드아웃 시점에 깔끔히 노출)
    setTimeout(() => { $('drawStartBtn').disabled = false; }, 1200);
  } else {
    rpsDrawCount = 0; // 승부 났으니 초기화
    G_STATE.isPlayerFirst = true;  // 진 쪽 = 선공
    popup.textContent = '내가 선공';
    popup.classList.add('show', 'player-first');
    document.querySelector('#enRpsCards .selected').classList.add('winner');
    sfxResultLose();
    setTimeout(() => { $('drawStartBtn').disabled = false; }, 1200);
  }
}

function closeDrawAndStartBattle() {
  $('drawScreen').classList.remove('active');
  // FIGHT! 배너 연출 후 전투 시작
  showFightBanner(() => {
    if (G_STATE.isPlayerFirst) {
      startPlayerTurn();
    } else {
      startEnemyTurn();
    }
  });
}

// FIGHT! 배너 표시 - 1.2초 후 완료 콜백 실행
function showFightBanner(onComplete) {
  const banner = $('fightBanner');
  banner.className = 'fight-banner';
  banner.textContent = 'FIGHT!';
  void banner.offsetWidth; // reflow 강제 (애니메이션 재실행 보장)
  banner.classList.add('show');
  sfxFight();
  setTimeout(() => {
    banner.className = 'fight-banner';
    banner.textContent = '';
    if (onComplete) onComplete();
  }, 1200);
}

// ===================== 전투 중 자동 플레이 타이머 (5초) =====================
let autoPlayTimer = null;
let autoPlayCountdown = null;
let autoPlayLeft = 0;
const AUTO_PLAY_SECONDS = 10;

function startAutoPlay(buttonId) {
  cancelAutoPlay();
  autoPlayLeft = AUTO_PLAY_SECONDS;

  const btn = $(buttonId);
  if (!btn) return;

  // 버튼에 카운트다운 표시 추가
  let cd = btn.querySelector('.auto-countdown');
  if (!cd) {
    cd = document.createElement('span');
    cd.className = 'auto-countdown';
    btn.appendChild(cd);
  }
  cd.textContent = `(${autoPlayLeft})`;

  // 버튼 하단에 프로그레스바
  let bar = btn.querySelector('.auto-timer-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'auto-timer-bar';
    btn.appendChild(bar);
  }
  bar.style.transition = 'none';
  bar.style.transform = 'scaleX(1)';
  requestAnimationFrame(() => {
    bar.style.transition = `transform ${AUTO_PLAY_SECONDS}s linear`;
    bar.style.transform = 'scaleX(0)';
  });

  autoPlayCountdown = setInterval(() => {
    autoPlayLeft--;
    if (cd) cd.textContent = `(${autoPlayLeft})`;
    if (autoPlayLeft <= 0) {
      clearInterval(autoPlayCountdown);
      autoPlayCountdown = null;
    }
  }, 1000);

  autoPlayTimer = setTimeout(() => {
    autoPlayTimer = null;
    const targetBtn = $(buttonId);
    if (targetBtn && !targetBtn.disabled) {
      cleanupAutoPlayUI();
      targetBtn.click();
    }
  }, AUTO_PLAY_SECONDS * 1000);
}

function cancelAutoPlay() {
  if (autoPlayTimer) { clearTimeout(autoPlayTimer); autoPlayTimer = null; }
  if (autoPlayCountdown) { clearInterval(autoPlayCountdown); autoPlayCountdown = null; }
  cleanupAutoPlayUI();
}

function cleanupAutoPlayUI() {
  document.querySelectorAll('.auto-countdown').forEach(el => el.remove());
  document.querySelectorAll('.auto-timer-bar').forEach(el => el.remove());
}

function startPlayerTurn() {
  G_STATE.phase = 'playerSpin';
  G_STATE.respinLeft = 1;
  G_STATE.my.holds = [false, false, false];
  G_STATE.my.spun = false;

  $('turnIndicator').textContent = '⚔ 당신의 차례 ⚔';
  $('turnIndicator').className = 'turn-indicator me-turn';
  $('turnNumber').textContent = `TURN ${G_STATE.turn} / ${MAX_TURNS}`;
  $('hintText').textContent = '스핀 버튼으로 슬롯을 돌리세요';
  $('hintText').classList.remove('flash-lock');
  sfxTurnChange();

  $('btnSpin').disabled = false;
  $('btnRespin').disabled = true;
  $('btnRespin').textContent = '다시돌리기 (1)';
  $('btnConfirm').disabled = true;

  $('myCombo').classList.add('hidden');

  if (G_STATE.isPlayerFirst) {
    // 내가 선공 = 새 라운드 시작 → 둘 다 초기화
    G_STATE.en.spun = false;
    $('enemyCombo').classList.add('hidden');
    resetReelsVisual();
    clearMatches('en');
    clearHoldVisuals();
  } else {
    // 내가 후공 = 상대(선공) 결과 유지, 내 쪽만 초기화
    resetReelsVisual(['me']);
    // 내 홀드만 초기화
    myReelEls.forEach(el => el.classList.remove('held'));
  }

  // 10초 자동 스핀 타이머
  startAutoPlay('btnSpin');
}

function doPlayerSpin(isRespin) {
  cancelAutoPlay(); // 기존 타이머 중단
  $('hintText').classList.remove('flash-lock');
  clearMatches('me'); // 이전 매칭 하이라이트 제거 (잠금된 릴도 일단 제거 - 결과 후 재계산)
  const pool = buildWeightedPool(G_STATE.my);
  const newReels = G_STATE.my.reels.map((old, i) => {
    if (isRespin && G_STATE.my.holds[i]) return old; // 잠금된 건 유지
    return pickRandomSymbol(pool);
  });

  $('btnSpin').disabled = true;
  $('btnRespin').disabled = true;
  $('btnConfirm').disabled = true;
  $('hintText').textContent = '슬롯 회전 중...';

  spinReels('me', newReels, isRespin ? G_STATE.my.holds : [false, false, false], () => {
    G_STATE.my.reels = newReels;
    G_STATE.my.spun = true;

    // 내 릴 매칭 하이라이트 (2개 이상 같으면 해당 릴만)
    highlightMatches('me', newReels);

    const counts = analyzeSpin(newReels);
    $('myCombo').textContent = readoutText(counts);
    $('myCombo').classList.remove('hidden');

    // ★ 다시돌리기 결과는 결과 잠깐 보여주고 자동 확정
    if (isRespin) {
      G_STATE.phase = 'playerChoose';
      $('btnSpin').disabled = true;
      $('btnRespin').disabled = true;
      $('btnConfirm').disabled = true;
      $('hintText').textContent = '자동 확정 중...';
      $('hintText').classList.remove('flash-lock');
      setTimeout(() => doConfirm(), 900); // 결과 인지 시간 0.9초 후 자동 확정
      return;
    }

    // 첫 스핀 결과 - 유저가 잠금/다시돌리기/확정 선택
    G_STATE.phase = 'playerChoose';
    $('btnSpin').disabled = true;
    $('btnConfirm').disabled = false;

    if (G_STATE.respinLeft > 0) {
      $('hintText').textContent = '잠금 칸 선택하세요 → 다시돌리기 또는 확정';
      $('hintText').classList.add('flash-lock');
      $('btnRespin').disabled = false;
    } else {
      $('hintText').textContent = '확정 버튼을 누르세요';
      $('hintText').classList.remove('flash-lock');
      $('btnRespin').disabled = true;
    }

    // 10초 후 자동 확정 (리스핀 자동으로 안 쓰고 그대로 확정)
    startAutoPlay('btnConfirm');
  });
}

function toggleHold(reelIdx) {
  if (G_STATE.phase !== 'playerChoose') return;
  if (!G_STATE.my.spun) return;
  if (G_STATE.respinLeft <= 0) return; // 다시돌리기 남은 게 없으면 잠금 의미 없음
  G_STATE.my.holds[reelIdx] = !G_STATE.my.holds[reelIdx];
  sfxLock();
  updateHoldVisuals();
  // 사용자 상호작용 = 자동 타이머 리셋 (확정 버튼 기준 재시작)
  startAutoPlay('btnConfirm');
}

function doRespin() {
  if (G_STATE.respinLeft <= 0) return;
  cancelAutoPlay();
  G_STATE.respinLeft--;
  $('btnRespin').textContent = `다시돌리기 (${G_STATE.respinLeft})`;
  doPlayerSpin(true);
}

function doConfirm() {
  cancelAutoPlay();
  G_STATE.my.spun = true;
  $('btnSpin').disabled = true;
  $('btnRespin').disabled = true;
  $('btnConfirm').disabled = true;
  $('hintText').classList.remove('flash-lock');

  clearHoldVisuals();

  if (G_STATE.isPlayerFirst) {
    // 내가 선공이었으니 이제 상대 턴
    G_STATE.phase = 'enemyTurn';
    $('hintText').textContent = '상대가 준비 중...';
    setTimeout(startEnemyTurn, 600);
  } else {
    // 내가 후공이었으니 바로 전투 해결
    G_STATE.phase = 'resolving';
    $('hintText').textContent = '전투 해결 중...';
    setTimeout(resolveCombat, 600);
  }
}

// ===================== 상대 턴 =====================
function startEnemyTurn() {
  $('turnIndicator').textContent = '☠ 상대 차례 ☠';
  $('turnIndicator').className = 'turn-indicator enemy-turn';
  clearMatches('en');
  sfxTurnChange();

  // 내가 후공 = 상대가 선공 → 새 라운드 시작 (둘 다 초기화)
  if (!G_STATE.isPlayerFirst) {
    G_STATE.my.spun = false;
    G_STATE.my.holds = [false, false, false];
    $('myCombo').classList.add('hidden');
    clearMatches('me');
    resetReelsVisual();
    clearHoldVisuals();
    $('turnNumber').textContent = `TURN ${G_STATE.turn} / ${MAX_TURNS}`;
  } else {
    // 내가 선공 끝내고 상대 후공 턴 → 상대 릴만 초기화
    resetReelsVisual(['en']);
    enReelEls.forEach(el => el.classList.remove('held'));
  }

  const pool = buildWeightedPool(G_STATE.en);
  const firstRoll = [pickRandomSymbol(pool), pickRandomSymbol(pool), pickRandomSymbol(pool)];

  $('hintText').textContent = '상대 스핀 중...';
  spinReels('en', firstRoll, [false, false, false], () => {
    G_STATE.en.reels = firstRoll;

    // AI 홀드 결정 (내가 선공이면 내 릴 정보도 전달하여 후공 AI가 대응)
    const myReelsInfo = G_STATE.isPlayerFirst ? G_STATE.my.reels : null;
    const holds = enemyDecideHolds(G_STATE.en, G_STATE.my, firstRoll, myReelsInfo);
    G_STATE.en.holds = holds;
    applyEnemyHoldVisuals();

    const shouldRespin = holds.some(h => !h) && holds.some(h => h) || holds.every(h => !h);

    if (shouldRespin) {
      setTimeout(() => {
        $('hintText').textContent = '상대 다시돌리기!';
        const newReels = firstRoll.map((old, i) => holds[i] ? old : pickRandomSymbol(pool));
        spinReels('en', newReels, holds, () => {
          G_STATE.en.reels = newReels;
          finalizeEnemyTurn();
        });
      }, 700);
    } else {
      finalizeEnemyTurn();
    }
  });
}

function applyEnemyHoldVisuals() {
  enReelEls.forEach((el, i) => {
    el.classList.toggle('held', G_STATE.en.holds[i]);
  });
}

function finalizeEnemyTurn() {
  const counts = analyzeSpin(G_STATE.en.reels);
  // 적 최종 릴 매칭 하이라이트
  highlightMatches('en', G_STATE.en.reels);
  $('enemyCombo').textContent = readoutText(counts);
  $('enemyCombo').classList.remove('hidden');
  G_STATE.en.spun = true;

  if (G_STATE.isPlayerFirst) {
    // 내가 선공이었고 상대 후공 끝 → 전투 해결
    setTimeout(resolveCombat, 900);
  } else {
    // 내가 후공 → 상대(선공) 결과 공개됨, 이제 내 턴 시작
    setTimeout(startPlayerTurn, 900);
  }
}

// ===================== 전투 해결 =====================
function resolveCombat() {
  G_STATE.phase = 'resolving';
  $('turnIndicator').textContent = '💥 격돌! 💥';
  $('turnIndicator').className = 'turn-indicator';
  $('hintText').textContent = '';

  // 콤배트 플래시
  $('combatFlash').classList.add('active');
  setTimeout(() => $('combatFlash').classList.remove('active'), 300);

  const myCounts = analyzeSpin(G_STATE.my.reels);
  const enCounts = analyzeSpin(G_STATE.en.reels);

  const myAction = calculateAction(G_STATE.my, myCounts);
  const enAction = calculateAction(G_STATE.en, enCounts);

  // 상대/내가 받는 공격 피해 (방어 흡수 후)
  const myDamageTaken = Math.max(0, Math.round(enAction.offense * (1 - myAction.shield)));
  const enDamageTaken = Math.max(0, Math.round(myAction.offense * (1 - enAction.shield)));

  // ========== 순 피해 계산 ==========
  // 순 피해 = 받는 공격 + 자해 − 회복
  // 양수면 최종 피해량, 음수면 최종 회복량
  const myNet = myDamageTaken + myAction.selfDmg - myAction.healAmt;
  const enNet = enDamageTaken + enAction.selfDmg - enAction.healAmt;

  const timeline = [];
  let t = 0;

  // 1. 내 공격 표시 (HP 아직 안 건드림, 시각 효과만)
  if (myAction.offense > 0) {
    timeline.push({ at: t, fn: () => {
      if (enAction.shield > 0.1 && myAction.offense * enAction.shield >= 3) {
        showDamageFloat('enemy', `(${Math.round(myAction.offense * enAction.shield)})`, 'block');
      }
      if (enDamageTaken > 0) {
        if (myAction.isMegaCrit) showCritBanner();
        showDamageFloat('enemy', `-${enDamageTaken}`, myAction.isCrit ? 'crit' : 'damage');
        flashHpBar('en');
      }
    }});
    t += 600;
  }

  // 2. 상대 공격 표시 (HP 아직 안 건드림, 시각 효과만)
  if (enAction.offense > 0) {
    timeline.push({ at: t, fn: () => {
      if (myAction.shield > 0.1 && enAction.offense * myAction.shield >= 3) {
        showDamageFloat('me', `(${Math.round(enAction.offense * myAction.shield)})`, 'block');
      }
      if (myDamageTaken > 0) {
        if (enAction.isMegaCrit) showCritBanner();
        showDamageFloat('me', `-${myDamageTaken}`, enAction.isCrit ? 'crit' : 'damage');
        flashHpBar('my');
      }
    }});
    t += 600;
  }

  // 3. 회복 / 자해 시각 효과 표시 (HP 아직 안 건드림)
  const hasHealSelf = myAction.healAmt > 0 || myAction.selfDmg > 0 ||
                      enAction.healAmt > 0 || enAction.selfDmg > 0;
  if (hasHealSelf) {
    timeline.push({ at: t, fn: () => {
      if (myAction.healAmt > 0) showDamageFloat('me', `+${myAction.healAmt}`, 'heal');
      if (myAction.selfDmg > 0) showDamageFloat('me', `-${myAction.selfDmg}`, 'self');
      if (enAction.healAmt > 0) showDamageFloat('enemy', `+${enAction.healAmt}`, 'heal');
      if (enAction.selfDmg > 0) showDamageFloat('enemy', `-${enAction.selfDmg}`, 'self');
    }});
    t += 500;
  }

  // 4. 최종 순 피해 한 번에 HP 반영 (여기서 체력바가 움직임)
  timeline.push({ at: t, fn: () => {
    applyNetChange('my', myNet, enAction.isMegaCrit);
    applyNetChange('en', enNet, myAction.isMegaCrit);
  }});
  t += 500;

  // 타임라인 실행
  timeline.forEach(e => setTimeout(e.fn, e.at));

  // 다음 턴 또는 종료
  setTimeout(() => {
    // 1. 한쪽이라도 HP 0 이하 → KO 종료
    if (G_STATE.my.hp <= 0 || G_STATE.en.hp <= 0) {
      endBattle('ko');
    }
    // 2. 10턴 완료 → 타임아웃 판정 (체력 비율 비교)
    else if (G_STATE.turn >= MAX_TURNS) {
      endBattle('timeout');
    }
    // 3. 다음 라운드 - 선공/후공에 따라 시작점 분기
    else {
      G_STATE.turn++;
      if (G_STATE.isPlayerFirst) {
        startPlayerTurn();
      } else {
        startEnemyTurn();
      }
    }
  }, t + 800);
}

// 순 피해/회복을 HP에 한 번에 적용 + 시각 효과
function applyNetChange(target, net, heavyCrit) {
  const side = target === 'my' ? G_STATE.my : G_STATE.en;

  if (net > 0) {
    // 순 피해
    side.hp = Math.max(0, side.hp - net);
    updateHPBars();
    // 큰 순 피해면 스크린 셰이크
    if (net >= 30 || heavyCrit) {
      $('battleScreen').classList.add('shake-heavy');
      setTimeout(() => $('battleScreen').classList.remove('shake-heavy'), 600);
    } else if (net >= 10) {
      $('battleScreen').classList.add('shake');
      setTimeout(() => $('battleScreen').classList.remove('shake'), 400);
    }
  } else if (net < 0) {
    // 순 회복 (공격/자해보다 회복이 더 많은 경우)
    side.hp = Math.min(side.maxHp, side.hp + (-net));
    updateHPBars();
  }
  // net === 0 이면 HP 변화 없음
}

// HP 바 플래시만 수행 (HP는 안 바꿈)
function flashHpBar(target) {
  const hpContainer = target === 'my' ? $('myHpContainer') : $('enHpContainer');
  hpContainer.classList.add('flash');
  setTimeout(() => hpContainer.classList.remove('flash'), 300);
}

// ===================== HP 및 시각효과 =====================
function applyDamage(target, amount, heavy) {
  const side = target === 'my' ? G_STATE.my : G_STATE.en;
  side.hp = Math.max(0, side.hp - amount);
  updateHPBars();

  const hpContainer = target === 'my' ? $('myHpContainer') : $('enHpContainer');
  hpContainer.classList.add('flash');
  setTimeout(() => hpContainer.classList.remove('flash'), 300);

  // 스크린 셰이크
  if (amount >= 30 || heavy) {
    $('battleScreen').classList.add('shake-heavy');
    setTimeout(() => $('battleScreen').classList.remove('shake-heavy'), 600);
  } else if (amount >= 10) {
    $('battleScreen').classList.add('shake');
    setTimeout(() => $('battleScreen').classList.remove('shake'), 400);
  }
}

function applyHeal(target, amount) {
  const side = target === 'my' ? G_STATE.my : G_STATE.en;
  side.hp = Math.min(side.maxHp, side.hp + amount);
  updateHPBars();
}

function updateHPBars(instant) {
  const myRatio = G_STATE.my.hp / G_STATE.my.maxHp;
  const enRatio = G_STATE.en.hp / G_STATE.en.maxHp;

  const myBar = $('myHpBar');
  const enBar = $('enHpBar');

  if (instant) {
    myBar.style.transition = 'none';
    enBar.style.transition = 'none';
    setTimeout(() => {
      myBar.style.transition = '';
      enBar.style.transition = '';
    }, 50);
  }

  myBar.style.width = (myRatio * 100) + '%';
  enBar.style.width = (enRatio * 100) + '%';

  // HP 색상 변경
  myBar.classList.remove('medium', 'low');
  enBar.classList.remove('medium', 'low');
  if (myRatio < 0.3) myBar.classList.add('low');
  else if (myRatio < 0.6) myBar.classList.add('medium');
  if (enRatio < 0.3) enBar.classList.add('low');
  else if (enRatio < 0.6) enBar.classList.add('medium');

  const myPct = G_STATE.my.maxHp > 0 ? Math.round(G_STATE.my.hp / G_STATE.my.maxHp * 100) : 0;
  const enPct = G_STATE.en.maxHp > 0 ? Math.round(G_STATE.en.hp / G_STATE.en.maxHp * 100) : 0;
  $('myHpText').textContent = `${parseFloat(G_STATE.my.hp.toFixed(2))} / ${G_STATE.my.maxHp} (${myPct}%)`;
  $('enHpText').textContent = `${parseFloat(G_STATE.en.hp.toFixed(2))} / ${G_STATE.en.maxHp} (${enPct}%)`;
}

function updateStatsDisplay() {
  $('myAtkDisp').textContent = `⚔${G_STATE.my.atk}`;
  $('myDefDisp').textContent = `🛡${G_STATE.my.def}`;
  $('myCritDisp').textContent = `💥${G_STATE.my.crit}`;
  $('enAtkDisp').textContent = `⚔${G_STATE.en.atk}`;
  $('enDefDisp').textContent = `🛡${G_STATE.en.def}`;
  $('enCritDisp').textContent = `💥${G_STATE.en.crit}`;
  if ($('pvpMyName') && typeof APP !== 'undefined') $('pvpMyName').textContent = APP.nickname||'나';
  if ($('pvpEnName')) $('pvpEnName').textContent = PVP_CTX.enNick||'상대';
}

function showDamageFloat(target, text, type) {
  const fighter = target === 'me' ? '.fighter.me' : '.fighter.enemy';
  const fighterEl = document.querySelector(fighter);
  const rect = fighterEl.getBoundingClientRect();
  const appRect = $('app').getBoundingClientRect();

  // 타입별 효과음
  if      (type === 'crit')   sfxCritical();
  else if (type === 'damage') sfxHit();
  else if (type === 'block')  sfxBlock();
  else if (type === 'heal')   sfxHeal();
  else if (type === 'self')   sfxSkull();

  // 타입별 수평 오프셋: 같은 시점에 겹쳐도 좌우로 분리되도록
  const OFFSET_X = {
    damage: 0,
    crit:   0,
    block: -80,
    heal:   70,
    self:  -70
  };
  const offsetX = OFFSET_X[type] || 0;

  // 동시에 여러 숫자가 뜰 때 미세한 지터로 완전 겹침 방지
  const jitterX = (Math.random() - 0.5) * 16;
  const jitterY = (Math.random() - 0.5) * 14;

  // 내 쪽은 HP 바 바로 위에 표시 (하단에 있어 겹침 방지)
  // 적은 fighter 박스 중앙에 표시
  let topY;
  if (target === 'me') {
    const hpEl = $('myHpContainer');
    const hpRect = hpEl.getBoundingClientRect();
    topY = hpRect.top - appRect.top - 14; // HP 바 위 14px
  } else {
    topY = rect.top - appRect.top + rect.height / 2;
  }

  const float = document.createElement('div');
  float.className = 'dmg-float ' + type;
  float.textContent = text;
  float.style.left = (rect.width / 2 + offsetX + jitterX) + 'px';
  float.style.top = (topY + jitterY) + 'px';

  $('damageLayer').appendChild(float);
  setTimeout(() => float.remove(), 1600);
}

function showCritBanner() {
  const banner = document.createElement('div');
  banner.className = 'crit-banner';
  banner.textContent = 'CRITICAL!';
  $('damageLayer').appendChild(banner);
  setTimeout(() => banner.remove(), 1400);
}

function updateHoldVisuals() {
  myReelEls.forEach((el, i) => {
    el.classList.toggle('held', G_STATE.my.holds[i]);
  });
}

function clearHoldVisuals() {
  myReelEls.forEach(el => el.classList.remove('held'));
  enReelEls.forEach(el => el.classList.remove('held'));
}

function resetReelsVisual(sides) {
  const list = sides || ['me', 'en'];
  if (list.includes('me')) {
    myReelEls.forEach(el => {
      el.querySelector('.reel-inner').innerHTML = `<div class="reel-symbol">❓</div>`;
      el.classList.remove('match-pair', 'match-triple', 'symbol-hidden');
    });
  }
  if (list.includes('en')) {
    enReelEls.forEach(el => {
      el.querySelector('.reel-inner').innerHTML = `<div class="reel-symbol">❓</div>`;
      el.classList.remove('match-pair', 'match-triple', 'symbol-hidden');
    });
  }
}

// 2개 이상 매칭되는 심볼이 있으면 해당 릴들만 배경 하이라이트
// - 2개 (페어): 주황
// - 3개 (트리플): 금색 + 펄스
function highlightMatches(side, reels) {
  const reelEls = side === 'me' ? myReelEls : enReelEls;

  // 심볼별 카운트
  const counts = {};
  reels.forEach(s => { counts[s.key] = (counts[s.key] || 0) + 1; });

  let bestMatch = 0; // 0: 없음, 2: 페어, 3: 트리플
  reels.forEach((symbol, i) => {
    const cnt = counts[symbol.key];
    reelEls[i].classList.remove('match-pair', 'match-triple');
    if (cnt === 3)      { reelEls[i].classList.add('match-triple'); bestMatch = Math.max(bestMatch, 3); }
    else if (cnt === 2) { reelEls[i].classList.add('match-pair');   bestMatch = Math.max(bestMatch, 2); }
  });

  // 매칭 효과음 (릴 정지 직후 재생됨)
  if (bestMatch === 3)      sfxMatchTriple();
  else if (bestMatch === 2) sfxMatchPair();
}

// 한쪽 사이드의 모든 매칭 하이라이트 제거
function clearMatches(side) {
  const reelEls = side === 'me' ? myReelEls : enReelEls;
  reelEls.forEach(el => el.classList.remove('match-pair', 'match-triple'));
}

// ===================== 배틀 종료 =====================
function endBattle(reason = 'ko') {
  G_STATE.phase = 'done';
  cancelAutoPlay();

  // 승패 판정
  // - ko: 한쪽 HP 0. 나 생존 & 적 0이면 승, 그 외(무승부 포함) 패
  // - timeout: 10턴 종료. 내 체력 비율이 적보다 높아야 승, 같거나 낮으면 패
  let won;
  const myPctVal = G_STATE.my.maxHp > 0 ? G_STATE.my.hp / G_STATE.my.maxHp : 0;
  const enPctVal = G_STATE.en.maxHp > 0 ? G_STATE.en.hp / G_STATE.en.maxHp : 0;
  const myPctDisp = Math.round(myPctVal * 100);
  const enPctDisp = Math.round(enPctVal * 100);

  if (reason === 'timeout') {
    won = myPctVal > enPctVal; // 동률은 패배
  } else {
    won = G_STATE.en.hp <= 0 && G_STATE.my.hp > 0;
  }

  const panel = $('gameoverPanel');
  const title = $('gameoverTitle');
  const sub = $('gameoverSub');
  const rewardBox = $('rewardBox');

  panel.classList.remove('win', 'lose');

  // 승패 별 + KO/타임아웃 별 메시지 분기
  let subMsg = '';
  if (won) {
    panel.classList.add('win');
    title.textContent = 'VICTORY';
    if (reason === 'timeout') {
      subMsg = `${MAX_TURNS}턴 종료 · 나 ${myPctDisp}% vs 적 ${enPctDisp}%`;
    } else {
      subMsg = '쓰러뜨림!';
    }
    sub.textContent = subMsg;
    // 승리 보상 적용
    if (typeof G !== 'undefined') {
      G.hp = Math.min(G.maxHp||100, (G.hp||0) + 20);
      const winCoco = parseFloat(Math.max(10, (G.cocoGold||0)*0.1).toFixed(2));
      G.cocoGold = parseFloat(((G.cocoGold||0) + winCoco).toFixed(2));
      G.pvpScore = (G.pvpScore||1000) + PVP_CTX.winGain;
      PVP_CTX._lastWon = true;
      if(typeof saveState==='function') saveState();
      setTimeout(()=>{const b=document.getElementById('pvpAdBtn');if(b)b.style.display='block';},900);
      rewardBox.innerHTML = `<strong>승리!</strong><br>· HP <span style="color:#44ff66">+20</span><br>· 코코넛 <span style="color:#ffcc33">+${parseFloat(winCoco).toFixed(2)}개</span><br>· PVP <span style="color:#ff99cc">+${PVP_CTX.winGain}점</span>`;
    }
  } else {
    panel.classList.add('lose');
    title.textContent = 'DEFEAT';
    if (reason === 'timeout') {
      if (myPctVal === enPctVal) {
        subMsg = `${MAX_TURNS}턴 종료 · 무승부 ${myPctDisp}%`;
      } else {
        subMsg = `${MAX_TURNS}턴 종료 · 나 ${myPctDisp}% vs 적 ${enPctDisp}%`;
      }
    } else {
      subMsg = '쓰러짐...';
    }
    sub.textContent = subMsg;
    // 패배 패널티 적용
    if (typeof G !== 'undefined') {
      const newHp = (G.hp||0) - 20;
      const penalty = parseFloat(Math.min(Math.max(50,(G.cocoGold||0)*0.1), G.cocoGold||0).toFixed(2));
      G.cocoGold = parseFloat(Math.max(0,(G.cocoGold||0)-penalty).toFixed(2));
      G.pvpScore = Math.max(0, (G.pvpScore||1000) - PVP_CTX.loseLoss);
      PVP_CTX._lastWon = false;
      if (newHp <= 0) { G.hp = 0; PVP_CTX.died = true; }
      else { G.hp = newHp; }
      if(typeof saveState==='function') saveState();
      rewardBox.innerHTML = `<strong>패배</strong><br>· HP <span style="color:#ff6666">-20</span><br>· 코코넛 <span style="color:#ff9966">-${parseFloat(penalty).toFixed(2)}개</span><br>· PVP <span style="color:#999">-${PVP_CTX.loseLoss}점</span>`;
    }
  }

  setTimeout(() => {
    $('gameoverOverlay').classList.add('active');
    if (won) sfxVictory();
    else     sfxDefeat();
  }, 800);
}

// ===================== 이벤트 바인딩 =====================




$('introStartBtn').addEventListener('click', () => {
  sfxClick();
  closeIntroAndStart();
});

document.querySelectorAll('#myRpsCards .rps-card').forEach(card => {
  card.addEventListener('click', () => {
    selectRps(card.dataset.rps, card);
  });
});

$('drawStartBtn').addEventListener('click', () => {
  sfxClick();
  closeDrawAndStartBattle();
});

$('btnSpin').addEventListener('click', () => {
  if (G_STATE.phase !== 'playerSpin') return;
  sfxClick();
  doPlayerSpin(false);
});

$('btnRespin').addEventListener('click', () => {
  if (G_STATE.phase !== 'playerChoose') return;
  sfxClick();
  doRespin();
});

$('btnConfirm').addEventListener('click', () => {
  if (G_STATE.phase !== 'playerChoose') return;
  sfxClick();
  doConfirm();
});

myReelEls.forEach((el, i) => {
  el.addEventListener('click', () => toggleHold(i));
});

// btnAgain - 연동버전으로 대체

// btnExit - 연동버전으로 대체


})(); // IIFE 종료