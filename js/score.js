import { CHAR_INFO, state } from './constants.js';

const COOKIE_NAME = 'moshiko_arcade_score';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

const DEFAULT_STATS = {
  highScore: 0,
  totalScore: 0,
  wins: 0
};

export function loadScoreStats() {
  try {
    const prefix = `${COOKIE_NAME}=`;
    const parts = document.cookie ? document.cookie.split('; ') : [];
    for (const part of parts) {
      if (part.startsWith(prefix)) {
        const raw = decodeURIComponent(part.slice(prefix.length));
        const parsed = JSON.parse(raw);
        return {
          highScore: Math.max(0, Number(parsed.highScore) || 0),
          totalScore: Math.max(0, Number(parsed.totalScore) || 0),
          wins: Math.max(0, Number(parsed.wins) || 0)
        };
      }
    }
  } catch {
    // Ignore malformed cookie data and fall back to defaults
  }
  return { ...DEFAULT_STATS };
}

export function saveScoreStats(stats) {
  const clean = {
    highScore: Math.max(0, Math.floor(stats.highScore || 0)),
    totalScore: Math.max(0, Math.floor(stats.totalScore || 0)),
    wins: Math.max(0, Math.floor(stats.wins || 0))
  };
  const encoded = encodeURIComponent(JSON.stringify(clean));
  document.cookie = `${COOKIE_NAME}=${encoded}; max-age=${COOKIE_MAX_AGE}; path=/; SameSite=Lax`;
  state.scoreStats = clean;
  return clean;
}

export function resetScoreStats() {
  return saveScoreStats({ ...DEFAULT_STATS });
}

export function isCharUnlocked(charKey, totalScore = state.scoreStats?.totalScore || 0) {
  const req = CHAR_INFO[charKey]?.unlockScore ?? 0;
  return totalScore >= req;
}

export function awardHitPoints(attacker, atkKind, blocked, bonus = 0) {
  let pts = 0;
  if (blocked) {
    pts = 15;
  } else {
    const base = atkKind === 'special' ? 250 : atkKind === 'heavy' ? 120 : 50;
    const comboBonus = Math.max(0, attacker.combo - 1) * 25;
    pts = base + comboBonus;
  }
  pts += bonus;

  if (attacker.id === 1) state.p1Score += pts;
  else state.p2Score += pts;
}

export function awardBonusPoints(fighter, pts) {
  if (fighter.id === 1) state.p1Score += pts;
  else state.p2Score += pts;
}

export function awardRoundWinPoints(winnerId, remainingTime) {
  const timeBonus = Math.max(0, Math.ceil(remainingTime)) * 10;
  const pts = 500 + timeBonus;
  if (winnerId === 1) state.p1Score += pts;
  else if (winnerId === 2) state.p2Score += pts;
}

export function commitMatchScore(winnerId) {
  if (winnerId === 1) state.p1Score += 1000;
  else if (winnerId === 2) state.p2Score += 1000;

  const stats = loadScoreStats();
  const matchScore = state.mode === 'cpu'
    ? state.p1Score
    : Math.max(state.p1Score, state.p2Score);

  const isNewHighScore = matchScore > stats.highScore;
  if (isNewHighScore) stats.highScore = matchScore;

  stats.totalScore += state.p1Score;
  if (state.mode === 'cpu' && winnerId === 1) {
    stats.wins += 1;
  } else if (state.mode === 'pvp') {
    stats.wins += 1;
  }

  const saved = saveScoreStats(stats);
  return { isNewHighScore, matchScore, stats: saved };
}
