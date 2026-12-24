// What happened in Hamburg in 2026. Facts live here, away from driving and drawing code.
// Each card appears when the player passes `at` metres into its stretch of road. January and February share the first stretch.
export const MONTHS = [
  { id: 'jan', name: 'January, February', short: 'Jan–Feb', de: 'Januar, Februar', place: 'Hauptbahnhof, Alster', cards: [
    { at: 0, date: '9 January', title: 'Storm Elli buries the city', text: 'Trains stop, flights are cancelled and Hamburg is asked to stay at home.', src: 'https://www.zdfheute.de/panorama/wetter-elli-deutschland-schnee-glaette-auswirkungen-100.html' },
    { at: 366, date: 'Winter 2026', title: 'The long frost on the Alster', text: 'Ice on the lake, but never thick enough. The city keeps warning: stay off.', src: 'https://hamburg.t-online.de/region/hamburg/id_101072218/hamburg-findet-alstervergnuegen-bei-schnee-und-eis-statt-aktueller-stand.html' },
    { at: 1e9, date: 'Music', title: 'Shchedryk', text: 'By the Ukrainian composer Mykola Leontovych, known in English as “Carol of the Bells”.' }] },
  { id: 'mar', name: 'March', de: 'März', place: 'Spielbudenplatz', cards: [{ at: 0, date: '22 March', title: 'Back to the Future opens', text: 'The musical has its German premiere at the Operettenhaus on the Reeperbahn.' }], src: 'https://szene-hamburg.com/zurueck-in-die-zukunft-musical-hamburg/' },
  { id: 'apr', name: 'April', de: 'April', place: 'Marathon route', cards: [{ at: 0, date: '26 April', title: 'The 40th Hamburg Marathon', text: 'Brillian Kipkoech sets a women’s course record of 2:17:05. Follow the blue line for a boost.' }], src: 'https://haspa-marathon-hamburg.de/othmane-el-goumri-gewinnt-vor-samuel-fitwi-in-hamburg-brillian-kipkoech-laeuft-streckenrekord-in-hamburg/' },
  { id: 'may', name: 'May', de: 'Mai', place: 'Landungsbrücken', cards: [
    { at: 0, date: '3 May', title: 'HSV stay up', text: 'Back in the Bundesliga, and staying there: HSV are safe.' },
    { at: 581, date: '8–10 May', title: '837th Hafengeburtstag', text: '1.1 million guests, a record floating stage and more than 1,100 drones.' },
    { at: 1163, date: '16 May', title: 'St. Pauli go down', text: 'FC St. Pauli are relegated on the last day of the season.' },
    { at: 1687, date: '31 May', title: 'Hamburg says no to the Olympics', text: '54.9% vote against bidding for the Games.' }], src: 'https://hamburg.t-online.de/region/hamburg/id_101249182/hafengeburtstag-hamburg-millionen-besucher-und-ein-weltrekord-bilanz.html' },
  { id: 'jun', name: 'June', de: 'Juni', place: 'Old Elbe Tunnel', cards: [{ at: 0, date: '27 June', title: '39.1 °C at the airport', text: 'The heatwave melts even this winter. Cool down in the Old Elbe Tunnel.' }], src: 'https://www.hamburg.de/politik-und-verwaltung/behoerden/bukea/aktuelles/pressemeldungen/klimaanpassung-und-vorsorge-vor-extremwetter-1214752' },
  { id: 'jul', name: 'July', de: 'Juli', place: 'St. Pauli', cards: [{ at: 0, date: '4 July', title: 'Schlagermove in the rain', text: '200,000 people dance behind about 50 party trucks. The weather does not matter.' }], src: 'https://hamburg.t-online.de/region/hamburg/id_101328328/schlagermove-2026-200000-menschen-feiern-in-hamburg-weniger-als-2025.html' },
  { id: 'aug', name: 'August', de: 'August', place: 'Binnenalster', cards: [{ at: 0, date: '1 August', title: 'The biggest Hamburg Pride yet', text: 'About 300,000 people march for a future without fear.' }], src: 'https://www.ggg.at/2026/08/03/hamburg-300-000-menschen-beim-csd-eine-woche-nach-anschlag-in-berlin/' },
  { id: 'sep', name: 'September', de: 'September', place: 'Reeperbahn', cards: [{ at: 0, date: '16–19 September', title: 'Reeperbahn Festival', text: 'About 540 concerts in four nights, all over the Kiez.' }], src: 'https://musicheadquarter.de/aktuelles/reeperbahn-festival-rbf-2026-beendet-early-bird-fuer-2027/' },
  { id: 'oct', name: 'October', de: 'Oktober', place: 'Fischmarkt', cards: [{ at: 0, date: '26 October', title: 'Storm surge', text: 'At half past three in the morning the Elbe stands at 4.31 m. The Fischmarkt is under water, and you dive through it.' }], src: 'https://www.news5.de/news/news/read/43707' },
  { id: 'nov', name: 'November', de: 'November', place: 'Speicherstadt', cards: [
    { at: 0, date: '6 November', title: 'The Winterdom lights up', text: 'The fair is back on the Heiligengeistfeld, seen here across the Speicherstadt roofs.' },
    { at: 290, date: '9 November', title: 'A rainforest in Miniatur Wunderland', text: 'Almost four years of work, 30,000 handmade trees. You are now 2 cm tall and drive a racing car, first through Monaco, which has had its own race track here since 2024.' }], src: 'https://www.hamburg-magazin.de/artikel/amazonas-regenwald-im-miniatur-wunderland' },
  { id: 'dec', name: 'December', de: 'Dezember', place: 'Rathausmarkt', cards: [
    { at: 0, date: '12 December', title: '25,000 march against the AfD', text: 'Families, unions and theatres walk through the city centre together.' },
    { at: 330, date: '23 November – 23 December', title: 'Christmas market at the Rathaus', text: 'Santa flies over the stalls three times a day. The finish line is waiting.' }], src: 'https://www.tageblatt.de/Nachrichten/Tausende-demonstrieren-in-Hamburg-gegen-rechts-796074.html' },
];
// Calendar month (0 to 11) of each stretch, the number under which its star is saved
export const CAL = MONTHS.map((m, i) => (i ? i + 1 : 0));
export const DEMO_SIGNS = [
  ['#ffffff', '#111111', 'WÜRDE', 'FÜR ALLE'], ['#f4c81a', '#111111', 'DEMOKRATIE', 'VERTEIDIGEN'], ['#d8322a', '#ffffff', 'ZEIT ZUM', 'HANDELN'], ['#1f6f4a', '#ffffff', 'VIELFALT', 'STATT', 'EINFALT'],
  ['#ffffff', '#c2201c', 'HAMBURG', 'STEHT', 'ZUSAMMEN'], ['#2a4fa0', '#ffffff', 'NIE WIEDER', 'IST JETZT'], ['#e8e2d2', '#1a1a1a', 'KEIN', 'FUSSBREIT'], ['#6b2a7a', '#ffffff', 'MENSCHEN-', 'RECHTE FÜR', 'ALLE'],
];
export const PRIDE_SIGNS = [['#ffffff', '#111111', 'HALTUNG', 'ZEIGEN'], ['rainbow'], ['#ffd21a', '#111111', 'SOLIDARISCH', 'QUEER'], ['trans'], ['rainbow'], ['#e0218a', '#ffffff', 'LIEBE', 'IST LIEBE'], ['rainbow'], ['#ffffff', '#2a3f9a', 'EINE ZUKUNFT', 'OHNE ANGST']];
export const HSV_SIGNS = [['hsv'], ['#0a3f8a', '#ffffff', 'WIR', 'BLEIBEN'], ['hsv'], ['#ffffff', '#0a3f8a', 'NUR DER', 'HSV']];
export const PAULI_SIGNS = [['pauli'], ['#5a3a22', '#ffffff', 'WIR KOMMEN', 'WIEDER'], ['pauli'], ['#ffffff', '#5a3a22', 'YOU’LL', 'NEVER WALK', 'ALONE']];
export const RUN_SIGNS = [['#ffffff', '#1546c8', 'LAUF!'], ['#ffd21a', '#111111', 'NUR NOCH', '42 KM'], ['#1546c8', '#ffffff', 'HUMMEL', 'HUMMEL'], ['#e2362a', '#ffffff', 'MORS', 'MORS']];
export const SCHLAGER_SIGNS = [['#ff5aa8', '#fff27a', 'HOSSA!'], ['#ff8a1a', '#ffffff', 'LIEBE'], ['#8a3ad0', '#fff27a', 'DISCO'], ['#12a0c8', '#ffffff', 'TANZEN!']];
export const DRIVERS = [
  { name: 'Fiete', role: 'Harbour pilot', body: 0xc8281e, trim: 0xf4f1e8, coat: 0x1d3557, hat: 'captain' },
  { name: 'Greta', role: 'Raincoat racer', body: 0xf2b51d, trim: 0x20242a, coat: 0xf2b51d, hat: 'rain' },
  { name: 'Hummel', role: 'Water carrier', body: 0x1f5e46, trim: 0xd9b45a, coat: 0x3a2a22, hat: 'top' },
  { name: 'Jonna', role: 'Alster sculler', body: 0x2456b0, trim: 0xffffff, coat: 0x2456b0, hat: 'bobble' },
  { name: 'Kalle', role: 'Dockhand', body: 0xe0641c, trim: 0x23272c, coat: 0xe0641c, hat: 'helmet' },
  { name: 'Merle', role: 'Fair rider', body: 0x8a2f8f, trim: 0xffd15a, coat: 0x8a2f8f, hat: 'bobble' },
  { name: 'Ole', role: 'Tree seller', body: 0x2f7d3a, trim: 0xf3f3f3, coat: 0x2f7d3a, hat: 'santa' },
  { name: 'Möwe', role: 'Lunch thief', body: 0xdfe6ea, trim: 0xf08a1c, coat: 0xf4f6f8, hat: 'gull' },
];

// Hidden finds: what to look for (shown until it is found), and the true story behind it.
export const FINDS = [
  { id: 'late', name: 'No rush', hint: 'Everybody drives off at once. Must you?', text: 'In the snowstorm of January 2026 hardly a train left Hamburg on time.' },
  { id: 'swan', name: 'Your Majesty', hint: 'Mind your manners on the frozen Alster.', text: 'The Alster swans have been under protection for centuries. A rule from 1664 even punished those who insulted them.', src: 'https://www.hamburg-tourism.de/sehen-erleben/sehenswuerdigkeiten/alsterschwaene/' },
  { id: 'slip', name: 'Caught in 1960', hint: 'The speed display on the Reeperbahn smiles at slow drivers. What does it do at 142?', text: 'In August 1960 five young musicians from Liverpool played their first night in the Grosse Freiheit. They called themselves the Beatles.', src: 'https://en.wikipedia.org/wiki/The_Beatles_in_Hamburg' },
  { id: 'trumpet', name: 'The tower keeper', hint: 'At the harbour birthday, slow down and listen to the Michel.', text: 'A trumpeter plays a hymn from the tower of the Michel twice a day, to all four points of the compass.', src: 'https://www.evangelisch.de/inhalte/145226/01-08-2017/michel-tuermer-horst-huhn-und-josef-thoene-choral-hamburg' },
  { id: 'porpoise', name: 'Visitor from the sea', hint: 'Cross the Elbe with a trick and land in the very middle.', text: 'In spring, harbour porpoises follow the smelt up the Elbe, some as far as the harbour.', src: 'https://de.wikipedia.org/wiki/Schweinswale' },
  { id: 'rat', name: 'Tile rat', hint: 'Be polite, even upside down.', text: 'Glazed tiles in the old Elbe tunnel of 1911 show the life of the river: fish, crabs, and rats around an old boot.', src: 'https://en.wikipedia.org/wiki/Old_Elbe_tunnel' },
  { id: 'hossa', name: 'Hossa!', hint: 'Party trucks have roofs. Three in a row.', text: 'Every summer trucks full of music roll through St. Pauli, and half the city sings along.' },
  { id: 'gulls', name: 'Right of way', hint: 'Someone wants to cross the Grosse Freiheit. Let them.', text: 'Four of them, one behind the other, on a crossing. Hamburg has always had an ear for bands.' },
  { id: 'melody', name: 'Street music', hint: 'The festival street has eight keys. Play them all.', text: 'For four days in September hundreds of bands play in the bars and clubs around the Reeperbahn.', src: 'https://www.reeperbahnfestival.com/en/' },
  { id: 'bananas', name: 'Bananas, bananas!', hint: 'Before the auction hall, three crates are a bargain.', text: 'On the Fischmarkt early on Sundays, market criers sell fruit by the basket, very loudly.', src: 'https://www.hamburg-tourism.de/sehen-erleben/hamburg-maritim/fischmarkt/' },
  { id: 'button', name: 'Press here', hint: 'Small world, green button.', text: 'Visitors of the model world in the Speicherstadt can press about 200 buttons and set something in motion.', src: 'https://en.wikipedia.org/wiki/Miniatur_Wunderland' },
  { id: 'mors', name: 'Hummel, Hummel', hint: 'Greet the driver with the most famous name in town.', text: 'Children teased the water carrier Hummel with his nickname. His answer, "Mors, Mors!", was not polite. Today it is how people from Hamburg greet each other far from home.', src: 'https://en.wikipedia.org/wiki/Hans_Hummel' },
  { id: 'everyone', name: 'One Moin each', hint: 'Seven rivals, one word.', text: 'Moin works all day and all night. Said twice it already counts as chatter.' },
  { id: 'bread', name: 'Fresh from the oven', hint: 'The name of the game sounds best five times in a row.', text: 'The Franzbrötchen, flat, sweet and full of cinnamon, comes from Hamburg.', src: 'https://en.wikipedia.org/wiki/Franzbr%C3%B6tchen' },
];
