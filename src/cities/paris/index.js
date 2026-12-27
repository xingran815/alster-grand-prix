// Paris 2026, driven through its year. #city=paris
import { stretches } from '../../layout.js';
import './landmarks.js';
import jul from './jul.js';

export default {
  ...stretches([jul]),
  TRAITS: { jul: { dry: true, dusty: true, xmas: false, look: 'travel' } },
  WORDS: { hello: 'Salut', chatter: 'Chatter!', all: ['Salut, salut!', 'Salut!'], radar: ['', ''], ranks: ['Guest', 'Walker', 'Regular', 'Local', 'Legend'] },
};
