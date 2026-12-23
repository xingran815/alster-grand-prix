# Sound

`src/audio.js` plays the files in `audio/`. The scripts here make those files, so change the scripts and not the MP3s.

| Command | Makes |
| --- | --- |
| `python3 tools/audio/music.py [name ...]` | `audio/music/`: one loop per song (February is a live concert band), most with a `-hot` layer the game adds for boosts and stunts, and two finish fanfares |
| `python3 tools/audio/ambience.py [name ...]` | `audio/place/`: what each place and event sounds like |
| `python3 tools/audio/sfx.py` | `audio/sfx.mp3`: all effects and vehicle loops in one file |
| `node tools/audio/record.mjs 0 60 race.mp3` | A recording of an autopilot race, with the full mix |

Listen to everything on `dev/audio.html`, served from the repository root.

Needs Python with `numpy scipy numba pedalboard mido`, and on Ubuntu `ffmpeg fluidsynth musescore-general-soundfont-lossless hydrogen-drumkits`.

## Sources

- Recorded instruments (`real.py`, downloaded and checked on first use): VSCO 2 Community Edition by Versilian Studios, CC0; Salamander Grand Piano V3 by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), resampled and mixed; drums from the Colombo Acoustic Drumkit by Marcos Guglielmetti (Ubuntu package `hydrogen-drumkits`), GPL 2 or later with an exception that lets music made with it carry any licence.
- Recorded places and voices (`field.py`), all CC0 on Freesound. MaciekKubera: [Berlin Hauptbahnhof Atmosfera AmbiX](https://freesound.org/s/741736/); SignatureSoundsOrg: [Storm Boelo Heavy Wind Gusts 3](https://freesound.org/s/876000/); darthbaul: [Skating people on lake](https://freesound.org/s/260707/); trezz77: [Crowd talking / murmur](https://freesound.org/s/546676/); jusufa: [Marathon Germany - Medium Cheering Clapping and Rattle](https://freesound.org/s/198942/); D.jones: [19 Football Crowd - Reaction To Goal](https://freesound.org/s/528799/); felix.blume: [Soccer fans screaming and playing drums in a small stadium of Chile](https://freesound.org/s/500250/); ckater: [Hamburg Port Anniversary 2013 mixed](https://freesound.org/s/353436/); itmightgetloud: [Millerntor Stadium Crowd Reaction Mood Waves](https://freesound.org/s/829456/); Matteo_Fusi: [New Year Fireworks In The Distance With Shouts And Urban Echo](https://freesound.org/s/843937/); szegvari: [Beach Garden Peoples Chat Party Birds Water](https://freesound.org/s/608271/); IlMotografo: [Walking in a stone tunnel](https://freesound.org/s/679103/); Hitrison: [L.A. Gay Pride Parade - Parade Time!](https://freesound.org/s/348432/); Eightmate: [Jazz Bar People Ambience (La Fontaine, Copenhagen)](https://freesound.org/s/573840/); nicola_ariutti: [Storm over the harbour pt.2](https://freesound.org/s/813231/); Garuda1982: [funfair atmo](https://freesound.org/s/535909/); alberto_cendra_woodman: [Amazon Jungle in the Morning at Rainforest Tambopata](https://freesound.org/s/737513/); nikitralala: [demo_berlin](https://freesound.org/s/204756/); Pfannkuchn: [Christmas Market Hamburg - People passing and talking](https://freesound.org/s/457618/), [Distant harbour noise in a windy night, Hamburg Landungsbrücken](https://freesound.org/s/342878/); canucklovingbrit: [santa - ho ho ho #1](https://freesound.org/s/110641/). The harbour birthday, Millerntor, Landungsbrücken and Christmas market were recorded in Hamburg, the others stand in for the event they are heard at.
- Live band (`field.py`): [Silent Nights](https://commons.wikimedia.org/wiki/File:Silent_Nights_-_Concert_Band_-_United_States_Air_Force_Band_of_the_Rockies.mp3) (Gruber, 1818) by the Concert Band of the United States Air Force Band of the Rockies, 2000, released into the public domain by the US Air Force.
- Other instruments: MuseScore General sound font by S. Christian Collins and Fluid (R3) by Frank Wen, MIT licence, with parts in the public domain. Full text in `audio/LICENSE-soundfont.txt`.
- Synthesised here: basses, leads, engines and effects.
- Old tunes, all in the public domain: Carol of the Bells (Leontovych, 1916, melody only), Stille Nacht (Gruber, 1818), The Banks of Sacramento, sung in Hamburg as De Hamborger Veermaster (traditional), Jingle Bells (Pierpont, 1857), Die Gedanken sind frei (traditional), Joy to the World (Mason, 1839), Deck the Halls (traditional).
- Everything else is original, including the main theme.
