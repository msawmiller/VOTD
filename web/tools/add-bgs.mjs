// Adds `bgs` to each day in days.json: the day's hero background first, then the other textless
// backgrounds made for the verse (portrait, newest first), each with its palette, so the prototype
// can offer them as alternates. usage: node add-bgs.mjs ../days.json
import { readFileSync, writeFileSync } from 'fs';
import { themeFrom } from './palette.mjs';
const H = { 'X-YouVersion-Client': 'youversion', 'X-YouVersion-App-Platform': 'ios', 'X-YouVersion-App-Version': '2025211', 'Referer': 'https://ios.youversionapi.com', 'Accept': 'application/json', 'Accept-Language': 'en' };
const px = (u, w, h) => 'https:'.concat(u.replace(/^https?:/, '')).replace('{w}x{h}', `${w}x${h}`).replace('{width}x{height}', `${w}x${h}`);
const MAX = 8;
export async function dayBgs(usfm, current, currentTheme) {
  const q = new URLSearchParams({ category: 'prerendered_bg' }); usfm.split('+').forEach(u => q.append('usfm[]', u));
  const r = await fetch(`https://images.youversionapi.com/3.2/items.json?${q}`, { headers: H }).catch(() => null);
  const imgs = r && r.ok ? (await r.json())?.response?.data?.images || [] : [];
  const tall = imgs.filter(i => i.height > i.width).sort((a, b) => b.id - a.id);
  const key = u => (u || '').replace(/^.*?\/\d+x\d+\//, '').replace(/\/\d+x\d+\.jpg$/, '');   // same art at any size
  const out = current ? [{ url: current, theme: currentTheme, official: true }] : [];
  for (const i of tall) {
    if (out.length >= MAX) break;
    const url = px(i.urls.regular, 1449, 2576);
    if (out.some(o => key(o.url) === key(url))) continue;
    const theme = await themeFrom(url.replace('/1449x2576/', '/360x640/')).catch(() => undefined);
    out.push({ id: i.id, url, theme });
  }
  return out;
}
if (process.argv[1] && process.argv[1].endsWith('add-bgs.mjs')) {
  const f = process.argv[2] || '../days.json';
  const days = JSON.parse(readFileSync(f, 'utf8'));
  for (const d of days) { d.bgs = await dayBgs(d.usfm, d.bg, d.theme); process.stdout.write(String(d.bgs.length)); }
  writeFileSync(f, JSON.stringify(days, null, 1));
  console.log('\nadded bgs to', days.length, 'days');
}
