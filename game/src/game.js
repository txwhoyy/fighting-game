// Duel Arena — the match: rounds, timer, hits, projectiles, particles,
// the autopilot that plays both fighters, and the screenshot poses.
// One clear job: the rules of a match. Fighters, drawing and sound live elsewhere.

import { ARENA, FIGHTERS, MOVES, ROUND_TIME, ROUNDS_TO_WIN } from './config.js';
import { Fighter, STATES } from './fighter.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { SoundBank } from './audio.js';
import { drawBanner, drawFighter, drawFooter, drawHUD, drawParticles, drawProjectile, drawStage, drawTitle } from './render.js';

export const PHASES = {
  TITLE: 'title',
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();
    this.sound = new SoundBank();
    this.p1 = new Fighter(FIGHTERS.ember, 420, 1);
    this.p2 = new Fighter(FIGHTERS.tide, 860, -1);
    this.phase = PHASES.TITLE;
    this.phaseFrame = 0;
    this.round = 1;
    this.timeLeft = ROUND_TIME;
    this.timerAcc = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.projectiles = [];
    this.particles = [];
    this.banner = null; // { text, subtext, color, until }
    this.winner = null;
    this.roundWinner = null;
    this.statusEl = document.getElementById('status');
    this.params = new URLSearchParams(window.location.search);
    this.auto = this.params.get('auto') === '1';
    this.rng = mulberry32(Number(this.params.get('seed') || 20261129));
    this.autoState = { p1: { next: 0, plan: 'approach' }, p2: { next: 0, plan: 'approach' } };
    this.announced = '';
    this.applyPose();
  }

  // Screenshot poses (?pose=intro|brawl|ko): the same states the real game
  // reaches, entered directly so a still frame can show them.
  applyPose() {
    const pose = this.params.get('pose');
    if (!pose) return;
    if (pose === 'ko') {
      this.p2.hp = 0;
      this.p2.setState(STATES.KO);
      this.p2.x = 880;
      this.p1.x = 640;
      this.p1.setState(STATES.WIN);
      this.p1.wins = 1;
      this.roundWinner = this.p1;
      this.phase = PHASES.ROUND_END;
      this.phaseFrame = 0;
      this.banner = { text: 'K.O.!', subtext: 'EMBER WINS THE ROUND', color: '#ffd23f' };
      this.announce('K.O. Ember wins the round.');
    } else if (pose === 'brawl') {
      this.phase = PHASES.FIGHT;
      this.phaseFrame = 0;
      this.p1.x = 480;
      this.p2.x = 800;
      this.p1.hp = 64;
      this.p2.hp = 71;
      this.p1.meter = 46;
      this.p2.meter = 30;
      this.timeLeft = 41;
      this.auto = true;
    } else if (pose === 'intro') {
      this.phase = PHASES.INTRO;
      this.phaseFrame = 0;
      this.banner = { text: 'ROUND 1', subtext: 'FIGHT!', color: '#ffd23f' };
    }
  }

  announce(text) {
    if (text === this.announced) return;
    this.announced = text;
    if (this.statusEl) this.statusEl.textContent = text;
  }

  startMatch() {
    this.p1.wins = 0;
    this.p2.wins = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.projectiles = [];
    this.particles = [];
    this.timeLeft = ROUND_TIME;
    this.timerAcc = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.roundWinner = null;
    this.phase = PHASES.INTRO;
    this.phaseFrame = 0;
    this.banner = { text: `ROUND ${this.round}`, subtext: 'FIGHT!', color: '#ffd23f' };
    this.sound.bell();
    this.announce(`Round ${this.round}. Fight!`);
  }

  endRound(winner, reason) {
    this.roundWinner = winner;
    this.phase = PHASES.ROUND_END;
    this.phaseFrame = 0;
    winner.wins += 1;
    winner.setState(STATES.WIN);
    const loser = winner === this.p1 ? this.p2 : this.p1;
    if (loser.alive) loser.setState(STATES.IDLE);
    if (reason === 'ko') {
      this.banner = { text: 'K.O.!', subtext: `${winner.def.name} WINS THE ROUND`, color: '#ffd23f' };
      this.sound.ko();
      this.shake = 14;
    } else {
      this.banner = { text: 'TIME UP!', subtext: `${winner.def.name} WINS THE ROUND`, color: '#ffd23f' };
      this.sound.bell();
    }
    this.announce(`${this.banner.text} ${winner.def.name} wins round ${this.round}.`);
  }

  endMatch() {
    this.winner = this.roundWinner;
    this.phase = PHASES.MATCH_END;
    this.phaseFrame = 0;
    this.banner = { text: `${this.winner.def.name} WINS!`, subtext: 'THE ARENA HAS ITS CHAMPION', color: '#ffd23f' };
    this.sound.win();
    this.announce(`${this.winner.def.name} wins the match.`);
  }

  // ---------- input ----------

  readIntent(fighter, bindings, autoKey) {
    if (this.auto) return this.autopilot(fighter, autoKey);
    const input = this.input;
    return {
      left: input.held(bindings, 'left'),
      right: input.held(bindings, 'right'),
      jump: input.tapped(bindings, 'jump'),
      block: input.held(bindings, 'block'),
      punch: input.tapped(bindings, 'punch'),
      kick: input.tapped(bindings, 'kick'),
      bolt: input.tapped(bindings, 'bolt'),
    };
  }

  // A simple brain for attract mode and screenshots: walk in, strike in
  // range, sometimes block, sometimes fire a bolt when the meter allows.
  autopilot(fighter, key) {
    const foe = fighter === this.p1 ? this.p2 : this.p1;
    const st = this.autoState[key];
    const gap = Math.abs(foe.x - fighter.x);
    const dir = foe.x > fighter.x ? 1 : -1;
    const now = this.phaseFrame;
    if (now >= st.next) {
      const roll = this.rng();
      st.plan = roll < 0.42 ? 'approach' : roll < 0.62 ? 'attack' : roll < 0.74 ? 'block' : roll < 0.86 ? 'bolt' : 'retreat';
      st.next = now + 24 + Math.floor(this.rng() * 50);
    }
    const intent = { left: false, right: false, jump: false, block: false, punch: false, kick: false, bolt: false };
    if (fighter.busy || fighter.state === STATES.KO) return intent;
    if (st.plan === 'block') {
      intent.block = true;
      return intent;
    }
    if (st.plan === 'retreat') {
      intent.left = dir < 0;
      intent.right = dir > 0;
      return intent;
    }
    if (gap > MOVES.kick.range + 6) {
      intent.left = dir < 0;
      intent.right = dir > 0;
      if (st.plan === 'bolt' && fighter.meter >= MOVES.bolt.meterCost) intent.bolt = true;
      if (this.rng() < 0.01) intent.jump = true;
      return intent;
    }
    if (gap <= MOVES.punch.range) intent.punch = this.rng() < 0.7;
    else intent.kick = this.rng() < 0.7;
    if (st.plan === 'bolt' && fighter.meter >= MOVES.bolt.meterCost && gap > 200) intent.bolt = true;
    return intent;
  }

  // ---------- combat ----------

  tryStrike(attacker, defender) {
    if (!attacker.inActiveWindow() || attacker.moveHasHit) return;
    const move = attacker.move;
    const reach = Math.abs(defender.x - attacker.x);
    const vertical = Math.abs(defender.y - attacker.y);
    const inFront = Math.sign(defender.x - attacker.x) === attacker.facing || reach < 30;
    if (reach <= move.range + defender.width / 2 && vertical < 130 && inFront) {
      attacker.moveHasHit = true;
      const result = defender.takeHit(move, attacker.x);
      attacker.gainMeter(move.meter);
      const hitX = defender.x - attacker.facing * (defender.width / 2);
      const hitY = defender.y - defender.height * 0.6;
      if (result === 'blocked') {
        this.sound.block();
        this.spawnSparks(hitX, hitY, '#8ff0ff', 6);
        this.spawnText(hitX, hitY - 30, 'BLOCK', '#8ff0ff');
      } else {
        this.sound[move.sound]();
        this.hitstop = move.hitstop / 16.7;
        this.shake = move.damage >= 10 ? 8 : 4;
        this.spawnSparks(hitX, hitY, attacker.def.light, move.damage >= 10 ? 16 : 10);
        this.spawnText(hitX, hitY - 34, `-${move.damage}`, '#ffffff');
        if (!defender.alive) this.endRound(attacker, 'ko');
      }
    }
  }

  fireBolt(fighter) {
    const def = fighter.def;
    this.projectiles.push({
      x: fighter.x + fighter.facing * (fighter.width / 2 + 18),
      y: fighter.y - fighter.height * 0.62,
      vx: fighter.facing * MOVES.bolt.speed,
      dir: fighter.facing,
      color: def.boltColor,
      owner: fighter,
    });
    this.sound.bolt();
    this.spawnEmbers(fighter.x + fighter.facing * 40, fighter.y - fighter.height * 0.6, def.boltColor, 8);
  }

  spawnSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = this.rng() * Math.PI * 2;
      const speed = 3 + this.rng() * 7;
      this.particles.push({
        kind: 'spark', x, y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1,
        life: 14 + this.rng() * 8, maxLife: 22, color, size: 2,
      });
    }
  }

  spawnEmbers(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'ember', x: x + (this.rng() - 0.5) * 30, y: y + (this.rng() - 0.5) * 20,
        vx: (this.rng() - 0.5) * 2, vy: -0.5 - this.rng() * 1.5,
        life: 20 + this.rng() * 14, maxLife: 34, color, size: 2 + this.rng() * 3,
      });
    }
  }

  spawnText(x, y, text, color) {
    this.particles.push({ kind: 'text', x, y, vx: 0, vy: -1.2, life: 34, maxLife: 34, color, text, size: 0 });
  }

  // ---------- update ----------

  update() {
    const input = this.input;
    if (this.phase === PHASES.TITLE) {
      // Attract mode (?auto=1) starts the match on its own so the game
      // plays itself for a demo or a screenshot, no key press needed.
      if (this.auto || input.startPressed()) {
        this.sound.unlock();
        this.startMatch();
      }
      input.consumeClick();
      input.endFrame();
      return;
    }

    if (this.phase === PHASES.INTRO) {
      this.phaseFrame++;
      if (this.phaseFrame >= 100) {
        this.phase = PHASES.FIGHT;
        this.phaseFrame = 0;
        this.banner = null;
      }
      input.endFrame();
      return;
    }

    if (this.phase === PHASES.ROUND_END) {
      this.phaseFrame++;
      this.updateParticles();
      if (this.phaseFrame >= 150) {
        if (this.roundWinner.wins >= ROUNDS_TO_WIN) this.endMatch();
        else {
          this.round += 1;
          this.startRound();
        }
      }
      input.endFrame();
      return;
    }

    if (this.phase === PHASES.MATCH_END) {
      this.phaseFrame++;
      this.updateParticles();
      if (this.phaseFrame >= 200 && input.startPressed()) {
        this.phase = PHASES.TITLE;
        this.phaseFrame = 0;
        this.banner = null;
        this.p1.reset(420, 1);
        this.p2.reset(860, -1);
      }
      input.endFrame();
      return;
    }

    // FIGHT
    this.phaseFrame++;
    this.timerAcc++;
    if (this.timerAcc >= 60) {
      this.timerAcc = 0;
      this.timeLeft -= 1;
      if (this.timeLeft <= 0) {
        const winner = this.p1.hp === this.p2.hp ? (this.p1.x < this.p2.x ? this.p1 : this.p2) : this.p1.hp > this.p2.hp ? this.p1 : this.p2;
        this.endRound(winner, 'time');
        input.endFrame();
        return;
      }
    }

    if (this.hitstop > 0) {
      this.hitstop -= 1;
      input.endFrame();
      return; // freeze frame: the hit lands harder
    }

    const act1 = this.readIntent(this.p1, P1_KEYS, 'p1');
    const act2 = this.readIntent(this.p2, P2_KEYS, 'p2');
    const prevState1 = this.p1.state;
    const prevState2 = this.p2.state;
    this.p1.update(act1, this.p2);
    this.p2.update(act2, this.p1);
    if (this.p1.state === STATES.JUMP && prevState1 !== STATES.JUMP) this.sound.jump();
    if (this.p2.state === STATES.JUMP && prevState2 !== STATES.JUMP) this.sound.jump();
    if (this.p1.state === STATES.BOLT && prevState1 !== STATES.BOLT) this.fireBolt(this.p1);
    if (this.p2.state === STATES.BOLT && prevState2 !== STATES.BOLT) this.fireBolt(this.p2);
    this.p1.separateFrom(this.p2);
    this.tryStrike(this.p1, this.p2);
    if (this.phase === PHASES.FIGHT) this.tryStrike(this.p2, this.p1);
    this.updateProjectiles();
    this.updateParticles();
    if (this.shake > 0) this.shake *= 0.88;
    if (this.shake < 0.3) this.shake = 0;
    input.endFrame();
  }

  updateProjectiles() {
    for (const p of this.projectiles) {
      p.x += p.vx;
      const foe = p.owner === this.p1 ? this.p2 : this.p1;
      if (foe.alive && Math.abs(p.x - foe.x) < foe.width / 2 + 14 && Math.abs(p.y - (foe.y - foe.height / 2)) < foe.height / 2 + 14) {
        const result = foe.takeHit(MOVES.bolt, p.x - p.vx);
        if (result === 'blocked') {
          this.sound.block();
          this.spawnSparks(p.x, p.y, '#8ff0ff', 6);
        } else {
          this.sound.punch();
          this.hitstop = MOVES.bolt.hitstop / 16.7;
          this.shake = 6;
          this.spawnSparks(p.x, p.y, p.color, 14);
          this.spawnText(p.x, p.y - 30, `-${MOVES.bolt.damage}`, '#ffffff');
          if (!foe.alive) this.endRound(p.owner, 'ko');
        }
        p.dead = true;
      }
      if (p.x < ARENA.leftBound - 40 || p.x > ARENA.rightBound + 40) p.dead = true;
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  updateParticles() {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark') p.vy += 0.25;
      p.life -= 1;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  // ---------- render ----------

  render(time) {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate((this.rng() - 0.5) * this.shake, (this.rng() - 0.5) * this.shake);
    }
    drawStage(ctx, time);
    for (const p of this.projectiles) drawProjectile(ctx, p);
    // Draw the fighter standing further back first.
    const order = this.p1.y === this.p2.y ? [this.p1, this.p2] : this.p1.y > this.p2.y ? [this.p2, this.p1] : [this.p1, this.p2];
    for (const f of order) drawFighter(ctx, f, time);
    drawParticles(ctx, this.particles);
    ctx.restore();

    if (this.phase !== PHASES.TITLE) drawHUD(ctx, this, time);
    if (this.phase === PHASES.TITLE) drawTitle(ctx, time);
    if (this.banner && (this.phase === PHASES.INTRO || this.phase === PHASES.ROUND_END || this.phase === PHASES.MATCH_END)) {
      drawBanner(ctx, this.banner.text, this.banner.subtext, this.banner.color);
    }
    if (this.phase === PHASES.FIGHT) drawFooter(ctx, this);
    if (this.phase === PHASES.MATCH_END && this.phaseFrame > 120) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '20px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText('Press Enter or click to return to the title screen', ARENA.width / 2, ARENA.height / 2 + 90);
      ctx.restore();
    }
  }
}
