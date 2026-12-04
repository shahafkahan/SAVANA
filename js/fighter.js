import { STAGE_W, GROUND_Y, GRAVITY, CHAR_INFO, state } from './constants.js';
import { sound } from './sound.js';
import { spawnParticles } from './particles.js';
import { awardHitPoints } from './score.js';

export class Fighter {
  constructor(id, charType, x, facing) {
    this.id = id;
    this.type = charType;
    const info = CHAR_INFO[charType];
    this.name = info.name;
    this.w = info.w;
    this.h = info.h;
    this.speed = info.speed;
    this.jumpPower = info.jump;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = 100;
    this.maxHp = 100;
    this.special = 0;
    this.blocking = false;
    this.attack = null;
    this.hitstun = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.animTick = 0;
    this.wheelAngle = 0;
    this.scrubberActive = false;
  }

  get onGround() {
    return this.y >= GROUND_Y - 0.5;
  }

  startAttack(kind) {
    if (this.attack || this.hitstun > 0) return;
    if (kind === 'special') {
      if (this.special < 100) return;
      this.special = 0;
      if (this.type === 'moshiko') {
        this.attack = { kind: 'special', frame: 0, total: 52, hitStart: 12, hitEnd: 46, dmg: 24, range: 150, knockback: 13, hitApplied: false };
        this.scrubberActive = true;
        sound.scrubber();
      } else if (this.type === 'savana') {
        this.attack = { kind: 'special', frame: 0, total: 46, hitStart: 10, hitEnd: 40, dmg: 25, range: 135, knockback: 15, hitApplied: false };
        sound.horn();
        sound.v8Rev();
        sound.screech();
      } else if (this.type === 'meni') {
        this.attack = { kind: 'special', frame: 0, total: 48, hitStart: 14, hitEnd: 44, dmg: 25, range: 118, knockback: 14, hitApplied: false };
        sound.hitHeavy();
      } else {
        this.attack = { kind: 'special', frame: 0, total: 44, hitStart: 10, hitEnd: 38, dmg: 24, range: 125, knockback: 14, hitApplied: false };
        sound.hitHeavy();
      }
    } else if (kind === 'heavy') {
      this.attack = {
        kind: 'heavy',
        frame: 0,
        total: this.type === 'meni' ? 30 : 32,
        hitStart: 12,
        hitEnd: 22,
        dmg: this.type === 'kobi' ? 15 : 14,
        range: this.type === 'moshiko' ? 118 : 114,
        knockback: this.type === 'kobi' ? 11 : 10,
        hitApplied: false
      };
      if (this.type === 'moshiko') sound.splash();
      else if (this.type === 'savana') { sound.v8Rev(); sound.screech(); }
      else sound.hitHeavy();
    } else {
      this.attack = {
        kind: 'light',
        frame: 0,
        total: this.type === 'meni' ? 16 : 18,
        hitStart: 5,
        hitEnd: 12,
        dmg: this.type === 'kobi' ? 8 : 7,
        range: this.type === 'savana' ? 102 : 96,
        knockback: 5,
        hitApplied: false
      };
      if (this.type === 'savana') sound.v8Rev();
      else sound.hitLight();
    }
  }

  update(input, opponent) {
    this.animTick++;
    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) this.combo = 0;
    }

    if (this.hitstun > 0) {
      this.hitstun--;
      this.blocking = false;
      this.scrubberActive = false;
    } else if (this.attack) {
      this.attack.frame++;
      if (this.attack.kind === 'special') {
        if (this.type === 'meni') {
          // Meni special: sprint forward then leap/pounce onto the opponent
          if (this.attack.frame < 16) {
            this.vx = this.facing * 9.5;
            if (this.attack.frame % 3 === 0) {
              spawnParticles(this.x - this.facing * 15, GROUND_Y - 4, 'dust', 3);
            }
          } else if (this.attack.frame === 16) {
            if (this.onGround) {
              this.vy = -12.5;
              sound.jump();
              spawnParticles(this.x, GROUND_Y, 'dust', 8);
            }
            this.vx = this.facing * 10.5;
          } else if (this.attack.frame <= 40) {
            this.vx = this.facing * 10.5;
            if (this.attack.frame % 3 === 0) {
              spawnParticles(this.x, this.y - 45, 'spark', 2);
            }
          } else {
            this.vx *= 0.78;
          }
        } else if (this.attack.frame >= this.attack.hitStart && this.attack.frame <= this.attack.hitEnd) {
          if (this.type === 'savana') {
            this.vx = this.facing * 11.5;
            if (this.attack.frame % 2 === 0) {
              spawnParticles(this.x - this.facing * 68, GROUND_Y - 8, 'smoke', 3);
            }
            state.skidMarks.push({ x: this.x - this.facing * 52, life: 90 });
          } else if (this.type === 'moshiko') {
            this.vx = this.facing * 7.8;
            if (this.attack.frame % 2 === 0) {
              spawnParticles(this.x + this.facing * 82, GROUND_Y - 12, 'bubble', 4);
            }
          } else if (this.type === 'kobi') {
            this.vx = this.facing * 9.5;
            if (this.attack.frame % 2 === 0) {
              spawnParticles(this.x + this.facing * 35, this.y - 60, 'spark', 3);
            }
          }
        }
      } else if (this.attack.kind === 'heavy' && this.type === 'savana') {
        if (this.attack.frame === 14 && this.onGround) {
          state.shake = Math.max(state.shake, 7);
          spawnParticles(this.x + this.facing * 54, GROUND_Y - 5, 'dust', 10);
        }
      } else if (this.attack.kind === 'heavy' && this.type === 'moshiko' && this.attack.frame === 13) {
        spawnParticles(this.x + this.facing * 78, GROUND_Y - 58, 'water', 12);
      }

      if (!this.attack.hitApplied && this.attack.frame >= this.attack.hitStart && this.attack.frame <= this.attack.hitEnd) {
        const dist = Math.abs((this.x + this.facing * (this.w * 0.35)) - opponent.x);
        const yDiff = Math.abs(this.y - opponent.y);
        if (dist < this.attack.range + opponent.w * 0.35 && yDiff < 95) {
          this.attack.hitApplied = true;
          applyHit(this, opponent, this.attack);
        }
      }

      if (this.attack.frame >= this.attack.total) {
        this.attack = null;
        this.scrubberActive = false;
      }
    } else {
      if (opponent.x > this.x + 8) this.facing = 1;
      else if (opponent.x < this.x - 8) this.facing = -1;

      this.blocking = !!(input.block && this.onGround);
      if (!this.blocking) {
        if (input.left) this.vx = -this.speed;
        else if (input.right) this.vx = this.speed;
        else this.vx *= 0.72;

        if (input.jump && this.onGround) {
          this.vy = this.jumpPower;
          sound.jump();
          spawnParticles(this.x, GROUND_Y, 'dust', 5);
        }
        if (input.special) this.startAttack('special');
        else if (input.heavy) this.startAttack('heavy');
        else if (input.light) this.startAttack('light');
      } else {
        this.vx *= 0.65;
      }
    }

    this.x += this.vx;
    this.y += this.vy;
    if (!this.onGround) this.vy += GRAVITY;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
    }
    if (this.hitstun > 0 || (this.attack && this.attack.kind !== 'special')) {
      this.vx *= 0.84;
    }

    const halfW = this.w * 0.5;
    if (this.x < halfW + 16) this.x = halfW + 16;
    if (this.x > STAGE_W - halfW - 16) this.x = STAGE_W - halfW - 16;

    this.wheelAngle += this.vx * 0.085;

    if (state.phase === 'fighting') {
      this.special = Math.min(100, this.special + 0.06);
    }
  }
}

export function applyHit(attacker, defender, atk) {
  const blocked = defender.blocking && defender.facing !== attacker.facing;
  const dmg = blocked ? Math.max(2, Math.round(atk.dmg * 0.25)) : atk.dmg;
  defender.hp = Math.max(0, defender.hp - dmg);
  attacker.special = Math.min(100, attacker.special + (blocked ? 6 : 16));
  defender.special = Math.min(100, defender.special + (blocked ? 5 : 11));

  const hitX = (attacker.x + defender.x) * 0.5;
  const hitY = defender.y - defender.h * 0.55;

  if (blocked) {
    sound.block();
    defender.vx = attacker.facing * atk.knockback * 0.45;
    spawnParticles(hitX, hitY, 'spark', 6);
    state.hitstop = 3;
  } else {
    if (atk.kind === 'light') sound.hitLight();
    else sound.hitHeavy();
    defender.hitstun = atk.kind === 'light' ? 12 : 20;
    defender.attack = null;
    defender.scrubberActive = false;
    defender.vx = attacker.facing * atk.knockback;
    if (atk.kind !== 'light') defender.vy = -5.5;
    attacker.combo++;
    attacker.comboTimer = 95;
    state.hitstop = atk.kind === 'light' ? 4 : 7;
    state.shake = atk.kind === 'light' ? 5 : 11;
    spawnParticles(hitX, hitY, attacker.type === 'moshiko' ? 'water' : 'spark', atk.kind === 'light' ? 8 : 16);
  }

  awardHitPoints(attacker, atk.kind, blocked);

  if (defender.hp <= 0 && state.onEndRound) {
    state.onEndRound(attacker.id, 'K.O.!');
  }
}
