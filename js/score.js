import { CHAR_INFO, state } from './constants.js';

const COOKIE_NAME = 'moshiko_arcade_score';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

const DEFAULT_STATS = {
  coins: 0,
  bestMatch: 0,
  wins: 0,
  ownedChars: ['moshiko']
};

function sanitizeOwned(arr) {
  const valid = new Set(['moshiko']);
  if (Array.isArray(arr)) {
    for (const k of arr) {
      if (CHAR_INFO[k]) valid.add(k);
    }
  }
  return Array.from(valid);
}

export function loadScoreStats() {
  try {
    const prefix = `${COOKIE_NAME}=`;
    const parts = document.cookie ? document.cookie.split('; ') : [];
    for (const part of parts) {
      if (part.startsWith(prefix)) {
        const raw = decodeURIComponent(part.slice(prefix.length));
        const parsed = JSON.parse(raw);
        return {
          coins: Math.max(0, Number(parsed.coins ?? parsed.totalScore) || 0),
          bestMatch: Math.max(0, Number(parsed.bestMatch ?? parsed.highScore) || 0),
          wins: Math.max(0, Number(parsed.wins) || 0),
          ownedChars: sanitizeOwned(parsed.ownedChars)
        };
      }
    }
  } catch {
    // Ignore malformed cookie data and fall back to defaults
  }
  return { ...DEFAULT_STATS, ownedChars: [...DEFAULT_STATS.ownedChars] };
}

export function saveScoreStats(stats) {
  const clean = {
    coins: Math.max(0, Math.floor(stats.coins || 0)),
    bestMatch: Math.max(0, Math.floor(stats.bestMatch || 0)),
    wins: Math.max(0, Math.floor(stats.wins || 0)),
    ownedChars: sanitizeOwned(stats.ownedChars)
  };
  const encoded = encodeURIComponent(JSON.stringify(clean));
  document.cookie = `${COOKIE_NAME}=${encoded}; max-age=${COOKIE_MAX_AGE}; path=/; SameSite=Lax`;
  state.scoreStats = clean;
  return clean;
}

export function isCharOwned(charKey, stats = state.scoreStats) {
  const price = CHAR_INFO[charKey]?.price ?? 0;
  if (price === 0) return true;
  const owned = stats?.ownedChars || ['moshiko'];
  return owned.includes(charKey);
}

// Keep alias for any callers expecting isCharUnlocked
export const isCharUnlocked = isCharOwned;

export function buyChar(charKey) {
  const info = CHAR_INFO[charKey];
  if (!info) return { ok: false, reason: 'invalid' };
  const stats = loadScoreStats();
  if (isCharOwned(charKey, stats)) return { ok: true, alreadyOwned: true, stats };
  if (stats.coins < info.price) return { ok: false, reason: 'insufficient', needed: info.price - stats.coins, stats };

  stats.coins -= info.price;
  stats.ownedChars = sanitizeOwned([...stats.ownedChars, charKey]);
  const saved = saveScoreStats(stats);
  return { ok: true, stats: saved };
}

export function awardHitPoints(attacker, atkKind, blocked, bonus = 0) {
  let coins = 0;
  if (blocked) {
    coins = 15;
  } else {
    const base = atkKind === 'special' ? 250 : atkKind === 'heavy' ? 120 : 50;
    const comboBonus = Math.max(0, attacker.combo - 1) * 25;
    coins = base + comboBonus;
  }
  coins += bonus;

  if (attacker.id === 1) state.p1Score += coins;
  else state.p2Score += coins;
}

export function awardBonusPoints(fighter, coins) {
  if (fighter.id === 1) state.p1Score += coins;
  else state.p2Score += coins;
}

export function awardRoundWinPoints(winnerId, remainingTime) {
  const timeBonus = Math.max(0, Math.ceil(remainingTime)) * 10;
  const coins = 500 + timeBonus;
  if (winnerId === 1) state.p1Score += coins;
  else if (winnerId === 2) state.p2Score += coins;
}

export function commitMatchScore(winnerId) {
  if (winnerId === 1) state.p1Score += 5000;
  else if (winnerId === 2) {
    state.p2Score += 5000;
    if (state.mode === 'cpu') {
      // Participation reward even on loss so players still earn coins toward unlocking
      state.p1Score += 1500;
    }
  }

  const stats = loadScoreStats();
  const matchCoins = state.mode === 'cpu'
    ? state.p1Score
    : Math.max(state.p1Score, state.p2Score);

  const isNewRecord = matchCoins > stats.bestMatch;
  if (isNewRecord) stats.bestMatch = matchCoins;

  stats.coins += state.p1Score;
  if (state.mode === 'cpu' && winnerId === 1) {
    stats.wins += 1;
  } else if (state.mode === 'pvp') {
    stats.wins += 1;
  }

  const saved = saveScoreStats(stats);
  return { isNewHighScore: isNewRecord, matchScore: matchCoins, stats: saved };
}
