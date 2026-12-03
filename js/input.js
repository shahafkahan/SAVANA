import { state } from './constants.js';
import { sound } from './sound.js';

const activeTouches = new Map();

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
    easy: { aggro: 0.025, blockChance: 0.15 },
    medium: { aggro: 0.055, blockChance: 0.35 },
    hard: { aggro: 0.095, blockChance: 0.62 }
  }[state.difficulty];

  const dist = p1.x - p2.x;
  const absDist = Math.abs(dist);

  if (p1.attack && absDist < 145 && Math.random() < diffCfg.blockChance) {
    inp.block = true;
    return inp;
  }
  if (absDist > 115) {
    if (dist > 0) inp.right = true;
    else inp.left = true;
  }
  if (p2.special >= 100 && absDist < 240 && Math.random() < diffCfg.aggro * 1.4) {
    inp.special = true;
  } else if (absDist < 130 && Math.random() < diffCfg.aggro) {
    if (Math.random() < 0.6) inp.light = true;
    else inp.heavy = true;
  } else if (Math.random() < 0.008) {
    inp.jump = true;
  }
  return inp;
}
