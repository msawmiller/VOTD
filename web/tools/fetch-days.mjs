// Fetches VOTD (NIV) for days around today, with the day's Guided Scripture lesson
// (background image, video + speaker, devotional/share/prayer text) and verse-image designs.
// usage: node fetch-days.mjs <out.json>
import { writeFileSync } from 'fs';
import { themeFrom } from './palette.mjs';
import { dayBgs } from './add-bgs.mjs';
const H = { 'X-YouVersion-Client': 'youversion', 'X-YouVersion-App-Platform': 'ios', 'X-YouVersion-App-Version': '2025211', 'Referer': 'https://ios.youversionapi.com', 'Accept': 'application/json', 'Accept-Language': 'en' };
const out = process.argv[2], BEFORE = 30, AFTER = 30, NIV = 111;
const get = async u => { const r = await fetch(u, { headers: H }); if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); };
const tryGet = u => get(u).catch(e => { console.error('\n ! ' + e.message); return null; });
const px = (u, w, h) => 'https:' .concat(u.replace(/^https?:/, '')).replace('{w}x{h}', `${w}x${h}`).replace('{width}x{height}', `${w}x${h}`);
const cal = (await get('https://moments.youversionapi.com/3.1/votd.json?language_tag=en')).response.data;
const doy = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const strip = h => {
  let t = h.replace(/<span class="note[\s\S]*?<\/span><\/span>/g, '').replace(/<span class="label">[^<]*<\/span>/g, '')
    .replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').replace(/\s+([,.;:!?’”])/g, '$1').trim();
  if ((t.match(/“/g)||[]).length !== (t.match(/”/g)||[]).length) t = t.replace(/^“/, '').replace(/”$/, '');
  return t;
};
const orgCache = {};
async function speaker(contentId, type = 'VIDEOS') {
  const rel = await tryGet(`https://content.youversionapi.com/4.0/content/${type}/${contentId}/relationships?page=1&page_size=25`);
  const id = rel?.data?.[0]?.organization_id; if (!id) return null;
  if (!orgCache[id]) { const o = await tryGet(`https://organizations.youversionapi.com/4.0/organizations/${id}`); orgCache[id] = o && { id, name: o.name, logo: o.logo ? px(o.logo.image_url, 96, 96) : null, color: o.background_color || null }; }
  return orgCache[id];
}
async function video(id) {
  const v = await tryGet(`https://videos.youversionapi.com/5.0/videos/${id}?language_ranges[]=en`); if (!v) return null;
  const src = f => v.playback_sources?.find(s => s.format === f)?.url || null;
  return { id, title: v.title, description: v.description, runtime: v.runtime, webm: src('webm'), hls: src('hls'),
    preview: v.playback_preview_sources?.[0]?.url || null, poster: v.thumbnail ? px(v.thumbnail.url, 720, 1280) : null,
    // no publisher on record: take the name from descriptions like "Luke 1:49 with Central Live"
    speaker: (await speaker(id)) || (/ with (.+)$/.exec(v.description || '') ? { name: / with (.+)$/.exec(v.description)[1].trim(), logo: null } : null) };
}
// verse-image designs: NIV prerendered images, square + portrait renditions paired by nearest id
async function designs(usfmRefs, votdImageId) {
  const q = new URLSearchParams({ category: 'prerendered', language_tag: 'en' }); usfmRefs.forEach(u => q.append('usfm[]', u));
  const j = await tryGet(`https://images.youversionapi.com/3.2/items.json?${q}`);
  const imgs = (j?.response?.data?.images || []).filter(i => i.version_id === NIV);
  const sq = imgs.filter(i => i.width === i.height), tall = imgs.filter(i => i.height > i.width);
  const used = new Set(), res = [];
  for (const s of sq) {
    const t = tall.filter(x => !used.has(x.id)).sort((a, b) => Math.abs(a.id - s.id) - Math.abs(b.id - s.id))[0];
    const pair = t && Math.abs(t.id - s.id) < 60 ? t : null; if (pair) used.add(pair.id);
    res.push({ id: s.id, square: px(s.urls.regular, 800, 800), tile: px(s.urls.regular, 240, 240), phone: pair ? px(pair.urls.regular, 640, 1138) : null });
  }
  res.sort((a, b) => (b.id === votdImageId) - (a.id === votdImageId) || b.id - a.id);
  // the official VOTD image is sometimes another translation's; always lead with it
  if (votdImageId && !res.some(r => r.id === votdImageId)) {
    const base = `https://s3.amazonaws.com/static-youversionapi-com/images/base/${votdImageId}/1280x1280.jpg`;
    res.unshift({ id: votdImageId, square: `https://imageproxy.youversionapi.com/800x800/${base}`, tile: `https://imageproxy.youversionapi.com/240x240/${base}`, phone: null });
  }
  res.forEach(r => { r.blur = r.square.replace('imageproxy.youversionapi.com/800x800/', 'imageproxy.youversionapi.com/blur25,400x400/'); });
  return res.slice(0, 5);
}
async function planInfo(id, dayNum) {
  const pd = (await tryGet(`https://reading-plans.youversionapi.com/3.1/view.json?id=${id}&language_tag=en`))?.response?.data;
  if (!pd) return null;
  const cover = (pd.images || []).sort((a, b) => b.width - a.width)[0];
  return { id, day: dayNum, name: pd.name?.default || pd.name, cover: cover ? 'https:' + cover.url.replace(/^https?:/, '') : null,
    url: pd.short_url ? pd.short_url.replace(/^http:/, 'https:') : null, publisher: await speaker(id, 'PLANS') };
}
const planDay = async (id, d) => (await tryGet(`https://reading-plans.youversionapi.com/3.1/references.json?id=${id}&day=${d}&language_tag=en`))?.response?.data;
// a plan day built on this verse: plans_by_reference (what the app's VOTD screen shows), then the day that reads it
async function relatedDevotional(usfmRefs, human) {
  const first = usfmRefs[0], chap = first.split('.').slice(0, 2).join('.') + '.', humanCh = human.replace(/:.*/, '');
  const plans = (await tryGet(`https://reading-plans.youversionapi.com/3.1/plans_by_reference.json?usfm=${first}&language_tag=en`))?.response?.data?.reading_plans || [];
  let best = null;
  for (const p of plans.slice(0, 8)) {
    const total = Math.min(Number([].concat(p.plan_days)[0]) || 7, 10);
    for (let d = 1; d <= total; d++) {
      const dd = await planDay(p.id, d); if (!dd) break;
      const refs = (dd.references || []).map(r => r.reference || r), body = dd.additional_content?.text?.default || '';
      if (body.length < 500) continue;
      const score = (refs.some(r => r.startsWith(first)) ? 2 : refs.some(r => r.startsWith(chap)) ? 1 : 0) + (body.includes(humanCh) ? 1 : 0)
        - (body.length > 3500 ? 1 : 0);
      if (score >= 2) { if (!best || score > best.score) best = { score, id: p.id, d, body }; break; }
    }
    if (best?.score >= 3) break;
  }
  if (!best) return null;
  const plan = await planInfo(best.id, best.d);
  return plan && { plan, body: best.body };
}
const today = new Date(), days = [];
for (let i = -BEFORE; i <= AFTER; i++) { const d = new Date(today); d.setDate(d.getDate() + i); days.push(d); }
const res = [];
for (const d of days) {
  const e = cal.find(x => x.day === doy(d)); if (!e) continue;
  const usfm = e.usfm.join('+');
  const vj = await tryGet(`https://bible.youversionapi.com/3.3/verses.json?id=${NIV}&references[]=${encodeURIComponent(usfm)}`);
  const v = vj?.response?.data?.verses?.[0]; if (!v) continue;
  const ref = v.reference.human;
  const day = { date: iso(d), usfm, ref, chapter: ref.replace(/:.*$/, ''), text: strip(v.content), imageId: e.image_id ?? null };
  // Guided Scripture lesson for the day: the one with no organization, matching the VOTD reference if possible
  const lj = await tryGet(`https://stories.youversionapi.com/4.0/lessons?status=live&live_date=${day.date}&language_tag=en&cohort=*&include_prior=false`);
  const lessons = (lj?.data || []).filter(l => !l.organization_id && l.age_group === 'adult');
  const lesson = lessons.find(l => (l.references || []).join('+') === usfm) || lessons[0];
  if (lesson) {
    day.lesson = { id: lesson.id, title: lesson.title };
    if (lesson.image_id) {   // look up the real URL: images are stored at several sizes (1280x2276, 1080x1920, 900x1600)
      const ij = await tryGet(`https://images.youversionapi.com/3.2/view.json?id=${lesson.image_id}`);
      const u = ij?.response?.data?.urls?.regular; if (u) day.bg = px(u, 1449, 2576);
    }
    const mj = await tryGet(`https://stories.youversionapi.com/4.0/modules?lesson=${lesson.id}`);
    const mods = mj?.data || [];
    const sermon = mods.find(m => m._type === 'modules.SermonModule');
    const vidId = sermon?.video_id || lesson.video_id;
    if (vidId) day.video = await video(vidId);
    const dev = mods.find(m => m._type === 'modules.CustomDevotionalModule');
    if (dev) day.devotional = { title: dev.title || null, blocks: dev.blocks };
    const share = mods.find(m => m._type === 'modules.UpNextModule'); if (share) day.share = share.text;
    const prayer = mods.find(m => m._type === 'modules.PrayerModule'); if (prayer) day.prayer = prayer.text;
    const plan = mods.find(m => m._type === 'modules.PlanModule');
    if (plan) {
      day.plan = await planInfo(plan.plan_id, plan.plan_day);
      // no written devotional for the day: use the plan day's devotional text
      if (day.plan && !day.devotional) {
        const body = (await planDay(plan.plan_id, plan.plan_day))?.additional_content?.text?.default;
        if (body) day.devotional = { title: null, fromPlan: true, blocks: [{ header_text: day.plan.name, body_text: body }] };
      }
    }
  }
  // still no devotional (no lesson published yet): use a day from a reading plan written on this verse
  if (!day.devotional) {
    const rel = await relatedDevotional(e.usfm, ref);
    if (rel) {
      day.devotional = { title: null, fromPlan: true, fromVerse: true, blocks: [{ header_text: rel.plan.name, body_text: rel.body }] };
      if (!day.plan) day.plan = rel.plan;
    }
  }
  // no lesson video yet: use a portrait speaker video made for this verse (usually from a past year it was the VOTD)
  if (!day.video) {
    const q = new URLSearchParams({ 'language_ranges[]': 'en', orientation: 'portrait' }); e.usfm.forEach(u => q.append('verse_references[]', u));
    const vj = await tryGet(`https://videos.youversionapi.com/5.0/videos?${q}`);
    const list = (vj?.data || []).filter(x => x.orientation === 'portrait');
    const pick = list.find(x => x.type === 'influencer_selfie' && (x.references || []).join('+') === usfm) || list.find(x => x.type === 'influencer_selfie') || list[0];
    if (pick) { day.video = await video(pick.id); if (day.video) day.video.fromVerse = true; }
  }
  day.images = await designs(e.usfm, e.image_id);
  // no lesson yet: use the textless background closest to the VOTD image (same design batch)
  if (!day.bg) {
    const q = new URLSearchParams({ category: 'prerendered_bg' }); e.usfm.forEach(u => q.append('usfm[]', u));
    const bj = await tryGet(`https://images.youversionapi.com/3.2/items.json?${q}`);
    const bgs = (bj?.response?.data?.images || []).filter(i => i.height > i.width);
    if (bgs.length) {
      bgs.sort((a, b) => e.image_id ? Math.abs(a.id - e.image_id) - Math.abs(b.id - e.image_id) : b.id - a.id);
      day.bg = px(bgs[0].urls.regular, 1449, 2576);
    }
  }
  // day palette from the background art (small rendition is plenty for color)
  if (day.bg) day.theme = await themeFrom(day.bg.replace('/1449x2576/', '/360x640/')).catch(e => (console.error('\n ! palette ' + e.message), undefined));
  day.bgs = await dayBgs(usfm, day.bg, day.theme);   // alternates the prototype can switch to
  res.push(day);
  process.stdout.write(day.video ? 'v' : '.');
}
writeFileSync(out, JSON.stringify(res, null, 1));
console.log('\nwrote', res.length, 'days');
