import { STAGE_W, STAGE_H, GROUND_Y, CHAR_INFO, state } from './constants.js';

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r = 0) {
    const rad = Math.min(Number(r) || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    this.moveTo(x + rad, y);
    this.lineTo(x + w - rad, y);
    this.quadraticCurveTo(x + w, y, x + w, y + rad);
    this.lineTo(x + w, y + h - rad);
    this.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    this.lineTo(x + rad, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - rad);
    this.lineTo(x, y + rad);
    this.quadraticCurveTo(x, y, x + rad, y);
    this.closePath();
    return this;
  };
}

export function drawArena(c) {
  const sky = c.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#0f172a');
  sky.addColorStop(0.55, '#1e293b');
  sky.addColorStop(1, '#431407');
  c.fillStyle = sky;
  c.fillRect(0, 0, STAGE_W, GROUND_Y);

  c.fillStyle = '#0b1120';
  const buildings = [
    [20, 180, 75, 245], [105, 130, 90, 295], [210, 200, 80, 225],
    [310, 155, 105, 270], [440, 190, 90, 235], [550, 120, 110, 305],
    [680, 175, 85, 250], [785, 145, 95, 280], [890, 195, 70, 230]
  ];
  for (const [bx, by, bw, bh] of buildings) {
    c.fillRect(bx, by, bw, bh);
    c.fillStyle = 'rgba(250, 204, 21, 0.22)';
    for (let wy = by + 16; wy < GROUND_Y - 50; wy += 24) {
      for (let wx = bx + 12; wx < bx + bw - 14; wx += 20) {
        if ((wx + wy) % 3 !== 0) c.fillRect(wx, wy, 8, 10);
      }
    }
    c.fillStyle = '#0b1120';
  }

  for (const lx of [160, 480, 800]) {
    c.fillStyle = '#334155';
    c.fillRect(lx - 4, 150, 8, GROUND_Y - 150);
    c.fillRect(lx - 4, 150, 34, 6);
    const glow = c.createRadialGradient(lx + 24, 165, 4, lx + 24, 210, 95);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(lx + 24, 210, 95, 0, Math.PI * 2);
    c.fill();
  }

  for (let cx = 0; cx < STAGE_W; cx += 48) {
    c.fillStyle = (cx / 48) % 2 === 0 ? '#dc2626' : '#e2e8f0';
    c.fillRect(cx, GROUND_Y - 12, 48, 12);
  }

  const road = c.createLinearGradient(0, GROUND_Y, 0, STAGE_H);
  road.addColorStop(0, '#334155');
  road.addColorStop(1, '#1e293b');
  c.fillStyle = road;
  c.fillRect(0, GROUND_Y, STAGE_W, STAGE_H - GROUND_Y);

  c.fillStyle = 'rgba(248, 250, 252, 0.35)';
  for (let px = 30; px < STAGE_W; px += 90) {
    c.fillRect(px, GROUND_Y + 34, 48, 6);
  }

  for (const s of state.skidMarks) {
    c.fillStyle = `rgba(15, 23, 42, ${Math.min(0.6, s.life / 90)})`;
    c.fillRect(s.x - 10, GROUND_Y - 3, 20, 5);
  }
}

export function drawMoshiko(c, f, isPreview = false) {
  const t = isPreview ? state.bgTime : f.animTick;
  const moving = !isPreview && Math.abs(f.vx) > 0.6 && f.onGround;
  const inAir = !isPreview && !f.onGround;
  const breath = Math.sin(t * 0.11) * 1.5;
  const walkCycle = moving ? Math.sin(t * 0.34) : 0;
  const bob = moving ? Math.abs(Math.sin(t * 0.34)) * 3.5 : breath;
  const recoil = f.hitstun > 0 ? -0.18 : 0;
  let atkLean = 0;
  if (f.attack && f.attack.kind === 'light') {
    atkLean = Math.sin((f.attack.frame / f.attack.total) * Math.PI) * 0.12;
  } else if (f.attack && f.attack.kind === 'heavy') {
    const p = f.attack.frame / f.attack.total;
    atkLean = p < 0.35 ? -0.22 * (p / 0.35) : 0.22 * Math.sin(((p - 0.35) / 0.65) * Math.PI);
  }
  const lean = f.scrubberActive ? 0.16 : (f.blocking ? -0.06 : (f.attack ? atkLean : (moving ? 0.07 : recoil)));

  c.save();
  c.translate(f.x, f.y);
  c.scale(f.facing, 1);

  if (!isPreview) {
    c.fillStyle = 'rgba(0,0,0,0.44)';
    c.beginPath();
    c.ellipse(0, 4, 40, 10, 0, 0, Math.PI * 2);
    c.fill();
  }

  if (f.hitstun > 0 && t % 4 < 2) c.filter = 'brightness(1.65)';

  const drawLeg = (hipX, hipY, kneeX, kneeY, footX, footY, isBack) => {
    const jeansGrad = c.createLinearGradient(hipX - 10, hipY, footX + 10, footY);
    if (isBack) {
      jeansGrad.addColorStop(0, '#1e293b');
      jeansGrad.addColorStop(0.6, '#172554');
      jeansGrad.addColorStop(1, '#0f172a');
    } else {
      jeansGrad.addColorStop(0, '#1e3a8a');
      jeansGrad.addColorStop(0.5, '#1d4ed8');
      jeansGrad.addColorStop(1, '#172554');
    }
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = jeansGrad;
    c.lineWidth = 17.5;
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(kneeX, kneeY);
    c.stroke();

    c.lineWidth = 13.5;
    c.beginPath();
    c.moveTo(kneeX, kneeY);
    c.lineTo(footX, footY - 8);
    c.stroke();

    c.strokeStyle = isBack ? 'rgba(148, 163, 184, 0.14)' : 'rgba(147, 197, 253, 0.28)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(kneeX - 3, kneeY - 3);
    c.quadraticCurveTo(kneeX + 2, kneeY, kneeX + 5, kneeY + 2);
    c.stroke();

    c.fillStyle = '#0f172a';
    c.fillRect(footX - 7, footY - 12, 14, 3);

    c.save();
    c.translate(footX, footY);
    c.fillStyle = isBack ? '#cbd5e1' : '#f8fafc';
    c.beginPath();
    c.moveTo(-10, -10);
    c.lineTo(5, -11);
    c.quadraticCurveTo(18, -9, 21, -2);
    c.lineTo(-10, -2);
    c.closePath();
    c.fill();

    c.fillStyle = '#0f172a';
    c.fillRect(-10, -9, 5, 6);
    c.fillStyle = '#334155';
    c.fillRect(-2, -8, 9, 3);

    c.strokeStyle = '#94a3b8';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(6, -10); c.lineTo(10, -8);
    c.moveTo(9, -9); c.lineTo(13, -7);
    c.stroke();

    c.fillStyle = '#e2e8f0';
    c.beginPath();
    c.roundRect(-11, -3.5, 33, 4, 1.5);
    c.fill();
    c.fillStyle = '#1e293b';
    c.fillRect(-11, 0, 33, 2);
    c.restore();
  };

  const backFootX = inAir ? -15 : -15 - walkCycle * 17;
  const backFootY = inAir ? -12 : 0;
  const frontFootX = inAir ? 17 : 17 + walkCycle * 17;
  const frontFootY = inAir ? -18 : 0;
  const hipY = -58 + bob;

  drawLeg(-6, hipY, backFootX + 5, -29 + bob * 0.5, backFootX, backFootY, true);

  c.save();
  c.translate(0, -104 + bob);
  c.rotate(lean);
  c.fillStyle = f.id === 1 ? '#0f172a' : '#1e1b4b';
  c.beginPath();
  c.roundRect(6, -2, 14, 12, 5);
  c.fill();
  c.strokeStyle = '#c68b59';
  c.lineWidth = 9.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(14, 5);
  c.lineTo(24, 17);
  c.lineTo(34, 14);
  c.stroke();
  c.fillStyle = '#b87d4b';
  c.beginPath();
  c.arc(35, 14, 4.8, 0, Math.PI * 2);
  c.fill();
  c.restore();

  drawLeg(6, hipY, frontFootX + 4, -28 + bob * 0.5, frontFootX, frontFootY, false);

  c.save();
  c.translate(0, hipY);
  c.rotate(lean);

  c.fillStyle = '#090d16';
  c.fillRect(-16, -4, 32, 6.5);
  c.fillStyle = '#cbd5e1';
  c.beginPath();
  c.roundRect(4, -3.5, 7.5, 5.5, 1);
  c.fill();

  const shirtGrad = c.createLinearGradient(-22, -56, 24, 0);
  if (f.id === 1) {
    shirtGrad.addColorStop(0, '#334155');
    shirtGrad.addColorStop(0.45, '#1e293b');
    shirtGrad.addColorStop(1, '#0f172a');
  } else {
    shirtGrad.addColorStop(0, '#4338ca');
    shirtGrad.addColorStop(0.45, '#312e81');
    shirtGrad.addColorStop(1, '#1e1b4b');
  }
  c.fillStyle = shirtGrad;
  c.beginPath();
  c.moveTo(-15.5, -2);
  c.lineTo(-21, -43);
  c.quadraticCurveTo(-20, -56, -8, -57);
  c.lineTo(11, -57);
  c.quadraticCurveTo(23, -55, 21.5, -40);
  c.lineTo(15.5, -2);
  c.closePath();
  c.fill();

  c.strokeStyle = 'rgba(255,255,255,0.16)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-9, -54);
  c.quadraticCurveTo(2, -48, 12, -54);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.1)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-10, -39);
  c.quadraticCurveTo(4, -35, 16, -40);
  c.moveTo(-11, -17);
  c.quadraticCurveTo(1, -13, 12, -18);
  c.stroke();

  const skinGrad = c.createLinearGradient(-8, -70, 12, -52);
  skinGrad.addColorStop(0, '#cf915d');
  skinGrad.addColorStop(0.55, '#f2c694');
  skinGrad.addColorStop(1, '#c48653');
  c.fillStyle = skinGrad;
  c.beginPath();
  c.moveTo(-8, -54);
  c.lineTo(-6, -69);
  c.lineTo(8.5, -69);
  c.lineTo(11, -54);
  c.quadraticCurveTo(2, -48, -8, -54);
  c.fill();

  c.strokeStyle = 'rgba(124, 45, 18, 0.25)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(2, -65);
  c.lineTo(6, -54);
  c.stroke();

  const chainSwayX = isPreview
    ? Math.sin(t * 0.08) * 2.4
    : Math.max(-7, Math.min(7, -f.vx * 0.85 * f.facing)) + Math.sin(t * 0.22) * 1.3;
  const chainBounceY = isPreview
    ? Math.abs(Math.sin(t * 0.08)) * 1.8
    : Math.max(-3, Math.min(6, -f.vy * 0.28)) + (moving ? Math.abs(Math.cos(t * 0.34)) * 2 : 0);

  c.save();
  c.strokeStyle = 'rgba(0,0,0,0.48)';
  c.lineWidth = 6.5;
  c.beginPath();
  c.moveTo(-9, -53);
  c.quadraticCurveTo(4 + chainSwayX, -23 + chainBounceY, 13, -52);
  c.stroke();

  const p0 = { x: -9, y: -54 };
  const p1 = { x: 4 + chainSwayX, y: -25 + chainBounceY };
  const p2 = { x: 13, y: -53 };
  const linkCount = 13;
  for (let i = 0; i <= linkCount; i++) {
    const u = i / linkCount;
    const inv = 1 - u;
    const lx = inv * inv * p0.x + 2 * inv * u * p1.x + u * u * p2.x;
    const ly = inv * inv * p0.y + 2 * inv * u * p1.y + u * u * p2.y;
    const tx = 2 * inv * (p1.x - p0.x) + 2 * u * (p2.x - p1.x);
    const ty = 2 * inv * (p1.y - p0.y) + 2 * u * (p2.y - p1.y);
    const ang = Math.atan2(ty, tx);

    c.save();
    c.translate(lx, ly);
    c.rotate(ang);
    c.fillStyle = '#92400e';
    c.beginPath();
    c.ellipse(0, 0, 3.1, 2.1, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = i % 2 === 0 ? '#fde047' : '#f59e0b';
    c.beginPath();
    c.ellipse(0, -0.3, 2.3, 1.35, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  const medX = 3 + chainSwayX * 0.88;
  const medY = -36.5 + chainBounceY * 0.88;
  c.fillStyle = '#78350f';
  c.beginPath();
  c.arc(medX, medY, 5.4, 0, Math.PI * 2);
  c.fill();
  const medGrad = c.createRadialGradient(medX - 1.5, medY - 1.5, 0.8, medX, medY, 4.5);
  medGrad.addColorStop(0, '#fef9c3');
  medGrad.addColorStop(0.55, '#facc15');
  medGrad.addColorStop(1, '#b45309');
  c.fillStyle = medGrad;
  c.beginPath();
  c.arc(medX, medY, 4.2, 0, Math.PI * 2);
  c.fill();

  const spPhase = (t % 40) / 40;
  if (spPhase < 0.34) {
    const sp = Math.sin((spPhase / 0.34) * Math.PI) * 7;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(medX - sp, medY); c.lineTo(medX + sp, medY);
    c.moveTo(medX, medY - sp); c.lineTo(medX, medY + sp);
    c.stroke();
  }
  c.restore();

  c.save();
  c.translate(2, -81);

  const faceGrad = c.createRadialGradient(5, -4, 2, 0, 0, 20);
  faceGrad.addColorStop(0, '#f7d2ab');
  faceGrad.addColorStop(0.65, '#e6b17e');
  faceGrad.addColorStop(1, '#be814f');
  c.fillStyle = faceGrad;
  c.beginPath();
  c.moveTo(-12.5, -6);
  c.quadraticCurveTo(-13, -18, 0, -18.5);
  c.quadraticCurveTo(13, -18, 14.5, -5.5);
  c.lineTo(17.2, 0.5);
  c.lineTo(14.5, 2.5);
  c.lineTo(14.5, 9.5);
  c.quadraticCurveTo(10.5, 14.8, 2, 14.8);
  c.quadraticCurveTo(-9, 13.5, -12, 4.5);
  c.closePath();
  c.fill();

  c.fillStyle = 'rgba(124, 45, 18, 0.14)';
  c.beginPath();
  c.ellipse(2, 2, 7, 3.5, -0.2, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = 'rgba(28, 25, 23, 0.28)';
  c.beginPath();
  c.moveTo(-9, 5.5);
  c.quadraticCurveTo(2, 14.5, 14.5, 9.5);
  c.lineTo(14.5, 4);
  c.lineTo(10, 4.5);
  c.quadraticCurveTo(2, 9.5, -8, 2.5);
  c.closePath();
  c.fill();

  c.fillStyle = '#d99b66';
  c.beginPath();
  c.ellipse(-10, 0, 3.3, 5.2, -0.12, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(124, 45, 18, 0.45)';
  c.lineWidth = 1.1;
  c.beginPath();
  c.arc(-10, 0, 1.8, -0.8, 1.8);
  c.stroke();

  if (f.attack || f.hitstun > 0) {
    c.fillStyle = '#450a0a';
    c.beginPath();
    c.ellipse(10.5, 7.8, 3.8, 2.5, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.fillRect(8.2, 6.2, 4.6, 1.5);
  } else {
    c.strokeStyle = '#7c2d12';
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(6.5, 7.8);
    c.quadraticCurveTo(10.5, 8.6, 13.5, 7.1);
    c.stroke();
  }

  const hairGrad = c.createLinearGradient(-13, -19, 8, -2);
  hairGrad.addColorStop(0, '#09090b');
  hairGrad.addColorStop(0.6, '#1c1917');
  hairGrad.addColorStop(1, 'rgba(28, 25, 23, 0.25)');
  c.fillStyle = hairGrad;
  c.beginPath();
  c.moveTo(-12.5, -1);
  c.quadraticCurveTo(-14.5, -18.5, 0, -19.5);
  c.quadraticCurveTo(11.5, -19.5, 14, -12);
  c.lineTo(9, -11.5);
  c.lineTo(3, -12.5);
  c.lineTo(-4.5, -9.5);
  c.lineTo(-9.5, -4);
  c.closePath();
  c.fill();

  c.strokeStyle = '#020617';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-9, -3.2);
  c.lineTo(3, -4.5);
  c.stroke();

  c.fillStyle = '#020617';
  c.beginPath();
  c.roundRect(1, -8.2, 15.8, 8.2, 2.5);
  c.fill();

  c.fillStyle = 'rgba(56, 189, 248, 0.65)';
  c.beginPath();
  c.moveTo(4, -7.2); c.lineTo(8.8, -7.2); c.lineTo(6, -1.2); c.lineTo(2.2, -1.2);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255, 255, 255, 0.8)';
  c.fillRect(11.2, -6.8, 3, 2);

  c.restore();

  let swingAngle = -0.22;
  let thrustX = 0;
  let showLightThrust = false;
  let showHeavyArc = false;
  let heavySplash = false;
  if (f.blocking) swingAngle = -1.25;
  else if (f.scrubberActive) swingAngle = 0.28;
  else if (f.attack && f.attack.kind === 'light') {
    const p = f.attack.frame / f.attack.total;
    thrustX = Math.sin(p * Math.PI) * 26;
    swingAngle = -1.35;
    showLightThrust = p > 0.2 && p < 0.85;
  } else if (f.attack && f.attack.kind === 'heavy') {
    const p = f.attack.frame / f.attack.total;
    swingAngle = p < 0.35
      ? -0.22 - (p / 0.35) * 1.83
      : -2.05 + Math.sin(((p - 0.35) / 0.65) * (Math.PI * 0.5)) * 3.0;
    showHeavyArc = p >= 0.3 && p < 0.85;
    heavySplash = p >= 0.48 && p < 0.85;
  }

  c.save();
  c.translate(-2 + thrustX, -46);
  c.rotate(swingAngle);

  c.fillStyle = f.id === 1 ? '#1e293b' : '#312e81';
  c.beginPath();
  c.roundRect(-8, -7, 20, 15, 6);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.14)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(11, -6); c.lineTo(11, 7);
  c.stroke();

  c.strokeStyle = '#e6b17e';
  c.lineWidth = 10.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(9, 1);
  c.lineTo(24, 6);
  c.lineTo(36, 2);
  c.stroke();

  c.strokeStyle = 'rgba(255, 240, 220, 0.35)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(13, -1);
  c.lineTo(21, 2);
  c.stroke();

  c.fillStyle = '#d99b66';
  c.beginPath();
  c.arc(37, 2, 5.2, 0, Math.PI * 2);
  c.fill();

  if (!f.scrubberActive) {
    const poleGrad = c.createLinearGradient(34, -34, 42, 66);
    poleGrad.addColorStop(0, '#f8fafc');
    poleGrad.addColorStop(0.5, '#94a3b8');
    poleGrad.addColorStop(1, '#e2e8f0');
    c.strokeStyle = poleGrad;
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(35, -35);
    c.lineTo(39, 64);
    c.stroke();

    c.fillStyle = '#0f172a';
    c.fillRect(32, -39, 6, 9);

    c.fillStyle = '#64748b';
    c.fillRect(34, 58, 10, 6);
    c.fillStyle = '#dc2626';
    c.beginPath();
    c.roundRect(17, 62, 44, 8, 2);
    c.fill();
    c.fillStyle = '#090d16';
    c.fillRect(17, 69, 44, 5);

    if (showLightThrust) {
      c.save();
      c.strokeStyle = '#e0f2fe';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(26, 78); c.lineTo(26, 110);
      c.moveTo(39, 76); c.lineTo(39, 118);
      c.moveTo(52, 78); c.lineTo(52, 110);
      c.stroke();
      c.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(39, 76); c.lineTo(39, 122);
      c.stroke();
      c.restore();
    }

    if (showHeavyArc) {
      c.strokeStyle = 'rgba(249, 115, 22, 0.85)';
      c.lineWidth = 11;
      c.beginPath();
      c.arc(0, 0, 80, 0.3, 1.65);
      c.stroke();
      c.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(0, 0, 74, 0.35, 1.58);
      c.stroke();
    }

    if (heavySplash) {
      c.fillStyle = 'rgba(56, 189, 248, 0.55)';
      c.beginPath();
      c.arc(39, 72, 16, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#fde047';
      c.lineWidth = 2.5;
      c.stroke();
    }
  }
  c.restore();
  c.restore();

  if (f.scrubberActive) {
    c.save();
    c.translate(64, 0);
    c.strokeStyle = '#cbd5e1';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-36, -86);
    c.lineTo(-10, -56);
    c.stroke();
    c.fillStyle = '#1e293b';
    c.beginPath();
    c.roundRect(-43, -93, 20, 11, 3);
    c.fill();
    c.fillStyle = '#22c55e';
    c.fillRect(-38, -89.5, 5, 4);
    c.fillStyle = '#ef4444';
    c.fillRect(-30, -89.5, 4, 4);

    const tankGrad = c.createLinearGradient(-16, -76, 58, -20);
    tankGrad.addColorStop(0, '#38bdf8');
    tankGrad.addColorStop(0.5, '#0284c7');
    tankGrad.addColorStop(1, '#0369a1');
    c.fillStyle = tankGrad;
    c.beginPath();
    c.roundRect(-16, -76, 74, 50, 12);
    c.fill();
    c.strokeStyle = '#0f172a';
    c.lineWidth = 2;
    c.stroke();

    c.fillStyle = '#facc15';
    c.fillRect(-12, -53, 66, 9);
    c.fillStyle = '#0f172a';
    c.fillRect(10, -80, 16, 5);

    c.fillStyle = '#334155';
    c.fillRect(-26, -12, 16, 6);
    c.fillStyle = '#090d16';
    c.fillRect(-28, -6, 18, 5);

    c.fillStyle = '#1e293b';
    c.beginPath();
    c.roundRect(12, -25, 58, 17, 4);
    c.fill();
    c.fillStyle = t % 4 < 2 ? '#e0f2fe' : '#38bdf8';
    for (let bx = 15; bx < 66; bx += 8.5) {
      c.fillRect(bx, -9, 6, 8);
    }

    c.fillStyle = '#090d16';
    c.beginPath();
    c.arc(-6, -12, 13.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#cbd5e1';
    c.beginPath();
    c.arc(-6, -12, 6, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  if (f.blocking) {
    c.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(18, -68, 60, -Math.PI * 0.45, Math.PI * 0.45);
    c.stroke();
  }

  c.restore();
}

export function drawSavana(c, f, isPreview = false) {
  const t = isPreview ? state.bgTime : f.animTick;
  let tilt = 0;
  let lungeX = 0;
  let bounceY = Math.sin(t * 0.24) * 1.1;

  if (f.attack && f.attack.kind === 'heavy') {
    const p = f.attack.frame / f.attack.total;
    tilt = p < 0.45 ? -0.34 * (p / 0.45) : 0.14 * Math.sin(((p - 0.45) / 0.55) * Math.PI);
    bounceY -= p < 0.45 ? 26 * (p / 0.45) : 0;
  } else if (f.attack && f.attack.kind === 'light') {
    const p = f.attack.frame / f.attack.total;
    lungeX = Math.sin(p * Math.PI) * 16;
    tilt = Math.sin(p * Math.PI) * 0.055;
    bounceY += Math.sin(p * Math.PI) * 2.5;
  } else if (f.blocking) {
    tilt = 0.055;
    bounceY += 2.5;
  } else if (f.hitstun > 0) {
    tilt = Math.sin(t * 0.9) * 0.06;
  } else if (!isPreview) {
    tilt = -f.vx * f.facing * 0.009;
  }

  const isTurbo = f.attack && f.attack.kind === 'special';
  const isSavanaLight = f.attack && f.attack.kind === 'light';
  const isSavanaHeavy = f.attack && f.attack.kind === 'heavy';

  c.save();
  c.translate(f.x + lungeX * f.facing, f.y + bounceY);
  c.scale(f.facing, 1);
  c.rotate(tilt);

  if (!isPreview) {
    c.fillStyle = 'rgba(0,0,0,0.48)';
    c.beginPath();
    c.ellipse(0, 5 - bounceY, 94, 12, 0, 0, Math.PI * 2);
    c.fill();
  }

  if (f.hitstun > 0 && t % 4 < 2) c.filter = 'brightness(1.6)';

  c.fillStyle = '#64748b';
  c.fillRect(-91, -19, 11, 5);
  if (isTurbo) {
    const fl = 18 + (t % 3) * 8;
    const flameGrad = c.createLinearGradient(-91, -16, -91 - fl, -16);
    flameGrad.addColorStop(0, '#38bdf8');
    flameGrad.addColorStop(0.45, '#facc15');
    flameGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    c.fillStyle = flameGrad;
    c.beginPath();
    c.moveTo(-91, -20);
    c.lineTo(-91 - fl, -16.5);
    c.lineTo(-91, -13);
    c.closePath();
    c.fill();
  }

  c.fillStyle = '#090d16';
  c.fillRect(-72, -16, 4, 11);
  c.fillRect(30, -16, 4, 10);

  const bodyGrad = c.createLinearGradient(0, -96, 0, -16);
  bodyGrad.addColorStop(0, '#e2e8f0');
  bodyGrad.addColorStop(0.14, '#94a3b8');
  bodyGrad.addColorStop(0.44, '#7c8a9b');
  bodyGrad.addColorStop(0.51, '#cbd5e1');
  bodyGrad.addColorStop(0.56, '#64748b');
  bodyGrad.addColorStop(0.8, '#475569');
  bodyGrad.addColorStop(1, '#1e293b');

  c.fillStyle = bodyGrad;
  c.beginPath();
  c.moveTo(-85, -20);
  c.lineTo(-85, -85);
  c.quadraticCurveTo(-85, -95, -73, -95);
  c.lineTo(31, -95);
  c.quadraticCurveTo(37, -95, 41, -89);
  c.lineTo(59, -58);
  c.lineTo(85, -52);
  c.quadraticCurveTo(91, -50, 91, -36);
  c.lineTo(91, -20);
  c.closePath();
  c.fill();
  c.strokeStyle = '#1e293b';
  c.lineWidth = 2.2;
  c.stroke();

  c.strokeStyle = 'rgba(248, 250, 252, 0.55)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-74, -93.5);
  c.lineTo(32, -93.5);
  c.stroke();

  c.fillStyle = '#0f172a';
  c.beginPath();
  c.roundRect(79, -50, 12, 23, 2);
  c.fill();

  c.fillStyle = '#475569';
  for (let gy = -48; gy <= -31; gy += 3.8) {
    c.fillRect(80, gy, 10, 1.8);
  }

  c.fillStyle = '#cbd5e1';
  c.fillRect(79, -40.5, 12, 3.8);
  c.fillStyle = '#eab308';
  c.beginPath();
  c.moveTo(82.5, -40.2);
  c.lineTo(87.8, -40.2);
  c.lineTo(87, -37);
  c.lineTo(81.8, -37);
  c.closePath();
  c.fill();
  c.strokeStyle = '#fef08a';
  c.lineWidth = 0.8;
  c.stroke();

  c.fillStyle = (isTurbo || isSavanaLight) ? '#ffffff' : '#fef08a';
  c.fillRect(72, -49, 7.5, 7);
  c.fillStyle = '#f97316';
  c.fillRect(72, -42, 7.5, 4.5);
  c.fillStyle = '#ea580c';
  c.fillRect(68, -49, 4, 11.5);
  c.strokeStyle = '#0f172a';
  c.lineWidth = 1.2;
  c.strokeRect(68, -49, 11.5, 11.5);

  if (isTurbo) {
    const beam = c.createLinearGradient(89, -44, 250, -44);
    beam.addColorStop(0, 'rgba(254, 249, 195, 0.85)');
    beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(89, -49);
    c.lineTo(250, -86);
    c.lineTo(250, -2);
    c.lineTo(89, -37);
    c.closePath();
    c.fill();
  }

  const winGrad = c.createLinearGradient(0, -87, 0, -57);
  winGrad.addColorStop(0, '#0f172a');
  winGrad.addColorStop(0.5, '#1e293b');
  winGrad.addColorStop(1, '#090d16');
  c.fillStyle = winGrad;
  c.strokeStyle = '#020617';
  c.lineWidth = 2.4;

  c.beginPath();
  c.roundRect(-76, -86, 36, 26, 3);
  c.fill();
  c.stroke();
  c.beginPath();
  c.roundRect(-34, -86, 39, 26, 3);
  c.fill();
  c.stroke();

  c.beginPath();
  c.moveTo(12, -86);
  c.lineTo(33, -86);
  c.lineTo(53, -59);
  c.lineTo(12, -59);
  c.closePath();
  c.fill();
  c.stroke();

  c.strokeStyle = 'rgba(148, 163, 184, 0.38)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(38, -64, 5, Math.PI, Math.PI * 1.9);
  c.stroke();
  c.strokeStyle = '#020617';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(52, -58);
  c.lineTo(44, -67);
  c.stroke();

  c.fillStyle = 'rgba(186, 230, 253, 0.22)';
  c.beginPath();
  c.moveTo(19, -84); c.lineTo(29, -84); c.lineTo(40, -61); c.lineTo(30, -61);
  c.closePath();
  c.fill();
  c.fillRect(-69, -84, 10, 22);
  c.fillRect(-27, -84, 10, 22);

  c.fillStyle = '#1e293b';
  c.fillRect(-83, -55.5, 45, 3.8);
  c.fillStyle = '#475569';
  c.fillRect(-83, -55.5, 45, 1.2);

  c.strokeStyle = '#334155';
  c.lineWidth = 1.6;
  c.strokeRect(-37, -88, 45, 65);
  c.beginPath();
  c.moveTo(46, -58);
  c.lineTo(46, -22);
  c.stroke();

  c.strokeStyle = '#334155';
  c.lineWidth = 1.3;
  c.strokeRect(-72, -48, 9, 9);

  c.fillStyle = '#0f172a';
  c.fillRect(15, -52, 7.5, 3.5);
  c.fillRect(-33, -52, 7.5, 3.5);

  c.strokeStyle = '#0f172a';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(39, -67); c.lineTo(49, -70);
  c.moveTo(39, -59); c.lineTo(49, -61);
  c.stroke();
  c.fillStyle = '#090d16';
  c.beginPath();
  c.roundRect(46, -75, 8.5, 16.5, 2);
  c.fill();

  c.fillStyle = '#1e293b';
  c.fillRect(-85, -34, 153, 5);

  c.fillStyle = f.blocking ? '#ff2a2a' : '#dc2626';
  c.fillRect(-86, -55, 6.5, 23);
  c.fillStyle = '#f59e0b';
  c.fillRect(-86, -37, 6.5, 5);
  if (f.blocking) {
    c.fillStyle = 'rgba(239, 68, 68, 0.58)';
    c.beginPath();
    c.arc(-86, -45, 19, 0, Math.PI * 2);
    c.fill();
  }

  c.fillStyle = '#0f172a';
  c.beginPath();
  c.roundRect(-90, -28, 17, 13, 3);
  c.fill();
  c.beginPath();
  c.roundRect(74, -29, 21, 14, 3);
  c.fill();
  c.fillStyle = '#334155';
  c.fillRect(78, -24, 10, 4);

  c.fillStyle = '#facc15';
  c.fillRect(88, -25, 6, 6);
  c.fillStyle = '#2563eb';
  c.fillRect(88, -25, 1.5, 6);

  for (const wx of [-50, 52]) {
    c.fillStyle = '#020617';
    c.beginPath();
    c.arc(wx, -17, 22, Math.PI, 0);
    c.fill();
    c.strokeStyle = '#334155';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(wx, -17, 22, Math.PI, 0);
    c.stroke();

    c.save();
    c.translate(wx, -16);
    c.rotate(isPreview ? state.bgTime * 0.05 : f.wheelAngle);

    c.fillStyle = '#090d16';
    c.beginPath();
    c.arc(0, 0, 18.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#1e293b';
    c.lineWidth = 2;
    c.stroke();

    c.fillStyle = '#cbd5e1';
    c.beginPath();
    c.arc(0, 0, 11.2, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#334155';
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      c.beginPath();
      c.arc(Math.cos(ang) * 6.8, Math.sin(ang) * 6.8, 1.5, 0, Math.PI * 2);
      c.fill();
    }

    c.fillStyle = '#64748b';
    c.beginPath();
    c.arc(0, 0, 3.6, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  if (isSavanaLight) {
    const p = f.attack.frame / f.attack.total;
    if (p > 0.15 && p < 0.85) {
      c.strokeStyle = '#e0f2fe';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(96, -34); c.lineTo(128, -34);
      c.moveTo(98, -24); c.lineTo(136, -24);
      c.moveTo(94, -15); c.lineTo(122, -15);
      c.stroke();
    }
  }

  if (isSavanaHeavy) {
    const p = f.attack.frame / f.attack.total;
    if (p < 0.45) {
      // Glowing orange hydraulic lift aura under chassis
      const hydGrad = c.createRadialGradient(35, -8, 4, 35, -8, 48);
      hydGrad.addColorStop(0, 'rgba(249, 115, 22, 0.75)');
      hydGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      c.fillStyle = hydGrad;
      c.beginPath();
      c.arc(35, -8, 48, 0, Math.PI * 2);
      c.fill();
    } else if (p < 0.88) {
      // Fiery orange-gold ground shockwave bursting from front bumper/wheels
      c.strokeStyle = '#f97316';
      c.lineWidth = 7;
      c.beginPath();
      c.arc(76, -8, 38, -Math.PI * 0.65, 0.15);
      c.stroke();
      c.strokeStyle = '#fde047';
      c.lineWidth = 3.5;
      c.beginPath();
      c.arc(76, -8, 28, -Math.PI * 0.6, 0.1);
      c.stroke();
    }
  }

  if (f.blocking) {
    c.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(46, -48, 58, -Math.PI * 0.45, Math.PI * 0.45);
    c.stroke();
  }

  c.restore();
}


// =========================================================================
// ARCADE FIGHTER: מני (MENI) - Yellow Minions Pajamas + French Beard + Kippah + Tanakh
// =========================================================================
export function drawMeni(c, f, isPreview = false) {
  const t = isPreview ? state.bgTime : f.animTick;
  const moving = !isPreview && Math.abs(f.vx) > 0.6 && f.onGround;
  const inAir = !isPreview && !f.onGround;
  const isPounce = f.attack && f.attack.kind === 'special';
  const breath = Math.sin(t * 0.12) * 1.5;
  const walkCycle = moving ? Math.sin(t * 0.36) : 0;
  const bob = moving ? Math.abs(Math.sin(t * 0.36)) * 3.5 : breath;
  const recoil = f.hitstun > 0 ? -0.18 : 0;
  let atkLean = 0;
  if (f.attack && f.attack.kind === 'light') {
    atkLean = Math.sin((f.attack.frame / f.attack.total) * Math.PI) * 0.12;
  } else if (f.attack && f.attack.kind === 'heavy') {
    const p = f.attack.frame / f.attack.total;
    atkLean = p < 0.35 ? -0.2 * (p / 0.35) : 0.25 * Math.sin(((p - 0.35) / 0.65) * Math.PI);
  }
  const lean = isPounce ? (f.attack.frame >= 16 ? 0.36 : 0.24) : (f.blocking ? -0.06 : (f.attack ? atkLean : (moving ? 0.09 : recoil)));

  c.save();
  c.translate(f.x, f.y);
  c.scale(f.facing, 1);

  if (!isPreview) {
    c.fillStyle = 'rgba(0,0,0,0.44)';
    c.beginPath();
    c.ellipse(0, 4, 40, 10, 0, 0, Math.PI * 2);
    c.fill();
  }

  if (f.hitstun > 0 && t % 4 < 2) c.filter = 'brightness(1.65)';

  // Helper: Yellow Minions pajama pants & blue/yellow slippers
  const drawPajamaLeg = (hipX, hipY, kneeX, kneeY, footX, footY, isBack) => {
    const pantGrad = c.createLinearGradient(hipX - 10, hipY, footX + 10, footY);
    if (isBack) {
      pantGrad.addColorStop(0, '#ca8a04');
      pantGrad.addColorStop(1, '#a16207');
    } else {
      pantGrad.addColorStop(0, '#fde047');
      pantGrad.addColorStop(0.55, '#facc15');
      pantGrad.addColorStop(1, '#eab308');
    }
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = pantGrad;
    c.lineWidth = 19;
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(kneeX, kneeY);
    c.stroke();

    c.lineWidth = 16;
    c.beginPath();
    c.moveTo(kneeX, kneeY);
    c.lineTo(footX, footY - 8);
    c.stroke();

    // Cute Minion-blue pajama print accents on pant leg
    c.fillStyle = isBack ? 'rgba(30, 64, 175, 0.55)' : 'rgba(37, 99, 235, 0.75)';
    c.beginPath();
    c.arc((hipX + kneeX) * 0.5, (hipY + kneeY) * 0.5, 3, 0, Math.PI * 2);
    c.arc((kneeX + footX) * 0.5, (kneeY + footY - 8) * 0.5, 2.8, 0, Math.PI * 2);
    c.fill();

    // Pajama pant cuff trim
    c.fillStyle = '#ffffff';
    c.fillRect(footX - 8, footY - 11, 16, 2.5);

    // Cozy blue & yellow slipper/sneaker
    c.save();
    c.translate(footX, footY);
    c.fillStyle = isBack ? '#1e40af' : '#2563eb';
    c.beginPath();
    c.moveTo(-10, -10);
    c.lineTo(5, -10);
    c.quadraticCurveTo(18, -8, 20, -2);
    c.lineTo(-10, -2);
    c.closePath();
    c.fill();
    c.fillStyle = '#fde047';
    c.fillRect(-3, -7, 10, 2.5);
    c.fillStyle = '#0f172a';
    c.fillRect(-10, -2, 30, 2.5);
    c.restore();
  };

  const backFootX = isPounce && !f.onGround ? -22 : (inAir ? -16 : -16 - walkCycle * 18);
  const backFootY = isPounce && !f.onGround ? -16 : (inAir ? -12 : 0);
  const frontFootX = isPounce && !f.onGround ? 20 : (inAir ? 18 : 18 + walkCycle * 18);
  const frontFootY = isPounce && !f.onGround ? -22 : (inAir ? -18 : 0);
  const hipY = -58 + bob;

  // Back leg
  drawPajamaLeg(-6, hipY, backFootX + 5, -29 + bob * 0.5, backFootX, backFootY, true);

  // Back arm (yellow pajama sleeve)
  c.save();
  c.translate(-4, -104 + bob);
  c.rotate(lean);
  c.fillStyle = '#eab308';
  c.beginPath();
  c.roundRect(-14, -2, 16, 12, 5);
  c.fill();
  c.strokeStyle = '#d49a6a';
  c.lineWidth = 9;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-10, 5);
  c.lineTo(-22, -6);
  c.lineTo(-17, -18);
  c.stroke();
  c.fillStyle = '#e5b283';
  c.beginPath();
  c.ellipse(-16, -21, 5, 6.5, -0.2, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Front leg
  drawPajamaLeg(6, hipY, frontFootX + 4, -28 + bob * 0.5, frontFootX, frontFootY, false);

  // Torso (Yellow Minions Pajama Top), Head & Front Arm with Tanakh
  c.save();
  c.translate(0, hipY);
  c.rotate(lean);

  // Yellow Minions Pajama Shirt
  const pajamaGrad = c.createLinearGradient(-22, -58, 22, 8);
  pajamaGrad.addColorStop(0, '#fef08a');
  pajamaGrad.addColorStop(0.45, '#facc15');
  pajamaGrad.addColorStop(1, '#eab308');
  c.fillStyle = pajamaGrad;
  c.beginPath();
  c.moveTo(-16.5, 4);
  c.lineTo(-20.5, -44);
  c.quadraticCurveTo(-19, -57, -7, -58);
  c.lineTo(10, -58);
  c.quadraticCurveTo(22, -55, 20.5, -40);
  c.lineTo(16.5, 5);
  c.closePath();
  c.fill();
  c.strokeStyle = '#ca8a04';
  c.lineWidth = 1.6;
  c.stroke();

  // White pajama collar & bottom piping
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-16, 3.5);
  c.lineTo(16, 4.5);
  c.moveTo(-8, -56);
  c.quadraticCurveTo(2, -48, 12, -55);
  c.stroke();

  // Pajama buttons down the front
  c.fillStyle = '#2563eb';
  for (let by = -45; by <= -6; by += 11) {
    c.beginPath();
    c.arc(2, by, 1.7, 0, Math.PI * 2);
    c.fill();
  }

  // Cute Minion Character Print on Chest
  c.save();
  c.translate(10, -28);
  // Minion yellow body
  c.fillStyle = '#fde047';
  c.strokeStyle = '#713f12';
  c.lineWidth = 1.2;
  c.beginPath();
  c.roundRect(-6, -10, 12, 18, 6);
  c.fill();
  c.stroke();
  // Minion blue overalls
  c.fillStyle = '#2563eb';
  c.beginPath();
  c.roundRect(-6, 0, 12, 8, 3);
  c.fill();
  // Minion goggle strap & silver goggle
  c.fillStyle = '#0f172a';
  c.fillRect(-6, -6, 12, 2.5);
  c.fillStyle = '#cbd5e1';
  c.beginPath();
  c.arc(0, -4.8, 3.8, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(0, -4.8, 2.4, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#451a03';
  c.beginPath();
  c.arc(0.4, -4.8, 1.1, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Blue pajama drawstring waist
  c.fillStyle = '#2563eb';
  c.fillRect(-16, -2, 32, 4);

  // Neck
  c.fillStyle = '#e5b283';
  c.fillRect(-6, -68, 13, 12);

  // Head
  c.save();
  c.translate(2, -80);

  const faceGrad = c.createRadialGradient(4, -3, 2, 0, 0, 19);
  faceGrad.addColorStop(0, '#f7d5b4');
  faceGrad.addColorStop(0.65, '#e5b283');
  faceGrad.addColorStop(1, '#c28857');
  c.fillStyle = faceGrad;
  c.beginPath();
  c.moveTo(-12, -5);
  c.quadraticCurveTo(-13, -17, 0, -18);
  c.quadraticCurveTo(13, -17, 14, -5);
  c.lineTo(16.5, 1);
  c.lineTo(14, 3);
  c.lineTo(13.5, 10);
  c.quadraticCurveTo(9, 14.5, 1.5, 14.5);
  c.quadraticCurveTo(-9, 13, -11.5, 4);
  c.closePath();
  c.fill();

  // Ear
  c.fillStyle = '#d49a6a';
  c.beginPath();
  c.ellipse(-10, 0, 3.2, 5, -0.1, 0, Math.PI * 2);
  c.fill();

  // Focused eyes & brows
  c.fillStyle = '#1c1917';
  c.fillRect(4, -4.5, 4.5, 2.5);
  c.strokeStyle = '#1c1917';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(2, -7.5);
  c.lineTo(10.5, -5.5);
  c.stroke();

  // Longer French Beard / Goatee (זקן צרפתי קצת יותר ארוך)
  c.fillStyle = '#1c1917';
  // Mustache + side framing
  c.beginPath();
  c.moveTo(6.5, 5.2);
  c.quadraticCurveTo(11, 4.6, 14.2, 6);
  c.lineTo(14, 7.6);
  c.quadraticCurveTo(10.5, 6.4, 6.5, 7);
  c.closePath();
  c.fill();
  // Extended pointed chin beard
  c.beginPath();
  c.moveTo(5.8, 9.5);
  c.quadraticCurveTo(10.5, 9.2, 13.8, 10.2);
  c.lineTo(12.2, 18.2);
  c.quadraticCurveTo(9.8, 19.8, 7.2, 17.5);
  c.closePath();
  c.fill();

  // Mouth
  if (f.attack || f.hitstun > 0) {
    c.fillStyle = '#450a0a';
    c.beginPath();
    c.ellipse(10, 7.8, 3.2, 2, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.fillRect(8.2, 6.6, 3.6, 1.2);
  } else {
    c.strokeStyle = '#7c2d12';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(7, 7.8);
    c.lineTo(12.8, 7.5);
    c.stroke();
  }

  // Short dark buzzed hair
  c.fillStyle = '#1c1917';
  c.beginPath();
  c.moveTo(-12, -2);
  c.quadraticCurveTo(-13, -17, 0, -18.5);
  c.quadraticCurveTo(11, -18.5, 13.5, -11);
  c.lineTo(8, -10.5);
  c.lineTo(2, -11.5);
  c.lineTo(-5, -8.5);
  c.closePath();
  c.fill();

  // Light Gray/White Knitted Kippah (כיפה) on crown
  c.fillStyle = '#e2e8f0';
  c.strokeStyle = '#94a3b8';
  c.lineWidth = 1.2;
  c.beginPath();
  c.ellipse(-1.5, -17.2, 9.5, 4.2, -0.15, Math.PI, 0);
  c.closePath();
  c.fill();
  c.stroke();

  c.restore(); // End Head

  // Front Arm + ספר תנך (Tanakh)
  let swingAngle = -0.15;
  let thrustX = 0;
  let showLightThrust = false;
  let showHeavyArc = false;
  if (f.blocking) swingAngle = -1.2;
  else if (isPounce) swingAngle = 0.65;
  else if (f.attack && f.attack.kind === 'light') {
    const p = f.attack.frame / f.attack.total;
    thrustX = Math.sin(p * Math.PI) * 22;
    swingAngle = 0.05;
    showLightThrust = p > 0.2 && p < 0.85;
  } else if (f.attack && f.attack.kind === 'heavy') {
    const p = f.attack.frame / f.attack.total;
    swingAngle = p < 0.35
      ? -0.15 - (p / 0.35) * 1.85
      : -2.0 + Math.sin(((p - 0.35) / 0.65) * (Math.PI * 0.5)) * 3.05;
    showHeavyArc = p >= 0.3 && p < 0.85;
  }

  c.save();
  c.translate(-2 + thrustX, -46);
  c.rotate(swingAngle);

  // Yellow pajama sleeve with white cuff
  c.fillStyle = '#facc15';
  c.beginPath();
  c.roundRect(-7, -7, 19, 15, 5);
  c.fill();
  c.fillStyle = '#ffffff';
  c.fillRect(9, -7, 3, 15);

  // Forearm
  c.strokeStyle = '#e5b283';
  c.lineWidth = 10;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(11, 1);
  c.lineTo(25, 4);
  c.lineTo(36, -1);
  c.stroke();

  // Hand gripping Tanakh
  c.fillStyle = '#d49a6a';
  c.beginPath();
  c.arc(37, -1, 5, 0, Math.PI * 2);
  c.fill();

  // ספר תנך (Tanakh / Bible Book)
  c.save();
  c.translate(41, -4);
  c.rotate(0.25);
  // Dark maroon/navy hardcover
  c.fillStyle = '#450a0a';
  c.strokeStyle = '#facc15';
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(-8, -13, 18, 24, 2);
  c.fill();
  c.stroke();
  // Cream pages edge
  c.fillStyle = '#fef3c7';
  c.fillRect(6, -11, 3.5, 20);
  // Gold Tanakh cover emblem
  c.strokeStyle = '#fde047';
  c.lineWidth = 1.2;
  c.strokeRect(-4, -8, 8, 14);
  c.fillStyle = '#fde047';
  c.fillRect(-2, -3, 4, 2);
  c.restore();

  if (showLightThrust) {
    c.strokeStyle = '#fef9c3';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(52, -12); c.lineTo(76, -12);
    c.moveTo(55, -2); c.lineTo(84, -2);
    c.moveTo(52, 8); c.lineTo(74, 8);
    c.stroke();
  }

  if (showHeavyArc) {
    c.fillStyle = 'rgba(250, 204, 21, 0.38)';
    c.beginPath();
    c.arc(41, -4, 19, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(249, 115, 22, 0.88)';
    c.lineWidth = 10;
    c.beginPath();
    c.arc(0, 0, 68, -0.45, 1.35);
    c.stroke();
    c.strokeStyle = 'rgba(253, 224, 71, 0.9)';
    c.lineWidth = 4.5;
    c.beginPath();
    c.arc(0, 0, 62, -0.35, 1.25);
    c.stroke();
  }

  c.restore(); // End Front Arm
  c.restore(); // End Torso

  // Pounce Special Aura
  if (isPounce) {
    c.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(10, -64, 52, -Math.PI * 0.4, Math.PI * 0.4);
    c.stroke();
  }

  if (f.blocking) {
    c.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(18, -68, 60, -Math.PI * 0.45, Math.PI * 0.45);
    c.stroke();
  }

  c.restore();
}

// =========================================================================
// ARCADE FIGHTER: קובי (KOBI) - Religious, Bald, Tanned, Kippah & Tzitzit
// =========================================================================
export function drawKobi(c, f, isPreview = false) {
  const t = isPreview ? state.bgTime : f.animTick;
  const moving = !isPreview && Math.abs(f.vx) > 0.6 && f.onGround;
  const inAir = !isPreview && !f.onGround;
  const breath = Math.sin(t * 0.11) * 1.6;
  const walkCycle = moving ? Math.sin(t * 0.34) : 0;
  const bob = moving ? Math.abs(Math.sin(t * 0.34)) * 3.5 : breath;
  const recoil = f.hitstun > 0 ? -0.18 : 0;
  let atkLean = 0;
  if (f.attack && f.attack.kind === 'light') {
    atkLean = Math.sin((f.attack.frame / f.attack.total) * Math.PI) * 0.12;
  } else if (f.attack && f.attack.kind === 'heavy') {
    const p = f.attack.frame / f.attack.total;
    atkLean = p < 0.35 ? -0.22 * (p / 0.35) : 0.26 * Math.sin(((p - 0.35) / 0.65) * Math.PI);
  }
  const lean = (f.attack && f.attack.kind === 'special') ? 0.22 : (f.blocking ? -0.06 : (f.attack ? atkLean : (moving ? 0.08 : recoil)));

  c.save();
  c.translate(f.x, f.y);
  c.scale(f.facing, 1);

  if (!isPreview) {
    c.fillStyle = 'rgba(0,0,0,0.44)';
    c.beginPath();
    c.ellipse(0, 4, 40, 10, 0, 0, Math.PI * 2);
    c.fill();
  }

  if (f.hitstun > 0 && t % 4 < 2) c.filter = 'brightness(1.65)';

  // Helper: Dark trousers & sneakers
  const drawLeg = (hipX, hipY, kneeX, kneeY, footX, footY, isBack) => {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = isBack ? '#0f172a' : '#1e293b';
    c.lineWidth = 18;
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(kneeX, kneeY);
    c.stroke();

    c.lineWidth = 14;
    c.beginPath();
    c.moveTo(kneeX, kneeY);
    c.lineTo(footX, footY - 8);
    c.stroke();

    c.save();
    c.translate(footX, footY);
    c.fillStyle = isBack ? '#334155' : '#0f172a';
    c.beginPath();
    c.moveTo(-10, -10);
    c.lineTo(5, -11);
    c.quadraticCurveTo(18, -9, 21, -2);
    c.lineTo(-10, -2);
    c.closePath();
    c.fill();
    c.fillStyle = '#e2e8f0';
    c.beginPath();
    c.roundRect(-11, -3.5, 33, 4, 1.5);
    c.fill();
    c.restore();
  };

  const backFootX = inAir ? -15 : -15 - walkCycle * 17;
  const backFootY = inAir ? -12 : 0;
  const frontFootX = inAir ? 17 : 17 + walkCycle * 17;
  const frontFootY = inAir ? -18 : 0;
  const hipY = -58 + bob;

  drawLeg(-6, hipY, backFootX + 5, -29 + bob * 0.5, backFootX, backFootY, true);

  // Back arm (tanned skin)
  c.save();
  c.translate(0, -104 + bob);
  c.rotate(lean);
  c.fillStyle = '#e2e8f0';
  c.beginPath();
  c.roundRect(6, -2, 14, 12, 5);
  c.fill();
  c.strokeStyle = '#9a5a34';
  c.lineWidth = 10;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(14, 5);
  c.lineTo(25, 14);
  c.lineTo(35, 9);
  c.stroke();
  c.fillStyle = '#8b4e2b';
  c.beginPath();
  c.arc(36, 9, 5, 0, Math.PI * 2);
  c.fill();
  c.restore();

  drawLeg(6, hipY, frontFootX + 4, -28 + bob * 0.5, frontFootX, frontFootY, false);

  // Torso, Tzitzit, Bald Head + Kippah & Front Arm
  c.save();
  c.translate(0, hipY);
  c.rotate(lean);

  // Belt
  c.fillStyle = '#090d16';
  c.fillRect(-16, -4, 32, 6.5);
  c.fillStyle = '#eab308';
  c.fillRect(4, -3.5, 7, 5.5);

  // Crisp White Button-Up Shirt
  const shirtGrad = c.createLinearGradient(-22, -56, 24, 0);
  shirtGrad.addColorStop(0, '#ffffff');
  shirtGrad.addColorStop(0.55, '#f1f5f9');
  shirtGrad.addColorStop(1, '#cbd5e1');
  c.fillStyle = shirtGrad;
  c.beginPath();
  c.moveTo(-16, -2);
  c.lineTo(-21, -43);
  c.quadraticCurveTo(-20, -56, -8, -57);
  c.lineTo(11, -57);
  c.quadraticCurveTo(23, -55, 22, -40);
  c.lineTo(16, -2);
  c.closePath();
  c.fill();
  c.strokeStyle = '#94a3b8';
  c.lineWidth = 1.2;
  c.stroke();

  // Shirt buttons & collar
  c.fillStyle = '#64748b';
  for (let by = -46; by <= -12; by += 11) {
    c.beginPath();
    c.arc(4, by, 1.4, 0, Math.PI * 2);
    c.fill();
  }

  // Hanging Tzitzit (ציציות) strings at the sides
  const tzSway = isPreview ? Math.sin(t * 0.09) * 2 : Math.max(-5, Math.min(5, -f.vx * 0.6 * f.facing));
  c.strokeStyle = '#f8fafc';
  c.lineWidth = 1.6;
  for (const tx of [-13, 13]) {
    c.beginPath();
    c.moveTo(tx, -2);
    c.lineTo(tx + tzSway, 17);
    c.moveTo(tx + 2.5, -2);
    c.lineTo(tx + 2.5 + tzSway * 1.1, 15);
    c.stroke();
  }

  // Tanned Neck
  const skinGrad = c.createLinearGradient(-8, -70, 12, -52);
  skinGrad.addColorStop(0, '#9a5a34');
  skinGrad.addColorStop(0.55, '#b47044');
  skinGrad.addColorStop(1, '#7c4220');
  c.fillStyle = skinGrad;
  c.beginPath();
  c.moveTo(-8, -54);
  c.lineTo(-6, -69);
  c.lineTo(9, -69);
  c.lineTo(11, -54);
  c.quadraticCurveTo(2, -48, -8, -54);
  c.fill();

  // Bald Tanned Head & Kippah
  c.save();
  c.translate(2, -81);

  const faceGrad = c.createRadialGradient(4, -5, 2, 0, 0, 20);
  faceGrad.addColorStop(0, '#c67d4f');
  faceGrad.addColorStop(0.65, '#a86238');
  faceGrad.addColorStop(1, '#7c4220');
  c.fillStyle = faceGrad;
  c.beginPath();
  c.moveTo(-12.5, -6);
  c.quadraticCurveTo(-13, -19, 0, -19.5);
  c.quadraticCurveTo(13, -19, 14.5, -5.5);
  c.lineTo(17, 0.5);
  c.lineTo(14.5, 2.5);
  c.lineTo(14.5, 9.5);
  c.quadraticCurveTo(10.5, 14.8, 2, 14.8);
  c.quadraticCurveTo(-9, 13.5, -12, 4.5);
  c.closePath();
  c.fill();

  // Subtle Bald Scalp Specular Shine
  c.fillStyle = 'rgba(255, 235, 215, 0.32)';
  c.beginPath();
  c.ellipse(3, -12, 5, 2.2, 0.2, 0, Math.PI * 2);
  c.fill();

  // Ear
  c.fillStyle = '#9a5a34';
  c.beginPath();
  c.ellipse(-10, 0, 3.3, 5.2, -0.12, 0, Math.PI * 2);
  c.fill();

  // Neat dark beard along jaw
  c.fillStyle = 'rgba(24, 24, 27, 0.65)';
  c.beginPath();
  c.moveTo(-9, 4.5);
  c.quadraticCurveTo(2, 15, 14.5, 9.5);
  c.lineTo(14.5, 4);
  c.lineTo(9.5, 4.5);
  c.quadraticCurveTo(2, 9.5, -8, 2);
  c.closePath();
  c.fill();

  // Eyes & Brows
  c.fillStyle = '#09090b';
  c.fillRect(4.5, -4.5, 4.5, 2.5);
  c.strokeStyle = '#09090b';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(3, -7.5);
  c.lineTo(11, -6);
  c.stroke();

  // Mouth
  if (f.attack || f.hitstun > 0) {
    c.fillStyle = '#450a0a';
    c.beginPath();
    c.ellipse(10.5, 7.8, 3.6, 2.3, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.fillRect(8.2, 6.2, 4.4, 1.4);
  } else {
    c.strokeStyle = '#451a03';
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(6.5, 7.8);
    c.quadraticCurveTo(10.5, 8.5, 13.5, 7.2);
    c.stroke();
  }

  // Dark Knitted Kippah (כיפה) sitting on bald head
  c.fillStyle = '#0f172a';
  c.strokeStyle = '#cbd5e1';
  c.lineWidth = 1.2;
  c.beginPath();
  c.ellipse(-1, -18, 9.5, 4.5, -0.12, Math.PI, 0);
  c.closePath();
  c.fill();
  c.stroke();

  c.restore(); // End Head

  // Front Muscular Arm & Punch
  let swingAngle = -0.25;
  let thrustX = 0;
  let showLightThrust = false;
  let showHeavyArc = false;
  let showSpecialArc = false;
  if (f.blocking) swingAngle = -1.25;
  else if (f.attack && f.attack.kind === 'special') {
    swingAngle = 0.25;
    showSpecialArc = true;
  } else if (f.attack && f.attack.kind === 'light') {
    const p = f.attack.frame / f.attack.total;
    thrustX = Math.sin(p * Math.PI) * 24;
    swingAngle = 0;
    showLightThrust = p > 0.2 && p < 0.85;
  } else if (f.attack && f.attack.kind === 'heavy') {
    const p = f.attack.frame / f.attack.total;
    swingAngle = p < 0.35
      ? -0.25 - (p / 0.35) * 1.75
      : -2.0 + Math.sin(((p - 0.35) / 0.65) * (Math.PI * 0.5)) * 2.9;
    showHeavyArc = p >= 0.3 && p < 0.85;
  }

  c.save();
  c.translate(-2 + thrustX, -46);
  c.rotate(swingAngle);

  // Rolled-up white sleeve
  c.fillStyle = '#f8fafc';
  c.beginPath();
  c.roundRect(-8, -7, 19, 15, 6);
  c.fill();

  // Tanned forearm & fist
  c.strokeStyle = '#b47044';
  c.lineWidth = 11;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(9, 1);
  c.lineTo(25, 4);
  c.lineTo(38, 0);
  c.stroke();

  c.fillStyle = '#9a5a34';
  c.beginPath();
  c.arc(40, 0, 6.2, 0, Math.PI * 2);
  c.fill();

  if (showLightThrust) {
    c.strokeStyle = '#e0f2fe';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(46, -8); c.lineTo(70, -8);
    c.moveTo(48, 0); c.lineTo(76, 0);
    c.moveTo(46, 8); c.lineTo(68, 8);
    c.stroke();
  }

  if (showHeavyArc) {
    const fistGlow = c.createRadialGradient(40, 0, 2, 40, 0, 20);
    fistGlow.addColorStop(0, 'rgba(250, 204, 21, 0.9)');
    fistGlow.addColorStop(0.5, 'rgba(239, 68, 68, 0.65)');
    fistGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    c.fillStyle = fistGlow;
    c.beginPath();
    c.arc(40, 0, 20, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    c.lineWidth = 11;
    c.beginPath();
    c.arc(0, 0, 66, -0.45, 1.35);
    c.stroke();
    c.strokeStyle = 'rgba(250, 204, 21, 0.92)';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, 60, -0.35, 1.25);
    c.stroke();
  }

  if (showSpecialArc) {
    c.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(0, 0, 56, -0.4, 1.2);
    c.stroke();
  }

  c.restore(); // End Arm
  c.restore(); // End Torso

  if (f.blocking) {
    c.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(18, -68, 60, -Math.PI * 0.45, Math.PI * 0.45);
    c.stroke();
  }

  c.restore();
}

const FIGHTER_RENDERERS = {
  moshiko: drawMoshiko,
  savana: drawSavana,
  meni: drawMeni,
  kobi: drawKobi
};

export function drawFighter(c, f, isPreview = false) {
  const fn = FIGHTER_RENDERERS[f.type] || drawMoshiko;
  fn(c, f, isPreview);
}


// =========================================================================
// ARCADE MATCH INTRO (2.75s CHARACTER SHOWCASE & NAME BANNER)
// =========================================================================
export function drawMatchIntro(c, p1, p2, frame) {
  const isP1Focus = frame < 68;
  const isP2Focus = frame >= 68 && frame < 132;
  const isVs = frame >= 132;

  // Smooth camera zoom & pan toward focused fighter
  let zoom = 1;
  let camX = STAGE_W * 0.5;
  let camY = STAGE_H * 0.5;

  if (isP1Focus) {
    const ease = Math.min(1, frame / 14);
    zoom = 1 + 0.18 * ease;
    camX = STAGE_W * 0.5 + (p1.x - STAGE_W * 0.5 + 80) * 0.55 * ease;
    camY = STAGE_H * 0.5 + 24 * ease;
  } else if (isP2Focus) {
    const localF = frame - 68;
    const ease = Math.min(1, localF / 14);
    zoom = 1.18;
    const prevX = STAGE_W * 0.5 + (p1.x - STAGE_W * 0.5 + 80) * 0.55;
    const nextX = STAGE_W * 0.5 + (p2.x - STAGE_W * 0.5 - 80) * 0.55;
    camX = prevX + (nextX - prevX) * ease;
    camY = STAGE_H * 0.5 + 24;
  } else {
    const localF = frame - 132;
    const ease = Math.min(1, localF / 10);
    zoom = 1.18 - 0.18 * ease;
    const prevX = STAGE_W * 0.5 + (p2.x - STAGE_W * 0.5 - 80) * 0.55;
    camX = prevX + (STAGE_W * 0.5 - prevX) * ease;
    camY = STAGE_H * 0.5 + 24 * (1 - ease);
  }

  c.save();
  c.translate(STAGE_W * 0.5, STAGE_H * 0.5);
  c.scale(zoom, zoom);
  c.translate(-camX, -camY);

  drawArena(c);
  drawFighter(c, p1);
  drawFighter(c, p2);

  // Spotlight & Scanline on focused fighter
  if (!isVs) {
    const target = isP1Focus ? p1 : p2;
    const localF = isP1Focus ? frame : frame - 68;
    const accent = isP1Focus ? '56, 189, 248' : '244, 63, 94';

    // Dim arena outside spotlight
    c.fillStyle = 'rgba(2, 6, 23, 0.45)';
    c.fillRect(0, 0, STAGE_W, STAGE_H);

    // Spotlight cone
    const spotGrad = c.createRadialGradient(target.x, GROUND_Y - 75, 20, target.x, GROUND_Y - 75, 175);
    spotGrad.addColorStop(0, `rgba(${accent}, 0.28)`);
    spotGrad.addColorStop(0.6, `rgba(${accent}, 0.08)`);
    spotGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    c.fillStyle = spotGrad;
    c.beginPath();
    c.arc(target.x, GROUND_Y - 75, 175, 0, Math.PI * 2);
    c.fill();

    // Redraw focused fighter brightly on top of dim layer
    drawFighter(c, target);

    // Sweeping horizontal scanner beam
    const scanY = GROUND_Y - 145 + ((localF * 4.5) % 150);
    c.strokeStyle = `rgba(${accent}, 0.85)`;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(target.x - 75, scanY);
    c.lineTo(target.x + 75, scanY);
    c.stroke();
  }

  c.restore();

  // Screen-space Nameplate / VS Banner
  c.save();
  if (!isVs) {
    const target = isP1Focus ? p1 : p2;
    const info = CHAR_INFO[target.type];
    const roleLabel = isP1Focus ? 'שחקן 1' : (state.mode === 'cpu' ? 'מחשב (CPU)' : 'שחקן 2');
    const accentHex = isP1Focus ? '#38bdf8' : '#fb7185';
    const boxW = 340;
    const boxH = 82;
    const boxX = isP1Focus ? 60 : STAGE_W - boxW - 60;
    const boxY = STAGE_H - 118;

    c.fillStyle = 'rgba(15, 23, 42, 0.88)';
    c.strokeStyle = accentHex;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(boxX, boxY, boxW, boxH, 16);
    c.fill();
    c.stroke();

    c.textAlign = 'center';
    c.fillStyle = accentHex;
    c.font = '700 15px Rubik, sans-serif';
    c.fillText(roleLabel, boxX + boxW * 0.5, boxY + 26);

    c.fillStyle = '#fde047';
    c.font = '900 32px Rubik, sans-serif';
    c.fillText(`${info.icon} ${target.name}`, boxX + boxW * 0.5, boxY + 64);
  } else {
    const p1Info = CHAR_INFO[p1.type];
    const p2Info = CHAR_INFO[p2.type];

    c.fillStyle = 'rgba(15, 23, 42, 0.84)';
    c.strokeStyle = '#facc15';
    c.lineWidth = 3.5;
    c.beginPath();
    c.roundRect(STAGE_W * 0.5 - 260, STAGE_H * 0.5 - 52, 520, 104, 20);
    c.fill();
    c.stroke();

    c.textAlign = 'center';
    c.fillStyle = '#facc15';
    c.font = '900 40px Rubik, sans-serif';
    c.fillText('VS', STAGE_W * 0.5, STAGE_H * 0.5 + 14);

    c.font = '900 26px Rubik, sans-serif';
    c.fillStyle = '#38bdf8';
    c.fillText(`${p1Info.icon} ${p1.name}`, STAGE_W * 0.5 - 145, STAGE_H * 0.5 + 10);

    c.fillStyle = '#fb7185';
    c.fillText(`${p2Info.icon} ${p2.name}`, STAGE_W * 0.5 + 145, STAGE_H * 0.5 + 10);
  }
  c.restore();
}
