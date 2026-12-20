import sharp from 'sharp';
const [out, ...files] = process.argv.slice(2);
const H = 900;
const imgs = await Promise.all(files.map(async (f) => { const b = await sharp(f).resize({ height: H }).png().toBuffer(); const m = await sharp(b).metadata(); return { b, w: m.width }; }));
const W = imgs.reduce((a, i) => a + i.w + 20, 20);
let x = 20; const comp = imgs.map((i) => { const c = { input: i.b, left: x, top: 20 }; x += i.w + 20; return c; });
await sharp({ create: { width: W, height: H + 40, channels: 3, background: '#888' } }).composite(comp).png().toFile(out);
