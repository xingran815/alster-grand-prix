// The cities of the game. One is loaded at a time: C is the one that is being driven. Each lives in src/cities/<id>/, and index.js
// there says what belongs to it (see src/cities/README.md). Read C inside functions only: it is empty until travel() has finished.
import { DRIVERS } from './drivers.js';

export const CITIES = { hamburg: 'Hamburg', berlin: 'Berlin', paris: 'Paris', rome: 'Rome', istanbul: 'Istanbul' }; // on the home screen, in this order
export const SOON = { sample: 'Sample' }; // only through the address, #city=...
const DEFAULTS = { DRIVERS, GATES: {}, MOMENTS: {}, TRAITS: {}, SOUND: {}, FINDS: [], GAGS: {}, CREDITS: [], SHEETS: {}, WORDS: {} };
const SOUND = { songs: {}, places: {}, waves: {}, calm: {}, key: {}, turn: {}, cards: {}, tunnel: {}, voices: {}, music: {}, place: {} };

export let C = null;
/** What is special about a stretch, by its id: see TRAITS in the README. */
export const trait = (id) => C.TRAITS[id] || NONE;
const NONE = {};
export const known = (id) => Object.hasOwn({ ...CITIES, ...SOON }, id);
export async function travel(id) {
  const c = (await import(`./cities/${id}/index.js`)).default;
  C = { ...DEFAULTS, ...c, id }; C.SOUND = { ...SOUND, ...C.SOUND }; return C;
}
