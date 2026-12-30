import { glyphImage, headingRows } from '@ascii-defense/view';
import { motifs, minis } from './motifs';
import { denseMotifs, denseMinis } from './denseMotifs';
import { actionMotifs } from './actionMotifs';

type Stamp = keyof typeof motifs;
const tint: Record<Stamp, number> = {
  keep: 0x72ebd1,
  heart: 0xff788a,
  scrap: 0xffc463,
  wave: 0x77d9ff,
  gun: 0x83deed,
  frost: 0x8ad9ff,
  mortar: 0xffad65,
  tesla: 0xc79cff,
  missile: 0xff7976,
  laser: 0x6effb6,
  cannon: 0xffb847,
  pump: 0x55bfff,
  base: 0xe6b375,
  haste: 0x67f6ca,
  power: 0xff8652,
  range: 0xc6a6ff,
  flag: 0xffac55,
  foe: 0xff855c,
  forge: 0xffb14a,
};

// Leave touch targets, focus and text semantics to the browser. All artwork
// uses the island atlas, including the nine characters framing each button.
const cache = new Map<string, string>();
export function icon(name: Stamp, compact = false) {
  const key = name + (compact ? '-small' : '');
  if (!cache.has(key)) {
    const rows = (compact ? minis : motifs)[name];
    const dense = (compact ? denseMinis : denseMotifs)[name];
    const high = ['scrap', 'base', 'forge', 'flag', 'power', 'cannon'].includes(name) ? 0xffe2a0 : 0xddfaff;
    const { url, width, height } = glyphImage(rows, tint[name], high);
    const detailed = glyphImage(dense, tint[name], high);
    cache.set(
      key,
      `<img class="stamp ${name}${compact ? ' mini' : ''}" data-glyph="${key}" width="${width}" height="${height}" src="${url}" srcset="${detailed.url} 2x" alt="">`,
    );
  }
  return cache.get(key)!;
}

type Action = keyof typeof actionMotifs;
const actionTint: Record<Action, number> = {
  menu: tint.keep,
  pause: 0xb9e4ff,
  launch: tint.scrap,
  resume: tint.scrap,
  fit: tint.wave,
  plus: tint.wave,
  minus: tint.wave,
  close: tint.heart,
  manual: tint.gun,
  retry: tint.wave,
  shuffle: tint.keep,
  previous: tint.wave,
  next: tint.wave,
};
export function actionIcon(name: Action) {
  const key = 'action:' + name;
  if (!cache.has(key)) {
    const [rows, dense] = actionMotifs[name];
    const high = name === 'launch' || name === 'resume' ? 0xffe2a0 : 0xddfaff;
    const { url, width, height } = glyphImage(rows, actionTint[name], high);
    const detailed = glyphImage(dense, actionTint[name], high);
    // Chromium can prefer a cached 2× data URL on 1× displays, dropping fine
    // strokes from small controls. Select their native drawing explicitly.
    cache.set(
      key,
      `<picture><source media="(min-resolution: 1.5dppx)" srcset="${detailed.url} 2x"><img class="stamp action" data-glyph="${name}" width="${width}" height="${height}" src="${url}" alt=""></picture>`,
    );
  }
  return cache.get(key)!;
}

export function lettering(title: string, brand = false) {
  const key = (brand ? 'brand:' : 'heading:') + title;
  if (!cache.has(key)) {
    const { url, width, height } = glyphImage(headingRows(title), brand ? 0xe3f6ff : 0x73efd0);
    cache.set(
      key,
      `<img class="${brand ? 'wordmark' : 'lettering'}" data-glyph="heading" width="${width}" height="${height}" src="${url}" alt="${title}">`,
    );
  }
  return cache.get(key)!;
}

export function installFrames() {
  const pens = { quiet: 0x385971, faint: 0x264357, focus: 0x74efcf, gold: 0xfac976, red: 0xe88771 };
  for (const [tone, ink] of Object.entries(pens)) {
    const frame = glyphImage(['\u250c\u2500\u2510', '\u2502 \u2502', '\u2514\u2500\u2518'], ink);
    document.documentElement.style.setProperty('--frame-' + tone, 'url(' + frame.url + ')');
  }
}
