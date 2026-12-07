// Day theme from an image, adapted from the votd project's extractPalette (server.js),
// with a dark panel variant for the dark Bible.com shell alongside votd's light one.
import { Vibrant } from 'node-vibrant/node';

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

export async function themeFrom(src) {
  const p = await Vibrant.from(src).getPalette();
  const sw = k => p[k]?.rgb && rgbToHsl(...p[k].rgb);
  const muted = sw('Muted') || sw('LightMuted') || [30, 15, 70];
  const dark = sw('DarkMuted') || sw('DarkVibrant') || [30, 10, 12];
  const vivid = sw('Vibrant') || sw('DarkVibrant') || sw('LightVibrant') || [8, 70, 45];
  const [mh, ms, ml] = muted, [dh, ds] = dark, [ah, as, al] = vivid;
  // gallery band: the color covering the most of the image (by swatch population), kept recognizably that color
  const top = Object.values(p).filter(x => x?.rgb).sort((a, b) => b.population - a.population)[0];
  const [gh, gs] = top ? rgbToHsl(...top.rgb) : [mh, ms];
  const gSat = gs < 8 ? gs : clamp(Math.round(gs * 1.15), 22, 58);
  return {
    // dark panel: deep tint of the image's darkest muted tone, white text
    panelDark: hsl(dh, Math.min(ds, 30), 13),
    accentDark: hsl(ah, Math.max(as, 55), clamp(al, 60, 70)),
    // light panel (votd): soft desaturated tint, near-black ink in the image's hue
    panelLight: hsl(mh, Math.min(ms, 25), Math.max(ml, 80)),
    inkLight: hsl(dh, Math.min(ds, 15), 13),
    accentLight: hsl(ah, Math.max(as, 50), clamp(al, 32, 42)),
    // gallery band (light): a print-like wash of the dominant color, ink and accent in the same hue
    galleryBg: hsl(gh, gSat, gs < 8 ? 82 : 80),
    galleryInk: hsl(gh, Math.min(gSat, 30), 14),
    galleryAccent: hsl(gh, clamp(gSat + 10, 30, 70), 34),
    // action bar: near-black from the dark tone + a saturated accent block (white text on both)
    barDark: hsl(dh, Math.min(ds, 25), 8),
    barAccent: hsl(ah, Math.max(as, 55), clamp(al, 32, 40)),
  };
}

// CLI: node palette.mjs <image path or url>
if (process.argv[1] && process.argv[1].endsWith('palette.mjs') && process.argv[2]) {
  console.log(JSON.stringify(await themeFrom(process.argv[2]), null, 1));
}
