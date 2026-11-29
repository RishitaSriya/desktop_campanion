const fs = require('fs');
const path = require('path');
const https = require('https');

const FONTS_DIR = path.join(__dirname, '..', 'fonts');

const FONT_FILES = [
  {
    url: 'https://github.com/google/fonts/raw/main/ofl/spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf',
    filename: 'SpaceGrotesk-Variable.ttf',
  },
  {
    url: 'https://github.com/google/fonts/raw/main/ofl/outfit/Outfit%5Bwght%5D.ttf',
    filename: 'Outfit-Variable.ttf',
    optional: true,
  },
];

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);

    const request = (currentUrl) => {
      https.get(currentUrl, (response) => {
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          request(response.headers.location);
          return;
        }

        if (response.statusCode !== 200) {
          reject(new Error(`HTTP ${response.statusCode} for ${currentUrl}`));
          return;
        }

        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      }).on('error', (err) => {
        fs.unlink(dest, () => {});
        reject(err);
      });
    };

    request(url);
  });
}

async function main() {
  console.log('Downloading Space Grotesk font...');
  ensureDir(FONTS_DIR);

  let downloaded = 0;

  for (const font of FONT_FILES) {
    const dest = path.join(FONTS_DIR, font.filename);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
      console.log(`  ✓ ${font.filename} (cached)`);
      downloaded++;
      continue;
    }

    try {
      await downloadFile(font.url, dest);
      console.log(`  ✓ ${font.filename}`);
      downloaded++;
    } catch (err) {
      if (font.optional) {
        console.warn(`  ⚠ Optional font skipped (${font.filename}): ${err.message}`);
      } else {
        throw err;
      }
    }
  }

  if (downloaded === 0) {
    console.warn('No fonts downloaded. App will fall back to system fonts.');
    const stub = path.join(FONTS_DIR, '.gitkeep');
    fs.writeFileSync(stub, '');
  } else {
    console.log(`Fonts ready in fonts/ (${downloaded} file(s))`);
  }
}

main().catch((err) => {
  console.error('Font download failed:', err);
  process.exit(1);
});
