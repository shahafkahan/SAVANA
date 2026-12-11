import { STAGE_W, GROUND_Y, GRAVITY, CHAR_INFO, state } from './constants.js';
import { sound } from './sound.js';
import { spawnParticles, spawnCallout } from './particles.js';
import { awardHitPoints, awardBonusPoints } from './score.js';

const STAMINA_COST = {
  light: 14,
  heavy: 28,
  special: 0
};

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
    this.stamina = 100;
    this.maxStamina = 100;
    this.exhausted = false;
    this.blocking = false;
    this.blockTimer = 0;
    this.attack = null;
    this.hitstun = 0;
    this.whiffRecovery = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.animTick = 0;
    this.wheelAngle = 0;
    this.scrubberActive = false;
    this.lastExhaustCalloutTick = -60;
  }

  get onGround() {
    return this.y >= GROUND_Y - 0.5;
  }

  canStartAttack(kind) {
    if (this.hitstun > 0 || this.whiffRecovery > 0) return false;
    if (kind === 'special' && this.special < 100) return false;

    // Allow Light -> Heavy/Special combo cancel ONLY when the Light attack actually landed
    if (this.attack) {
      const canChain = this.attack.kind === 'light' &&
        this.attack.hitApplied &&
        (kind === 'heavy' || kind === 'special');
      if (!canChain) return false;
    }

    const cost = STAMINA_COST[kind] ?? 0;
    if (cost > 0 && (this.exhausted || this.stamina < cost)) {
      if (this.animTick - this.lastExhaustCalloutTick > 40) {
        this.lastExhaustCalloutTick = this.animTick;
        spawnCallout(this.x, this.y - this.h - 14, '😮‍💨 אין סיבולת!', '#94a3b8');
      }
      return false;
    }
    return true;
  }

  startAttack(kind) {
    if (!this.canStartAttack(kind)) return false;

    const cost = STAMINA_COST[kind] ?? 0;
    if (cost > 0) {
      this.stamina = Math.max(0, this.stamina - cost);
      if (this.stamina <= 0) this.exhausted = true;
    }

    const isAir = !this.onGround;

    if (kind === 'special') {
      this.special = 0;
      if (this.type === 'moshiko') {
        this.attack = { kind: 'special', frame: 0, total: 52, hitStart: 12, hitEnd: 46, dmg: 24, range: 150, knockback: 13, isAir, hitApplied: false };
        this.scrubberActive = true;
        sound.scrubber();
      } else if (this.type === 'savana') {
        this.attack = { kind: 'special', frame: 0, total: 46, hitStart: 10, hitEnd: 40, dmg: 25, range: 135, knockback: 15, isAir, hitApplied: false };
        sound.horn();
        sound.v8Rev();
        sound.screech();
      } else if (this.type === 'meni') {
        this.attack = { kind: 'special', frame: 0, total: 48, hitStart: 14, hitEnd: 44, dmg: 25, range: 118, knockback: 14, isAir, hitApplied: false };
        sound.hitHeavy();
      } else {
        this.attack = { kind: 'special', frame: 0, total: 44, hitStart: 10, hitEnd: 38, dmg: 24, range: 125, knockback: 14, isAir, hitApplied: false };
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
        isAir,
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
        isAir,
        hitApplied: false
      };
      if (this.type === 'savana') sound.v8Rev();
      else sound.hitLight();
    }
    return true;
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
      this.blockTimer = 0;
      this.scrubberActive = false;
      this.whiffRecovery = 0;
    } else if (this.whiffRecovery > 0) {
      this.whiffRecovery--;
      this.blocking = false;
      this.blockTimer = 0;
      this.vx *= 0.78;
    } else if (this.attack) {
      this.attack.frame++;
      this.blocking = false;
      this.blockTimer = 0;

      // Allow Light -> Heavy/Special combo chain on hit
      if (this.attack.kind === 'light' && this.attack.hitApplied) {
        if (input.special && this.startAttack('special')) return;
        if (input.heavy && this.startAttack('heavy')) return;
      }

      if (this.attack.kind === 'special') {
        if (this.type === 'meni') {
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
        const maxYDiff = this.attack.isAir ? 120 : 95;
        if (dist < this.attack.range + opponent.w * 0.35 && yDiff < maxYDiff) {
          this.attack.hitApplied = true;
          applyHit(this, opponent, this.attack);
        }
      }

      if (this.attack && this.attack.frame >= this.attack.total) {
        const whiffed = !this.attack.hitApplied;
        const kind = this.attack.kind;
        this.attack = null;
        this.scrubberActive = false;
        if (whiffed && kind !== 'light') {
          this.whiffRecovery = kind === 'special' ? 14 : 9;
        }
      }
    } else {
      if (opponent.x > this.x + 8) this.facing = 1;
      else if (opponent.x < this.x - 8) this.facing = -1;

      const wantsBlock = !!(input.block && this.onGround && !this.exhausted);
      this.blocking = wantsBlock;
      if (this.blocking) {
        this.blockTimer++;
        this.vx *= 0.65;
        this.stamina = Math.max(0, this.stamina - 0.14);
        if (this.stamina <= 0) {
          this.exhausted = true;
          this.blocking = false;
          this.blockTimer = 0;
        }
      } else {
        this.blockTimer = 0;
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
      }
    }

    // Stamina recovery when not attacking or exhausted
    if (!this.attack && !this.blocking && this.hitstun <= 0) {
      const regen = this.whiffRecovery > 0 ? 0.2 : 0.6;
      this.stamina = Math.min(this.maxStamina, this.stamina + regen);
      if (this.exhausted && this.stamina >= 35) {
        this.exhausted = false;
      }
    }

    this.x += this.vx;
    this.y += this.vy;
    if (!this.onGround) this.vy += GRAVITY;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
    }
    if (this.hitstun > 0 || (this.attack && this.attack.kind !== 'special' && this.onGround)) {
      this.vx *= 0.84;
    }

    const halfW = this.w * 0.5;
    if (this.x < halfW + 16) this.x = halfW + 16;
    if (this.x > STAGE_W - halfW - 16) this.x = STAGE_W - halfW - 16;

    this.wheelAngle += this.vx * 0.085;

    if (state.phase === 'fighting') {
      this.special = Math.min(100, this.special + 0.055);
    }
  }
}

export function applyHit(attacker, defender, atk) {
  const hitX = (attacker.x + defender.x) * 0.5;
  const hitY = defender.y - defender.h * 0.55;

  // 1. Clash: both fighters swing active non-special attacks simultaneously
  if (
    defender.attack &&
    !defender.attack.hitApplied &&
    defender.attack.frame >= defender.attack.hitStart &&
    defender.attack.frame <= defender.attack.hitEnd &&
    atk.kind !== 'special' &&
    defender.attack.kind !== 'special'
  ) {
    defender.attack.hitApplied = true;
    attacker.attack = null;
    defender.attack = null;
    attacker.scrubberActive = false;
    defender.scrubberActive = false;
    attacker.vx = -attacker.facing * 7.5;
    defender.vx = -defender.facing * 7.5;
    sound.clash();
    spawnParticles(hitX, hitY, 'spark', 14);
    spawnCallout(hitX, hitY - 24, '⚔️ התנגשות!', '#fde047');
    state.hitstop = 6;
    state.shake = 6;
    return;
  }

  const isFacingAttack = defender.facing !== attacker.facing;
  const blocked = defender.blocking && isFacingAttack;

  // 2. Perfect Parry: timed block within the first 10 frames
  if (blocked && defender.blockTimer <= 10 && !defender.exhausted) {
    defender.special = Math.min(100, defender.special + 18);
    defender.stamina = Math.min(defender.maxStamina, defender.stamina + 22);
    attacker.hitstun = 18;
    attacker.attack = null;
    attacker.scrubberActive = false;
    attacker.vx = -attacker.facing * 7.5;
    sound.parry();
    spawnParticles(hitX, hitY, 'water', 14);
    spawnCallout(defender.x, defender.y - defender.h - 14, '🛡️ הדיפה מושלמת!', '#38bdf8');
    awardBonusPoints(defender, 150);
    state.hitstop = 7;
    state.shake = 5;
    return;
  }

  // 3. Guard Break vs Normal Block
  if (blocked) {
    const guardDrain = atk.kind === 'special' ? 45 : atk.kind === 'heavy' ? 34 : 12;
    defender.stamina = Math.max(0, defender.stamina - guardDrain);
    const guardBroken = (atk.kind === 'heavy' || atk.kind === 'special') && defender.stamina <= 0;

    if (guardBroken) {
      const dmg = Math.max(6, Math.round(atk.dmg * 0.7));
      defender.hp = Math.max(0, defender.hp - dmg);
      defender.blocking = false;
      defender.blockTimer = 0;
      defender.exhausted = true;
      defender.hitstun = 28;
      defender.vx = attacker.facing * atk.knockback * 0.95;
      attacker.special = Math.min(100, attacker.special + 14);
      sound.guardBreak();
      spawnParticles(hitX, hitY, 'spark', 16);
      spawnCallout(defender.x, defender.y - defender.h - 14, '💥 שבירת הגנה!', '#f97316');
      awardHitPoints(attacker, atk.kind, false, 120);
      state.hitstop = 8;
      state.shake = 10;
    } else {
      const chipDmg = Math.max(1, Math.round(atk.dmg * 0.2));
      defender.hp = Math.max(0, defender.hp - chipDmg);
      attacker.special = Math.min(100, attacker.special + 6);
      defender.special = Math.min(100, defender.special + 5);
      defender.vx = attacker.facing * atk.knockback * 0.45;
      sound.block();
      spawnParticles(hitX, hitY, 'spark', 6);
      awardHitPoints(attacker, atk.kind, true);
      state.hitstop = 3;
    }

    if (defender.hp <= 0 && state.onEndRound) {
      state.onEndRound(attacker.id, 'K.O.!');
    }
    return;
  }

  // 4. Clean Hit / Counter-Hit + Combo Scaling
  const isCounter = defender.attack !== null || defender.whiffRecovery > 0;
  const comboScale = Math.max(0.5, 1 - attacker.combo * 0.12);
  const counterMult = isCounter ? 1.35 : 1;
  const dmg = Math.max(2, Math.round(atk.dmg * comboScale * counterMult));

  defender.hp = Math.max(0, defender.hp - dmg);
  attacker.special = Math.min(100, attacker.special + (isCounter ? 22 : 16));
  defender.special = Math.min(100, defender.special + 11);

  if (atk.kind === 'light') sound.hitLight();
  else sound.hitHeavy();

  defender.hitstun = (atk.kind === 'light' ? 13 : 20) + (isCounter ? 6 : 0);
  defender.attack = null;
  defender.scrubberActive = false;
  defender.whiffRecovery = 0;

  const extraKb = attacker.combo >= 2 ? 1.25 : 1;
  defender.vx = attacker.facing * atk.knockback * extraKb;
  if (atk.kind !== 'light' || attacker.combo >= 3) defender.vy = -5.5;

  attacker.combo++;
  attacker.comboTimer = 95;
  state.hitstop = (atk.kind === 'light' ? 4 : 7) + (isCounter ? 2 : 0);
  state.shake = (atk.kind === 'light' ? 5 : 11) + (isCounter ? 3 : 0);
  spawnParticles(hitX, hitY, attacker.type === 'moshiko' ? 'water' : 'spark', atk.kind === 'light' ? 8 : 16);

  if (isCounter) {
    spawnCallout(defender.x, defender.y - defender.h - 14, '⚡ מכת נגד!', '#facc15');
  }

  awardHitPoints(attacker, atk.kind, false, isCounter ? 75 : 0);

  if (defender.hp <= 0 && state.onEndRound) {
    state.onEndRound(attacker.id, 'K.O.!');
  }
}
