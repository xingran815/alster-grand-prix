// Paris 2026, driven through its year. #city=paris
import { stretches } from '../../layout.js';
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

export default {
  ...stretches([jan, mar, apr, may, jun, jul, aug, sep, oct, nov, dec]),
  TRAITS: { jan: { xmas: false }, mar: { xmas: false }, apr: { xmas: false }, may: { xmas: false }, jun: { xmas: false }, jul: { xmas: false }, aug: { xmas: false }, sep: { xmas: false }, oct: { xmas: false }, nov: { xmas: false }, dec: { xmas: false } },
  WORDS: { hello: 'Salut', chatter: 'Chatter!', all: ['Salut, salut!', 'Salut!'], radar: ['', ''], ranks: ['Guest', 'Walker', 'Regular', 'Local', 'Legend'] },
};
