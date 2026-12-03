import { STAGE_W, STAGE_H, state } from './constants.js';
import { sound } from './sound.js';
import { Fighter } from './fighter.js';
import { updateParticles, drawParticles } from './particles.js';
import { drawArena, drawFighter } from './renderer.js';
import { initInput, getP1Input, getP2Input } from './input.js';
import { el, resizeCanvas, showAnnouncement, updateHUD, renderPortraits, refreshMenuUI, initUI } from './ui.js';

const ctx = el.canvas.getContext('2d');

function startRound() {
  state.p1 = new Fighter(1, state.p1Char, 230, 1);
  state.p2 = new Fighter(2, state.p2Char, STAGE_W - 230, -1);
  el.hudP1Name.textContent = state.p1.name;
  el.hudP2Name.textContent = state.p2.name;
  state.timer = 99;
  state.timerAcc = 0;
  state.particles = [];
  state.skidMarks = [];
  state.phase = 'intro';
  el.matchOverOverlay.classList.add('hidden');
  updateHUD();

  sound.roundBeep(false);
  showAnnouncement(`סיבוב ${state.round}`, 900);
  setTimeout(() => {
    if (state.screen !== 'game') return;
    sound.roundBeep(true);
    showAnnouncement('קרב!', 700);
    state.phase = 'fighting';
  }, 950);
}

function startMatch() {
  sound.init();
  sound.uiClick();
  state.screen = 'game';
  state.round = 1;
  state.p1Wins = 0;
  state.p2Wins = 0;
  document.body.classList.add('in-game');
  el.menuScreen.classList.add('hidden');
  el.gameScreen.classList.remove('hidden');
  el.btnMenuTop.classList.remove('hidden');
  resizeCanvas();
  startRound();
}

function endRound(winnerId, reason) {
  if (state.phase !== 'fighting') return;
  state.phase = 'roundOver';
  state.slowMo = 42;
  sound.koExplosion();
  showAnnouncement(reason, 1400);

  if (winnerId === 1) state.p1Wins++;
  else if (winnerId === 2) state.p2Wins++;
  updateHUD();

  setTimeout(() => {
    if (state.screen !== 'game') return;
    if (state.p1Wins >= 2 || state.p2Wins >= 2) {
      state.phase = 'matchOver';
      const champ = state.p1Wins >= 2 ? state.p1 : state.p2;
      el.winnerTitle.textContent = `${champ.name} ניצח!`;
      el.winnerSub.textContent = `תוצאה סופית: ${state.p1Wins} - ${state.p2Wins}`;
      el.matchOverOverlay.classList.remove('hidden');
    } else {
      state.round++;
      startRound();
    }
  }, 1800);
}

state.onEndRound = endRound;

function gameLoop() {
  requestAnimationFrame(gameLoop);
  state.bgTime++;

  if (state.screen === 'menu') {
    renderPortraits();
    return;
  }

  const { p1, p2 } = state;
  if (!p1 || !p2) return;

  if (state.slowMo > 0) {
    state.slowMo--;
    if (state.slowMo % 3 !== 0) return;
  }

  if (state.hitstop > 0) {
    state.hitstop--;
  } else {
    if (state.phase === 'fighting') {
      const p1In = getP1Input();
      const p2In = getP2Input();
      p1.update(p1In, p2);
      p2.update(p2In, p1);

      const minGap = (p1.w + p2.w) * 0.36;
      const dx = p2.x - p1.x;
      if (Math.abs(dx) < minGap && Math.abs(p1.y - p2.y) < 60) {
        const push = (minGap - Math.abs(dx)) * 0.5;
        if (dx >= 0) { p1.x -= push; p2.x += push; }
        else { p1.x += push; p2.x -= push; }
      }

      state.timerAcc++;
      if (state.timerAcc >= 60) {
        state.timerAcc = 0;
        state.timer = Math.max(0, state.timer - 1);
        if (state.timer === 0) {
          const winner = p1.hp >= p2.hp ? 1 : 2;
          endRound(winner, 'נגמר הזמן!');
        }
      }
    }
    updateParticles();
    updateHUD();
  }

  state.justPressed = {};

  const scaleX = el.canvas.width / STAGE_W;
  const scaleY = el.canvas.height / STAGE_H;
  ctx.save();
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    state.shake *= 0.82;
    if (state.shake < 0.5) state.shake = 0;
  }

  drawArena(ctx);
  drawFighter(ctx, p1);
  drawFighter(ctx, p2);

  drawParticles(ctx);
  ctx.restore();
}

window.addEventListener('DOMContentLoaded', () => {
  initInput();
  initUI({ onStartMatch: startMatch });
  refreshMenuUI();
  renderPortraits();
  resizeCanvas();
  gameLoop();
});
