const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const ASSETS_DIR = path.join(__dirname, '..', 'assets');

const PALETTE = {
  transparent: [0, 0, 0, 0],
  outline: [40, 35, 50, 255],
  catOrange: [255, 160, 90, 255],
  catDark: [220, 120, 60, 255],
  catLight: [255, 200, 150, 255],
  white: [255, 255, 255, 255],
  pink: [255, 150, 180, 255],
  desk: [120, 80, 50, 255],
  deskTop: [160, 110, 70, 255],
  book: [100, 180, 255, 255],
  neonBlue: [80, 220, 255, 255],
  neonPink: [255, 100, 200, 255],
  bubble: [255, 255, 255, 60],
  bubbleBorder: [200, 220, 255, 120],
  cookie: [210, 150, 80, 255],
  cookieChip: [90, 50, 30, 255],
  coffee: [180, 120, 70, 255],
  coffeeLiquid: [80, 50, 30, 255],
  zzzBlue: [150, 200, 255, 220],
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function createCanvas(width, height) {
  const png = new PNG({ width, height, filterType: -1 });
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = 0;
    png.data[i + 1] = 0;
    png.data[i + 2] = 0;
    png.data[i + 3] = 0;
  }
  return png;
}

function setPixel(png, x, y, color) {
  if (x < 0 || y < 0 || x >= png.width || y >= png.height) return;
  const idx = (png.width * y + x) << 2;
  png.data[idx] = color[0];
  png.data[idx + 1] = color[1];
  png.data[idx + 2] = color[2];
  png.data[idx + 3] = color[3];
}

function fillRect(png, x, y, w, h, color) {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      setPixel(png, px, py, color);
    }
  }
}

function drawCatBody(png, ox, oy, legOffset = 0) {
  fillRect(png, ox + 4, oy + 8, 16, 12, PALETTE.catOrange);
  fillRect(png, ox + 3, oy + 7, 18, 2, PALETTE.catDark);
  fillRect(png, ox + 2, oy + 2, 6, 6, PALETTE.catOrange);
  fillRect(png, ox + 16, oy + 2, 6, 6, PALETTE.catOrange);
  fillRect(png, ox + 3, oy + 1, 4, 2, PALETTE.catLight);
  fillRect(png, ox + 17, oy + 1, 4, 2, PALETTE.catLight);
  fillRect(png, ox + 6, oy + 10, 3, 3, PALETTE.white);
  fillRect(png, ox + 15, oy + 10, 3, 3, PALETTE.white);
  setPixel(png, ox + 7, oy + 11, PALETTE.outline);
  setPixel(png, ox + 16, oy + 11, PALETTE.outline);
  fillRect(png, ox + 9, oy + 14, 2, 1, PALETTE.pink);
  fillRect(png, ox + 13, oy + 14, 2, 1, PALETTE.pink);
  fillRect(png, ox + 11, oy + 15, 2, 1, PALETTE.outline);
  fillRect(png, ox + 5, oy + 20 + legOffset, 4, 4 + (legOffset ? 0 : 0), PALETTE.catDark);
  fillRect(png, ox + 15, oy + 20 - legOffset, 4, 4 + (legOffset ? 0 : 0), PALETTE.catDark);
  fillRect(png, ox + 20, oy + 12, 8, 3, PALETTE.catOrange);
}

function drawWalkFrame(legOffset) {
  const png = createCanvas(32, 28);
  drawCatBody(png, 2, 2, legOffset);
  return png;
}

function drawFocusCat() {
  const png = createCanvas(48, 40);
  fillRect(png, 8, 28, 32, 3, PALETTE.desk);
  fillRect(png, 6, 25, 36, 3, PALETTE.deskTop);
  fillRect(png, 28, 22, 8, 6, PALETTE.book);
  fillRect(png, 30, 20, 4, 2, PALETTE.neonBlue);
  fillRect(png, 4, 8, 16, 14, PALETTE.catOrange);
  fillRect(png, 2, 2, 5, 5, PALETTE.catOrange);
  fillRect(png, 15, 2, 5, 5, PALETTE.catOrange);
  fillRect(png, 6, 11, 3, 3, PALETTE.white);
  fillRect(png, 13, 11, 3, 3, PALETTE.white);
  setPixel(png, 7, 12, PALETTE.outline);
  setPixel(png, 14, 12, PALETTE.outline);
  fillRect(png, 3, 6, 18, 2, PALETTE.neonBlue);
  fillRect(png, 2, 7, 2, 2, PALETTE.neonPink);
  fillRect(png, 20, 7, 2, 2, PALETTE.neonPink);
  fillRect(png, 8, 22, 8, 4, PALETTE.catDark);
  return png;
}

function drawSleepCat() {
  const png = createCanvas(36, 24);
  fillRect(png, 4, 10, 24, 10, PALETTE.catOrange);
  fillRect(png, 2, 8, 8, 8, PALETTE.catOrange);
  fillRect(png, 26, 12, 6, 6, PALETTE.catOrange);
  fillRect(png, 4, 6, 4, 3, PALETTE.catLight);
  fillRect(png, 8, 6, 4, 3, PALETTE.catLight);
  fillRect(png, 6, 12, 2, 1, PALETTE.outline);
  fillRect(png, 10, 12, 2, 1, PALETTE.outline);
  fillRect(png, 8, 14, 1, 1, PALETTE.pink);
  return png;
}

function drawMessageBubble() {
  const png = createCanvas(64, 48);
  for (let y = 4; y < 40; y++) {
    for (let x = 4; x < 60; x++) {
      const edge = x < 8 || x > 55 || y < 8 || y > 35;
      setPixel(png, x, y, edge ? PALETTE.bubbleBorder : PALETTE.bubble);
    }
  }
  fillRect(png, 28, 38, 4, 4, PALETTE.bubble);
  fillRect(png, 26, 42, 4, 3, PALETTE.bubble);
  fillRect(png, 24, 44, 3, 2, PALETTE.bubbleBorder);
  return png;
}

function drawZzz() {
  const png = createCanvas(24, 16);
  const z = PALETTE.zzzBlue;
  fillRect(png, 2, 2, 6, 2, z);
  fillRect(png, 6, 4, 2, 2, z);
  fillRect(png, 2, 6, 6, 2, z);
  fillRect(png, 10, 4, 8, 2, z);
  fillRect(png, 16, 6, 2, 2, z);
  fillRect(png, 10, 8, 8, 2, z);
  fillRect(png, 18, 8, 4, 2, z);
  fillRect(png, 20, 10, 2, 2, z);
  fillRect(png, 18, 12, 4, 2, z);
  return png;
}

function drawTreat() {
  const png = createCanvas(20, 20);
  fillRect(png, 4, 6, 12, 10, PALETTE.cookie);
  fillRect(png, 6, 8, 2, 2, PALETTE.cookieChip);
  fillRect(png, 10, 10, 2, 2, PALETTE.cookieChip);
  fillRect(png, 8, 12, 2, 2, PALETTE.cookieChip);
  fillRect(png, 5, 5, 10, 2, PALETTE.catLight);
  return png;
}

function savePng(png, filename) {
  return new Promise((resolve, reject) => {
    const filepath = path.join(ASSETS_DIR, filename);
    png.pack().pipe(fs.createWriteStream(filepath))
      .on('finish', () => {
        console.log(`  ✓ ${filename}`);
        resolve();
      })
      .on('error', reject);
  });
}

async function main() {
  console.log('Generating pixel-art assets...');
  ensureDir(ASSETS_DIR);

  await savePng(drawWalkFrame(2), 'walk-1.png');
  await savePng(drawWalkFrame(-2), 'walk-2.png');
  await savePng(drawFocusCat(), 'focus.png');
  await savePng(drawSleepCat(), 'sleep.png');
  await savePng(drawMessageBubble(), 'message.png');
  await savePng(drawZzz(), 'zzz.png');
  await savePng(drawTreat(), 'treat.png');

  console.log('All assets generated in assets/');
}

main().catch((err) => {
  console.error('Asset generation failed:', err);
  process.exit(1);
});
