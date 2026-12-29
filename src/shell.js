// The page itself stays open for the whole visit and holds one city at a time in a frame. Another city gets a new frame, and the old
// one goes with all it had: no part of the game has to know how to take a city down again, and a half loaded one can be left at any time.
const page = fetch('game.html').then((r) => { if (!r.ok) throw new Error(`game.html: ${r.status}`); return r.text(); });
const none = Promise.resolve(true); let now = null, turn = 0;

// What the frames share. `want` is a start that was asked for while the city was changing, `heard` whether the player has sound already,
// `keys` whether the city was chosen with the keyboard.
const shell = window.karting = {
  hash: new URLSearchParams(location.hash.slice(1)), gone: none, want: null, heard: false, keys: false,
  /** Loads the game anew, with the city that is remembered. The old frame stays in the picture until the new one has something to show. */
  async open() {
    const mine = ++turn, html = await page; if (mine !== turn) return; const f = document.createElement('iframe'), old = now; f.title = 'Grand Prix of the Year'; f.allow = 'autoplay; fullscreen; gamepad'; f.srcdoc = html;
    let shown = false; if (old) f.className = 'next'; now = f; document.body.append(f);
    f.show = () => { if (shown || now !== f) return; shown = true; f.className = ''; for (const o of [...document.querySelectorAll('iframe')]) if (o !== f) o.remove(); f.contentWindow.focus(); };
    if (old) { shell.gone = Promise.all([shell.gone, freed(old)]).then((all) => all.every(Boolean)); if (old.className) old.remove(); setTimeout(f.show, 4000); }
  },
  /** The first page of this frame is painted. */
  shown(w) { if (now?.contentWindow === w) now.show(); },
};
// The old city hands back the graphics memory at once. The rest goes when the browser tidies up, which it does sooner if somebody asks for memory.
function freed(frame) {
  let left; try { left = frame.contentWindow.leave?.(); } catch { /* it had not come far */ } if (!left || !globalThis.FinalizationRegistry) return none;
  return new Promise((done) => {
    let tries = 40, gone = false; const eye = new FinalizationRegistry(() => { gone = true; }); eye.register(left, 0); left = null;
    const look = () => { if (gone || !tries--) { done(gone, eye); return; } try { new ArrayBuffer(24e6); } catch { /* no room just now */ } setTimeout(look, 150); }; setTimeout(look, 150);
  });
}
addEventListener('focus', () => now?.contentWindow.focus());
shell.open().catch((e) => { console.error(e); const p = document.createElement('p'); p.textContent = 'The game could not be loaded. Check your connection and load the page again.'; document.body.append(p); });
