import fs from 'node:fs';
import sharp from 'sharp';
const part = fs.readFileSync(new URL('./brand/bowl.svg.part', import.meta.url), 'utf8');
const full = (bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ''}${part}</svg>`;
// adaptive foreground: shrink art into the 66% safe zone
const fg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><g transform="translate(512 512) scale(0.62) translate(-512 -512)">${part}</g></svg>`;
const mono = fg.replace(/fill="#[0-9A-F]{6}"/gi, 'fill="#000000"').replace(/stroke="#[0-9A-F]{6}"/gi, 'stroke="#000000"').replace(/fill="#F7F4EE"/g,'fill="#000000"');
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
await sharp(Buffer.from(full('#F7F4EE'))).png().toFile(`${out}/icon.png`);
await sharp(Buffer.from(fg)).png().toFile(`${out}/android-icon-foreground.png`);
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#F7F4EE' } }).png().toFile(`${out}/android-icon-background.png`);
await sharp(Buffer.from(mono)).png().toFile(`${out}/android-icon-monochrome.png`);
await sharp(Buffer.from(full(null))).resize(512, 512).png().toFile(`${out}/splash-icon.png`);
await sharp(Buffer.from(full('#F7F4EE'))).resize(48, 48).png().toFile(`${out}/favicon.png`);
await sharp(Buffer.from(full('#F7F4EE'))).resize(512, 512).png().toFile(`${out}/play-icon-512.png`);
console.log('done');
