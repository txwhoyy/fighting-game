// Duel Arena — one fighter: physics, moves, damage and state.
// One clear job: what a fighter is and what it can do. The match rules
// (rounds, timer, who won) live in game.js; the drawing lives in render.js.

import { ARENA, GRAVITY, MAX_METER, MOVES } from './config.js';

export const STATES = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  BLOCK: 'block',
  PUNCH: 'punch',
  KICK: 'kick',
  BOLT: 'bolt',
  HURT: 'hurt',
  KO: 'ko',
  WIN: 'win',
};

export class Fighter {
  constructor(def, startX, facing) {
    this.def = def;
    this.x = startX;
    this.y = ARENA.floorY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.hp = 100;
    this.meter = 0;
    this.wins = 0;
    this.state = STATES.IDLE;
    this.stateFrame = 0;
    this.move = null; // active MOVES entry while attacking
    this.moveHasHit = false;
    this.onGround = true;
    this.blocking = false;
    this.walkCycle = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.state === STATES.BLOCK ? this.def.crouchHeight : this.def.height; }
  get alive() { return this.hp > 0; }
  get busy() { return this.state === STATES.PUNCH || this.state === STATES.KICK || this.state === STATES.BOLT || this.state === STATES.HURT; }

  reset(x, facing) {
    this.x = x;
    this.y = ARENA.floorY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = 100;
    this.meter = 0;
    this.setState(STATES.IDLE);
  }

  setState(state) {
    this.state = state;
    this.stateFrame = 0;
    if (state !== STATES.PUNCH && state !== STATES.KICK && state !== STATES.BOLT) this.move = null;
  }

  startMove(name) {
    if (this.busy || !this.onGround) return false;
    if (name === 'bolt' && this.meter < MOVES.bolt.meterCost) return false;
    if (name === 'bolt') this.meter -= MOVES.bolt.meterCost;
    this.move = MOVES[name];
    this.moveHasHit = false;
    this.setState(name === 'punch' ? STATES.PUNCH : name === 'kick' ? STATES.KICK : STATES.BOLT);
    return true;
  }

  // The frame window in which this attack can connect.
  inActiveWindow() {
    if (!this.move) return false;
    const f = this.stateFrame;
    return f >= this.move.startup && f < this.move.startup + this.move.active;
  }

  takeHit(move, fromX) {
    if (this.state === STATES.KO) return 0;
    const blocked = this.blocking && this.onGround && this.state !== STATES.HURT;
    const dir = this.x >= fromX ? 1 : -1;
    if (blocked) {
      this.hp = Math.max(0, this.hp - 2);
      this.vx = dir * 2;
      this.meter = Math.min(MAX_METER, this.meter + 4);
      return 'blocked';
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this.vx = dir * move.knockback;
    this.meter = Math.min(MAX_METER, this.meter + 6);
    if (this.hp <= 0) {
      this.setState(STATES.KO);
    } else {
      this.setState(STATES.HURT);
    }
    return 'hit';
  }

  gainMeter(amount) {
    this.meter = Math.min(MAX_METER, this.meter + amount);
  }

  // Per-frame update while the round is live. `act` is the player's intent
  // for this frame: { left, right, jump, block, punch, kick, bolt }.
  update(act, opponent) {
    this.stateFrame++;
    this.blocking = false;

    if (this.state === STATES.KO || this.state === STATES.WIN) {
      this.vx *= 0.8;
      this.x += this.vx;
      this.clampToArena();
      return;
    }

    // Attack states run their course; the hit lands in the active window.
    if (this.state === STATES.PUNCH || this.state === STATES.KICK || this.state === STATES.BOLT) {
      const total = this.move.startup + this.move.active + this.move.recovery;
      if (this.stateFrame >= total) this.setState(STATES.IDLE);
      this.vx *= 0.85;
      this.x += this.vx;
      this.clampToArena();
      return;
    }

    if (this.state === STATES.HURT) {
      if (this.stateFrame >= 12) this.setState(STATES.IDLE);
      this.vx *= 0.82;
      this.x += this.vx;
      this.clampToArena();
      return;
    }

    // Face the opponent while standing on the ground.
    this.facing = opponent.x >= this.x ? 1 : -1;

    if (act.punch && this.startMove('punch')) { /* started above */ }
    else if (act.kick && this.startMove('kick')) { /* started above */ }
    else if (act.bolt && this.startMove('bolt')) { /* started above */ }

    if (this.busy) return;

    if (act.jump && this.onGround) {
      this.vy = -this.def.jumpPower;
      this.onGround = false;
      this.setState(STATES.JUMP);
    }

    if (act.block && this.onGround) {
      this.blocking = true;
      this.setState(STATES.BLOCK);
      this.vx = 0;
    } else if (this.state === STATES.BLOCK) {
      this.setState(STATES.IDLE);
    }

    let speed = 0;
    if (act.left) speed -= this.def.walkSpeed;
    if (act.right) speed += this.def.walkSpeed;
    if (!this.blocking) this.vx = speed;
    if (speed !== 0 && this.onGround) {
      this.setState(STATES.WALK);
      this.walkCycle += Math.abs(speed) * 0.09;
    } else if (this.onGround && this.state === STATES.WALK) {
      this.setState(STATES.IDLE);
    }

    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= ARENA.floorY) {
      this.y = ARENA.floorY;
      this.vy = 0;
      if (!this.onGround) this.setState(STATES.IDLE);
      this.onGround = true;
    } else {
      this.onGround = false;
      if (this.state !== STATES.JUMP) this.setState(STATES.JUMP);
    }
    this.clampToArena();
  }

  clampToArena() {
    const half = this.width / 2;
    this.x = Math.max(ARENA.leftBound + half, Math.min(ARENA.rightBound - half, this.x));
  }

  // Keep the two fighters from standing inside each other.
  separateFrom(opponent) {
    const minGap = (this.width + opponent.width) / 2 - 6;
    const gap = opponent.x - this.x;
    if (Math.abs(gap) < minGap && Math.abs(this.y - opponent.y) < 120) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.x -= push * dir;
      opponent.x += push * dir;
      this.clampToArena();
      opponent.clampToArena();
    }
  }
}
