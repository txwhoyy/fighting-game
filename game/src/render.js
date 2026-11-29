// Duel Arena — everything drawn on screen.
// One clear job: the stage, the two fighters, projectiles, hit sparks,
// particles and every HUD element. No game rules live here.

import { ARENA, CONTROLS, FIGHTERS, MAX_METER, ROUND_TIME } from './config.js';

// ---------- stage ----------

export function drawStage(ctx, time) {
  const { width, height, floorY } = ARENA;
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, '#1b1033');
  sky.addColorStop(0.55, '#57204a');
  sky.addColorStop(1, '#c65a2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, floorY + 2);
  // Low sun.
  const sun = ctx.createRadialGradient(640, 430, 10, 640, 430, 190);
  sun.addColorStop(0, 'rgba(255,214,120,0.95)');
  sun.addColorStop(0.5, 'rgba(255,150,60,0.55)');
  sun.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(380, 170, 520, 520);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(640, 430, 62, 0, Math.PI * 2);
  ctx.fill();
  // Far ridge and torii-like gate silhouettes.
  ctx.fillStyle = '#2a1540';
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(0, 500);
  ctx.lineTo(180, 430);
  ctx.lineTo(360, 505);
  ctx.lineTo(560, 445);
  ctx.lineTo(760, 510);
  ctx.lineTo(980, 440);
  ctx.lineTo(1160, 500);
  ctx.lineTo(1280, 470);
  ctx.lineTo(1280, floorY);
  ctx.closePath();
  ctx.fill();
  // Two stone pillars framing the arena.
  drawPillar(ctx, 96, floorY, time, 0);
  drawPillar(ctx, 1184, floorY, time, 1);
  // Stone floor.
  const floor = ctx.createLinearGradient(0, floorY, 0, height);
  floor.addColorStop(0, '#4a3b52');
  floor.addColorStop(0.15, '#332a3d');
  floor.addColorStop(1, '#171021');
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorY, width, height - floorY);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(0, floorY + 22 + i * 22);
    ctx.lineTo(width, floorY + 22 + i * 22);
    ctx.stroke();
  }
  // Center emblem on the floor.
  ctx.save();
  ctx.translate(640, floorY + 58);
  ctx.strokeStyle = 'rgba(255,210,63,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPillar(ctx, x, floorY, time, phase) {
  const flicker = 0.75 + Math.sin(time * 0.09 + phase * 2.4) * 0.15 + Math.sin(time * 0.23 + phase) * 0.08;
  ctx.fillStyle = '#241a30';
  ctx.fillRect(x - 26, floorY - 260, 52, 260);
  ctx.fillStyle = '#3a2c4a';
  ctx.fillRect(x - 34, floorY - 272, 68, 16);
  ctx.fillRect(x - 34, floorY - 14, 68, 14);
  // Brazier flame.
  const glow = ctx.createRadialGradient(x, floorY - 292, 4, x, floorY - 292, 60);
  glow.addColorStop(0, `rgba(255,170,40,${0.85 * flicker})`);
  glow.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 60, floorY - 352, 120, 120);
  ctx.fillStyle = '#ff9a1f';
  ctx.beginPath();
  ctx.moveTo(x - 12, floorY - 278);
  ctx.quadraticCurveTo(x - 16 * flicker, floorY - 306, x, floorY - 318 - 6 * flicker);
  ctx.quadraticCurveTo(x + 16 * flicker, floorY - 306, x + 12, floorY - 278);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(x - 6, floorY - 278);
  ctx.quadraticCurveTo(x - 8, floorY - 296, x, floorY - 306);
  ctx.quadraticCurveTo(x + 8, floorY - 296, x + 6, floorY - 278);
  ctx.closePath();
  ctx.fill();
}

// ---------- fighters ----------

export function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const x = fighter.x;
  const groundY = fighter.y;
  const f = fighter.facing;
  const h = fighter.height;
  const w = fighter.width;
  const bob = fighter.state === 'idle' ? Math.sin(time * 0.11 + x * 0.01) * 2 : 0;
  const top = groundY - h + bob;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(f, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.62, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (fighter.state === 'ko') {
    drawKnockedOut(ctx, def, w, h);
    ctx.restore();
    return;
  }

  const lean = fighter.state === 'hurt' ? -0.22 : fighter.state === 'win' ? 0.08 : 0;
  const crouch = fighter.state === 'block' ? 0.28 : 0;
  ctx.translate(0, -h + bob);
  ctx.rotate(lean + crouch * 0.1);

  const legSwing = fighter.state === 'walk' ? Math.sin(fighter.walkCycle) * 14 : 0;
  const bodyH = h * (fighter.state === 'block' ? 0.62 : 0.78);
  const hipY = bodyH;

  // Back leg, front leg.
  drawLeg(ctx, def, -w * 0.16, hipY, h - hipY, -legSwing, false);
  drawLeg(ctx, def, w * 0.16, hipY, h - hipY, legSwing, true);
  // Torso.
  drawTorso(ctx, def, w, bodyH, fighter.state);
  // Head with crest.
  drawHead(ctx, def, w, bodyH, time);
  // Arms depend on the pose.
  drawArms(ctx, fighter, def, w, bodyH, time);

  ctx.restore();

  // Block shimmer.
  if (fighter.state === 'block') {
    ctx.save();
    ctx.globalAlpha = 0.28 + Math.sin(time * 0.2) * 0.06;
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.ellipse(x + f * w * 0.3, groundY - h * 0.55, 14, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawLeg(ctx, def, ox, hipY, legLen, swing, front) {
  ctx.save();
  ctx.translate(ox, hipY);
  ctx.rotate((swing / legLen) * 0.9);
  ctx.fillStyle = front ? def.dark : shade(def.dark, -18);
  roundRect(ctx, -7, 0, 14, legLen - 8, 6);
  ctx.fill();
  ctx.fillStyle = front ? def.color : shade(def.dark, -10);
  roundRect(ctx, -8, legLen - 12, 22, 10, 4);
  ctx.fill();
  ctx.restore();
}

function drawTorso(ctx, def, w, bodyH, state) {
  const broad = def.build === 'broad';
  const topW = broad ? w * 0.62 : w * 0.44;
  const botW = broad ? w * 0.5 : w * 0.4;
  const grad = ctx.createLinearGradient(0, 0, 0, bodyH);
  grad.addColorStop(0, def.color);
  grad.addColorStop(1, def.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-topW, 6);
  ctx.lineTo(topW, 6);
  ctx.lineTo(botW, bodyH);
  ctx.lineTo(-botW, bodyH);
  ctx.closePath();
  ctx.fill();
  // Belt and chest mark.
  ctx.fillStyle = def.light;
  ctx.fillRect(-botW, bodyH - 12, botW * 2, 8);
  ctx.fillStyle = def.accent;
  ctx.beginPath();
  ctx.arc(0, bodyH * 0.42, broad ? 9 : 7, 0, Math.PI * 2);
  ctx.fill();
  if (state === 'hurt') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕', 0, bodyH * 0.42 + 7);
  }
}

function drawHead(ctx, def, w, bodyH, time) {
  const r = def.build === 'broad' ? 21 : 18;
  const cx = 2;
  const cy = -r * 0.7;
  // Crest: flame tuft for Ember, wave crest for Tide.
  ctx.fillStyle = def.accent;
  if (def.build === 'broad') {
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - 4);
    ctx.quadraticCurveTo(cx - r * 0.7, cy - r * 1.7, cx, cy - r * 1.9);
    ctx.quadraticCurveTo(cx + r * 0.6, cy - r * 1.5, cx + r * 0.8, cy - 6);
    ctx.quadraticCurveTo(cx + r * 0.3, cy - r * 0.8, cx, cy - 2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - r * 1.1, cy + 2);
    ctx.quadraticCurveTo(cx - r * 0.4, cy - r * 1.6, cx + r * 0.9, cy - r * 1.2);
    ctx.quadraticCurveTo(cx + r * 0.2, cy - r * 0.6, cx + r * 0.7, cy + 2);
    ctx.closePath();
    ctx.fill();
  }
  // Face.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  // Headband.
  ctx.fillStyle = def.color;
  ctx.fillRect(cx - r, cy - r * 0.55, r * 2, 7);
  // Eye: determined, angled.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.42, cy - 1, 4.5, 3, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx + r * 0.5, cy - 2, 1.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawArms(ctx, fighter, def, w, bodyH, time) {
  const state = fighter.state;
  const frame = fighter.stateFrame;
  const shoulderY = bodyH * 0.22;
  const armLen = def.build === 'broad' ? 52 : 58;
  // Rear arm (resting).
  drawArm(ctx, def, -w * 0.28, shoulderY, armLen, 0.5, false);
  // Front arm pose.
  if (state === 'punch') {
    const ext = punchExtension(frame);
    drawArm(ctx, def, w * 0.3, shoulderY, armLen + ext, -0.06, true, ext > 30);
  } else if (state === 'kick') {
    drawArm(ctx, def, w * 0.3, shoulderY, armLen, -0.9, true);
    drawKickLeg(ctx, fighter, def, w, bodyH);
  } else if (state === 'bolt') {
    const charge = Math.min(1, frame / 14);
    drawArm(ctx, def, w * 0.3, shoulderY, armLen, -1.2 + charge * 0.3, true, true);
    if (charge > 0.3) {
      const gx = w * 0.3 + Math.cos(-1.2) * armLen;
      const gy = shoulderY + Math.sin(-1.2) * armLen;
      const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, 26 + charge * 18);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, def.boltColor);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, 26 + charge * 18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state === 'block') {
    drawArm(ctx, def, w * 0.3, shoulderY, armLen, -0.5, true);
  } else if (state === 'win') {
    drawArm(ctx, def, w * 0.3, shoulderY, armLen, -2.4, true);
  } else {
    const swing = fighter.state === 'walk' ? Math.sin(fighter.walkCycle) * 0.35 : Math.sin(time * 0.08) * 0.06;
    drawArm(ctx, def, w * 0.3, shoulderY, armLen, 0.35 + swing, true);
  }
}

function punchExtension(frame) {
  if (frame < 5) return (frame / 5) * 46;
  if (frame < 9) return 46;
  return Math.max(0, 46 - (frame - 9) * 9);
}

function drawArm(ctx, def, ox, oy, len, angle, front, fistGlow) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  ctx.fillStyle = front ? def.color : shade(def.dark, -18);
  roundRect(ctx, -6, 0, 12, len - 10, 6);
  ctx.fill();
  ctx.fillStyle = fistGlow ? def.light : '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, len - 6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKickLeg(ctx, fighter, def, w, bodyH) {
  const frame = fighter.stateFrame;
  const ext = frame < 9 ? (frame / 9) * 66 : frame < 14 ? 66 : Math.max(0, 66 - (frame - 14) * 12);
  ctx.save();
  ctx.translate(w * 0.2, bodyH * 0.95);
  ctx.rotate(-0.12);
  ctx.fillStyle = def.dark;
  roundRect(ctx, 0, -8, ext + 26, 16, 7);
  ctx.fill();
  ctx.fillStyle = def.color;
  roundRect(ctx, ext + 8, -9, 24, 18, 6);
  ctx.fill();
  ctx.restore();
}

function drawKnockedOut(ctx, def, w, h) {
  // Lying flat on the floor: the body is horizontal, head on the ground.
  ctx.rotate(0.06);
  ctx.fillStyle = def.dark;
  roundRect(ctx, -w * 0.9, -24, w * 1.8, 24, 11);
  ctx.fill();
  ctx.fillStyle = def.color;
  roundRect(ctx, -w * 0.9, -24, w * 0.7, 24, 11);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(-w * 1.05, -12, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-w * 1.05 - 7, -18);
  ctx.lineTo(-w * 1.05 + 3, -6);
  ctx.moveTo(-w * 1.05 + 3, -18);
  ctx.lineTo(-w * 1.05 - 7, -6);
  ctx.stroke();
}

// ---------- projectiles, particles, sparks ----------

export function drawProjectile(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.35, p.color);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(p.dir * 6, 0, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06);
      ctx.stroke();
    } else if (p.kind === 'ember') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'text') {
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 4;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }
}

// ---------- HUD ----------

export function drawHUD(ctx, game, time) {
  const { width } = ARENA;
  const p1 = game.p1;
  const p2 = game.p2;
  ctx.save();
  // Top bar backing.
  ctx.fillStyle = 'rgba(10,6,18,0.72)';
  ctx.fillRect(0, 0, width, 108);

  drawHealthBar(ctx, 40, 26, 460, 26, p1, false);
  drawHealthBar(ctx, width - 500, 26, 460, 26, p2, true);

  // Fighter names.
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = p1.def.light;
  ctx.fillText(p1.def.name, 40, 84);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(p1.def.title, 150, 84);
  ctx.textAlign = 'right';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = p2.def.light;
  ctx.fillText(p2.def.name, width - 40, 84);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(p2.def.title, width - 150, 84);

  // Round pips.
  drawPips(ctx, 40, 94, p1.wins);
  drawPips(ctx, width - 40, 94, p2.wins, true);

  // Timer in the middle.
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillStyle = game.timeLeft <= 10 && game.phase === 'fight' ? '#ff5a4d' : '#ffffff';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timeLeft))), width / 2, 62);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(`ROUND ${game.round}`, width / 2, 88);

  // Meter bars.
  drawMeter(ctx, 40, 96, 200, p1, false);
  drawMeter(ctx, width - 240, 96, 200, p2, true);
  ctx.restore();
}

function drawHealthBar(ctx, x, y, w, h, fighter, flip) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  const frac = Math.max(0, fighter.hp / 100);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  if (frac > 0.5) {
    grad.addColorStop(0, '#ffd23f');
    grad.addColorStop(1, '#7ee787');
  } else if (frac > 0.25) {
    grad.addColorStop(0, '#ffb347');
    grad.addColorStop(1, '#ff9a1f');
  } else {
    grad.addColorStop(0, '#ff5a4d');
    grad.addColorStop(1, '#c22e00');
  }
  ctx.fillStyle = grad;
  const barW = (w - 4) * frac;
  if (flip) {
    roundRect(ctx, x + 2 + (w - 4 - barW), y + 2, barW, h - 4, 4);
  } else {
    roundRect(ctx, x + 2, y + 2, barW, h - 4, 4);
  }
  ctx.fill();
  // Segment ticks.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w / 4) * i, y + 2);
    ctx.lineTo(x + (w / 4) * i, y + h - 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMeter(ctx, x, y, w, fighter, flip) {
  const frac = fighter.meter / MAX_METER;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, 10, 5);
  ctx.fill();
  ctx.fillStyle = fighter.def.accent;
  const barW = w * frac;
  if (barW > 2) {
    if (flip) roundRect(ctx, x + (w - barW), y + 1, barW, 8, 4);
    else roundRect(ctx, x, y + 1, barW, 8, 4);
    ctx.fill();
  }
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillStyle = frac >= 0.3 ? fighter.def.light : 'rgba(255,255,255,0.5)';
  ctx.fillText(fighter.meter >= 30 ? 'BOLT READY' : 'METER', flip ? x + w : x, y + 22);
  ctx.restore();
}

function drawPips(ctx, x, y, wins, rightAlign) {
  for (let i = 0; i < 2; i++) {
    const px = rightAlign ? x - i * 26 - 12 : x + i * 26;
    ctx.save();
    ctx.fillStyle = i < wins ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// ---------- banners, title, footer ----------

export function drawBanner(ctx, text, subtext, color) {
  const { width, height } = ARENA;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,6,18,0.55)';
  ctx.fillRect(0, height / 2 - 118, width, 170);
  ctx.font = 'bold 92px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText(text, width / 2, height / 2 - 8);
  ctx.fillStyle = color;
  ctx.fillText(text, width / 2, height / 2 - 8);
  if (subtext) {
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subtext, width / 2, height / 2 + 38);
  }
  ctx.restore();
}

export function drawTitle(ctx, time) {
  const { width, height } = ARENA;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,18,0.62)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  // Logo.
  ctx.font = 'bold 96px sans-serif';
  const grad = ctx.createLinearGradient(width / 2 - 320, 0, width / 2 + 320, 0);
  grad.addColorStop(0, '#ff7a1a');
  grad.addColorStop(0.5, '#ffd23f');
  grad.addColorStop(1, '#19b8d8');
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText('DUEL ARENA', width / 2, 168);
  ctx.fillStyle = grad;
  ctx.fillText('DUEL ARENA', width / 2, 168);
  ctx.font = 'bold 34px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('EMBER  vs  TIDE', width / 2, 222);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('A two-player fighting game — first to win 2 rounds takes the match.', width / 2, 258);

  // Start button (pulsing).
  const pulse = 1 + Math.sin(time * 0.12) * 0.03;
  ctx.save();
  ctx.translate(width / 2, 330);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, -170, -32, 340, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('START DUEL', 0, 10);
  ctx.restore();

  // Controls table.
  ctx.textAlign = 'left';
  drawControlsColumn(ctx, 300, 420, 'PLAYER 1 — EMBER', FIGHTERS.ember, CONTROLS.p1);
  drawControlsColumn(ctx, 700, 420, 'PLAYER 2 — TIDE', FIGHTERS.tide, CONTROLS.p2);
  ctx.textAlign = 'center';
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Block with S / ↓ — a blocked hit only chips 2 HP.  Build meter to fire your bolt (H / O).', width / 2, 660);
  ctx.fillText('Click START DUEL or press Enter.  Mouse: click the button.  Keyboard: everything else.', width / 2, 688);
  ctx.restore();
}

function drawControlsColumn(ctx, x, y, title, def, rows) {
  ctx.fillStyle = def.light;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(title, x, y);
  ctx.font = '18px sans-serif';
  rows.forEach(([key, action], i) => {
    const rowY = y + 34 + i * 30;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(key, x, rowY);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText(action, x + 110, rowY);
  });
}

export function drawFooter(ctx, game) {
  const { width, height } = ARENA;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  const p1 = 'P1  A/D move · W jump · S block · F punch · G kick · H bolt';
  const p2 = 'P2  ←/→ move · ↑ jump · ↓ block · K punch · L kick · O bolt';
  ctx.fillText(`${p1}      ${p2}`, width / 2, height - 16);
  ctx.restore();
}

// ---------- helpers ----------

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}
