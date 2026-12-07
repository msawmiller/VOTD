// Day theme from an image, adapted from the votd project's extractPalette (server.js),
// with a dark panel variant for the dark Bible.com shell alongside votd's light one.
import { Vibrant } from 'node-vibrant/node';
import jpeg from 'jpeg-js';

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0; const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : max === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}
const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));


async function extremes(src) {
  const buf = /^https?:/.test(src) ? Buffer.from(await (await fetch(src)).arrayBuffer()) : (await import('fs')).readFileSync(src);
  const { data, width, height } = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true });
  const px = [];
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 40000)));   // ~40k samples
  for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) {
    const i = (y * width + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2];
    px.push([0.2126 * r + 0.7152 * g + 0.0722 * b, r, g, b]);
  }
  px.sort((a, b) => a[0] - b[0]);
  // skip the outermost 5% (pure black shadows, blown-out highlights), then average the next 10%
  const L = px.length, a = Math.floor(L * 0.05), b = Math.max(a + 1, Math.floor(L * 0.15));
  const avg = list => rgbToHsl(...[1, 2, 3].map(k => list.reduce((t, p) => t + p[k], 0) / list.length));
  return [avg(px.slice(a, b)), avg(px.slice(L - b, L - a))];
}

export async function themeFrom(src) {
  const p = await Vibrant.from(src).getPalette();
  const sw = k => p[k]?.rgb && rgbToHsl(...p[k].rgb);
  const muted = sw('Muted') || sw('LightMuted') || [30, 15, 70];
  const dark = sw('DarkMuted') || sw('DarkVibrant') || [30, 10, 12];
  const vivid = sw('Vibrant') || sw('DarkVibrant') || sw('LightVibrant') || [8, 70, 45];
  const [mh, ms, ml] = muted, [dh, ds] = dark, [ah, as, al] = vivid;
  // gallery band: the image's own darkest (dark mode) and lightest (light mode) colors, measured on pixels:
  // the darkest / lightest tenth after the extreme 5% (swatches are too coarse: one often covers ~100% of the art)
  const [darkest, lightest] = await extremes(src).catch(() => [dark, muted]);
  const [gdh, gds, gdl] = darkest, [glh, gls, gll] = lightest;
  return {
    // dark panel: deep tint of the image's darkest muted tone, white text
    panelDark: hsl(dh, Math.min(ds, 30), 13),
    accentDark: hsl(ah, Math.max(as, 55), clamp(al, 60, 70)),
    // light panel (votd): soft desaturated tint, near-black ink in the image's hue
    panelLight: hsl(mh, Math.min(ms, 25), Math.max(ml, 80)),
    inkLight: hsl(dh, Math.min(ds, 15), 13),
    accentLight: hsl(ah, Math.max(as, 50), clamp(al, 32, 42)),
    // gallery band: dark = darkest image color (white text), light = lightest image color (ink in its hue)
    galleryDark: hsl(gdh, Math.min(gds, 50), clamp(gdl, 7, 20)),
    galleryAccentDark: hsl(gdh, clamp(gds + 15, 30, 70), 68),
    galleryLight: hsl(glh, Math.min(gls, 55), clamp(gll, 78, 90)),
    galleryInk: hsl(glh, Math.min(gls, 30), 13),
    galleryAccent: hsl(glh, clamp(gls + 15, 30, 70), 32),
    // action bar: near-black from the dark tone + a saturated accent block (white text on both)
    barDark: hsl(dh, Math.min(ds, 25), 8),
    barAccent: hsl(ah, Math.max(as, 55), clamp(al, 32, 40)),
  };
}

// CLI: node palette.mjs <image path or url>
if (process.argv[1] && process.argv[1].endsWith('palette.mjs') && process.argv[2]) {
  console.log(JSON.stringify(await themeFrom(process.argv[2]), null, 1));
}
