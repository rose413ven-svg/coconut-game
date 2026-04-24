/**
 * minigame-boss.js
 * 보스원숭이 전투 미니게임 - 단일 파일
 *
 * 흐름: startBossMini() → (코코넛 체크) → 인트로(테스트패널) → 카운트다운 → 게임 → 결과 → _bossDone()
 *
 * 본게임 연동:
 *  - APP.unlockedZone (읽기): 지역 기본값
 *  - G.hp / G.maxHp (읽기/쓰기): 전투 중 동기화, 패배 시 -20 패널티
 *  - G.cocoGold (쓰기): 시작 시 참가비 일괄 차감
 *  - calcTotalStats() (읽기): 기본 스탯
 *  - generateEquipment(maxGrade) + addToInventory(item): 보상
 *  - saveState(): 종료 전 호출
 */
(function () {
  'use strict';

  // ==========================================================================
  // 1. CSS 인젝션
  // ==========================================================================
  function injectStyles() {
    if (document.getElementById('boss-mini-style')) return;
    const style = document.createElement('style');
    style.id = 'boss-mini-style';
    style.textContent = `
      #boss-overlay {
        position: fixed; inset: 0; z-index: 9000;
        background:
          radial-gradient(ellipse at 20% 10%, rgba(40, 90, 55, 0.55), transparent 55%),
          radial-gradient(ellipse at 80% 85%, rgba(25, 60, 35, 0.5), transparent 60%),
          linear-gradient(180deg, #1a3d22 0%, #254a2a 40%, #13301a 75%, #0a1f10 100%);
        overflow: hidden; user-select: none; -webkit-user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: none;
        font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif;
        color: #fff;
        transition: background 0.6s ease;
      }
      #boss-overlay *, #boss-overlay *::before, #boss-overlay *::after { box-sizing: border-box; }

      #boss-overlay.phase-2 {
        background:
          radial-gradient(ellipse at 20% 10%, rgba(100, 90, 30, 0.55), transparent 55%),
          radial-gradient(ellipse at 80% 85%, rgba(60, 50, 20, 0.5), transparent 60%),
          linear-gradient(180deg, #2d3a18 0%, #4a4a1f 40%, #23260f 75%, #14170a 100%);
      }
      #boss-overlay.phase-3 {
        background:
          radial-gradient(ellipse at 20% 10%, rgba(140, 70, 30, 0.55), transparent 55%),
          radial-gradient(ellipse at 80% 85%, rgba(80, 30, 20, 0.55), transparent 60%),
          linear-gradient(180deg, #3d2a15 0%, #6a3820 40%, #2a1810 75%, #180808 100%);
      }
      #boss-overlay.phase-4 {
        background:
          radial-gradient(ellipse at 50% 20%, rgba(180, 40, 40, 0.5), transparent 55%),
          radial-gradient(ellipse at 80% 85%, rgba(120, 20, 20, 0.55), transparent 60%),
          linear-gradient(180deg, #4a1818 0%, #7a2020 40%, #2a0808 75%, #100303 100%);
      }

      .bg-screen { position: absolute; inset: 0; display: flex; flex-direction: column; }

      /* === 공용 버튼 === */
      .bg-btn {
        background: linear-gradient(180deg, #ff9f43, #ee5a24);
        color: #fff; border: none; padding: 14px 28px; border-radius: 14px;
        font-size: 18px; font-weight: 800; cursor: pointer; letter-spacing: 0.5px;
        box-shadow: 0 4px 0 #b33939, 0 6px 20px rgba(0,0,0,0.4);
        transition: transform 0.08s, box-shadow 0.08s;
      }
      .bg-btn:active { transform: translateY(2px); box-shadow: 0 2px 0 #b33939, 0 3px 10px rgba(0,0,0,0.4); }
      .bg-btn:disabled,
      .bg-btn.disabled {
        background: linear-gradient(180deg, #5a5a5a, #3a3a3a);
        color: #999; cursor: not-allowed;
        box-shadow: 0 4px 0 #222, 0 4px 10px rgba(0,0,0,0.3);
        transform: none;
      }
      .bg-btn:disabled:active,
      .bg-btn.disabled:active { transform: none; box-shadow: 0 4px 0 #222, 0 4px 10px rgba(0,0,0,0.3); }
      .bg-btn.secondary {
        background: linear-gradient(180deg, #576574, #2c3e50);
        box-shadow: 0 4px 0 #1e3040, 0 6px 20px rgba(0,0,0,0.4);
      }
      .bg-btn.secondary:active { box-shadow: 0 2px 0 #1e3040, 0 3px 10px rgba(0,0,0,0.4); }
      .bg-btn.small { padding: 10px 22px; font-size: 14px; }

      /* === 코코넛 없음 화면 === */
      .bg-nococo {
        align-items: center; justify-content: center;
        padding: 20px; text-align: center; gap: 22px;
      }
      .bg-nococo .icon { font-size: 90px; filter: drop-shadow(0 6px 10px rgba(0,0,0,0.6)); animation: bounceIn 0.5s; }
      .bg-nococo .title { font-size: 24px; font-weight: 900; color: #ff6b6b; }
      .bg-nococo .msg { font-size: 15px; line-height: 1.6; color: #ddd; max-width: 300px; }
      @keyframes bounceIn {
        0% { transform: scale(0); }
        60% { transform: scale(1.2); }
        100% { transform: scale(1); }
      }

      /* === 인트로 화면 === */
      .bg-intro {
        padding: 16px;
        gap: 11px;
        overflow-y: auto;
        justify-content: center;
      }
      .bg-intro > * { flex-shrink: 0; }

      .intro-title {
        font-size: 30px; font-weight: 900; text-align: center;
        color: #ff4757; letter-spacing: 1px;
        text-shadow:
          3px 3px 0 #8b0000,
          -2px -2px 0 rgba(255,200,150,0.4),
          0 0 24px rgba(255, 80, 80, 0.7),
          0 6px 14px rgba(0,0,0,0.6);
        animation: titlePulse 1.6s ease-in-out infinite;
        margin-top: 2px;
      }
      @keyframes titlePulse {
        0%, 100% { transform: scale(1); }
        50%      { transform: scale(1.05); }
      }
      .intro-sub {
        font-size: 14px; color: #ffe5b4;
        text-align: center; line-height: 1.55;
        word-break: keep-all;
        text-shadow: 0 1px 3px rgba(0,0,0,0.7);
        padding: 0 4px;
      }

      .bg-intro .zone-display {
        text-align: center; padding: 10px; border-radius: 12px;
        background: rgba(0,0,0,0.3); border: 1px solid rgba(255,159,67,0.3);
      }
      .bg-intro .zone-emoji { font-size: 46px; line-height: 1; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.5)); }
      .bg-intro .zone-text { font-size: 13px; color: #ffd27f; font-weight: 700; margin-top: 2px; }

      /* 게임 방법 박스 */
      .method-box {
        background: linear-gradient(180deg, rgba(0,0,0,0.5), rgba(20,40,25,0.5));
        border: 2px solid rgba(255,207,80,0.45);
        border-radius: 12px;
        padding: 10px 12px;
        display: flex; flex-direction: column; gap: 5px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.08);
      }
      .method-title {
        font-size: 12px; color: #ffd27f; font-weight: 800;
        letter-spacing: 1px; text-align: center;
        margin-bottom: 2px;
      }
      .method-item {
        font-size: 12px; color: #e8e8e8; line-height: 1.45;
        word-break: keep-all;
        overflow-wrap: break-word;
        padding-left: 2px;
      }

      .bg-intro .btn-area {
        display: flex; flex-direction: column; align-items: center; gap: 8px;
        margin-top: 2px;
      }

      /* === 카운트다운 === */
      .bg-countdown { align-items: center; justify-content: center; }
      .bg-count-num {
        font-size: 160px; font-weight: 900; color: #ff9f43;
        text-shadow: 0 0 40px rgba(255,159,67,0.8),
                     0 8px 0 #b33939, 0 10px 20px rgba(0,0,0,0.6);
        animation: countPulse 1s ease-out;
      }
      .bg-count-num.go {
        font-size: 120px; color: #ffe14f;
        text-shadow: 0 0 50px rgba(255,225,79,0.9),
                     0 8px 0 #d98e00;
      }
      @keyframes countPulse {
        0%   { transform: scale(0.3); opacity: 0; }
        25%  { transform: scale(1.3); opacity: 1; }
        70%  { transform: scale(1); opacity: 1; }
        100% { transform: scale(0.7); opacity: 0; }
      }

      /* === 게임 화면 === */
      /* (bg-game은 .bg-screen의 position:absolute; inset:0을 그대로 사용해야
         flex 컨테이너가 뷰포트 전체 높이를 확보함) */

      .boss-hp-wrap {
        padding: 10px 12px 8px;
        background: linear-gradient(180deg, rgba(0,0,0,0.5), transparent);
        z-index: 10;
      }
      .boss-hp-title {
        font-size: 13px; color: #ffd27f; text-align: center; margin-bottom: 8px;
        font-weight: 800; text-shadow: 0 1px 3px rgba(0,0,0,0.8);
        letter-spacing: 1px;
      }
      .boss-hp-bar {
        position: relative; height: 44px; background: #0a0406;
        border: 3px solid #4a2830; border-radius: 24px; overflow: hidden;
        box-shadow:
          inset 0 3px 10px rgba(0,0,0,0.8),
          0 3px 8px rgba(0,0,0,0.6),
          0 0 14px rgba(255,255,255,0.18);
      }
      /* 네온 세그먼트 배경: 보스(왼) → 영웅 → 희귀 → 고급 → 일반 → 꽝(오른) */
      .boss-hp-segments {
        position: absolute; inset: 0;
        background: linear-gradient(90deg,
          #ffcf33 0 20%,     /* 네온 골드 */
          #d946ef 20% 45%,   /* 네온 퍼플 */
          #22d3ee 45% 70%,   /* 네온 시안 */
          #84cc16 70% 85%,   /* 네온 라임 */
          #f0f0ff 85% 95%,   /* 네온 화이트 */
          #555555 95% 100%   /* 꽝 회색 */
        );
        filter: saturate(1.2) brightness(1.05);
        animation: segmentPulse 2.6s ease-in-out infinite;
      }
      @keyframes segmentPulse {
        0%, 100% { filter: saturate(1.2) brightness(1.05); }
        50%      { filter: saturate(1.4) brightness(1.2); }
      }
      /* 상단 광택 */
      .boss-hp-segments::before {
        content: ''; position: absolute; inset: 0; border-radius: inherit;
        background: linear-gradient(180deg,
          rgba(255,255,255,0.55) 0%,
          rgba(255,255,255,0.18) 35%,
          transparent 55%,
          rgba(0,0,0,0.3) 100%);
        pointer-events: none;
      }
      /* 내부 하이라이트 */
      .boss-hp-segments::after {
        content: ''; position: absolute; inset: 1px; border-radius: inherit;
        background: linear-gradient(180deg, rgba(255,255,255,0.22) 0%, transparent 22%);
        pointer-events: none;
      }
      /* 움직이는 광택 sweep */
      .boss-hp-shine {
        position: absolute; top: 0; bottom: 0; left: -35%;
        width: 25%;
        background: linear-gradient(90deg,
          transparent 0%,
          rgba(255,255,255,0.35) 40%,
          rgba(255,255,255,0.7) 50%,
          rgba(255,255,255,0.35) 60%,
          transparent 100%);
        transform: skewX(-18deg);
        animation: hpShineSweep 3.2s linear infinite;
        pointer-events: none;
        mix-blend-mode: screen;
      }
      @keyframes hpShineSweep {
        0%   { left: -35%; }
        60%  { left: 115%; }
        100% { left: 115%; }
      }
      /* 세그먼트 구분선 */
      .boss-hp-dividers {
        position: absolute; inset: 0;
        background:
          linear-gradient(90deg, transparent 0 calc(20% - 1px), rgba(0,0,0,0.6) calc(20% - 1px) 20%, transparent 20%),
          linear-gradient(90deg, transparent 0 calc(45% - 1px), rgba(0,0,0,0.6) calc(45% - 1px) 45%, transparent 45%),
          linear-gradient(90deg, transparent 0 calc(70% - 1px), rgba(0,0,0,0.6) calc(70% - 1px) 70%, transparent 70%),
          linear-gradient(90deg, transparent 0 calc(85% - 1px), rgba(0,0,0,0.6) calc(85% - 1px) 85%, transparent 85%),
          linear-gradient(90deg, transparent 0 calc(95% - 1px), rgba(0,0,0,0.6) calc(95% - 1px) 95%, transparent 95%);
        pointer-events: none;
      }
      /* 소모된 HP 영역 (오른쪽부터 덮는 마스크) */
      .boss-hp-empty {
        position: absolute; top: 0; right: 0; bottom: 0;
        width: 0%;
        background: #0a0406;
        box-shadow: inset 3px 0 8px rgba(0,0,0,0.9);
        transition: width 0.3s ease-out;
        z-index: 2;
      }

      /* 구간 통과 시 HP 바 전체 번쩍 */
      .boss-hp-bar.flash {
        animation: hpBarFlash 0.9s ease-out;
      }
      .boss-hp-bar.flash .boss-hp-segments {
        animation: segmentFlash 0.9s ease-out, segmentPulse 2.6s ease-in-out infinite;
      }
      @keyframes hpBarFlash {
        0%   { box-shadow: inset 0 3px 10px rgba(0,0,0,0.8), 0 3px 8px rgba(0,0,0,0.6), 0 0 14px rgba(255,255,255,0.18); }
        15%  {
          box-shadow:
            inset 0 3px 10px rgba(0,0,0,0.8),
            0 0 40px rgba(255,255,255,0.9),
            0 0 80px rgba(255, 220, 120, 0.75),
            0 0 140px rgba(255, 255, 255, 0.4);
        }
        40%  {
          box-shadow:
            inset 0 3px 10px rgba(0,0,0,0.8),
            0 0 30px rgba(255,255,255,0.7),
            0 0 60px rgba(255, 220, 120, 0.55);
        }
        100% { box-shadow: inset 0 3px 10px rgba(0,0,0,0.8), 0 3px 8px rgba(0,0,0,0.6), 0 0 14px rgba(255,255,255,0.18); }
      }
      @keyframes segmentFlash {
        0%   { filter: saturate(1.2) brightness(1.05); }
        15%  { filter: saturate(2.2) brightness(2.6); }
        40%  { filter: saturate(1.8) brightness(1.8); }
        100% { filter: saturate(1.2) brightness(1.05); }
      }

      .game-field {
        flex: 1; position: relative; overflow: hidden;
        touch-action: none;
      }

      /* 보스 */
      .boss-slot {
        position: absolute; left: 50%; top: 22%;
        pointer-events: none; z-index: 3;
      }
      .boss-visual {
        font-size: 270px; line-height: 1;
        filter: drop-shadow(0 12px 20px rgba(0,0,0,0.7));
        transform: translate(-50%, -50%) scale(var(--bscale, 1.5));
        transition: transform 0.4s ease-out, filter 0.4s;
        will-change: transform;
      }
      .boss-visual.hit { animation: bossHit 0.22s ease-out; }
      @keyframes bossHit {
        0%, 100% { transform: translate(-50%, -50%) scale(var(--bscale, 1.5)); }
        25%      { transform: translate(calc(-50% - 8px), -50%) scale(var(--bscale, 1.5)); }
        75%      { transform: translate(calc(-50% + 8px), -50%) scale(var(--bscale, 1.5)); }
      }
      .boss-visual.defeated {
        animation: bossDefeat 1.4s ease-in forwards;
      }
      @keyframes bossDefeat {
        0%   { transform: translate(-50%, -50%) scale(var(--bscale, 1.5)) rotate(0deg); opacity: 1; }
        15%  { transform: translate(-50%, -50%) scale(var(--bscale, 1.5)) rotate(-20deg); }
        35%  { transform: translate(-50%, -50%) scale(var(--bscale, 1.5)) rotate(22deg); }
        55%  { transform: translate(-50%, -50%) scale(var(--bscale, 1.5)) rotate(-15deg); filter: drop-shadow(0 6px 12px rgba(255,0,0,0.7)) brightness(0.9); }
        100% { transform: translate(-50%, calc(-50% + 140px)) scale(var(--bscale, 1.5)) rotate(100deg); opacity: 0; }
      }

      /* 바나나 - 크기는 JS에서 랜덤으로 설정 (40/52/100/150px) */
      .banana {
        position: absolute; line-height: 1;
        transform: translate(-50%, -50%);
        filter: drop-shadow(0 4px 6px rgba(0,0,0,0.7));
        pointer-events: none; will-change: top;
        z-index: 4;
      }

      /* 코코넛 (투사체) - 날아가면서 scale 축소 → 멀리 던지는 원근감 */
      .coconut {
        position: absolute; font-size: 44px; line-height: 1;
        pointer-events: none; will-change: left, top, transform;
        filter: drop-shadow(0 3px 8px rgba(0,0,0,0.6));
        z-index: 6;
      }

      /* 플레이어 - 150px + 어깨까지만 노출 (하체는 game-field의 overflow:hidden으로 잘림) */
      .player {
        position: absolute; bottom: -105px;
        font-size: 150px; line-height: 1;
        transform: translateX(-50%);
        filter: drop-shadow(0 5px 10px rgba(0,0,0,0.7));
        pointer-events: none; z-index: 5;
        transition: filter 0.12s;
      }
      .player.hit { animation: playerHit 0.45s; }
      @keyframes playerHit {
        0%, 100% { filter: drop-shadow(0 5px 10px rgba(0,0,0,0.7)); }
        20%, 60% { filter: drop-shadow(0 0 16px #ff3030) hue-rotate(-40deg) brightness(1.6); }
      }

      /* 정보 바 */
      .info-bar {
        padding: 6px 10px; background: linear-gradient(0deg, rgba(0,0,0,0.75), rgba(0,0,0,0.45));
        display: flex; justify-content: space-between; align-items: center;
        gap: 6px;
        font-size: 11px; font-weight: 700; z-index: 10;
      }
      .info-left {
        display: flex; align-items: center; gap: 8px;
        min-width: 0; flex: 1;
      }
      .info-hp { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
      .info-hp-bar {
        width: 64px; height: 12px; background: #2a1020; border-radius: 6px; overflow: hidden;
        border: 1px solid #6a3050;
        box-shadow: inset 0 1px 3px rgba(0,0,0,0.6);
      }
      .info-hp-fill {
        height: 100%; background: linear-gradient(180deg, #2ecc71, #229954);
        transition: width 0.2s;
        box-shadow: 0 0 6px rgba(46,204,113,0.5);
      }
      .info-hp-fill.low { background: linear-gradient(180deg, #f39c12, #d35400); }
      .info-hp-fill.crit { background: linear-gradient(180deg, #e74c3c, #a93226); }
      #player-hp-text { font-size: 10px; color: #eee; }

      /* 스탯 (공격력/방어력/크리) */
      .info-stats {
        display: flex; align-items: center; gap: 4px;
        font-size: 10px; flex-shrink: 0;
      }
      .stat-item {
        display: inline-flex; align-items: center; gap: 2px;
        white-space: nowrap;
        padding: 2px 5px; border-radius: 6px;
        background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.08);
      }
      .stat-ico { font-size: 10px; line-height: 1; }
      .stat-val { font-weight: 800; color: #ffd27f; letter-spacing: 0.2px; }

      .info-coco { color: #ffd27f; font-size: 12px; flex-shrink: 0; }
      .info-coco b { font-size: 14px; color: #ffb347; }

      /* 데미지 팝업 */
      .dmg-popup {
        position: absolute; font-size: 34px; font-weight: 900; color: #ffe14f;
        text-shadow: 2px 2px 0 #b33939, -2px -2px 0 #b33939,
                     2px -2px 0 #b33939, -2px 2px 0 #b33939,
                     0 0 12px rgba(255,225,79,0.6);
        pointer-events: none; animation: dmgPopup 0.95s ease-out forwards;
        transform: translate(-50%, -50%); z-index: 20; white-space: nowrap;
      }
      .dmg-popup.crit {
        font-size: 52px; color: #ff4757;
        text-shadow: 3px 3px 0 #fff, -3px -3px 0 #fff,
                     3px -3px 0 #fff, -3px 3px 0 #fff,
                     0 0 24px rgba(255,71,87,0.9);
        animation: dmgCrit 1.1s ease-out forwards;
      }
      @keyframes dmgPopup {
        0%   { transform: translate(-50%, -50%) scale(0.3); opacity: 0; }
        20%  { transform: translate(-50%, -90%) scale(1.25); opacity: 1; }
        100% { transform: translate(-50%, -170%) scale(1); opacity: 0; }
      }
      @keyframes dmgCrit {
        0%   { transform: translate(-50%, -50%) scale(0.2) rotate(-20deg); opacity: 0; }
        15%  { transform: translate(-50%, -80%) scale(1.6) rotate(8deg); opacity: 1; }
        60%  { transform: translate(-50%, -100%) scale(1.35) rotate(-5deg); opacity: 1; }
        100% { transform: translate(-50%, -180%) scale(1.1) rotate(0deg); opacity: 0; }
      }

      /* 임팩트 효과 */
      .crit-flash {
        position: absolute; inset: 0; pointer-events: none; z-index: 15;
        background: radial-gradient(ellipse at var(--fx, 50%) var(--fy, 30%), rgba(255,71,87,0.55), transparent 65%);
        animation: critFlash 0.32s ease-out;
      }
      @keyframes critFlash { 0%,100% { opacity: 0 } 50% { opacity: 1 } }

      .impact-ring {
        position: absolute; border: 4px solid #ffe14f; border-radius: 50%;
        pointer-events: none; transform: translate(-50%, -50%);
        animation: impactRing 0.55s ease-out forwards;
        z-index: 18;
      }
      .impact-ring.crit { border-color: #ff4757; border-width: 6px; box-shadow: 0 0 20px #ff4757; }
      @keyframes impactRing {
        0%   { width: 14px; height: 14px; opacity: 1; }
        100% { width: 140px; height: 140px; opacity: 0; }
      }

      /* === 결과 화면 === */
      .bg-result {
        align-items: center; justify-content: center;
        padding: 20px 16px; gap: 12px; text-align: center;
        overflow-y: auto;
      }
      .bg-result > * { flex-shrink: 0; }
      .result-title {
        font-size: 28px; font-weight: 900; letter-spacing: 1px;
      }
      .result-title.win { color: #ffe14f; text-shadow: 0 0 20px rgba(255,225,79,0.7); }
      .result-title.lose { color: #ff6b6b; text-shadow: 0 0 18px rgba(255,107,107,0.5); }

      /* 간소화된 요약 - "총 N개 상자 획득!" 크게 */
      .result-summary {
        font-size: 22px; font-weight: 800;
        color: #ffe14f; letter-spacing: 1px;
        text-shadow: 0 2px 0 #8b4513, 0 0 18px rgba(255,225,79,0.6);
        padding: 4px 0;
      }
      .result-penalty {
        font-size: 12px; color: #ff9999;
        background: rgba(0,0,0,0.35); padding: 6px 12px; border-radius: 8px;
      }

      /* 힌트 - 커졌다작아졌다 펄스 */
      .result-hint {
        font-size: 14px; color: #ffd27f; font-weight: 700;
        letter-spacing: 0.3px;
        text-shadow: 0 1px 3px rgba(0,0,0,0.7);
        animation: hintPulse 1.2s ease-in-out infinite;
      }
      @keyframes hintPulse {
        0%, 100% { transform: scale(1); }
        50%      { transform: scale(1.12); }
      }
      .result-hint.done {
        color: #4ade80;
        animation: none;
      }

      /* 상자 그리드 & 카드 (3D 플립) — 1~5개 모두 동일 사이즈 */
      .boxes-grid {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 7px;
        width: 100%;
        perspective: 900px;
        padding: 0 4px;
      }
      .box-card {
        width: 80px;
        height: 100px;
        flex: 0 0 auto;
        position: relative;
        transform-style: preserve-3d;
        transition: transform 0.6s cubic-bezier(0.4, 0.1, 0.2, 1.3);
        cursor: pointer;
        animation: boxEnter 0.5s ease-out backwards;
      }
      .box-card:nth-child(1) { animation-delay: 0.05s; }
      .box-card:nth-child(2) { animation-delay: 0.15s; }
      .box-card:nth-child(3) { animation-delay: 0.25s; }
      .box-card:nth-child(4) { animation-delay: 0.35s; }
      .box-card:nth-child(5) { animation-delay: 0.45s; }
      @keyframes boxEnter {
        0% { opacity: 0; transform: translateY(20px) scale(0.7); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      .box-card.opened { transform: rotateY(180deg); }

      .box-face {
        position: absolute; inset: 0;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
        border-radius: 12px;
        display: flex; flex-direction: column;
        align-items: center; justify-content: center;
        padding: 4px;
        text-align: center;
      }
      /* 닫힌 상자 전면 - 등급별 색상 */
      .box-front {
        background:
          linear-gradient(155deg, rgba(255,255,255,0.35) 0%, transparent 50%),
          linear-gradient(180deg, var(--bg1, #c57a2e) 0%, var(--bg2, #5d2e08) 100%);
        border: 2px solid var(--border, #ffb347);
        box-shadow:
          0 3px 8px rgba(0,0,0,0.5),
          0 0 14px var(--glow, rgba(255,179,71,0.5)),
          inset 0 2px 4px rgba(255,255,255,0.3),
          inset 0 -2px 6px rgba(0,0,0,0.3);
      }
      .box-front .box-emoji {
        font-size: 34px;
        animation: boxWobble 1.8s ease-in-out infinite, boxGlow 2.2s ease-in-out infinite;
        filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));
      }
      .box-front .box-label {
        font-size: 10px; font-weight: 800; color: #fff;
        margin-top: 3px; letter-spacing: 0.5px;
        text-shadow: 0 1px 2px rgba(0,0,0,0.9), 0 0 6px rgba(0,0,0,0.6);
      }
      .box-front .box-range {
        font-size: 9px; color: rgba(255,255,255,0.85);
        margin-top: 2px; letter-spacing: 0.3px;
        text-shadow: 0 1px 2px rgba(0,0,0,0.8);
      }
      @keyframes boxWobble {
        0%, 100% { transform: rotate(-4deg); }
        50% { transform: rotate(4deg); }
      }
      @keyframes boxGlow {
        0%, 100% { filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5)); }
        50% { filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5)) drop-shadow(0 0 10px var(--border, #fff)); }
      }

      /* 카드 흔들림 (황금 연출 중) */
      .box-card.shaking {
        animation: cardShake 0.28s ease-in-out infinite;
      }
      @keyframes cardShake {
        0%, 100% { transform: translate(0, 0) rotateZ(0); }
        25%      { transform: translate(-3px, -1px) rotateZ(-3deg); }
        50%      { transform: translate(3px, 1px) rotateZ(2deg); }
        75%      { transform: translate(-2px, 1px) rotateZ(-1deg); }
      }

      /* 황금 플래시 (전체 화면) */
      .gold-flash {
        position: absolute; inset: 0; pointer-events: none; z-index: 100;
        background: radial-gradient(ellipse at center,
          rgba(255, 215, 0, 0.55) 0%,
          rgba(255, 200, 50, 0.3) 40%,
          transparent 70%);
        animation: goldFlashAnim 0.8s ease-out forwards;
      }
      @keyframes goldFlashAnim {
        0%   { opacity: 0; }
        25%  { opacity: 1; }
        60%  { opacity: 0.5; }
        100% { opacity: 0; }
      }

      /* 황금 링 확장 */
      .gold-ring {
        position: absolute; pointer-events: none; z-index: 99;
        width: 20px; height: 20px;
        border: 4px solid #ffd700;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        box-shadow: 0 0 22px #ffd700, 0 0 44px #ffcc00, inset 0 0 12px #ffee80;
        animation: goldRingExpand 0.95s ease-out forwards;
      }
      @keyframes goldRingExpand {
        0%   { width: 20px; height: 20px; opacity: 1; border-width: 4px; }
        100% { width: 340px; height: 340px; opacity: 0; border-width: 1px; }
      }

      /* 황금 파티클 (이모지 기반) */
      .gold-particle {
        position: absolute; pointer-events: none; z-index: 101;
        font-size: 20px;
        transform: translate(-50%, -50%);
        filter: drop-shadow(0 0 8px #ffd700) drop-shadow(0 0 4px #fff8d0);
        animation: goldParticleFly 1.4s ease-out forwards;
      }
      @keyframes goldParticleFly {
        0%   { transform: translate(-50%, -50%) scale(0); opacity: 0; }
        15%  { transform: translate(-50%, -50%) scale(1.4); opacity: 1; }
        40%  {
          transform: translate(calc(-50% + var(--tx) * 0.5), calc(-50% + var(--ty) * 0.5)) scale(1.1);
          opacity: 1;
        }
        100% {
          transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(0.3) rotate(360deg);
          opacity: 0;
        }
      }

      .box-back {
        transform: rotateY(180deg);
        background:
          linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 40%),
          rgba(0,0,0,0.8);
        border: 2px solid var(--gcolor, #888);
        box-shadow: 0 0 18px var(--gglow, rgba(136,136,136,0.5)), inset 0 0 14px rgba(0,0,0,0.5);
      }
      .box-back .grade {
        font-size: 10px; font-weight: 900; color: var(--gcolor, #ccc);
        letter-spacing: 0.5px;
        padding: 2px 6px; border: 1px solid var(--gcolor, #ccc);
        border-radius: 4px;
      }
      .box-back .name {
        font-size: 11px; font-weight: 700; color: #fff;
        line-height: 1.2; margin-top: 4px;
        word-break: keep-all;
      }
      .box-back .part {
        font-size: 9px; color: #bbb; margin-top: 2px;
      }

      /* 구간 통과 팝업 - 텍스트만, 색상은 티어별, 배경/테두리 없이 임팩트 있게 */
      .tier-popup {
        position: absolute;
        top: 42%; left: 50%;
        transform: translate(-50%, -50%);
        font-size: 40px; font-weight: 900;
        color: var(--pc, #ffe14f);
        letter-spacing: 1px;
        padding: 0;
        pointer-events: none;
        z-index: 30;
        white-space: nowrap;
        animation: tierPop 1.0s ease-out forwards;
        text-shadow:
          3px 3px 0 rgba(0,0,0,0.9),
          -3px -3px 0 rgba(0,0,0,0.9),
          3px -3px 0 rgba(0,0,0,0.9),
          -3px 3px 0 rgba(0,0,0,0.9),
          0 0 24px var(--pc, #ffe14f),
          0 0 40px var(--pc, #ffe14f);
      }
      @keyframes tierPop {
        0%   { transform: translate(-50%, -50%) scale(0.2); opacity: 0; }
        18%  { transform: translate(-50%, -60%) scale(1.25); opacity: 1; }
        65%  { transform: translate(-50%, -60%) scale(1); opacity: 1; }
        100% { transform: translate(-50%, -95%) scale(0.85); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }

  // ==========================================================================
  // 2. 상태 / 헬퍼
  // ==========================================================================
  let BG = {};

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const rand = (min, max) => min + Math.random() * (max - min);
  const lerp = (a, b, t) => a + (b - a) * t;

  // --- 지역별 보스 비주얼 (나중에 이미지로 교체 가능) -------------------------
  function getBossEmoji(zone) {
    if (zone <= 2) return '🐒';
    if (zone <= 4) return '🐵';
    if (zone <= 6) return '🙊';
    if (zone <= 8) return '🦍';
    if (zone <= 10) return '👺';
    return '👹';
  }
  function getBossScale(zone) {
    return 1.15 + (zone - 1) * 0.085; // 1.15 → 2.0
  }

  // --- 지역별 난이도 -------------------------------------------------------
  // 보스 HP는 지역 상관없이 고정. 지역 난이도는 "바나나 양/속도/데미지"로만 조절
  //  1~6지역: 공통 난이도 (기존 6지역 수준)
  //  7~11지역: 점진 증가 (기존 곡선 유지)
  function getZoneConfig(zone) {
    const z = clamp(zone, 1, 11);
    // 1~6지역은 모두 6지역 난이도로 평탄화
    const effectiveZ = Math.max(6, z);
    const t = (effectiveZ - 1) / 10; // 6지역: 0.5, 11지역: 1.0
    return {
      bananaInterval: lerp(900, 320, t),   // 스폰 주기 (ms)
      bananaWaveMax:  lerp(1.4, 4.2, t),   // 웨이브당 개수
      bananaSpeed:    lerp(210, 460, t),   // px/s
      bananaDmgMul:   lerp(1.0, 1.5, t),
    };
  }

  // --- 보스 HP 세그먼트 (왼→오: 낮은 HP → 높은 HP 순서) ----------------------
  // 시각 width 합 = 100, hp 합 = 34575 (보스 풀 HP)
  // 왼쪽으로 갈수록 구간이 두껍고 어려움
  const HP_SEGMENTS = [
    { tier: 'bosskill', width: 20, hp: 20000, color: '#e8a317' }, // 처치 grind (금색)
    { tier: 'hero',     width: 25, hp: 10000, color: '#a855f7' }, // 영웅 구간 (보라)
    { tier: 'rare',     width: 25, hp: 3500,  color: '#3b82f6' }, // 희귀 (파랑)
    { tier: 'good',     width: 15, hp: 800,   color: '#4ade80' }, // 고급 (초록)
    { tier: 'normal',   width: 10, hp: 200,   color: '#c8c8d0' }, // 일반 (밝은회색)
    { tier: 'fail',     width: 5,  hp: 75,    color: '#555555' }, // 꽝 (어두운회색)
  ];
  const TOTAL_BOSS_HP = HP_SEGMENTS.reduce((s, x) => s + x.hp, 0); // 34,575

  // HP 값 → 바 시각 퍼센트 변환 (세그먼트 width는 HP 비율과 다름)
  function hpToVisualPct(hp) {
    let remaining = hp;
    let pct = 0;
    for (const s of HP_SEGMENTS) {
      if (remaining >= s.hp) {
        pct += s.width;
        remaining -= s.hp;
      } else {
        pct += s.width * (remaining / s.hp);
        return pct;
      }
    }
    return pct;
  }

  // 티어 보상 트리거 (보스 HP가 이 값 이하로 떨어질 때 해당 티어 획득)
  const TIER_TRIGGERS = [
    { hpBelow: 34500, tier: 'normal' }, // 일반
    { hpBelow: 34300, tier: 'good'   }, // 고급
    { hpBelow: 33500, tier: 'rare'   }, // 희귀
    { hpBelow: 30000, tier: 'hero'   }, // 영웅
    // HP 0 → 'clear' (보스 상자) 는 별도 처리
  ];

  // --- 보상 등급 확률 ------------------------------------------------------
  // 1~8지역: 구간별 등급 상한이 다름 (normal~rare / good~hero / ... / hero~myth)
  // 9~11지역: 모든 상자 hero~myth 고정, 지역이 올라갈수록 legend/myth 확률 ↑
  function getDropRates(zone, tier) {
    const z = clamp(zone, 1, 11);
    const t = (z - 1) / 10;

    // 9~11지역: 모든 상자에서 hero~myth만 드롭
    if (z >= 9) {
      const highT = (z - 9) / 2; // 0, 0.5, 1.0 (zone 9/10/11)
      // 티어가 높을수록 더 높은 등급 쪽으로 bias
      const tierBias = { normal: 0, good: 0.18, rare: 0.36, hero: 0.55, clear: 0.75 }[tier] || 0;
      const hero   = Math.max(5,  65 - tierBias * 55 - highT * 25);
      const legend = 30 + tierBias * 15 + highT * 10;
      const myth   = 5  + tierBias * 40 + highT * 15;
      return normalize({ hero, legend, myth });
    }

    // 1~8지역
    if (tier === 'normal') {
      return normalize({
        normal: lerp(65, 25, t),
        good:   lerp(25, 40, t),
        rare:   lerp(10, 35, t),
      });
    }
    if (tier === 'good') {
      return normalize({
        good:   lerp(55, 15, t),
        rare:   lerp(30, 45, t),
        hero:   lerp(15, 40, t),
      });
    }
    if (tier === 'rare') {
      return normalize({
        rare:   lerp(50, 18, t),
        hero:   lerp(35, 42, t),
        legend: lerp(15, 40, t),
      });
    }
    if (tier === 'hero') {
      return normalize({
        hero:   lerp(60, 25, t),
        legend: lerp(30, 45, t),
        myth:   lerp(10, 30, t),
      });
    }
    // clear (보스 처치)
    return normalize({
      hero:   lerp(45, 18, t),
      legend: lerp(40, 42, t),
      myth:   lerp(15, 40, t),
    });
  }
  function normalize(obj) {
    let sum = 0;
    for (const k in obj) sum += obj[k];
    const out = {};
    for (const k in obj) out[k] = obj[k] / sum;
    return out;
  }
  function rollGrade(rates) {
    const r = Math.random();
    let acc = 0;
    for (const k in rates) {
      acc += rates[k];
      if (r < acc) return k;
    }
    const keys = Object.keys(rates);
    return keys[keys.length - 1];
  }

  function gradeKorean(g) {
    return ({
      normal: '일반', good: '고급', rare: '희귀',
      hero: '영웅', legend: '전설', myth: '신화', ultimate: '극',
    })[g] || g;
  }
  function gradeColor(g) {
    return ({
      normal: '#aaaaaa', good: '#4ade80', rare: '#3b82f6',
      hero: '#a855f7', legend: '#f59e0b', myth: '#ef4444', ultimate: '#ec4899',
    })[g] || '#aaa';
  }

  // ==========================================================================
  // 2-5. 효과음 (Web Audio API 임시 합성, 나중에 음원 파일로 교체 예정)
  // ==========================================================================
  const audio = (() => {
    let ctx = null;
    let muted = false;

    const init = () => {
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          ctx = new AC();
        }
        if (ctx.state === 'suspended') ctx.resume();
      } catch (e) { ctx = null; }
    };

    // 기본 오실레이터 톤 (주파수 스윕 옵션)
    const tone = (freq, duration, type, vol, opts) => {
      if (muted || !ctx) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.connect(gain); gain.connect(ctx.destination);
        const now = ctx.currentTime;
        const atk = (opts && opts.attack) || 0.005;
        const v = vol != null ? vol : 0.12;
        if (opts && opts.freqEnd) {
          osc.frequency.setValueAtTime(freq, now);
          osc.frequency.exponentialRampToValueAtTime(opts.freqEnd, now + duration);
        } else {
          osc.frequency.value = freq;
        }
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(v, now + atk);
        gain.gain.exponentialRampToValueAtTime(0.001, now + atk + duration);
        osc.start(now);
        osc.stop(now + atk + duration + 0.05);
      } catch (e) {}
    };

    // 노이즈 버스트 (충격음/바람소리)
    const noise = (duration, vol, filterHz) => {
      if (muted || !ctx) return;
      try {
        const bufSize = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'lowpass';
        bp.frequency.value = filterHz || 1000;
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        gain.gain.setValueAtTime(vol != null ? vol : 0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        src.connect(bp); bp.connect(gain); gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + duration);
      } catch (e) {}
    };

    return {
      init,
      setMuted(m) { muted = !!m; },
      // UI
      click() { tone(700, 0.04, 'square', 0.08); },
      boxOpen() {
        tone(520, 0.07, 'square', 0.1);
        setTimeout(() => tone(780, 0.1, 'triangle', 0.1), 55);
      },
      // 전투
      coconut() {
        tone(900, 0.08, 'sawtooth', 0.04, { freqEnd: 420 });
        noise(0.08, 0.05, 4000);
      },
      hit() {
        tone(140, 0.12, 'square', 0.15, { freqEnd: 60 });
        noise(0.06, 0.08, 800);
      },
      crit() {
        tone(240, 0.14, 'square', 0.18, { freqEnd: 80 });
        tone(480, 0.1, 'square', 0.1, { freqEnd: 220 });
        noise(0.12, 0.12, 2500);
      },
      hurt() {
        tone(400, 0.25, 'triangle', 0.18, { freqEnd: 150 });
      },
      // 이벤트
      tierReward(tier) {
        const freqs = ({
          normal: [523, 659, 784],
          good:   [587, 740, 880],
          rare:   [659, 831, 988],
          hero:   [740, 932, 1109],
          clear:  [880, 1109, 1319, 1760],
        })[tier] || [523, 659, 784];
        freqs.forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.13), i * 80));
      },
      countdown() { tone(600, 0.08, 'square', 0.1); },
      go() {
        tone(900, 0.12, 'square', 0.12);
        setTimeout(() => tone(1400, 0.22, 'square', 0.13), 40);
      },
      bossDefeat() {
        const notes = [523, 659, 784, 1047, 1319];
        notes.forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.16), i * 100));
      },
      gold() {
        for (let i = 0; i < 10; i++) {
          setTimeout(() => {
            const base = [1046, 1319, 1568, 2093][Math.floor(Math.random() * 4)];
            tone(base + (Math.random() - 0.5) * 120, 0.14, 'sine', 0.07);
          }, i * 55);
        }
      },
    };
  })();

  // ==========================================================================
  // 3. 진입점
  // ==========================================================================
  window.startBossMini = function () {
    injectStyles();

    // 이전 오버레이 제거
    const prev = document.getElementById('boss-overlay');
    if (prev) prev.remove();

    BG = {};
    BG.overlay = document.createElement('div');
    BG.overlay.id = 'boss-overlay';
    document.body.appendChild(BG.overlay);

    // 코코넛 없음 체크
    const coco = (typeof G !== 'undefined' && typeof G.cocoGold === 'number') ? G.cocoGold : 0;
    if (coco <= 0) {
      showNoCoconutScreen();
    } else {
      showIntroScreen();
    }
  };

  // ==========================================================================
  // 4. 코코넛 없음 화면
  // ==========================================================================
  function showNoCoconutScreen() {
    BG.overlay.className = '';
    BG.overlay.innerHTML = `
      <div class="bg-screen bg-nococo">
        <div class="icon">🥥</div>
        <div class="title">코코넛이 부족합니다</div>
        <div class="msg">
          보스원숭이에게 도전하려면<br>
          코코넛이 최소 1개 필요합니다.<br><br>
          🌴 탐험을 통해 코코넛을 더 모으세요!
        </div>
        <button class="bg-btn secondary" id="bg-return">🏝️ 생존 계속하기</button>
      </div>
    `;
    BG.overlay.querySelector('#bg-return').addEventListener('click', () => {
      audio.init();
      audio.click();
      finish(false);
    });
  }

  // ==========================================================================
  // 5. 인트로 화면
  // ==========================================================================
  function showIntroScreen() {
    BG.overlay.className = '';

    const curZone = (typeof APP !== 'undefined' && APP.unlockedZone)
      ? clamp(APP.unlockedZone, 1, 11) : 1;

    BG.overlay.innerHTML = `
      <div class="bg-screen bg-intro">
        <div class="intro-title">보스원숭이 출현!!</div>
        <div class="intro-sub">커다란 야자수 위에서<br>보스원숭이가 날 노려보고 있다.<br>코코넛으로 물리치자!</div>

        <div class="zone-display">
          <div class="zone-emoji">${getBossEmoji(curZone)}</div>
          <div class="zone-text">${curZone}지역 보스원숭이</div>
        </div>

        <div class="method-box">
          <div class="method-title">📖 게임 방법</div>
          <div class="method-item">🍌 바나나를 피해라</div>
          <div class="method-item">🥥 코코넛 20개로 최대한 많은 데미지를 입혀라</div>
          <div class="method-item">📦 보스 체력이 일정 구간 줄어들때마다 장비상자 획득</div>
        </div>

        <div class="btn-area">
          <button class="bg-btn" id="bg-start">⚔️ 전투 시작</button>
        </div>
      </div>
    `;

    BG.overlay.querySelector('#bg-start').addEventListener('click', () => {
      audio.init(); // 최초 사용자 제스처에서 오디오 컨텍스트 초기화
      audio.click();
      const coco = (typeof G !== 'undefined' && typeof G.cocoGold === 'number') ? G.cocoGold : 0;
      if (coco <= 0) {
        showNoCoconutScreen();
        return;
      }
      showCountdown();
    });
  }

  // ==========================================================================
  // 6. 카운트다운
  // ==========================================================================
  function showCountdown() {
    BG.overlay.className = '';
    BG.overlay.innerHTML = `
      <div class="bg-screen bg-countdown">
        <div class="bg-count-num" id="count-num">3</div>
      </div>
    `;
    const el = BG.overlay.querySelector('#count-num');
    let n = 3;
    audio.countdown(); // "3" 초기 틱
    BG.countdownTimer = setInterval(() => {
      n--;
      if (n <= 0) {
        clearInterval(BG.countdownTimer);
        BG.countdownTimer = null;
        el.textContent = 'GO!';
        el.classList.add('go');
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
        audio.go();
        setTimeout(() => startGame(), 600);
      } else {
        el.textContent = n;
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
        audio.countdown();
      }
    }, 900);
  }

  // ==========================================================================
  // 7. 게임 시작
  // ==========================================================================
  function startGame() {
    // 본게임 값 읽기
    const zoneVal = (typeof APP !== 'undefined' && APP.unlockedZone)
      ? clamp(APP.unlockedZone, 1, 11) : 1;
    const stats = (typeof calcTotalStats === 'function')
      ? calcTotalStats() : { atk: 100, def: 100, crit: 10 };
    const cocoVal = (typeof G !== 'undefined' && typeof G.cocoGold === 'number')
      ? G.cocoGold : 0;

    BG.zone = zoneVal;
    BG.atk  = Math.max(0, Math.round(stats.atk  || 0));
    BG.def  = Math.max(0, Math.round(stats.def  || 0));
    BG.crit = clamp(Math.round(stats.crit || 0), 0, 100);

    BG.coconutsAvailable = Math.min(20, Math.max(0, cocoVal)); // 최대 20발
    BG.coconutsRemaining = BG.coconutsAvailable;
    BG.coconutsUsed = 0;

    // [연동] 시작 시 코코넛 일괄 차감 (옵션 A)
    if (typeof G !== 'undefined' && typeof G.cocoGold === 'number') {
      G.cocoGold = Math.max(0, G.cocoGold - BG.coconutsAvailable);
    }

    // 지역별 설정
    BG.cfg = getZoneConfig(BG.zone);

    // 보스 HP (지역 무관 고정, 총 34,575)
    //  설계: 체력바는 6개 색 세그먼트로 분할, 시각 너비 vs 실제 HP가 비대칭
    //  1지역 atk=10 → 200 dmg → 일반 상자 경계
    //  atk 300 → 6000 dmg → 희귀 구간
    //  atk 1000 → 20000 dmg → 영웅 달성
    //  atk 1500 crit 50% → 45000 dmg → 보스 처치
    BG.bossMaxHp = TOTAL_BOSS_HP;
    BG.bossHp = BG.bossMaxHp;

    // 플레이어 HP (본게임 값 사용)
    BG.playerMaxHp = (typeof G !== 'undefined' && typeof G.maxHp === 'number' && G.maxHp > 0)
      ? G.maxHp : 100;
    BG.playerHp = BG.playerMaxHp; // 최대체력에서 시작
    BG.playerMaxHpSnapshot = BG.playerMaxHp;

    // 상태
    BG.phase = 1;
    BG.tierIndex = 0; // 0=꽝존, 1=normal 획득, 2=good, 3=rare, 4=hero
    BG.bossDead = false;
    BG.gameOver = false;
    BG.bananas = [];
    BG.coconuts = [];
    BG.rewards = []; // 구간 통과 시 {tier, grade, equipment} 쌓임
    BG.lastBananaSpawn = 0;
    BG.lastCoconutFire = 0;
    BG.invulnUntil = 0;

    // DOM
    BG.overlay.className = 'phase-1';
    const bossScale = getBossScale(BG.zone);
    BG.overlay.innerHTML = `
      <div class="bg-screen bg-game">
        <div class="boss-hp-wrap">
          <div class="boss-hp-title" id="boss-hp-title">${BG.zone}지역 보스원숭이</div>
          <div class="boss-hp-bar">
            <div class="boss-hp-segments"></div>
            <div class="boss-hp-shine"></div>
            <div class="boss-hp-dividers"></div>
            <div class="boss-hp-empty" id="boss-hp-empty" style="width:0%"></div>
          </div>
        </div>

        <div class="game-field" id="game-field">
          <div class="boss-slot" id="boss-slot">
            <div class="boss-visual" id="boss" style="--bscale: ${bossScale};">${getBossEmoji(BG.zone)}</div>
          </div>
          <div class="player" id="player">🧍</div>
        </div>

        <div class="info-bar">
          <div class="info-left">
            <div class="info-hp">
              <span>❤️</span>
              <div class="info-hp-bar"><div class="info-hp-fill" id="player-hp-fill" style="width:100%"></div></div>
              <span id="player-hp-text">${parseFloat(BG.playerHp.toFixed(2))}/${BG.playerMaxHp}</span>
            </div>
            <div class="info-stats">
              <span class="stat-item"><span class="stat-ico">⚔️</span><span class="stat-val">${BG.atk}</span></span>
              <span class="stat-item"><span class="stat-ico">🛡️</span><span class="stat-val">${BG.def}</span></span>
              <span class="stat-item"><span class="stat-ico">💥</span><span class="stat-val">${BG.crit}%</span></span>
            </div>
          </div>
          <div class="info-coco">🥥 <b id="coco-count">${BG.coconutsRemaining}</b>/${BG.coconutsAvailable}</div>
        </div>
      </div>
    `;

    BG.field = BG.overlay.querySelector('#game-field');
    BG.bossEl = BG.overlay.querySelector('#boss');
    BG.bossSlot = BG.overlay.querySelector('#boss-slot');
    BG.playerEl = BG.overlay.querySelector('#player');
    BG.bossHpEmpty = BG.overlay.querySelector('#boss-hp-empty');
    BG.playerHpFill = BG.overlay.querySelector('#player-hp-fill');
    BG.playerHpText = BG.overlay.querySelector('#player-hp-text');
    BG.cocoCountEl = BG.overlay.querySelector('#coco-count');

    measureField();
    BG.resizeHandler = () => measureField();
    window.addEventListener('resize', BG.resizeHandler);

    BG.playerX = BG.fieldW / 2;
    positionPlayer();

    setupInput();

    // 첫 발사를 0.8초 뒤로 (시작하자마자 쏘면 준비가 안 돼 보임)
    BG.lastCoconutFire = performance.now() - 1200 + 700;
    BG.lastBananaSpawn = performance.now() - BG.cfg.bananaInterval + 500;
    BG.lastFrameTime = performance.now();

    BG.loopId = requestAnimationFrame(gameLoop);
  }

  function measureField() {
    if (!BG.field) return;
    const r = BG.field.getBoundingClientRect();
    BG.fieldW = r.width;
    BG.fieldH = r.height;
    BG.playerY = BG.fieldH - 44;  // 플레이어 바닥 기준 중심 y
    BG.bossCx = BG.fieldW / 2;
    BG.bossCy = BG.fieldH * 0.22; // 보스 중심 y
  }

  function positionPlayer() {
    BG.playerEl.style.left = BG.playerX + 'px';
  }

  // ==========================================================================
  // 8. 입력
  // ==========================================================================
  function setupInput() {
    const field = BG.field;
    const move = (clientX) => {
      const r = field.getBoundingClientRect();
      BG.playerX = clamp(clientX - r.left, 30, r.width - 30);
      positionPlayer();
    };
    const start = (e) => {
      e.preventDefault();
      BG.dragging = true;
      const x = e.touches ? e.touches[0].clientX : e.clientX;
      move(x);
    };
    const mv = (e) => {
      if (!BG.dragging) return;
      e.preventDefault();
      const x = e.touches ? e.touches[0].clientX : e.clientX;
      move(x);
    };
    const end = () => { BG.dragging = false; };

    field.addEventListener('touchstart', start, { passive: false });
    field.addEventListener('touchmove', mv, { passive: false });
    field.addEventListener('touchend', end);
    field.addEventListener('touchcancel', end);
    field.addEventListener('mousedown', start);
    window.addEventListener('mousemove', mv);
    window.addEventListener('mouseup', end);

    BG.inputHandlers = { field, start, mv, end };
  }

  function teardownInput() {
    if (!BG.inputHandlers) return;
    const { field, start, mv, end } = BG.inputHandlers;
    if (field) {
      field.removeEventListener('touchstart', start);
      field.removeEventListener('touchmove', mv);
      field.removeEventListener('touchend', end);
      field.removeEventListener('touchcancel', end);
      field.removeEventListener('mousedown', start);
    }
    window.removeEventListener('mousemove', mv);
    window.removeEventListener('mouseup', end);
    BG.inputHandlers = null;
  }

  // ==========================================================================
  // 9. 게임 루프
  // ==========================================================================
  function gameLoop(now) {
    if (BG.gameOver) return;
    const dt = Math.min(0.05, (now - BG.lastFrameTime) / 1000);
    BG.lastFrameTime = now;

    // --- 스폰 ---
    if (now - BG.lastBananaSpawn > BG.cfg.bananaInterval) {
      spawnBananaWave();
      BG.lastBananaSpawn = now;
    }
    if (now - BG.lastCoconutFire > 1200 && BG.coconutsRemaining > 0 && !BG.bossDead) {
      fireCoconut();
      BG.lastCoconutFire = now;
    }

    // --- 바나나 업데이트 ---
    for (let i = BG.bananas.length - 1; i >= 0; i--) {
      const b = BG.bananas[i];
      b.y += b.speed * dt;
      b.el.style.top = b.y + 'px';

      // 피격 판정 - 바나나 크기별로 히트박스 다름
      //  x: 플레이어 중심 ±20 + 바나나 반지름(size*0.35)
      //  y: 바나나 하단이 플레이어 라인에 닿을 때
      if (!b.hit) {
        const bananaBottom = b.y + b.size * 0.5;
        const bananaTop = b.y - b.size * 0.5;
        if (bananaBottom >= BG.playerY - 10 && bananaTop <= BG.playerY + 25) {
          const hitDx = 20 + b.size * 0.35;
          if (Math.abs(b.x - BG.playerX) < hitDx) {
            b.hit = true;
            b.el.remove();
            BG.bananas.splice(i, 1);
            playerTakeDamage();
            continue;
          }
        }
      }
      // 화면 밖 제거 (큰 바나나는 더 아래까지 가야 완전히 벗어남)
      if (b.y > BG.fieldH + b.size) {
        b.el.remove();
        BG.bananas.splice(i, 1);
      }
    }

    // --- 코코넛 업데이트 ---
    for (let i = BG.coconuts.length - 1; i >= 0; i--) {
      const c = BG.coconuts[i];
      c.t += dt / c.duration;
      if (c.t >= 1) {
        coconutHitBoss(c);
        c.el.remove();
        BG.coconuts.splice(i, 1);
        continue;
      }
      const t = c.t;
      const x = lerp(c.sx, c.ex, t);
      const y = lerp(c.sy, c.ey, t) - c.arc * Math.sin(Math.PI * t);
      const scale = lerp(1.0, 0.4, t); // 멀리 날아갈수록 작아짐 (원근감)
      c.el.style.left = x + 'px';
      c.el.style.top = y + 'px';
      c.el.style.transform = `translate(-50%, -50%) rotate(${(t * 720).toFixed(0)}deg) scale(${scale.toFixed(2)})`;
    }

    // --- 종료 조건 ---
    if (BG.bossHp <= 0 && !BG.bossDead) {
      BG.bossDead = true;
      audio.bossDefeat();
      // 보스 상자 보상 & 팝업 추가 (다른 팝업들 다음에 나타나게 약간 딜레이)
      addReward('clear');
      setTimeout(() => { showTierPopup('clear'); flashHpBar(); }, 300);
      // 날아가는 코코넛 정리
      BG.coconuts.forEach(c => c.el.remove());
      BG.coconuts = [];
      BG.bossEl.classList.add('defeated');
      setTimeout(() => endGame('clear'), 1800);
      return;
    }
    if (BG.playerHp <= 0) {
      endGame('dead');
      return;
    }
    if (BG.coconutsRemaining <= 0 && BG.coconuts.length === 0 && !BG.bossDead && !BG.endingTimer) {
      // 공격 기회 소진 — 마지막 데미지 팝업을 보여준 뒤 종료
      BG.endingTimer = setTimeout(() => {
        BG.endingTimer = null;
        endGame('outOfCoconuts');
      }, 800);
    }

    BG.loopId = requestAnimationFrame(gameLoop);
  }

  // ==========================================================================
  // 10. 바나나 스폰
  // ==========================================================================
  function spawnBananaWave() {
    const base = BG.cfg.bananaWaveMax;
    const count = Math.max(1, Math.round(rand(Math.max(1, base - 1), base)));
    // x 분포: 겹침 최소화
    const margin = 20;
    const usable = BG.fieldW - margin * 2;
    const xs = [];
    for (let i = 0; i < count; i++) {
      let x, tries = 0;
      do {
        x = margin + rand(0, usable);
        tries++;
      } while (tries < 5 && xs.some(px => Math.abs(px - x) < 65));
      xs.push(x);
    }
    xs.forEach((x, i) => {
      const delay = i * rand(60, 180);
      setTimeout(() => {
        if (BG.gameOver || !BG.field) return;
        spawnBanana(x);
      }, delay);
    });
  }

  // 바나나 크기 풀 (px). 작은 것일수록 자주 등장, 큰 것은 드물게
  const BANANA_SIZES = [
    { size: 40,  weight: 35 },
    { size: 52,  weight: 35 },
    { size: 100, weight: 20 },
    { size: 150, weight: 10 },
  ];
  function pickBananaSize() {
    let total = 0;
    for (const b of BANANA_SIZES) total += b.weight;
    let r = Math.random() * total;
    for (const b of BANANA_SIZES) {
      r -= b.weight;
      if (r <= 0) return b.size;
    }
    return BANANA_SIZES[0].size;
  }

  function spawnBanana(x) {
    const size = pickBananaSize();
    const el = document.createElement('div');
    el.className = 'banana';
    el.textContent = '🍌';
    el.style.fontSize = size + 'px';
    el.style.left = x + 'px';
    el.style.top = (-size / 2 - 10) + 'px'; // 크기에 맞게 시작 y 조정
    BG.field.appendChild(el);
    // 큰 바나나는 살짝 느리게 (무게감)
    const speedMul = lerp(1.0, 0.8, (size - 40) / 110);
    BG.bananas.push({
      el, x,
      y: -size / 2 - 10,
      size,
      speed: BG.cfg.bananaSpeed * rand(0.9, 1.15) * speedMul,
      hit: false,
    });
  }

  // ==========================================================================
  // 11. 코코넛 발사 & 명중
  // ==========================================================================
  function fireCoconut() {
    BG.coconutsRemaining--;
    BG.coconutsUsed++;
    BG.cocoCountEl.textContent = BG.coconutsRemaining;
    audio.coconut();

    // 데미지 계산 (크리 상한 50%)
    const critRate = Math.min(BG.crit, 50) / 100;
    const isCrit = Math.random() < critRate;
    const dmg = isCrit ? Math.round(BG.atk * 2) : BG.atk;

    const el = document.createElement('div');
    el.className = 'coconut';
    el.textContent = '🥥';
    const startY = BG.playerY + 5; // 플레이어 어깨/손 높이
    el.style.left = BG.playerX + 'px';
    el.style.top = startY + 'px';
    BG.field.appendChild(el);

    BG.coconuts.push({
      el,
      t: 0,
      duration: 0.55,
      sx: BG.playerX,
      sy: startY,
      ex: BG.bossCx + rand(-30, 30),
      ey: BG.bossCy + rand(-10, 20),
      arc: 90 + rand(-10, 10),
      dmg, isCrit,
    });
  }

  function coconutHitBoss(c) {
    if (BG.bossDead) return;
    BG.bossHp = Math.max(0, BG.bossHp - c.dmg);
    updateBossHpBar();

    // 효과음 (크리/일반 구분)
    if (c.isCrit) audio.crit();
    else audio.hit();

    // 연출
    showDamagePopup(c.ex, c.ey, c.dmg, c.isCrit);
    showImpactRing(c.ex, c.ey, c.isCrit);
    if (c.isCrit) showCritFlash(c.ex, c.ey);

    // 보스 흔들림
    BG.bossEl.classList.remove('hit');
    void BG.bossEl.offsetWidth;
    BG.bossEl.classList.add('hit');

    // 페이즈 전환 체크
    checkTierTransition();
  }

  function updateBossHpBar() {
    const visualPct = hpToVisualPct(BG.bossHp);
    BG.bossHpEmpty.style.width = (100 - visualPct) + '%';
  }

  // 구간 정보 (팝업 메시지에 표시될 텍스트 + 색상)
  const TIER_INFO = {
    normal: { text: '일반 상자 획득!', color: '#e6e6ea' },
    good:   { text: '고급 상자 획득!', color: '#4ade80' },
    rare:   { text: '희귀 상자 획득!', color: '#3b82f6' },
    hero:   { text: '영웅 상자 획득!', color: '#c084fc' },
    clear:  { text: '보스 상자 획득!', color: '#fbbf24' },
  };

  function checkTierTransition() {
    // HP 기준으로 현재까지 획득했어야 할 티어 인덱스 계산
    let targetIndex = 0;
    for (const t of TIER_TRIGGERS) {
      if (BG.bossHp <= t.hpBelow) targetIndex++;
      else break;
    }
    // 한 방에 여러 구간을 넘을 수 있으므로 순차적으로 보상 추가 (스태거 팝업)
    let delay = 0;
    while (BG.tierIndex < targetIndex) {
      const trigger = TIER_TRIGGERS[BG.tierIndex];
      BG.tierIndex++;
      if (trigger) {
        addReward(trigger.tier);
        const d = delay;
        const tierName = trigger.tier;
        setTimeout(() => {
          showTierPopup(tierName);
          flashHpBar();
        }, d);
        delay += 480;
      }
    }

    // 배경 페이즈 (티어 인덱스에 매핑). 보스 스케일도 함께 bump.
    //  tierIndex 0 → phase 1, 1 → 2, 2 → 3, 3~4 → 4
    const newPhase = Math.min(4, 1 + BG.tierIndex);
    if (newPhase !== BG.phase) {
      BG.phase = newPhase;
      BG.overlay.className = 'phase-' + newPhase;
      const bumpedScale = getBossScale(BG.zone) * (1 + (newPhase - 1) * 0.055);
      BG.bossEl.style.setProperty('--bscale', bumpedScale);
    }
  }

  function flashHpBar() {
    const bar = BG.overlay && BG.overlay.querySelector('.boss-hp-bar');
    if (!bar) return;
    bar.classList.remove('flash');
    void bar.offsetWidth; // reflow to restart animation
    bar.classList.add('flash');
    setTimeout(() => bar.classList.remove('flash'), 950);
  }

  function addReward(tier) {
    const rates = getDropRates(BG.zone, tier);
    const grade = rollGrade(rates);
    let equipment;
    if (typeof generateEquipment === 'function') {
      try {
        equipment = generateEquipment(grade);
      } catch (err) {
        console.error('[boss-mini] generateEquipment:', err);
        equipment = { grade, name: gradeKorean(grade) + ' 장비' };
      }
    } else {
      equipment = { grade, name: gradeKorean(grade) + ' 장비' };
    }
    BG.rewards.push({ tier, grade, equipment });
  }

  function showTierPopup(tier) {
    const info = TIER_INFO[tier];
    if (!info || !BG.field) return;
    audio.tierReward(tier);
    const el = document.createElement('div');
    el.className = 'tier-popup';
    el.style.setProperty('--pc', info.color);
    el.textContent = info.text;
    BG.field.appendChild(el);
    setTimeout(() => el.remove(), 1050);
  }

  function showDamagePopup(x, y, dmg, isCrit) {
    const el = document.createElement('div');
    el.className = 'dmg-popup' + (isCrit ? ' crit' : '');
    el.textContent = (isCrit ? '💥 ' : '') + dmg.toLocaleString();
    el.style.left = (x + rand(-18, 18)) + 'px';
    el.style.top = y + 'px';
    BG.field.appendChild(el);
    setTimeout(() => el.remove(), isCrit ? 1100 : 950);
  }

  function showImpactRing(x, y, isCrit) {
    const el = document.createElement('div');
    el.className = 'impact-ring' + (isCrit ? ' crit' : '');
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    BG.field.appendChild(el);
    setTimeout(() => el.remove(), 560);
  }

  function showCritFlash(x, y) {
    const el = document.createElement('div');
    el.className = 'crit-flash';
    el.style.setProperty('--fx', ((x / BG.fieldW) * 100) + '%');
    el.style.setProperty('--fy', ((y / BG.fieldH) * 100) + '%');
    BG.field.appendChild(el);
    setTimeout(() => el.remove(), 340);
  }

  // ==========================================================================
  // 12. 플레이어 피격
  // ==========================================================================
  function playerTakeDamage() {
    const now = performance.now();
    if (now < BG.invulnUntil) return;
    BG.invulnUntil = now + 500;
    audio.hurt();

    // 데미지: (maxHp × 0.28) × (1 + zone × 0.05) × 500 / (500 + def) × zoneBananaMul
    const raw = BG.playerMaxHpSnapshot * 0.28
              * (1 + BG.zone * 0.05)
              * 500 / (500 + BG.def);
    const dmg = Math.max(1, Math.round(raw * BG.cfg.bananaDmgMul));
    BG.playerHp = Math.max(0, BG.playerHp - dmg);

    // HP 바 업데이트
    const pct = (BG.playerHp / BG.playerMaxHpSnapshot) * 100;
    BG.playerHpFill.style.width = pct + '%';
    BG.playerHpFill.classList.remove('low', 'crit');
    if (pct <= 25) BG.playerHpFill.classList.add('crit');
    else if (pct <= 50) BG.playerHpFill.classList.add('low');
    BG.playerHpText.textContent = `${parseFloat(BG.playerHp.toFixed(2))}/${BG.playerMaxHpSnapshot}`;

    // 피격 이펙트
    BG.playerEl.classList.remove('hit');
    void BG.playerEl.offsetWidth;
    BG.playerEl.classList.add('hit');
  }

  // ==========================================================================
  // 13. 게임 종료
  // ==========================================================================
  function endGame(reason) {
    if (BG.gameOver) return;
    BG.gameOver = true;
    if (BG.loopId) cancelAnimationFrame(BG.loopId);
    if (BG.resizeHandler) window.removeEventListener('resize', BG.resizeHandler);
    teardownInput();

    // 화면 정리
    BG.bananas.forEach(b => b.el.remove());
    BG.bananas = [];
    if (reason !== 'clear') {
      BG.coconuts.forEach(c => c.el.remove());
      BG.coconuts = [];
    }

    // 결과 판정 - 메시지 최소화
    let outcome = 'lose';
    let message = '';
    let penalty = '';

    if (reason === 'dead') {
      // 패배 패널티: 본게임 HP -20
      if (typeof G !== 'undefined' && typeof G.hp === 'number') {
        G.hp = Math.max(0, G.hp - 20);
      }
      penalty = `코코넛 ${BG.coconutsAvailable}개 소모 · HP -20`;
      if (BG.rewards.length > 0) {
        outcome = 'win'; // 쓰러졌어도 보상 있으면 보상 화면
        message = `총 ${BG.rewards.length}개 상자 획득!`;
      } else {
        outcome = 'lose';
        message = '';
      }
    } else if (BG.rewards.length > 0) {
      outcome = 'win';
      message = `총 ${BG.rewards.length}개 상자 획득!`;
    } else {
      outcome = 'lose';
      message = '';
    }

    // 인벤토리 배치 추가 (결과 화면 진입 전에 확정, 패배 시에도 기획득 상자는 지급)
    if (BG.rewards.length > 0 && typeof addToInventory === 'function') {
      BG.rewards.forEach(r => {
        if (r.equipment) {
          try { addToInventory(r.equipment); }
          catch (e) { console.error('[boss-mini] addToInventory:', e); }
        }
      });
    }

    // 상태 저장
    if (typeof saveState === 'function') {
      try { saveState(); } catch (e) { console.error('[boss-mini] saveState:', e); }
    }

    showResultScreen(outcome, message, penalty, reason);
  }

  // ==========================================================================
  // 14. 결과 화면 (상자 카드 플립 공개)
  // ==========================================================================
  // 박스 카드 전면(닫힌 상태) 티어별 정보 - 등급별 그라디언트 & 글로우
  const BOX_VISUAL = {
    normal: {
      emoji: '🎁', label: '일반 상자',
      bg1: '#d0d4de', bg2: '#5a5e68',
      border: '#e8eaf0', glow: 'rgba(200,204,212,0.55)',
    },
    good: {
      emoji: '📦', label: '고급 상자',
      bg1: '#5eea9d', bg2: '#177040',
      border: '#8cffc0', glow: 'rgba(94,234,157,0.65)',
    },
    rare: {
      emoji: '💎', label: '희귀 상자',
      bg1: '#5ba4ff', bg2: '#1a4ba8',
      border: '#8ec2ff', glow: 'rgba(91,164,255,0.65)',
    },
    hero: {
      emoji: '🔮', label: '영웅 상자',
      bg1: '#c78aff', bg2: '#5a1a90',
      border: '#dca8ff', glow: 'rgba(199,138,255,0.65)',
    },
    clear: {
      emoji: '🏆', label: '보스 상자',
      bg1: '#ffd54f', bg2: '#a66e0a',
      border: '#ffe47f', glow: 'rgba(255,213,79,0.7)',
    },
  };

  // 박스별 가능 등급 표기
  function getGradeRangeText(zone, tier) {
    if (zone >= 9) return '영웅~신화';
    const ranges = {
      normal: '일반~희귀',
      good:   '고급~영웅',
      rare:   '희귀~전설',
      hero:   '영웅~신화',
      clear:  '영웅~신화',
    };
    return ranges[tier] || '';
  }

  const HIGH_GRADES = new Set(['hero', 'legend', 'myth']);
  const CELEBRATION_EMOJIS = ['⭐', '✨', '🌟', '💫', '⭐', '✨'];

  // 상자 탭 시 황금 연출 (영웅 이상 등급일 때만)
  function triggerGoldCelebration(card) {
    audio.gold();

    const rect = card.getBoundingClientRect();
    const overlayRect = BG.overlay.getBoundingClientRect();
    const cx = rect.left + rect.width / 2 - overlayRect.left;
    const cy = rect.top + rect.height / 2 - overlayRect.top;

    // 전체 화면 황금 플래시
    const flash = document.createElement('div');
    flash.className = 'gold-flash';
    BG.overlay.appendChild(flash);
    setTimeout(() => flash.remove(), 820);

    // 링 2개 (시차)
    [0, 260].forEach(d => {
      setTimeout(() => {
        if (!BG.overlay) return;
        const ring = document.createElement('div');
        ring.className = 'gold-ring';
        ring.style.left = cx + 'px';
        ring.style.top = cy + 'px';
        BG.overlay.appendChild(ring);
        setTimeout(() => ring.remove(), 1000);
      }, d);
    });

    // 별 파티클 많이 (사방으로)
    const particleCount = 24;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 + rand(-0.15, 0.15);
      const dist = 90 + Math.random() * 70;
      const p = document.createElement('div');
      p.className = 'gold-particle';
      p.textContent = CELEBRATION_EMOJIS[i % CELEBRATION_EMOJIS.length];
      p.style.setProperty('--tx', (Math.cos(angle) * dist) + 'px');
      p.style.setProperty('--ty', (Math.sin(angle) * dist) + 'px');
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      p.style.animationDelay = (Math.random() * 0.25) + 's';
      p.style.fontSize = (16 + Math.random() * 10) + 'px';
      BG.overlay.appendChild(p);
      setTimeout(() => p.remove(), 1500);
    }
  }

  function showResultScreen(outcome, message, penalty, reason) {
    const delay = (outcome === 'win' && BG.bossHp <= 0) ? 200 : 400;
    setTimeout(() => {
      BG.overlay.className = '';

      let title, cls;
      if (outcome === 'win') {
        // 승리 타이틀 "전투 종료!"로 통일 (보스 처치는 여전히 "완벽 승리!")
        if (BG.bossHp <= 0) { title = '🎉 완벽 승리!'; }
        else { title = '⚔️ 전투 종료!'; }
        cls = 'win';
      } else {
        title = (reason === 'dead') ? '💀 패배' : '😞 공략 실패';
        cls = 'lose';
      }

      // 상자 카드 HTML
      let boxesHtml = '';
      let hintHtml = '';
      if (BG.rewards.length > 0) {
        const cards = BG.rewards.map((r, idx) => {
          const vis = BOX_VISUAL[r.tier] || BOX_VISUAL.normal;
          const eq = r.equipment || {};
          const g = eq.grade || r.grade || 'good';
          const gcol = gradeColor(g);
          const partTxt = eq.part ? partKorean(eq.part) : '';
          const nameTxt = eq.name || (gradeKorean(g) + ' 장비');
          const rangeTxt = getGradeRangeText(BG.zone, r.tier);
          const frontStyle = `--bg1:${vis.bg1}; --bg2:${vis.bg2}; --border:${vis.border}; --glow:${vis.glow}`;
          return `
            <div class="box-card" data-idx="${idx}">
              <div class="box-face box-front" style="${frontStyle}">
                <div class="box-emoji">${vis.emoji}</div>
                <div class="box-label">${vis.label}</div>
                <div class="box-range">${rangeTxt}</div>
              </div>
              <div class="box-face box-back" style="--gcolor:${gcol}; --gglow:${gcol}99">
                <div class="grade">${gradeKorean(g)}</div>
                <div class="name">${nameTxt}</div>
                ${partTxt ? `<div class="part">${partTxt}</div>` : ''}
              </div>
            </div>
          `;
        }).join('');
        boxesHtml = `<div class="boxes-grid">${cards}</div>`;
        hintHtml = `<div class="result-hint" id="result-hint">상자를 터치하여 보상을 획득하세요!</div>`;
      }

      // 메시지/패널티 영역
      let summaryHtml = '';
      if (message) summaryHtml += `<div class="result-summary">${message}</div>`;
      if (penalty) summaryHtml += `<div class="result-penalty">${penalty}</div>`;

      const totalBoxes = BG.rewards.length;
      const btnDisabled = totalBoxes > 0; // 상자가 있으면 전부 열어야 활성화
      const hpDeadNotice = (reason === 'dead')
        ? `<div style="font-size:12px;font-weight:700;color:#ff8888;text-align:center;
            background:rgba(255,50,50,.12);border:1px solid rgba(255,80,80,.3);
            border-radius:8px;padding:7px 12px;margin-bottom:6px;">
            💀 캐릭터 체력이 0이 되었습니다.
          </div>` : '';
      BG.overlay.innerHTML = `
        <div class="bg-screen bg-result">
          <div class="result-title ${cls}">${title}</div>
          ${hpDeadNotice}
          ${summaryHtml}
          ${boxesHtml}
          ${hintHtml}
          <button class="bg-btn${btnDisabled ? ' disabled' : ''}" id="bg-close" ${btnDisabled ? 'disabled' : ''} style="margin-top: 6px;">🏝️ 생존 계속하기</button>
        </div>
      `;

      const btn = BG.overlay.querySelector('#bg-close');
      const hintEl = BG.overlay.querySelector('#result-hint');
      let openedCount = 0;

      // 카드 탭 처리 - 영웅 이상 등급이면 황금 연출 2초 뒤 플립
      BG.overlay.querySelectorAll('.box-card').forEach(card => {
        card.addEventListener('click', () => {
          if (card.classList.contains('opened') || card.classList.contains('revealing')) return;

          const idx = parseInt(card.dataset.idx);
          const reward = BG.rewards[idx];
          const grade = (reward && reward.equipment && reward.equipment.grade) || (reward && reward.grade);
          const isHighGrade = HIGH_GRADES.has(grade);

          const afterOpen = () => {
            openedCount++;
            if (openedCount >= totalBoxes) {
              btn.disabled = false;
              btn.classList.remove('disabled');
              if (hintEl) {
                hintEl.textContent = '🎒 장비 획득! 가방을 확인하세요';
                hintEl.classList.add('done');
              }
              // 광고 버튼 표시
              const bossAdBtn = document.createElement('button');
              bossAdBtn.style.cssText = `width:100%;padding:11px;border-radius:10px;font-size:13px;font-weight:700;
                background:linear-gradient(135deg,#16a34a,#15803d);border:none;color:white;cursor:pointer;
                box-shadow:0 4px 15px rgba(255,100,0,.4);margin-top:8px;`;
              bossAdBtn.innerHTML = '📺 광고 시청 - 장비 상자 1개 추가';
              bossAdBtn.onclick = () => {
                bossAdBtn.disabled = true;
                bossAdBtn.style.opacity = '0.5';
                bossAdBtn.textContent = '✅ 추가 장비 획득됨';
                if (typeof generateEquipment === 'function' && typeof addToInventory === 'function') {
                  const grade = BG.zone >= 8 ? 'legendary' : BG.zone >= 5 ? 'epic' : 'rare';
                  const extra = generateEquipment(grade);
                  addToInventory(extra);
                  if (typeof showAdRewardPopup === 'function') {
                    const gName = {legendary:'전설',epic:'영웅',rare:'희귀'}[grade]||grade;
                    showAdRewardPopup(`🎁 ${gName} 장비 획득!`, '장비가 가방으로 지급되었습니다');
                  }
                }
              };
              btn.parentNode.insertBefore(bossAdBtn, btn);
            }
          };

          if (isHighGrade) {
            card.classList.add('revealing');
            triggerGoldCelebration(card);
            // 1.2초 뒤: 카드 흔들림
            setTimeout(() => card.classList.add('shaking'), 1200);
            // 2초 뒤: 흔들림 멈추고 플립
            setTimeout(() => {
              card.classList.remove('shaking');
              card.classList.remove('revealing');
              requestAnimationFrame(() => {
                card.classList.add('opened');
              });
              audio.boxOpen();
              afterOpen();
            }, 2000);
          } else {
            audio.boxOpen();
            card.classList.add('opened');
            afterOpen();
          }
        });
      });

      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        audio.click();
        finish(outcome === 'win');
      });
    }, delay);
  }

  function partKorean(p) {
    return ({
      weapon: '무기', head: '투구', chest: '갑옷', shoulder: '어깨',
      cape: '망토', leg: '하의', hand: '장갑', ring: '반지',
      necklace: '목걸이', earring: '귀걸이',
    })[p] || p;
  }

  // ==========================================================================
  // 15. 종료 & 정리
  // ==========================================================================
  function finish(won) {
    cleanup();
    if (typeof _bossDone === 'function') {
      _bossDone(won);
    }
  }

  function cleanup() {
    if (BG.loopId) cancelAnimationFrame(BG.loopId);
    if (BG.countdownTimer) clearInterval(BG.countdownTimer);
    if (BG.endingTimer) clearTimeout(BG.endingTimer);
    if (BG.resizeHandler) window.removeEventListener('resize', BG.resizeHandler);
    teardownInput();
    const overlay = document.getElementById('boss-overlay');
    if (overlay) overlay.remove();
    BG = {};
  }
})();