import { state } from './constants.js';

export function spawnParticles(x, y, kind, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = 2 + Math.random() * 6;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - (kind === 'bubble' ? 2.5 : 1.5),
      size: kind === 'bubble' ? 4 + Math.random() * 6 : 3 + Math.random() * 4,
      life: 22 + Math.random() * 20,
      maxLife: 42,
      kind
    });
  }
}

export function spawnCallout(x, y, text, color = '#fde047') {
  state.callouts.push({
    x,
    y,
    vy: -1.1,
    text,
    color,
    life: 44,
    maxLife: 44
  });
}

export function updateParticles() {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === 'water' || p.kind === 'spark') p.vy += 0.25;
    if (p.kind === 'bubble' || p.kind === 'smoke') p.vy -= 0.05;
    p.life--;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.skidMarks.length - 1; i >= 0; i--) {
    state.skidMarks[i].life--;
    if (state.skidMarks[i].life <= 0) state.skidMarks.splice(i, 1);
  }
  for (let i = state.callouts.length - 1; i >= 0; i--) {
    const c = state.callouts[i];
    c.y += c.vy;
    c.vy *= 0.94;
    c.life--;
    if (c.life <= 0) state.callouts.splice(i, 1);
  }
}

export function drawCallouts(c) {
  for (const item of state.callouts) {
    const alpha = Math.min(1, item.life / (item.maxLife * 0.45));
    c.save();
    c.globalAlpha = Math.max(0, alpha);
    c.font = '900 20px Rubik, sans-serif';
    c.textAlign = 'center';
    c.lineWidth = 4;
    c.strokeStyle = 'rgba(2, 6, 23, 0.9)';
    c.strokeText(item.text, item.x, item.y);
    c.fillStyle = item.color;
    c.fillText(item.text, item.x, item.y);
    c.restore();
  }
}

export function drawParticles(c) {
  for (const p of state.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    c.save();
    c.globalAlpha = alpha;
    if (p.kind === 'water') {
      c.fillStyle = '#38bdf8';
      c.beginPath();
      c.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      c.fill();
    } else if (p.kind === 'bubble') {
      c.strokeStyle = '#e0f2fe';
      c.fillStyle = 'rgba(224, 242, 254, 0.55)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else if (p.kind === 'smoke' || p.kind === 'dust') {
      c.fillStyle = p.kind === 'smoke' ? '#cbd5e1' : '#94a3b8';
      c.beginPath();
      c.arc(p.x, p.y, p.size * 1.4, 0, Math.PI * 2);
      c.fill();
    } else {
      c.fillStyle = '#facc15';
      c.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    }
    c.restore();
  }
}
