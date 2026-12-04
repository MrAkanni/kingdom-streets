// Kingdom Streetz — map generation, constants and collision helpers
export const T = 4;                 // metres per tile
export const NB = 6;                // blocks per side
export const MW = 2 + 12 * NB;      // tiles per side (74)
export const MH = MW;
export const SIZE = MW * T;         // world size in metres
export const R = 0, SW = 1, GR = 2, BL = 3, TR = 4, PZ = 5, FN = 6, MUD = 7, WA = 8, WH = 9;
export const ROADS = []; for (let i = 0; i <= NB; i++) ROADS.push(i * 12);
export const CENTERS = ROADS.map(r => (r + 1) * T);   // road band centre lines (metres)
export const roadIdx = i => i % 12 < 2;

let seed = 20261202;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const W = (tx, ty) => ({ x: tx * T, z: ty * T });

export const map = new Uint8Array(MW * MH);
export const heights = new Float32Array(MW * MH);   // building height per tile (for camera)
export const buildings = [];   // generic city buildings {x,y,w,h,floors,col}
export const landmarks = [];   // special buildings
export const pens = [];
export const ponds = [];
export const DOORS = {};
export const signs = [];
export const treeTiles = [];

const setT = (x, y, t) => { if (x >= 0 && y >= 0 && x < MW && y < MH) map[y * MW + x] = t; };
export const getT = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? -1 : map[y * MW + x];

const LAND = {
  '0,0': { k: 'land', id: 'father', name: "Father's House", col: '#c99566', style: 'house', door: 'father' },
  '2,0': { k: 'land', id: 'bakery', name: 'Bakery', col: '#e2b07a', style: 'shop', door: 'bakery' },
  '4,0': { k: 'wheat', id: 'boaz', name: "Boaz's Barley Field" },
  '5,0': { k: 'pen', id: 'field', name: "Shepherd's Field", animal: 'sheep' },
  '4,1': { k: 'land', id: 'school', name: 'Grace Academy', col: '#b8533f', style: 'school', door: 'school' },
  '2,2': { k: 'land', id: 'church', name: 'Grace Church', col: '#f1ebdc', style: 'church', door: 'church' },
  '3,2': { k: 'park', id: 'galilee', name: 'Galilee Park' },
  '1,3': { k: 'park', id: 'olive', name: 'Olive Grove Park' },
  '5,3': { k: 'pen', id: 'farm', name: 'Far Country Pig Farm', animal: 'pig', mud: true },
  '4,4': { k: 'park', id: 'jordan', name: 'Jordan River Park', pond: true },
  '2,4': { k: 'land', id: 'hospital', name: 'Mercy Hospital', col: '#eef2f3', style: 'hospital', door: 'hospital' },
  '0,5': { k: 'land', id: 'widowh', name: "Naomi's House", col: '#a68bc0', style: 'house', door: 'widowh' },
  '5,5': { k: 'land', id: 'inn', name: 'Good Rest Inn', col: '#9a5a32', style: 'inn', door: 'inn' },
  '3,5': { k: 'ark', id: 'ark', name: "Noah's Boatyard" },
  '3,3': { k: 'wall', id: 'wall', name: 'Jerusalem Wall' },
  '2,3': { k: 'yard', id: 'yard', name: 'Brickyard' },
  '3,1': { k: 'market', id: 'market', name: 'Cana Market Square' },
};
export const SITES = {};
const PALETTE = ['#d9cbb4', '#c7b299', '#b9c4c9', '#d6a98c', '#a7b8a1', '#e3d5c0', '#c4a3a0', '#9fb0c2', '#d8c48f', '#bcb0cf', '#e8e2d6', '#b5a58a'];

for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) map[y * MW + x] = (roadIdx(x) || roadIdx(y)) ? R : SW;

for (let by = 0; by < NB; by++) for (let bx = 0; bx < NB; bx++) {
  const ox = 2 + 12 * bx, oy = 2 + 12 * by, L = LAND[bx + ',' + by] || { k: 'gen' };
  const fill = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setT(ox + x, oy + y, t); };
  const cd = Math.hypot(bx - (NB - 1) / 2, by - (NB - 1) / 2) / 3.6;   // 0 centre … 1 edge
  const down = clamp(1 - cd, 0, 1);
  const addB = (x, y, w, h, floors) => {
    fill(x, y, x + w - 1, y + h - 1, BL);
    const b = { x: ox + x, y: oy + y, w, h, floors, col: PALETTE[Math.floor(rnd() * PALETTE.length)] };
    buildings.push(b);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) heights[(oy + y + j) * MW + ox + x + i] = floors * 3.5;
  };
  if (L.k === 'gen') {
    fill(1, 1, 8, 8, PZ);
    const r = rnd();
    if (r < 0.28) addB(2, 2, 6, 6, Math.round(7 + down * 14 + rnd() * 6));
    else if (r < 0.55) { addB(1, 1, 8, 3, Math.round(2 + down * 7 + rnd() * 3)); addB(1, 6, 8, 3, Math.round(2 + down * 7 + rnd() * 3)); }
    else for (const [qx, qy] of [[1, 1], [6, 1], [1, 6], [6, 6]]) addB(qx, qy, 3, 3, Math.round(2 + down * 9 + rnd() * 4));
  } else if (L.k === 'land') {
    fill(1, 1, 8, 8, GR); fill(2, 1, 7, 5, BL); fill(1, 6, 8, 8, PZ);
    setT(ox + 1, oy + 2, TR); setT(ox + 8, oy + 2, TR); setT(ox + 1, oy + 4, TR); setT(ox + 8, oy + 4, TR);
    const hgt = { church: 12, school: 10, hospital: 14, inn: 8, house: 7, shop: 6 }[L.style] || 8;
    for (let j = 1; j <= 5; j++) for (let i = 2; i <= 7; i++) heights[(oy + j) * MW + ox + i] = hgt;
    landmarks.push({ ...L, ox, oy, x: (ox + 2) * T, z: (oy + 1) * T, w: 6 * T, d: 5 * T });
    DOORS[L.door] = { x: (ox + 5) * T, z: (oy + 6.6) * T };
  } else if (L.k === 'park') {
    fill(1, 1, 8, 8, GR); fill(4, 1, 5, 8, PZ); fill(1, 4, 8, 5, PZ);
    if (L.pond) { fill(3, 3, 6, 6, WA); ponds.push({ x: (ox + 3) * T, z: (oy + 3) * T, w: 4 * T, d: 4 * T }); }
    for (let y = 1; y <= 8; y++) for (let x = 1; x <= 8; x++) {
      if ((x >= 4 && x <= 5) || (y >= 4 && y <= 5)) continue;
      if (L.pond && x >= 3 && x <= 6 && y >= 3 && y <= 6) continue;
      if (rnd() < 0.3) setT(ox + x, oy + y, TR);
    }
    if (L.id === 'olive') setT(ox + 2, oy + 2, TR);
    signs.push({ x: (ox + 5) * T, z: (oy + 0.5) * T, text: L.name });
  } else if (L.k === 'ark') {
    fill(1, 1, 8, 8, GR); fill(2, 2, 7, 5, BL);
    for (let j = 2; j <= 5; j++) for (let i = 2; i <= 7; i++) heights[(oy + j) * MW + ox + i] = 10;
    for (const [x, y] of [[1, 1], [8, 1], [1, 8], [8, 8], [8, 4]]) setT(ox + x, oy + y, TR);
    SITES.ark = { x: (ox + 5) * T, z: (oy + 4) * T, ox, oy }; DOORS.ark = { x: (ox + 5) * T, z: (oy + 7.2) * T };
    signs.push({ x: (ox + 5) * T, z: (oy + 0.5) * T, text: L.name });
  } else if (L.k === 'wall') {
    fill(1, 1, 8, 8, GR); fill(1, 4, 8, 4, BL); fill(4, 5, 5, 8, PZ);
    for (let i = 1; i <= 8; i++) heights[(oy + 4) * MW + ox + i] = 4;
    SITES.wall = { ox, oy, segs: [2, 3, 4, 5, 6, 7].map(i => ({ x: (ox + i + 0.5) * T, z: (oy + 4.5) * T })) };
    signs.push({ x: (ox + 5) * T, z: (oy + 0.5) * T, text: L.name });
  } else if (L.k === 'yard') {
    fill(1, 1, 8, 8, PZ); fill(2, 2, 3, 3, BL); heights[(oy + 2) * MW + ox + 2] = 6;
    SITES.yard = { x: (ox + 6) * T, z: (oy + 5) * T, ox, oy }; DOORS.yard = { x: (ox + 6) * T, z: (oy + 6) * T };
    signs.push({ x: (ox + 5) * T, z: (oy + 0.5) * T, text: L.name });
  } else if (L.k === 'market') {
    fill(1, 1, 8, 8, PZ); fill(4, 4, 5, 5, WA);
    const stalls = [[2, 2], [7, 2], [2, 7], [7, 7]]; for (const [x, y] of stalls) setT(ox + x, oy + y, BL);
    SITES.market = { x: (ox + 5) * T, z: (oy + 5) * T, ox, oy, stalls: stalls.map(([x, y]) => ({ x: (ox + x + 0.5) * T, z: (oy + y + 0.5) * T })) };
    signs.push({ x: (ox + 5) * T, z: (oy + 0.5) * T, text: L.name });
  } else if (L.k === 'wheat') {
    fill(1, 1, 8, 8, WH);
    signs.push({ x: (ox + 5) * T, z: (oy + 0.5) * T, text: L.name });
  } else if (L.k === 'pen') {
    fill(1, 1, 8, 8, L.mud ? MUD : GR);
    for (let i = 1; i <= 8; i++) { setT(ox + i, oy + 1, FN); setT(ox + i, oy + 8, FN); setT(ox + 1, oy + i, FN); setT(ox + 8, oy + i, FN); }
    setT(ox + 4, oy + 8, L.mud ? MUD : GR); setT(ox + 5, oy + 8, L.mud ? MUD : GR);
    pens.push({ ...L, ox, oy });
    signs.push({ x: (ox + 5) * T, z: (oy + 0.5) * T, text: L.name });
  }
}
signs.push({ x: 2.5 * T, z: 41.2 * T, text: 'Jericho Road' });
export const DISTRICTS = [['Nazareth', 'Cana', 'Bethlehem'], ['Jericho', 'Jerusalem', 'Samaria'], ['Bethany', 'Capernaum', 'Emmaus']];
export const DISTRICT_SUB = { Jerusalem: 'City of Peace', Bethlehem: 'City of David', Nazareth: 'Hometown of Jesus', Jericho: 'City of Palms', Bethany: 'Home of Mary & Martha', Capernaum: 'Town of Healing', Cana: 'Where water became wine', Samaria: 'The far country', Emmaus: 'The road of hope' };
export function districtAt(x, z) { const bx = Math.max(0, Math.min(NB - 1, Math.floor((x / T - 2) / 12))), by = Math.max(0, Math.min(NB - 1, Math.floor((z / T - 2) / 12))); return DISTRICTS[Math.floor(by / 2)][Math.floor(bx / 2)]; }

// spots that must stay walkable (mission NPCs)
export const HUNGRY_POS = [[39.5, 27.5], [46.5, 28.5], [40.5, 33.5], [45.5, 33.5], [35.5, 30.5], [42.5, 23.5]];
for (const [x, y] of HUNGRY_POS) { const tx = Math.floor(x), ty = Math.floor(y); if (map[ty * MW + tx] === TR) map[ty * MW + tx] = GR; }
for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (map[y * MW + x] === TR) treeTiles.push({ x: (x + 0.5) * T, z: (y + 0.5) * T });

/* ---------- Sea of Galilee (south of the city) ---------- */
export const BEACH = 10, SEA_T = 11;
export const SEA = { cx: SIZE / 2, cz: SIZE + 104, rx: 236, rz: 92 };
export const PIER = { x0: SIZE / 2 - 4.5, x1: SIZE / 2 - 0.5, z0: SIZE - 1, z1: SIZE + 34 };
export const FLAGS = { waterWalk: false };
export const SHORE_OBST = [{ x: SIZE / 2 + 96, z: SIZE + 13, r: 3.2 }];   // lighthouse
export function inSea(x, z, m = 0) { const dx = (x - SEA.cx) / (SEA.rx - m), dz = (z - SEA.cz) / (SEA.rz - m); return dx * dx + dz * dz < 1; }
export const onPier = (x, z, m = 0) => x >= PIER.x0 - m && x <= PIER.x1 + m && z >= PIER.z0 - m && z <= PIER.z1 + m;
function outsideT(x, z) {
  if (onPier(x, z)) return BEACH;
  if (inSea(x, z)) return SEA_T;
  if (z > SIZE - 1 && inSea(x, z, -20)) { for (const o of SHORE_OBST) if (Math.hypot(x - o.x, z - o.z) < o.r) return -1; return BEACH; }
  return -1;
}
export function tileAt(x, z) { const tx = Math.floor(x / T), tz = Math.floor(z / T); if (tx < 0 || tz < 0 || tx >= MW || tz >= MH) return outsideT(x, z); return map[tz * MW + tx]; }
export const solidT = t => t === -1 || t === BL || t === FN || t === WA || (t === SEA_T && !FLAGS.waterWalk);
export function blocked(x, z, r) {
  if (solidT(tileAt(x - r, z - r)) || solidT(tileAt(x + r, z - r)) || solidT(tileAt(x - r, z + r)) || solidT(tileAt(x + r, z + r))) return true;
  const tx = Math.floor(x / T), tz = Math.floor(z / T);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (getT(tx + i, tz + j) === TR) {
    const cx = (tx + i + 0.5) * T, cz = (tz + j + 0.5) * T;
    if (Math.hypot(x - cx, z - cz) < r + 0.7) return true;
  }
  return false;
}
export function heightAt(x, z) { const tx = Math.floor(x / T), tz = Math.floor(z / T); if (tx < 0 || tz < 0 || tx >= MW || tz >= MH) return 0; return heights[tz * MW + tx]; }
export function pedOK(x, z, kind) {
  for (const [ax, az] of [[0, 0], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
    const t = tileAt(x + ax, z + az);
    if (solidT(t) || t === R) return false;
    if (kind !== 'ped' && (t === SW || t === PZ)) return false;
    if (t === WH) return false;
  }
  return !blocked(x, z, 0.4);
}
// curbside spots for ride pickups
export const CURBS = [];
for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
  if (map[y * MW + x] !== SW) continue;
  if (x % 12 === 2 || x % 12 === 11 || y % 12 === 2 || y % 12 === 11) {
    const lx = x % 12, ly = y % 12;
    if ((lx === 2 || lx === 11) && (ly === 2 || ly === 11)) continue;
    CURBS.push({ x: (x + 0.5) * T, z: (y + 0.5) * T });
  }
}
// hidden scrolls (collectibles)
export const SCROLL_VERSES = [
  ['Your word is a lamp to my feet, and a light for my path.', 'Psalm 119:105'],
  ['Trust in Yahweh with all your heart, and don’t lean on your own understanding.', 'Proverbs 3:5'],
  ['A gentle answer turns away wrath.', 'Proverbs 15:1'],
  ['Yahweh is my shepherd: I shall lack nothing.', 'Psalm 23:1'],
  ['Love is patient and is kind.', '1 Corinthians 13:4'],
  ['Be kind to one another, tender hearted, forgiving each other.', 'Ephesians 4:32'],
  ['Let your light shine before men.', 'Matthew 5:16'],
  ['I can do all things through Christ, who strengthens me.', 'Philippians 4:13'],
  ['Give, and it will be given to you.', 'Luke 6:38'],
  ['Don’t be overcome by evil, but overcome evil with good.', 'Romans 12:21'],
  ['Be strong and courageous.', 'Joshua 1:9'],
  ['God is love.', '1 John 4:8'],
];
// hand-placed hidden scrolls, each with a riddle clue (index matches SCROLL_VERSES)
const SCROLL_SPOTS = [
  [27, 27, 'Behind the house of prayer, where the coloured windows catch the morning light.'],
  [69, 4, 'Ninety-nine are safe in the fold. Look behind the hay where the shepherd rests.'],
  [52, 4, 'Gleaners know the far corner of Boaz’s field, where the barley grows thickest.'],
  [69, 40, 'In the far country, where a hungry son once envied the pigs.'],
  [57, 57, 'Where the Jordan’s water sparkles, between the trees on the river’s far side.'],
  [34, 51, 'Behind the place of healing, in the quiet garden where nurses take their tea.'],
  [3, 63, 'A widow’s garden in Bethany, round the side of her little house.'],
  [10, 3, 'Where a father watches the road, search the garden behind his house.'],
  [15, 39, 'In the grove where a short man once climbed a tree, look in the shady corner.'],
  [70, 63, 'Weary travellers rest here. Look behind the inn, by the back wall.'],
  [51, 15, 'Lessons are learned here. Find the corner behind the school.'],
  [34, 3, 'Fresh bread every morning, but the treasure is out the back of the bakery.'],
];
const okHide = t => t === GR || t === PZ || t === MUD || t === 9;
export const SCROLL_POS = SCROLL_SPOTS.map(([tx, ty, clue]) => {
  for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = tx + dx, y = ty + dy; if (okHide(getT(x, y))) return { x: (x + 0.5) * T, z: (y + 0.5) * T, clue };
  }
  return { x: (tx + 0.5) * T, z: (ty + 0.5) * T, clue };
});
