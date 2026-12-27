// Berlin 2026, driven through its year. #city=berlin
import { stretches } from '../../layout.js';
import oct from './oct.js';

export default {
  ...stretches([oct]),
  TRAITS: { oct: { xmas: false, look: 'travel' } },
  WORDS: { hello: 'Tach', chatter: 'Chatter!', all: ['Tach, tach!', 'Tach!'], radar: ['', ''], ranks: ['Guest', 'Walker', 'Regular', 'Local', 'Legend'] },
};
