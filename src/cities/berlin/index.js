// Berlin 2026, driven through its year. #city=berlin
import { stretches } from '../../layout.js';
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

export default {
  ...stretches([jan, mar, apr, may, jun, jul, aug, sep, oct, nov, dec]),
  GATES: { jan: { at: 'platz', light: 'kino', before: 70, after: 20 }, may: { at: 'allee', light: 'karneval', before: 40, after: 40 }, jun: { at: 'ubahn', until: 'oben', light: 'ubahn', before: 16, after: 24 } },
  TRAITS: {
    jan: { xmas: false }, mar: { xmas: false, dry: true, look: 'race' }, apr: { xmas: false, dry: true }, may: { xmas: false, dry: true }, jun: { xmas: false, dry: true, dusty: true }, jul: { xmas: false, dry: true },
    aug: { xmas: false, dry: true }, sep: { xmas: false, dry: true, dusty: true }, oct: { xmas: false, look: 'travel' }, nov: { xmas: false },
  },
  WORDS: { hello: 'Tach', chatter: 'Chatter!', all: ['Tach, tach!', 'Tach!'], radar: ['', ''], ranks: ['Guest', 'Walker', 'Regular', 'Local', 'Legend'] },
};
