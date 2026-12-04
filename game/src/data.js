// LASTLIGHT SURVEY — data.js
// Every named thing in the fiction lives here: the crew, the nine survey
// sites in three reaches, the nine charters, the named discoveries and the
// named shop upgrades. No game logic here, only the facts the systems read.

export const GAME_TITLE = 'LASTLIGHT SURVEY';
export const SHIP_NAME = 'SV Kestrel';
export const STATION_NAME = 'Stasiun Akar';
export const STAR_NAME = 'Veyra';
export const TOTAL_SOLS = 40;

export const CREW = [
  { role: 'Kapten', name: 'Mara Ilves', note: 'Komandan survei, 14 tahun memetakan Reach.' },
  { role: 'Insinyur', name: 'Dara Voss', note: 'Merawat reaktor Kestrel dan tangki cadangan.' },
  { role: 'Navigator', name: 'Ren Okafor', note: 'Menghitung setiap rute sampai ke satuan AU.' },
];

// Fuel price: units of fuel burned per AU flown. The Ion Engine upgrade
// lowers it; the base rate is the number the WHY panel quotes.
export const FUEL_PER_AU = 5;
export const FUEL_PER_AU_ION = 3.5;
export const BASE_FUEL_CAPACITY = 100;
// Stasiun Akar orbits Veyra at 0.6 AU: station-to-site legs are au − 0.6.
export const STATION_AU = 0.6;

// One sol of flight time per 3 AU of a leg (rounded up); one sol per scan.
export const SOLS_PER_AU = 3;
export const SOLS_PER_SCAN = 1;

// Hull patched for free on every docking; a full repair is sold in the shop.
export const DOCK_HULL_REPAIR = 30;
export const EMERGENCY_TOW_SOL_COST = 2;

// Sites are placed by angle around Veyra so the star map reads as a map,
// not a line. au = distance from Stasiun Akar in AU; hazard = percent of
// hull a scan can cost; data = Data carried home from a finished scan.
export const SITES = [
  {
    id: 'ember-reef', name: 'Ember Reef', reach: 'Inner Reach', reachIndex: 1,
    au: 1.2, angle: 0.35, hazard: 5, data: 12,
    discovery: 'Glass Spires of Ember',
    clue: 'Menara kaca setinggi 300 m tumbuh dari kerak yang membara.',
    color: 0xff7a3c, size: 0.55,
  },
  {
    id: 'cinder-shelf', name: 'Cinder Shelf', reach: 'Inner Reach', reachIndex: 2,
    au: 2.1, angle: 2.25, hazard: 8, data: 14,
    discovery: 'The Singing Cinders',
    clue: 'Abu vulkanik bergetar pada frekuensi yang sama dengan denyut Veyra.',
    color: 0xffb347, size: 0.6,
  },
  {
    id: 'ashen-choir', name: 'Ashen Choir', reach: 'Inner Reach', reachIndex: 3,
    au: 3.0, angle: 4.1, hazard: 10, data: 16,
    discovery: 'Choir of Ashen Bells',
    clue: 'Tiga kawah kosong beresonansi seperti lonceng setiap 11 detik.',
    color: 0xd8cfc0, size: 0.65,
  },
  {
    id: 'hollow-lantern', name: 'Hollow Lantern', reach: 'Middle Reach', reachIndex: 1,
    au: 4.4, angle: 1.15, hazard: 15, data: 20,
    discovery: 'The Hollow Lantern',
    clue: 'Sebuah bulan berongga; di dalamnya ada cahaya yang tidak punya sumber.',
    color: 0x7fd4ff, size: 0.7,
  },
  {
    id: 'pale-meridian', name: 'Pale Meridian', reach: 'Middle Reach', reachIndex: 2,
    au: 5.6, angle: 3.35, hazard: 18, data: 24,
    discovery: 'Pale Meridian Archive',
    clue: 'Pilar es menyimpan peta bintang yang lebih tua dari Veyra sendiri.',
    color: 0xbfe3ff, size: 0.75,
  },
  {
    id: 'drowned-bell', name: 'The Drowned Bell', reach: 'Middle Reach', reachIndex: 3,
    au: 6.8, angle: 5.35, hazard: 22, data: 28,
    discovery: 'The Drowned Bell',
    clue: 'Lonceng raksasa di dasar laut metana, masih berdentang pelan.',
    color: 0x4fae8d, size: 0.8,
  },
  {
    id: 'last-choir', name: 'Last Choir', reach: 'Outer Reach', reachIndex: 1,
    au: 8.5, angle: 0.85, hazard: 26, data: 34,
    discovery: 'Last Choir Beacon',
    clue: 'Suar kuno yang menyala sendiri setiap kali Veyra berkedip.',
    color: 0xc9a0ff, size: 0.85,
  },
  {
    id: 'veyras-veil', name: "Veyra's Veil", reach: 'Outer Reach', reachIndex: 2,
    au: 9.7, angle: 2.85, hazard: 30, data: 38,
    discovery: "Veyra's Veil",
    clue: 'Kabut plasma menyembunyikan reruntuhan stasiun yang tak tercatat.',
    color: 0xff5f7a, size: 0.9,
  },
  {
    id: 'far-candle', name: 'The Far Candle', reach: 'Outer Reach', reachIndex: 3,
    au: 11.0, angle: 4.9, hazard: 35, data: 44,
    discovery: 'The Far Candle',
    clue: 'Api terakhir Reach: sebuah mercusuar yang menyala untuk kapal yang takkan kembali.',
    color: 0xffe08a, size: 0.95,
  },
];

// The Nine Charters: one per site, stamped when its survey is logged.
export const CHARTERS = SITES.map((site) => ({
  id: `charter-${site.id}`,
  name: `Piagam ${site.reach} ${site.reachIndex}`,
  siteId: site.id,
  siteName: site.name,
}));

// Named shop upgrades, all priced in banked Data. Bought only while docked.
export const UPGRADES = [
  {
    id: 'tank-1', name: 'Tangki Cadangan', price: 30,
    effect: 'Kapasitas Bahan Bakar +40 (100 → 140).',
    apply: (s) => { s.fuelCapacity += 40; },
  },
  {
    id: 'scanner', name: 'Pemindai Dalam', price: 25,
    effect: 'Pindai 2× lebih cepat, +4 Data di setiap situs.',
    apply: (s) => { s.scanSpeed *= 2; s.scanBonus += 4; },
  },
  {
    id: 'shield', name: 'Perisai Lambung', price: 35,
    effect: 'Kerusakan bahaya saat memindai berkurang separuh.',
    apply: (s) => { s.shielded = true; },
  },
  {
    id: 'ion-engine', name: 'Mesin Ion', price: 45,
    effect: 'Tarif bahan bakar 5,0 → 3,5 per AU.',
    apply: (s) => { s.fuelPerAu = FUEL_PER_AU_ION; },
  },
  {
    id: 'tank-2', name: 'Tangki Cadangan II', price: 60,
    effect: 'Kapasitas Bahan Bakar +60 (membutuhkan Tangki Cadangan).',
    requires: 'tank-1',
    apply: (s) => { s.fuelCapacity += 60; },
  },
  {
    id: 'repair', name: 'Perbaikan Penuh', price: 15,
    effect: 'Hull kembali ke 100% (bisa dibeli berulang).',
    repeatable: true,
    apply: (s) => { s.hull = 100; },
  },
];

export function siteById(id) {
  return SITES.find((s) => s.id === id);
}

export function charterForSite(siteId) {
  return CHARTERS.find((c) => c.siteId === siteId);
}
