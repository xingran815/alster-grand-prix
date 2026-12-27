// Paris 2026, driven through its year. #city=paris
import { stretches } from '../../layout.js';
import { thrift } from './kit.js';
import './landmarks.js';
import jan from './jan.js';
import mar from './mar.js';
import apr from './apr.js';
import may from './may.js';
import jun from './jun.js';
import jul from './jul.js';
import aug from './aug.js';
import sep from './sep.js';
import oct from './oct.js';
import nov from './nov.js';
import dec from './dec.js';
import { FINDS, GAGS, MOMENTS, BOARD, skyline } from './finds.js';

export default {
  ...stretches([jan, mar, apr, may, jun, jul, aug, sep, oct, nov, dec].map((m) => thrift(m))),
  FINDS, GAGS, MOMENTS, BOARD, skyline,
  GATES: {
    jan: { at: 'quay', light: 'feb', before: 40, after: 40 }, apr: { at: 'quarry', until: 'out', light: 'quarry', before: 12, after: 22 }, jun: { at: 'cave', until: 'dawn', light: 'cave', before: 10, after: 34 },
    aug: { at: 'dive', until: 'rise', light: 'deep', before: 1, after: 1 }, dec: { at: 'metro', until: 'up', light: 'metro', before: 24, after: 24 },
  },
  TRAITS: {
    jan: { xmas: false }, mar: { xmas: false, dry: true }, apr: { xmas: false, dry: true, look: 'race' }, may: { xmas: false, dry: true }, jun: { xmas: false, dry: true, dusty: true }, jul: { xmas: false, dry: true, dusty: true, look: 'travel' },
    aug: { xmas: false }, sep: { xmas: false, dry: true, look: 'dance' }, oct: { xmas: false, dry: true }, nov: { xmas: false },
  },
  SOUND: {
    music: {
      'paris-gym': { len: 35.2174, bar: 1.95652 }, 'paris-quarry': { len: 31.3044, hot: true, bar: 0.97826 }, 'paris-cancan': { len: 30, hot: true, bar: 1.5 }, 'paris-aqua': { len: 30, bar: 2.5 },
      'paris-jul': { len: 30.4762, hot: true, bar: 1.90476 }, 'paris-sep': { len: 30.9677, hot: true, bar: 1.93548 }, 'paris-musette': { len: 30.3158, bar: 0.94737 }, 'paris-noel': { len: 35.122, hot: true, bar: 1.46341 },
    },
    place: { 'paris-butte': 24, 'paris-seine': 24, 'paris-metro': 24, 'paris-terrasse': 24 },
    songs: { jan: ['jan', 'paris-gym'], mar: ['nov'], apr: ['paris-quarry', 'apr'], may: ['paris-cancan'], jun: ['jun', 'paris-aqua'], jul: ['paris-jul'], aug: ['aug', 'paris-gym'], sep: ['paris-sep'], oct: ['paris-musette'], nov: ['market'], dec: ['paris-musette', 'paris-noel'] },
    cards: { jan: ['jan', 'paris-gym'], apr: ['paris-quarry', 'apr'], jun: ['jun', 'paris-aqua'], aug: ['aug', 'paris-gym'], dec: ['paris-musette', 'paris-noel'] },
    places: { jan: ['paris-butte', 'paris-seine'], mar: ['paris-butte', 'nov'], apr: ['paris-butte', 'apr', 'tunnel'], may: ['jul'], jun: ['jun', 'paris-seine'], jul: ['vote'], aug: ['paris-seine', 'paris-seine', 'under'], sep: ['aug'], oct: ['paris-butte'], nov: ['paris-terrasse'], dec: ['paris-terrasse', 'paris-terrasse', 'paris-metro'] },
    tunnel: { apr: 'tunnel', jun: 'paris-seine', dec: 'paris-metro' }, waves: { apr: 'wave-run', may: 'wave-stadium' },
    calm: { 'paris-seine': 0.5, 'paris-butte': 0.3, 'paris-metro': 0.2, 'paris-terrasse': 0.2, tunnel: 0.3, apr: 0.4, jun: 0.4, nov: 0.3, vote: 0.2 }, voices: { grumble: 'grumble' },
    key: { 'paris-quarry': -4, 'paris-aqua': -2, 'paris-jul': 3, 'paris-sep': 5, 'paris-musette': -5, 'paris-noel': 3 },
  },
  WORDS: { hello: 'Salut', chatter: 'Bavard !', all: ['Salut, salut!', 'Salut!'], radar: ['', ''], ranks: ['Touriste', 'Flâneur', 'Titi', 'Montmartrois', 'Vrai Parisien'] },
  AO: 'assets/cities/paris/ao.bin.json', CREDITS: ['assets/cities/paris/CREDITS.md'], SHEETS: Object.fromEntries(['shops', 'signs', 'fronts', 'rooms'].map((f) => [f, `assets/cities/paris/${f}.webp`])),
};
