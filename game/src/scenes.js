// Procedural scene painters for Twin Pictures.
//
// Every scene is painted from a plain parameter object, so the Original and
// Changed panels render pixel-identically except where a planted difference
// mutates one parameter. `t` is a shared animation clock: both panels get the
// same t, so drifting clouds and wagging tails never create accidental
// differences. Coordinates live in a fixed 640x480 picture space.

export const PICTURE_W = 640;
export const PICTURE_H = 480;

// ---------- tiny drawing helpers ----------

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function text(ctx, str, x, y, size, fill, align = 'center', weight = '700') {
  ctx.font = `${weight} ${size}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

function cloud(ctx, x, y, s, fill = '#ffffff') {
  ellipse(ctx, x, y, 34 * s, 17 * s, fill);
  ellipse(ctx, x - 24 * s, y + 5 * s, 24 * s, 13 * s, fill);
  ellipse(ctx, x + 26 * s, y + 5 * s, 26 * s, 14 * s, fill);
  ellipse(ctx, x + 2 * s, y - 10 * s, 22 * s, 14 * s, fill);
}

function flower(ctx, x, y, petal, center = '#ffd166', s = 1) {
  line(ctx, x, y + 16 * s, x, y + 2 * s, '#3d8b4f', 3 * s);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    circle(ctx, x + Math.cos(a) * 7 * s, y + Math.sin(a) * 7 * s, 5.5 * s, petal);
  }
  circle(ctx, x, y, 4.5 * s, center);
}

function cat(ctx, x, y, s, fur, bowColor, tailWag) {
  // Sitting cat: body, head, ears, tail, bow. tailWag in radians.
  ellipse(ctx, x, y, 26 * s, 20 * s, fur);
  circle(ctx, x, y - 26 * s, 17 * s, fur);
  poly(ctx, [[x - 15 * s, y - 36 * s], [x - 6 * s, y - 50 * s], [x - 2 * s, y - 34 * s]], fur);
  poly(ctx, [[x + 15 * s, y - 36 * s], [x + 6 * s, y - 50 * s], [x + 2 * s, y - 34 * s]], fur);
  const wag = Math.sin(tailWag) * 8 * s;
  ctx.beginPath();
  ctx.moveTo(x + 22 * s, y + 8 * s);
  ctx.quadraticCurveTo(x + 42 * s, y + 2 * s + wag, x + 40 * s, y - 16 * s + wag);
  ctx.strokeStyle = fur;
  ctx.lineWidth = 7 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  circle(ctx, x - 6 * s, y - 28 * s, 2.6 * s, '#2b2440');
  circle(ctx, x + 6 * s, y - 28 * s, 2.6 * s, '#2b2440');
  ellipse(ctx, x, y + 8 * s, 10 * s, 8 * s, 'rgba(255,255,255,0.55)');
  poly(ctx, [[x - 2.5 * s, y - 22 * s], [x + 2.5 * s, y - 22 * s], [x, y - 19 * s]], '#e4572e');
  // bow on the left ear
  ellipse(ctx, x - 14 * s, y - 44 * s, 6 * s, 4 * s, bowColor, -0.5);
  ellipse(ctx, x - 6 * s, y - 46 * s, 6 * s, 4 * s, bowColor, 0.5);
  circle(ctx, x - 10 * s, y - 45 * s, 3 * s, bowColor);
}

// ---------- Scene 1: Sunny Garden ----------

function gardenBase() {
  return {
    extraCloud: false,
    apples: 5,
    tulipColor: '#e4572e',
    canColor: '#2a9d8f',
    birdhouseRoof: '#b5651d',
    mushroom: false,
    bowColor: '#e4572e',
    butterflyWing: '#7b5ea7',
  };
}

function paintGarden(ctx, p, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, '#8ecdf0');
  sky.addColorStop(1, '#dff3fb');
  rect(ctx, 0, 0, PICTURE_W, PICTURE_H, sky);

  // sun with rays
  circle(ctx, 548, 72, 34, '#ffd166');
  circle(ctx, 548, 72, 27, '#ffe29a');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.05;
    line(ctx, 548 + Math.cos(a) * 42, 72 + Math.sin(a) * 42, 548 + Math.cos(a) * 54, 72 + Math.sin(a) * 54, '#ffd166', 5);
  }

  // clouds drift identically on both panels
  const drift = (t * 6) % 700;
  cloud(ctx, 110 + drift * 0.4, 66, 1);
  cloud(ctx, 330 + drift * 0.25, 44, 0.8);
  if (p.extraCloud) cloud(ctx, 452, 118, 0.62);

  // hills
  ellipse(ctx, 120, 360, 260, 90, '#9ed08a');
  ellipse(ctx, 520, 368, 280, 100, '#8bc476');
  rect(ctx, 0, 360, PICTURE_W, 120, '#7fb069');
  ellipse(ctx, 320, 486, 360, 40, '#74a35e');

  // fence
  for (let x = 18; x < 640; x += 46) {
    rect(ctx, x, 296, 10, 58, '#c98d5e');
    poly(ctx, [[x, 296], [x + 5, 288], [x + 10, 296]], '#c98d5e');
  }
  rect(ctx, 0, 308, 640, 8, '#b57a4e');
  rect(ctx, 0, 332, 640, 8, '#b57a4e');

  // apple tree
  rect(ctx, 88, 250, 18, 110, '#7a4a21');
  circle(ctx, 97, 205, 62, '#4e9a51');
  circle(ctx, 58, 228, 40, '#57a85a');
  circle(ctx, 138, 228, 42, '#57a85a');
  circle(ctx, 97, 168, 40, '#63b566');
  const appleSpots = [[70, 200], [112, 188], [128, 232], [82, 244], [104, 222]];
  for (let i = 0; i < p.apples; i++) {
    circle(ctx, appleSpots[i][0], appleSpots[i][1], 8, '#e63946');
    line(ctx, appleSpots[i][0], appleSpots[i][1] - 8, appleSpots[i][0] + 3, appleSpots[i][1] - 13, '#5a3a1a', 2);
  }

  // birdhouse on a post
  rect(ctx, 468, 268, 8, 92, '#7a4a21');
  roundRect(ctx, 446, 222, 52, 48, 6, '#f4a259');
  poly(ctx, [[440, 224], [472, 200], [504, 224]], p.birdhouseRoof);
  circle(ctx, 472, 240, 9, '#5a3a1a');
  rect(ctx, 464, 256, 16, 5, '#7a4a21');

  // stone path
  const stones = [[300, 452], [332, 428], [306, 404], [336, 382]];
  for (const [x, y] of stones) ellipse(ctx, x, y, 22, 10, '#cfc4ae');

  // flower beds
  const bed = [[40, 420], [76, 436], [112, 418], [150, 440], [188, 424], [226, 442]];
  bed.forEach(([x, y], i) => flower(ctx, x, y, i === 2 ? p.tulipColor : '#ef6f9c'));
  const bed2 = [[420, 430], [456, 446], [492, 428], [528, 448], [564, 432], [600, 450]];
  bed2.forEach(([x, y]) => flower(ctx, x, y, '#f4d35e', '#e4572e'));
  // sunflowers
  for (const x of [252, 396]) {
    line(ctx, x, 400, x, 340, '#3d8b4f', 5);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ellipse(ctx, x + Math.cos(a) * 13, 332 + Math.sin(a) * 13, 7, 4, '#ffd166', a);
    }
    circle(ctx, x, 332, 10, '#7a4a21');
  }

  // watering can
  roundRect(ctx, 540, 386, 44, 30, 6, p.canColor);
  poly(ctx, [[540, 392], [518, 378], [522, 372], [544, 384]], p.canColor);
  ctx.beginPath();
  ctx.arc(562, 386, 16, Math.PI, 0);
  ctx.strokeStyle = p.canColor;
  ctx.lineWidth = 5;
  ctx.stroke();

  // mushroom (difference: appears only in Changed)
  if (p.mushroom) {
    rect(ctx, 205, 392, 10, 16, '#fdf6e9');
    ctx.beginPath();
    ctx.arc(210, 392, 17, Math.PI, 0);
    ctx.fillStyle = '#e63946';
    ctx.fill();
    circle(ctx, 202, 384, 3, '#ffffff');
    circle(ctx, 216, 380, 2.5, '#ffffff');
  }

  // cat on the path
  cat(ctx, 330, 438, 1, '#f2a65a', p.bowColor, t * 2.2);

  // butterfly
  const bx = 210 + Math.sin(t * 0.9) * 26;
  const by = 150 + Math.cos(t * 1.3) * 12;
  const flap = Math.abs(Math.sin(t * 7)) * 0.7 + 0.3;
  ellipse(ctx, bx - 8, by, 9 * flap, 6, p.butterflyWing, -0.5);
  ellipse(ctx, bx + 8, by, 9 * flap, 6, p.butterflyWing, 0.5);
  ellipse(ctx, bx, by, 2.5, 7, '#2b2440');
}

// ---------- Scene 2: Cat Café Window ----------

function cafeBase() {
  return {
    clockHour: 10,
    cups: 2,
    cherry: true,
    lampOn: true,
    menuLines: 4,
    plantLeaves: 5,
    bell: true,
    curtainDots: true,
  };
}

function paintCafe(ctx, p, t) {
  rect(ctx, 0, 0, PICTURE_W, PICTURE_H, '#f7e3c3');
  rect(ctx, 0, 350, PICTURE_W, 130, '#c98d5e');
  for (let x = 0; x < 640; x += 80) line(ctx, x, 350, x - 30, 480, '#b57a4e', 3);

  // window with awning and curtains (view clipped to the frame)
  ctx.save();
  ctx.beginPath();
  ctx.rect(60, 60, 250, 210);
  ctx.clip();
  roundRect(ctx, 60, 60, 250, 210, 10, '#bfe7f5');
  rect(ctx, 60, 60, 250, 16, '#8ecdf0');
  cloud(ctx, 140, 110, 0.6);
  cloud(ctx, 250, 140, 0.5);
  ellipse(ctx, 185, 286, 150, 40, '#9ed08a');
  ctx.restore();
  rect(ctx, 178, 60, 12, 210, '#7a4a21');
  rect(ctx, 60, 158, 250, 10, '#7a4a21');
  roundRect(ctx, 52, 52, 266, 226, 12, 'rgba(0,0,0,0)');
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 8;
  ctx.strokeRect(60, 60, 250, 210);
  // awning stripes
  for (let i = 0; i < 6; i++) {
    poly(ctx, [[52 + i * 44, 52], [96 + i * 44, 52], [104 + i * 44, 76], [44 + i * 44, 76]], i % 2 ? '#e4572e' : '#fdf6e9');
  }
  // curtains
  rect(ctx, 66, 70, 34, 150, '#ef6f9c');
  rect(ctx, 270, 70, 34, 150, '#ef6f9c');
  if (p.curtainDots) {
    for (const cx of [83, 287]) for (let y = 88; y < 210; y += 26) circle(ctx, cx, y, 4, '#ffffff');
  }

  // hanging lamp
  line(ctx, 470, 0, 470, 66, '#2b2440', 3);
  poly(ctx, [[438, 100], [502, 100], [486, 66], [454, 66]], p.lampOn ? '#2a9d8f' : '#5f7168');
  if (p.lampOn) {
    circle(ctx, 470, 108, 10, '#ffd166');
    ellipse(ctx, 470, 150, 60, 40, 'rgba(255,209,102,0.25)');
  } else {
    circle(ctx, 470, 108, 10, '#8d99ae');
  }

  // wall clock
  circle(ctx, 560, 86, 34, '#ffffff');
  ctx.beginPath();
  ctx.arc(560, 86, 34, 0, Math.PI * 2);
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 5;
  ctx.stroke();
  const hourA = ((p.clockHour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  line(ctx, 560, 86, 560 + Math.cos(hourA) * 18, 86 + Math.sin(hourA) * 18, '#2b2440', 4);
  line(ctx, 560, 86, 560, 66, '#2b2440', 3);
  circle(ctx, 560, 86, 3, '#e4572e');

  // menu board
  roundRect(ctx, 392, 150, 150, 130, 8, '#3d348b');
  text(ctx, 'MENU', 467, 170, 20, '#ffd166');
  const items = ['Latte', 'Mocha', 'Cake', 'Tea', 'Tart'];
  for (let i = 0; i < p.menuLines; i++) {
    text(ctx, items[i], 410, 198 + i * 19, 14, '#ffffff', 'left', '600');
    text(ctx, '$' + (3 + i), 528, 198 + i * 19, 14, '#ffd166', 'right', '600');
  }

  // table with cups and cake stand
  rect(ctx, 120, 330, 300, 14, '#7a4a21');
  rect(ctx, 150, 344, 14, 70, '#5a3a1a');
  rect(ctx, 376, 344, 14, 70, '#5a3a1a');
  const cupSpots = [[170, 318], [215, 318], [260, 318]];
  for (let i = 0; i < p.cups; i++) {
    const [x, y] = cupSpots[i];
    roundRect(ctx, x - 14, y - 12, 28, 22, 4, '#ffffff');
    rect(ctx, x - 14, y - 12, 28, 6, '#b5651d');
    ctx.beginPath();
    ctx.arc(x + 18, y - 1, 7, -1.2, 1.2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // cake stand
  rect(ctx, 330, 322, 6, 10, '#8a7f6a');
  ellipse(ctx, 333, 324, 34, 6, '#cfc4ae');
  poly(ctx, [[308, 322], [333, 292], [358, 322]], '#ef6f9c');
  rect(ctx, 308, 314, 50, 8, '#ffffff');
  if (p.cherry) circle(ctx, 333, 290, 6, '#e63946');

  // potted plant
  poly(ctx, [[556, 400], [592, 400], [586, 436], [562, 436]], '#e4572e');
  for (let i = 0; i < p.plantLeaves; i++) {
    const a = -Math.PI / 2 + (i - (p.plantLeaves - 1) / 2) * 0.42;
    ellipse(ctx, 574 + Math.cos(a) * 22, 392 + Math.sin(a) * 22, 16, 6, '#4e9a51', a);
  }

  // café cat on a chair, bell difference
  rect(ctx, 470, 360, 70, 10, '#7a4a21');
  rect(ctx, 478, 370, 10, 52, '#5a3a1a');
  rect(ctx, 522, 370, 10, 52, '#5a3a1a');
  rect(ctx, 478, 318, 10, 46, '#7a4a21');
  cat(ctx, 505, 344, 0.95, '#8d99ae', '#2a9d8f', t * 1.8);
  if (p.bell) circle(ctx, 505, 330, 5, '#ffd166');

  // steam over the first cup (identical on both panels)
  const sway = Math.sin(t * 2) * 3;
  ctx.beginPath();
  ctx.moveTo(170, 300);
  ctx.quadraticCurveTo(166 + sway, 284, 172 + sway, 268);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// ---------- Scene 3: Harbor at Dusk ----------

function harborBase() {
  return {
    gulls: 3,
    brightStar: true,
    sailStripe: '#e4572e',
    buoyColor: '#e63946',
    lighthouseStripe: '#e4572e',
    moonFlip: false,
    flagColor: '#2a9d8f',
    fish: false,
    cottageLight: true,
  };
}

function paintHarbor(ctx, p, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, '#3d348b');
  sky.addColorStop(0.6, '#9d5a8f');
  sky.addColorStop(1, '#f4a259');
  rect(ctx, 0, 0, PICTURE_W, 300, sky);

  // stars (fixed positions, gentle twinkle identical on both panels)
  const stars = [[60, 50], [150, 34], [240, 66], [330, 40], [420, 58], [520, 30], [590, 74], [110, 96], [300, 104]];
  stars.forEach(([x, y], i) => {
    const r = 1.6 + Math.abs(Math.sin(t * 1.5 + i)) * 1.2;
    circle(ctx, x, y, r, '#fdf6e9');
  });
  if (p.brightStar) {
    circle(ctx, 468, 96, 3.4, '#ffffff');
    line(ctx, 468, 84, 468, 108, '#ffffff', 2);
    line(ctx, 456, 96, 480, 96, '#ffffff', 2);
  }

  // crescent moon (flip = difference)
  circle(ctx, 96, 84, 30, '#fdf6e9');
  circle(ctx, p.moonFlip ? 82 : 110, 76, 26, '#463d94');

  // sun setting on the horizon
  circle(ctx, 330, 296, 34, '#ffd166');

  // seagulls
  const gullSpots = [[180, 120], [250, 96], [420, 140], [500, 110]];
  for (let i = 0; i < p.gulls; i++) {
    const [x, y] = gullSpots[i];
    const flap = Math.sin(t * 3 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 14, y + flap);
    ctx.quadraticCurveTo(x - 5, y - 5, x, y);
    ctx.quadraticCurveTo(x + 5, y - 5, x + 14, y + flap);
    ctx.strokeStyle = '#fdf6e9';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // sea
  const sea = ctx.createLinearGradient(0, 300, 0, 480);
  sea.addColorStop(0, '#5b7fb8');
  sea.addColorStop(1, '#2f4b7c');
  rect(ctx, 0, 300, PICTURE_W, 180, sea);
  // sun reflection shimmer (identical on both panels)
  for (let i = 0; i < 7; i++) {
    const y = 312 + i * 22;
    const w = 30 + Math.sin(t * 2 + i * 2.1) * 10;
    rect(ctx, 330 - w / 2, y, w, 5, 'rgba(255,209,102,0.55)');
  }
  for (let i = 0; i < 10; i++) {
    const x = 30 + i * 64 + Math.sin(t * 1.4 + i) * 4;
    line(ctx, x, 340 + (i % 3) * 36, x + 26, 340 + (i % 3) * 36, 'rgba(255,255,255,0.35)', 3);
  }

  // lighthouse on the left rocks
  poly(ctx, [[20, 330], [130, 330], [110, 300], [40, 300]], '#4a4360');
  poly(ctx, [[58, 300], [92, 300], [86, 196], [64, 196]], '#fdf6e9');
  poly(ctx, [[61, 268], [89, 268], [87, 240], [63, 240]], p.lighthouseStripe);
  poly(ctx, [[63, 222], [87, 222], [86, 206], [64, 206]], p.lighthouseStripe);
  rect(ctx, 60, 182, 30, 16, '#2b2440');
  poly(ctx, [[54, 182], [75, 164], [96, 182]], '#2b2440');
  circle(ctx, 75, 190, 6, '#ffd166');
  poly(ctx, [[82, 190], [210, 168], [210, 214]], 'rgba(255,209,102,0.28)');

  // cottage on the right shore
  poly(ctx, [[480, 332], [640, 332], [640, 300], [520, 296]], '#4a4360');
  rect(ctx, 536, 262, 64, 40, '#fdf6e9');
  poly(ctx, [[528, 264], [568, 238], [608, 264]], '#7a4a21');
  rect(ctx, 560, 280, 16, 22, '#7a4a21');
  rect(ctx, 544, 272, 12, 12, p.cottageLight ? '#ffd166' : '#8d99ae');
  rect(ctx, 582, 272, 12, 12, '#ffd166');

  // sailboat
  const bob = Math.sin(t * 1.6) * 3;
  poly(ctx, [[250, 392 + bob], [340, 392 + bob], [322, 414 + bob], [268, 414 + bob]], '#7a4a21');
  line(ctx, 295, 392 + bob, 295, 316 + bob, '#5a3a1a', 4);
  poly(ctx, [[299, 320 + bob], [299, 388 + bob], [338, 388 + bob]], '#fdf6e9');
  poly(ctx, [[291, 328 + bob], [291, 388 + bob], [258, 388 + bob]], '#f4a259');
  rect(ctx, 299, 348 + bob, 26, 9, p.sailStripe);
  // flag on the mast
  poly(ctx, [[295, 316 + bob], [295, 330 + bob], [314, 323 + bob]], p.flagColor);

  // buoy
  poly(ctx, [[440, 428], [470, 428], [462, 404], [448, 404]], p.buoyColor);
  rect(ctx, 447, 414, 16, 6, '#fdf6e9');
  circle(ctx, 455, 400, 4, '#ffd166');

  // jumping fish (difference: appears only in Changed)
  if (p.fish) {
    ellipse(ctx, 150, 392, 18, 8, '#8ecdf0', -0.6);
    poly(ctx, [[134, 400], [124, 392], [136, 386]], '#8ecdf0');
    circle(ctx, 160, 388, 2, '#2b2440');
    ctx.beginPath();
    ctx.arc(150, 404, 16, 0.2, Math.PI - 0.2);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

// ---------- level definitions ----------

function diff(id, x, y, r, label, mutate) {
  return { id, x, y, r, label, mutate };
}

export const LEVELS = [
  {
    id: 'garden',
    name: 'Sunny Garden',
    paint: paintGarden,
    base: gardenBase,
    differences: [
      diff('cloud', 452, 118, 34, 'An extra cloud floats in the sky', (p) => { p.extraCloud = true; }),
      diff('apple', 104, 222, 26, 'One apple is missing from the tree', (p) => { p.apples = 4; }),
      diff('tulip', 112, 418, 28, 'A tulip changed colour', (p) => { p.tulipColor = '#7b5ea7'; }),
      diff('can', 556, 394, 32, 'The watering can changed colour', (p) => { p.canColor = '#e4572e'; }),
      diff('birdhouse', 472, 212, 32, 'The birdhouse roof changed colour', (p) => { p.birdhouseRoof = '#2a9d8f'; }),
      diff('mushroom', 210, 388, 28, 'A mushroom sprouted by the path', (p) => { p.mushroom = true; }),
      diff('bow', 320, 393, 26, "The cat's bow changed colour", (p) => { p.bowColor = '#2a9d8f'; }),
      diff('butterfly', 210, 150, 30, "The butterfly's wings changed colour", (p) => { p.butterflyWing = '#ef6f9c'; }),
    ],
  },
  {
    id: 'cafe',
    name: 'Cat Café Window',
    paint: paintCafe,
    base: cafeBase,
    differences: [
      diff('clock', 560, 86, 36, 'The clock shows a different hour', (p) => { p.clockHour = 4; }),
      diff('cups', 260, 318, 28, 'A third cup appeared on the table', (p) => { p.cups = 3; }),
      diff('cherry', 333, 290, 24, 'The cherry vanished from the cake', (p) => { p.cherry = false; }),
      diff('lamp', 470, 96, 34, 'The hanging lamp went out', (p) => { p.lampOn = false; }),
      diff('menu', 467, 230, 36, 'The menu lost a line', (p) => { p.menuLines = 3; }),
      diff('plant', 574, 392, 34, 'The plant grew extra leaves', (p) => { p.plantLeaves = 7; }),
      diff('bell', 505, 330, 24, "The café cat lost its bell", (p) => { p.bell = false; }),
      diff('curtains', 287, 140, 34, 'The curtain dots disappeared', (p) => { p.curtainDots = false; }),
    ],
  },
  {
    id: 'harbor',
    name: 'Harbor at Dusk',
    paint: paintHarbor,
    base: harborBase,
    differences: [
      diff('gull', 500, 110, 30, 'A fourth seagull joined the flock', (p) => { p.gulls = 4; }),
      diff('star', 468, 96, 26, 'The brightest star faded out', (p) => { p.brightStar = false; }),
      diff('sail', 312, 352, 30, 'The sail stripe changed colour', (p) => { p.sailStripe = '#2a9d8f'; }),
      diff('buoy', 455, 416, 28, 'The buoy changed colour', (p) => { p.buoyColor = '#2a9d8f'; }),
      diff('lighthouse', 75, 254, 34, 'The lighthouse stripes changed colour', (p) => { p.lighthouseStripe = '#3d348b'; }),
      diff('moon', 96, 84, 34, 'The crescent moon flipped sides', (p) => { p.moonFlip = true; }),
      diff('flag', 304, 323, 24, 'The mast flag changed colour', (p) => { p.flagColor = '#e4572e'; }),
      diff('fish', 150, 392, 30, 'A fish leapt out of the water', (p) => { p.fish = true; }),
      diff('cottage', 550, 278, 24, 'A cottage window went dark', (p) => { p.cottageLight = false; }),
    ],
  },
];

/** Parameters for the Changed panel: base with every difference applied. */
export function changedParams(level) {
  const p = level.base();
  for (const d of level.differences) d.mutate(p);
  return p;
}
