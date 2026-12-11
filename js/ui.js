import { CHAR_INFO, state } from './constants.js';
import { sound } from './sound.js';
import { drawFighter } from './renderer.js';
import { isCharUnlocked } from './score.js';
import { clearTouchInputs } from './input.js';

let announcementTimeout = null;

export const el = {
  menuScreen: document.getElementById('menuScreen'),
  gameScreen: document.getElementById('gameScreen'),
  canvas: document.getElementById('gameCanvas'),
  btnToggleTouch: document.getElementById('btnToggleTouch'),
  btnMute: document.getElementById('btnMute'),
  btnMenuTop: document.getElementById('btnMenuTop'),
  modeCpu: document.getElementById('modeCpu'),
  modePvp: document.getElementById('modePvp'),
  difficultyWrap: document.getElementById('difficultyWrap'),
  p1CharName: document.getElementById('p1CharName'),
  p2CharName: document.getElementById('p2CharName'),
  p1CharDesc: document.getElementById('p1CharDesc'),
  p2CharDesc: document.getElementById('p2CharDesc'),
  p2Label: document.getElementById('p2Label'),
  previewP1: document.getElementById('previewP1'),
  previewP2: document.getElementById('previewP2'),
  btnStartMatch: document.getElementById('btnStartMatch'),
  hudP1Name: document.getElementById('hudP1Name'),
  hudP2Name: document.getElementById('hudP2Name'),
  hudP1Hp: document.getElementById('hudP1Hp'),
  hudP2Hp: document.getElementById('hudP2Hp'),
  hudP1Sp: document.getElementById('hudP1Sp'),
  hudP2Sp: document.getElementById('hudP2Sp'),
  hudP1Stamina: document.getElementById('hudP1Stamina'),
  hudP2Stamina: document.getElementById('hudP2Stamina'),
  hudP1Rounds: document.getElementById('hudP1Rounds'),
  hudP2Rounds: document.getElementById('hudP2Rounds'),
  hudP1Combo: document.getElementById('hudP1Combo'),
  hudP2Combo: document.getElementById('hudP2Combo'),
  hudP1Score: document.getElementById('hudP1Score'),
  hudP2Score: document.getElementById('hudP2Score'),
  menuHighScore: document.getElementById('menuHighScore'),
  menuTotalScore: document.getElementById('menuTotalScore'),
  menuTotalWins: document.getElementById('menuTotalWins'),
  hudTimer: document.getElementById('hudTimer'),
  hudRoundText: document.getElementById('hudRoundText'),
  announcementBox: document.getElementById('announcementBox'),
  announcementText: document.getElementById('announcementText'),
  matchOverOverlay: document.getElementById('matchOverOverlay'),
  winnerTitle: document.getElementById('winnerTitle'),
  winnerSub: document.getElementById('winnerSub'),
  btnRematch: document.getElementById('btnRematch'),
  btnBackMenu: document.getElementById('btnBackMenu'),
  touchControls: document.getElementById('touchControls'),
  touchSpecialBtn: document.getElementById('touchSpecialBtn')
};

export function resizeCanvas() {
  const rect = el.canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  el.canvas.width = Math.round(rect.width * dpr);
  el.canvas.height = Math.round(rect.height * dpr);
}

export function showAnnouncement(text, duration = 1100) {
  clearTimeout(announcementTimeout);
  el.announcementText.textContent = text;
  el.announcementBox.classList.remove('hidden');
  if (duration > 0) {
    announcementTimeout = setTimeout(() => el.announcementBox.classList.add('hidden'), duration);
  }
}

export function updateHUD() {
  const { p1, p2 } = state;
  if (!p1 || !p2) return;

  el.hudP1Hp.style.width = `${p1.hp}%`;
  el.hudP2Hp.style.width = `${p2.hp}%`;
  el.hudP1Sp.style.width = `${p1.special}%`;
  el.hudP2Sp.style.width = `${p2.special}%`;
  el.hudP1Stamina.style.width = `${p1.stamina}%`;
  el.hudP2Stamina.style.width = `${p2.stamina}%`;
  el.hudP1Stamina.className = `h-full transition-all duration-75 ${p1.exhausted ? 'bg-rose-500 animate-pulse' : (p1.stamina < 30 ? 'bg-amber-400' : 'bg-emerald-400')}`;
  el.hudP2Stamina.className = `h-full transition-all duration-75 ${p2.exhausted ? 'bg-rose-500 animate-pulse' : (p2.stamina < 30 ? 'bg-amber-400' : 'bg-emerald-400')}`;
  el.hudP1Score.textContent = state.p1Score.toLocaleString();
  el.hudP2Score.textContent = state.p2Score.toLocaleString();
  el.hudTimer.textContent = String(Math.ceil(state.timer)).padStart(2, '0');
  el.hudRoundText.textContent = `סיבוב ${state.round}`;

  el.touchSpecialBtn.classList.toggle('special-ready', p1.special >= 100);

  const p1Dots = el.hudP1Rounds.children;
  const p2Dots = el.hudP2Rounds.children;
  for (let i = 0; i < 2; i++) {
    p1Dots[i].className = `w-3 h-3 rounded-full border border-amber-300 ${i < state.p1Wins ? 'bg-amber-400' : 'bg-slate-900/80'}`;
    p2Dots[i].className = `w-3 h-3 rounded-full border border-amber-300 ${i < state.p2Wins ? 'bg-amber-400' : 'bg-slate-900/80'}`;
  }

  if (p1.combo >= 2) {
    el.hudP1Combo.textContent = `${p1.combo}x קומבו!`;
    el.hudP1Combo.classList.remove('hidden');
  } else {
    el.hudP1Combo.classList.add('hidden');
  }
  if (p2.combo >= 2) {
    el.hudP2Combo.textContent = `${p2.combo}x קומבו!`;
    el.hudP2Combo.classList.remove('hidden');
  } else {
    el.hudP2Combo.classList.add('hidden');
  }
}

export function renderPortraits() {
  const c1 = el.previewP1.getContext('2d');
  const c2 = el.previewP2.getContext('2d');
  c1.clearRect(0, 0, 340, 190);
  c2.clearRect(0, 0, 340, 190);

  const dummy1 = { id: 1, type: state.p1Char, x: 170, y: 168, facing: 1, vx: 0, vy: 0, onGround: true, hitstun: 0, blocking: false, attack: null, scrubberActive: false, wheelAngle: 0, animTick: state.bgTime };
  const dummy2 = { id: 2, type: state.p2Char, x: 170, y: 168, facing: -1, vx: 0, vy: 0, onGround: true, hitstun: 0, blocking: false, attack: null, scrubberActive: false, wheelAngle: 0, animTick: state.bgTime };

  drawFighter(c1, dummy1, true);
  drawFighter(c2, dummy2, true);
}

function isLockedForPlayer(playerNum, charKey) {
  if (playerNum === 1) return !isCharUnlocked(charKey);
  return state.mode === 'pvp' && !isCharUnlocked(charKey);
}

export function refreshScoreUI() {
  const stats = state.scoreStats || { highScore: 0, totalScore: 0, wins: 0 };
  el.menuHighScore.textContent = stats.highScore.toLocaleString();
  el.menuTotalScore.textContent = stats.totalScore.toLocaleString();
  el.menuTotalWins.textContent = stats.wins.toLocaleString();
}

export function refreshMenuUI() {
  if (!isCharUnlocked(state.p1Char)) state.p1Char = 'moshiko';
  if (state.mode === 'pvp' && !isCharUnlocked(state.p2Char)) state.p2Char = 'moshiko';

  el.p1CharName.textContent = CHAR_INFO[state.p1Char].name;
  el.p1CharDesc.textContent = CHAR_INFO[state.p1Char].desc;
  el.p2CharName.textContent = CHAR_INFO[state.p2Char].name;
  el.p2CharDesc.textContent = CHAR_INFO[state.p2Char].desc;
  el.p2Label.textContent = state.mode === 'cpu' ? 'מחשב (CPU)' : 'שחקן 2 (P2)';
  el.difficultyWrap.classList.toggle('hidden', state.mode !== 'cpu');

  document.querySelectorAll('.char-btn').forEach((btn) => {
    const pl = Number(btn.dataset.player);
    const ch = btn.dataset.char;
    const info = CHAR_INFO[ch];
    const locked = isLockedForPlayer(pl, ch);
    const selected = !locked && ((pl === 1 && state.p1Char === ch) || (pl === 2 && state.p2Char === ch));

    btn.disabled = locked;
    if (locked) {
      btn.innerHTML = `🔒 ${info.name}<span class="block text-[10px] font-bold text-amber-300/90">${info.unlockScore.toLocaleString()} נק'</span>`;
      btn.className = 'char-btn py-2 rounded-xl font-black text-sm border bg-slate-900/70 text-slate-400 border-slate-700 opacity-60 cursor-not-allowed leading-tight';
    } else {
      btn.textContent = `${info.icon} ${info.name}`;
      btn.className = `char-btn arcade-btn py-2.5 rounded-xl font-black text-sm border ${
        selected
          ? (pl === 1 ? 'bg-sky-500 text-slate-950 border-sky-200' : 'bg-rose-500 text-white border-rose-200')
          : 'bg-slate-800 text-slate-200 border-slate-600'
      }`;
    }
  });
}

export function initUI({ onStartMatch }) {
  const handleResize = () => {
    resizeCanvas();
    if (state.screen === 'game') window.scrollTo(0, 0);
  };
  window.addEventListener('resize', handleResize);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', handleResize);
  }
  window.addEventListener('orientationchange', () => setTimeout(handleResize, 150));

  el.modeCpu.addEventListener('click', () => {
    sound.init(); sound.uiClick();
    state.mode = 'cpu';
    el.modeCpu.className = 'arcade-btn px-4 py-2 rounded-xl font-black text-sm bg-gradient-to-b from-sky-400 to-blue-600 text-slate-950 border border-sky-200';
    el.modePvp.className = 'arcade-btn px-4 py-2 rounded-xl font-black text-sm bg-slate-800 text-slate-200 border border-slate-600';
    refreshMenuUI();
  });

  el.modePvp.addEventListener('click', () => {
    sound.init(); sound.uiClick();
    state.mode = 'pvp';
    el.modePvp.className = 'arcade-btn px-4 py-2 rounded-xl font-black text-sm bg-gradient-to-b from-rose-400 to-red-600 text-white border border-rose-200';
    el.modeCpu.className = 'arcade-btn px-4 py-2 rounded-xl font-black text-sm bg-slate-800 text-slate-200 border border-slate-600';
    refreshMenuUI();
  });

  document.querySelectorAll('.diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.init(); sound.uiClick();
      state.difficulty = btn.dataset.diff;
      document.querySelectorAll('.diff-btn').forEach((b) => {
        b.className = `diff-btn px-3 py-1 rounded-lg text-xs font-bold ${
          b.dataset.diff === state.difficulty ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
        }`;
      });
    });
  });

  document.querySelectorAll('.char-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.init();
      const pl = Number(btn.dataset.player);
      const ch = btn.dataset.char;
      if (isLockedForPlayer(pl, ch)) {
        sound.block();
        return;
      }
      sound.uiClick();
      if (pl === 1) state.p1Char = ch;
      else state.p2Char = ch;
      refreshMenuUI();
    });
  });

  el.btnStartMatch.addEventListener('click', onStartMatch);

  const goToMenu = () => {
    sound.uiClick();
    clearTouchInputs();
    state.screen = 'menu';
    state.phase = 'menu';
    document.documentElement.classList.remove('in-game-lock');
    document.body.classList.remove('in-game');
    el.announcementBox.classList.add('hidden');
    el.matchOverOverlay.classList.add('hidden');
    el.gameScreen.classList.add('hidden');
    el.btnMenuTop.classList.add('hidden');
    el.menuScreen.classList.remove('hidden');
    refreshMenuUI();
    refreshScoreUI();
  };

  // Reliable tap binding that fires immediately on touch (even during multi-touch) as well as mouse/keyboard click
  const bindTap = (btn, handler) => {
    let lastTouchTime = 0;
    btn.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') {
        e.preventDefault();
        lastTouchTime = Date.now();
        handler(e);
      }
    });
    btn.addEventListener('click', (e) => {
      if (Date.now() - lastTouchTime < 450) return;
      handler(e);
    });
  };

  bindTap(el.btnRematch, onStartMatch);
  bindTap(el.btnBackMenu, goToMenu);
  bindTap(el.btnMenuTop, goToMenu);

  bindTap(el.btnToggleTouch, () => {
    sound.init(); sound.uiClick();
    el.touchControls.classList.toggle('hidden');
  });

  bindTap(el.btnMute, () => {
    sound.init();
    sound.muted = !sound.muted;
    el.btnMute.textContent = sound.muted ? '🔇 מושתק' : '🔊 סאונד';
  });

  // Mobile Touch Detection & Landscape-Only Enforcement
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
  if (isTouch) el.touchControls.classList.remove('hidden');

  const rotateOverlay = document.getElementById('rotateOverlay');

  const updateLandscapeLock = () => {
    const isPortrait = window.innerHeight > window.innerWidth;
    const isMobileDevice = isTouch || window.innerWidth <= 767;
    const shouldLock = isPortrait && isMobileDevice;

    state.isPortraitLocked = shouldLock;
    rotateOverlay.classList.toggle('rotate-overlay-hidden', !shouldLock);
    document.documentElement.classList.toggle('portrait-locked', shouldLock);
    document.body.classList.toggle('portrait-locked', shouldLock);

    if (shouldLock) {
      clearTouchInputs();
    } else {
      setTimeout(resizeCanvas, 80);
    }
  };

  window.addEventListener('resize', updateLandscapeLock);
  window.addEventListener('orientationchange', () => setTimeout(updateLandscapeLock, 120));
  updateLandscapeLock();
}
