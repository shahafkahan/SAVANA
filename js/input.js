import { state } from './constants.js';
import { sound } from './sound.js';

const activeTouches = new Map();

export function clearTouchInputs() {
  for (const code of activeTouches.values()) {
    state.keys[code] = false;
    const btn = document.querySelector(`.touch-btn[data-key="${code}"]`);
    if (btn) btn.classList.remove('active-press');
  }
  activeTouches.clear();
  document.querySelectorAll('.touch-btn.active-press').forEach((b) => b.classList.remove('active-press'));
}

function updateTouchKey(code, pressed) {
  if (pressed) {
    if (!state.keys[code]) state.justPressed[code] = true;
    state.keys[code] = true;
  } else {
    let stillHeld = false;
    for (const k of activeTouches.values()) {
      if (k === code) { stillHeld = true; break; }
    }
    if (!stillHeld) state.keys[code] = false;
  }
  const btn = document.querySelector(`.touch-btn[data-key="${code}"]`);
  if (btn) btn.classList.toggle('active-press', !!state.keys[code]);
}

export function initInput() {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!state.keys[e.code]) state.justPressed[e.code] = true;
    state.keys[e.code] = true;
  });

  window.addEventListener('keyup', (e) => {
    state.keys[e.code] = false;
  });

  document.querySelectorAll('.touch-btn').forEach((btn) => {
    const code = btn.dataset.key;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sound.init();
      if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId);
      activeTouches.set(e.pointerId, code);
      updateTouchKey(code, true);
    });
    const release = (e) => {
      e.preventDefault();
      const prev = activeTouches.get(e.pointerId);
      activeTouches.delete(e.pointerId);
      if (prev) updateTouchKey(prev, false);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
  });

  const dpadSlideZone = document.getElementById('dpadSlideZone');
  if (dpadSlideZone) {
    dpadSlideZone.addEventListener('pointermove', (e) => {
      const currentKey = activeTouches.get(e.pointerId);
      if (currentKey !== 'KeyA' && currentKey !== 'KeyD') return;
      const rect = dpadSlideZone.getBoundingClientRect();
      const desired = e.clientX < rect.left + rect.width * 0.5 ? 'KeyA' : 'KeyD';
      if (desired !== currentKey) {
        activeTouches.set(e.pointerId, desired);
        updateTouchKey(currentKey, false);
        updateTouchKey(desired, true);
      }
    });
  }

  // Prevent browser double-tap zoom, pinch-zoom, and rubber-band bounce on mobile touch
  const preventTouchDefault = (e) => {
    if (e.cancelable) e.preventDefault();
  };

  ['gesturestart', 'gesturechange', 'gestureend'].forEach((evt) => {
    document.addEventListener(evt, preventTouchDefault, { passive: false });
  });

  document.addEventListener('dblclick', preventTouchDefault, { passive: false });

  // Prevent multi-finger pinch zoom anywhere on the document (except header/overlay action buttons)
  document.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length > 1 && !e.target.closest('header button, #matchOverOverlay button')) {
      preventTouchDefault(e);
    }
  }, { passive: false });

  document.addEventListener('touchmove', (e) => {
    if (e.target.closest('header button, #matchOverOverlay button')) return;
    if (state.screen === 'game' || (e.touches && e.touches.length > 1)) {
      preventTouchDefault(e);
    }
  }, { passive: false });

  // Inside touchControls and gameScreen, suppress native touch scroll/double-tap zoom completely
  // (Pointer events still drive .touch-btn; matchOverOverlay buttons still receive click)
  const touchControls = document.getElementById('touchControls');
  if (touchControls) {
    ['touchstart', 'touchmove', 'touchend'].forEach((evt) => {
      touchControls.addEventListener(evt, preventTouchDefault, { passive: false });
    });
  }

  const gameScreen = document.getElementById('gameScreen');
  if (gameScreen) {
    gameScreen.addEventListener('touchstart', (e) => {
      if (!e.target.closest('#matchOverOverlay button, header button')) {
        preventTouchDefault(e);
      }
    }, { passive: false });
    gameScreen.addEventListener('touchend', (e) => {
      if (!e.target.closest('#matchOverOverlay button, header button')) {
        preventTouchDefault(e);
      }
    }, { passive: false });
  }

  // Prevent rapid double-tap zoom on non-button areas (buttons already use touch-action: manipulation)
  let lastTouchEnd = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 320 && !e.target.closest('button')) {
      preventTouchDefault(e);
    }
    lastTouchEnd = now;
  }, { passive: false });

  window.addEventListener('blur', clearTouchInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTouchInputs();
  });
}

export function getP1Input() {
  return {
    left: !!state.keys['KeyA'],
    right: !!state.keys['KeyD'],
    jump: !!state.justPressed['KeyW'],
    block: !!state.keys['KeyS'],
    light: !!state.justPressed['KeyF'],
    heavy: !!state.justPressed['KeyG'],
    special: !!state.justPressed['KeyH']
  };
}

const cpuBrain = {
  p1BlockFrames: 0,
  retreatFrames: 0,
  blockHoldFrames: 0,
  actionCooldown: 0,
  reactedAttack: null,
  chainedAttack: null
};

export function getP2Input() {
  if (state.mode === 'pvp') {
    return {
      left: !!state.keys['ArrowLeft'],
      right: !!state.keys['ArrowRight'],
      jump: !!state.justPressed['ArrowUp'],
      block: !!state.keys['ArrowDown'],
      light: !!(state.justPressed['KeyJ'] || state.justPressed['Digit1'] || state.justPressed['Numpad1']),
      heavy: !!(state.justPressed['KeyK'] || state.justPressed['Digit2'] || state.justPressed['Numpad2']),
      special: !!(state.justPressed['KeyL'] || state.justPressed['Digit3'] || state.justPressed['Numpad3'])
    };
  }

  const { p1, p2 } = state;
  const inp = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
  const diffCfg = {
    easy: { reactChance: 0.22, parryChance: 0.04, comboChance: 0.25, punishChance: 0.25, pokeRate: 0.025, cooldownMult: 1.8, antiTurtleFrames: 40 },
    medium: { reactChance: 0.45, parryChance: 0.12, comboChance: 0.55, punishChance: 0.50, pokeRate: 0.045, cooldownMult: 1.25, antiTurtleFrames: 26 },
    hard: { reactChance: 0.68, parryChance: 0.25, comboChance: 0.85, punishChance: 0.78, pokeRate: 0.07, cooldownMult: 0.85, antiTurtleFrames: 16 }
  }[state.difficulty];

  const dist = p1.x - p2.x;
  const absDist = Math.abs(dist);
  const moveToward = () => { if (dist > 0) inp.right = true; else inp.left = true; };
  const moveAway = () => { if (dist > 0) inp.left = true; else inp.right = true; };

  if (cpuBrain.actionCooldown > 0) cpuBrain.actionCooldown--;
  if (p1.blocking) cpuBrain.p1BlockFrames++;
  else cpuBrain.p1BlockFrames = 0;

  // 1. Combo chain: roll once per landed Light attack
  if (p2.attack && p2.attack.kind === 'light' && p2.attack.hitApplied && cpuBrain.chainedAttack !== p2.attack) {
    cpuBrain.chainedAttack = p2.attack;
    if (Math.random() < diffCfg.comboChance) {
      if (p2.special >= 100) inp.special = true;
      else if (p2.stamina >= 28) inp.heavy = true;
      return inp;
    }
  }

  // 2. Stamina management: retreat briefly if exhausted or very low on stamina
  if (p2.exhausted || (p2.stamina < 22 && absDist < 180)) {
    cpuBrain.retreatFrames = 22;
  }
  if (cpuBrain.retreatFrames > 0) {
    cpuBrain.retreatFrames--;
    if (absDist < 220) moveAway();
    if (p1.attack && absDist < 145 && !p2.exhausted && cpuBrain.reactedAttack !== p1.attack) {
      cpuBrain.reactedAttack = p1.attack;
      if (Math.random() < diffCfg.reactChance) {
        cpuBrain.blockHoldFrames = 12;
        inp.block = true;
      }
    }
    return inp;
  }

  // 3. Defensive reaction: roll ONCE per incoming P1 attack (prevents 60fps 99% block/parry)
  if (cpuBrain.blockHoldFrames > 0) {
    cpuBrain.blockHoldFrames--;
    inp.block = true;
    return inp;
  }

  if (p1.attack && p1.attack.frame <= p1.attack.hitEnd && absDist < 175 && cpuBrain.reactedAttack !== p1.attack) {
    cpuBrain.reactedAttack = p1.attack;
    if (p1.attack.kind === 'special' && p2.onGround && Math.random() < diffCfg.reactChance * 0.65) {
      inp.jump = true;
      moveAway();
      return inp;
    }
    const roll = Math.random();
    if (roll < diffCfg.parryChance) {
      cpuBrain.blockHoldFrames = 7; // Timed Parry attempt
      inp.block = true;
      return inp;
    }
    if (roll < diffCfg.parryChance + diffCfg.reactChance) {
      cpuBrain.blockHoldFrames = 14;
      inp.block = true;
      return inp;
    }
  }

  // 4. Whiff / Recovery Punish: P1 missed a big swing or is in whiff recovery
  const p1Vulnerable = p1.whiffRecovery > 0 || (p1.attack && p1.attack.frame > p1.attack.hitEnd && !p1.attack.hitApplied);
  if (p1Vulnerable && absDist < 165 && cpuBrain.actionCooldown === 0 && Math.random() < diffCfg.punishChance) {
    if (absDist > 125) moveToward();
    if (p2.special >= 100) inp.special = true;
    else if (p2.stamina >= 28 && absDist < 140) inp.heavy = true;
    else inp.light = true;
    cpuBrain.actionCooldown = Math.round(12 * diffCfg.cooldownMult);
    return inp;
  }

  // 5. Anti-Turtle: If P1 holds block, break their guard with Heavy/Special
  if (cpuBrain.p1BlockFrames > diffCfg.antiTurtleFrames && absDist < 145 && cpuBrain.actionCooldown === 0) {
    if (p2.special >= 100) inp.special = true;
    else if (p2.stamina >= 28) inp.heavy = true;
    cpuBrain.actionCooldown = Math.round(18 * diffCfg.cooldownMult);
    return inp;
  }

  // 6. Footsies / Spacing
  const idealDist = p2.type === 'savana' ? 128 : 108;
  if (absDist > idealDist + 18) {
    moveToward();
  } else if (absDist < idealDist - 35 && Math.random() < 0.35) {
    moveAway();
  }

  // 7. Neutral Offense (when cooldown ready & stamina healthy)
  if (cpuBrain.actionCooldown === 0) {
    if (p2.special >= 100 && absDist < 230 && Math.random() < diffCfg.pokeRate * 1.6) {
      inp.special = true;
      cpuBrain.actionCooldown = Math.round(20 * diffCfg.cooldownMult);
    } else if (absDist < 128 && p2.stamina >= 32 && Math.random() < diffCfg.pokeRate) {
      if (Math.random() < 0.68) inp.light = true;
      else inp.heavy = true;
      cpuBrain.actionCooldown = Math.round(14 * diffCfg.cooldownMult);
    } else if (absDist > 160 && absDist < 260 && p2.onGround && Math.random() < 0.012) {
      inp.jump = true;
      moveToward();
    }
  }

  return inp;
}
