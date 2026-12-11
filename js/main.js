import { STAGE_W, STAGE_H, state } from './constants.js';
import { sound } from './sound.js';
import { Fighter } from './fighter.js';
import { updateParticles, drawParticles, drawCallouts } from './particles.js';
import { drawArena, drawFighter, drawMatchIntro } from './renderer.js';
import { initInput, getP1Input, getP2Input } from './input.js';
import { el, resizeCanvas, showAnnouncement, updateHUD, renderPortraits, refreshMenuUI, refreshScoreUI, initUI } from './ui.js';
import { loadScoreStats, awardRoundWinPoints, commitMatchScore, isCharUnlocked } from './score.js';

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
  state.callouts = [];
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
  if (!isCharUnlocked(state.p1Char)) state.p1Char = 'moshiko';
  if (state.mode === 'pvp' && !isCharUnlocked(state.p2Char)) state.p2Char = 'moshiko';
  sound.init();
  sound.uiClick();
  state.screen = 'game';
  state.round = 1;
  state.p1Wins = 0;
  state.p2Wins = 0;
  state.p1Score = 0;
  state.p2Score = 0;
  state.p1 = new Fighter(1, state.p1Char, 230, 1);
  state.p2 = new Fighter(2, state.p2Char, STAGE_W - 230, -1);
  el.hudP1Name.textContent = state.p1.name;
  el.hudP2Name.textContent = state.p2.name;
  state.timer = 99;
  state.timerAcc = 0;
  state.particles = [];
  state.skidMarks = [];
  state.callouts = [];
  state.phase = 'matchIntro';
  state.introFrame = 0;
  document.documentElement.classList.add('in-game-lock');
  document.body.classList.add('in-game');
  window.scrollTo(0, 0);
  if (screen.orientation && typeof screen.orientation.lock === 'function') {
    screen.orientation.lock('landscape').catch(() => {});
  }
  el.menuScreen.classList.add('hidden');
  el.gameScreen.classList.remove('hidden');
  el.btnMenuTop.classList.remove('hidden');
  el.matchOverOverlay.classList.add('hidden');
  resizeCanvas();
  updateHUD();
  sound.roundBeep(false);
}

function endRound(winnerId, reason) {
  if (state.phase !== 'fighting') return;
  state.phase = 'roundOver';
  state.slowMo = 42;
  sound.koExplosion();
  showAnnouncement(reason, 1400);

  if (winnerId === 1) state.p1Wins++;
  else if (winnerId === 2) state.p2Wins++;
  awardRoundWinPoints(winnerId, state.timer);
  updateHUD();

  setTimeout(() => {
    if (state.screen !== 'game') return;
    if (state.p1Wins >= 2 || state.p2Wins >= 2) {
      state.phase = 'matchOver';
      const matchWinnerId = state.p1Wins >= 2 ? 1 : 2;
      const champ = matchWinnerId === 1 ? state.p1 : state.p2;
      const { isNewHighScore, matchScore, stats } = commitMatchScore(matchWinnerId);
      refreshScoreUI();
      el.winnerTitle.textContent = `${champ.name} ניצח!`;
      el.winnerSub.textContent = `תוצאה: ${state.p1Wins} - ${state.p2Wins} | ניקוד: ${matchScore.toLocaleString()}${isNewHighScore ? ' 🏆 שיא חדש!' : ` (שיא: ${stats.highScore.toLocaleString()})`}`;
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
  if (state.isPortraitLocked) return;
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
    if (state.phase === 'matchIntro') {
      state.introFrame++;
      p1.animTick++;
      p2.animTick++;
      if (state.introFrame === 68) sound.roundBeep(false);
      else if (state.introFrame === 132) sound.roundBeep(true);
      else if (state.introFrame >= 165) {
        startRound();
      }
    } else if (state.phase === 'fighting') {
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

  if (state.phase === 'matchIntro') {
    drawMatchIntro(ctx, p1, p2, state.introFrame);
  } else {
    drawArena(ctx);
    drawFighter(ctx, p1);
    drawFighter(ctx, p2);
    drawParticles(ctx);
    drawCallouts(ctx);
  }
  ctx.restore();
}

function boot() {
  state.scoreStats = loadScoreStats();
  initInput();
  initUI({ onStartMatch: startMatch });
  refreshMenuUI();
  refreshScoreUI();
  renderPortraits();
  resizeCanvas();
  gameLoop();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
