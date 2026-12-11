export const STAGE_W = 960;
export const STAGE_H = 500;
export const GROUND_Y = 425;
export const GRAVITY = 0.72;

export const CHAR_INFO = {
  moshiko: {
    name: 'מושיקו',
    icon: '🕶️',
    price: 0,
    stats: { speed: 4, power: 3, range: 4 },
    moves: {
      light: 'מכת מגב מהירה',
      heavy: 'הצלפת מים ודלי',
      special: 'מכונת שטיפה חצי-ממונעת'
    },
    desc: 'שיער קצוץ, משקפי שמש ושרשרת זהב מנצנצת. נלחם עם מגב ומזמן מכונת שטיפה חצי-ממונעת בספיישל!',
    speed: 5.4,
    jump: -15.2,
    w: 66,
    h: 134
  },
  savana: {
    name: 'הסוואנה',
    icon: '🚐',
    price: 10000,
    stats: { speed: 3, power: 5, range: 5 },
    moves: {
      light: 'נגיחת פגוש ברזל',
      heavy: 'מעיכה הידראולית',
      special: 'טורבו הסוואנה + צופר'
    },
    desc: 'הסוואנה — שברולט אפורה מטאלית עם פגוש ברזל, מעיכה הידראולית ומהלך טורבו של הסוואנה עם צופר ועשן צמיגים!',
    speed: 4.8,
    jump: -13.4,
    w: 174,
    h: 96
  },
  meni: {
    name: 'מני',
    icon: '📖',
    price: 30000,
    stats: { speed: 5, power: 4, range: 4 },
    moves: {
      light: 'מכת ספר תנ"ך',
      heavy: 'חבטת פיג\'מה כבדה',
      special: 'ריצה וזינוק אווירי על היריב'
    },
    desc: 'לובש פיג\'מת מיניונים צהובה עם כיפה, זקן צרפתי וספר תנ"ך ביד. בספיישל הוא רץ ומזנק עליך בקפיצת ארקייד!',
    speed: 5.8,
    jump: -15.6,
    w: 66,
    h: 134
  },
  kobi: {
    name: 'קובי',
    icon: '✨',
    price: 20000,
    stats: { speed: 4, power: 5, range: 3 },
    moves: {
      light: 'אגרוף בזק',
      heavy: 'מכת כתף כבדה',
      special: 'פריצת עוצמה זהובה'
    },
    desc: 'לוחם דתי קירח ושחום עם כיפה, חולצה לבנה וציציות. מכות כבדות ומכת מחץ בספיישל!',
    speed: 5.1,
    jump: -14.6,
    w: 68,
    h: 134
  }
};

export const state = {
  screen: 'menu',
  mode: 'cpu',
  difficulty: 'medium',
  p1Char: 'moshiko',
  p2Char: 'savana',
  round: 1,
  p1Wins: 0,
  p2Wins: 0,
  p1Score: 0,
  p2Score: 0,
  scoreStats: { coins: 0, bestMatch: 0, wins: 0, ownedChars: ['moshiko'] },
  phase: 'intro',
  introFrame: 0,
  isPortraitLocked: false,
  timer: 99,
  timerAcc: 0,
  hitstop: 0,
  slowMo: 0,
  shake: 0,
  particles: [],
  skidMarks: [],
  callouts: [],
  keys: {},
  justPressed: {},
  p1: null,
  p2: null,
  bgTime: 0,
  onEndRound: null
};
