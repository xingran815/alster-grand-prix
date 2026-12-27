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
  WORDS: { hello: 'Salut', chatter: 'Chatter!', all: ['Salut, salut!', 'Salut!'], radar: ['', ''], ranks: ['Touriste', 'Flâneur', 'Titi', 'Montmartrois', 'Vrai Parisien'] },
  AO: 'assets/cities/paris/ao.bin.json', CREDITS: ['assets/cities/paris/CREDITS.md'], SHEETS: Object.fromEntries(['shops', 'signs', 'fronts', 'rooms'].map((f) => [f, `assets/cities/paris/${f}.webp`])),
};
