export const STAGE_W = 960;
export const STAGE_H = 500;
export const GROUND_Y = 425;
export const GRAVITY = 0.72;

export const CHAR_INFO = {
  moshiko: {
    name: 'מושיקו',
    desc: 'שיער קצוץ, משקפי שמש ושרשרת זהב מנצנצת. נלחם עם מגב ומזמן מכונת שטיפה חצי-ממונעת בספיישל!',
    speed: 5.4,
    jump: -15.2,
    w: 66,
    h: 134
  },
  savana: {
    name: 'סוואנה',
    desc: 'שברולט סוואנה אפורה מטאלית עם פגוש ברזל, מעיכה הידראולית ומהלך טורבו סוואנה עם צופר ועשן צמיגים!',
    speed: 4.8,
    jump: -13.4,
    w: 174,
    h: 96
  },
  meni: {
    name: 'מני',
    desc: 'לוחם קונג-פו עם חליפה כחולה וזהב, כיפה וספר תנך ביד. בספיישל הוא רץ ומזנק עליך בקפיצת ארקייד!',
    speed: 5.8,
    jump: -15.6,
    w: 66,
    h: 134
  },
  kobi: {
    name: 'קובי',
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
  phase: 'intro',
  timer: 99,
  timerAcc: 0,
  hitstop: 0,
  slowMo: 0,
  shake: 0,
  particles: [],
  skidMarks: [],
  keys: {},
  justPressed: {},
  p1: null,
  p2: null,
  bgTime: 0,
  onEndRound: null
};
