// Crossing controls use the same four-by-five glyphs as the field. Keep the
// identifying parts of each side profile even in the 20 px compact stamps.
import { glyphImage } from '@ascii-defense/view';
import { family, part } from '../catalog.mjs';

const miniatures = {
  gun: ['╭━╮ ╻', '╰┳┻━┫', ' ┃', '╺┻━╸'],
  mg: ['┏┳━━╸', '┣╋━━╸', '┗╋━━╸', '•┻━╸'],
  sniper: ['╺┳┫', '╺╋━━╸', '╱ ╲', '╹ ╹'],
  artillery: ['   ╱╲', '  ╱ ╱', '╭◆╱', '┻━┻━╸'],
  grenade: ['  ╱╲◆', '╭━╮╱', '┃◇┃', '╰━╯'],
  flame: ['╻╻  ✧', '┣╋━┫◆', '┃┃ ╹', '┻┻━╸'],
  ap: ['  ╻ ╱', '┏━╋╸', '┗━╋━▶', '  ╹ ╲'],
  split: ['◆   ◆', ' ╲ ╱', '  ┃', '  ╹'],
  explosive: ['╲ ╻ ╱', '╺╸◆╺╸', '╱ ┃ ╲', '  ╹'],
  gas: [' ╭━╮', '╭╯ ╰╮', '╰━╮ ╯', ' ~╰╯'],
  incendiary: ['  ╱╲', ' ╱ ╰╮', '┃ ◆ ┃', '╰━━━╯'],
  magnet: ['┏┓ ┏┓', '┣┫ ┣┫', '┃╰━╯┃', '╰━━━╯'],
  napalm: [' ┏┓ ✧', '╭┻┻╮', '┃╳╳┃◆', '╰━━╯'],
};

const motifs = {
  gun: [
    '  ╻    ╻',
    '╭━┻━╮  ┃',
    '┃ ◆ ┣━━┻╸',
    '╰┳━┳╯',
    ' ┃ ┃',
    '╭┻━┻━╮',
    '╰━━━━╯',
  ],
  mg: [
    '╭━━┳━━━┳╸',
    '┃  ┃   ┃',
    '┣━━╋━━━╋╸',
    '┣┳┳┫   ┃',
    '┣┻┻╋━━━┻╸',
    '╋  ┃',
    '╹╺━┻━━╸',
  ],
  sniper: [
    ' ╻  ╭╮',
    ' ┣━┳┫┃',
    ' ╹ ┃╰╯  ╻',
    '╺━━╋━━━━┫',
    '  ╱┃╲',
    ' ╱ ┃ ╲',
    '╱  ╹  ╲',
  ],
  artillery: [
    '     ╱╲',
    '    ╱╲ ╲',
    '   ╱  ╲╱',
    ' ╭━╮ ╱',
    ' ┃◆┃╱',
    '╭┻━┻━╮',
    '┻━━━━┻━━╸',
  ],
  grenade: [
    '     ╱╲ ◆',
    '    ╱  ╲',
    ' ╭━━━╮ ╱',
    '╭╯• •╰╱',
    '┃• ◆ •┃',
    '╰╮• •╭╯',
    ' ╰━━━╯',
  ],
  flame: [
    '╻ ╻    ╱╲',
    '┣╮┣╮ ╻╱ ✧',
    '┃┃┃┣━┫ ◆╱',
    '┃┃┃┃ ╹╲╱',
    '┃┃┃┃',
    '┣┫┣┫',
    '┗┻┻┻━━╸',
  ],
  ap: [
    '    ╻',
    '    ┃ ╱',
    '╭━━━╋━━╲',
    '┣━━━╋━━━▶',
    '╰━━━╋━━╱',
    '    ┃ ╲',
    '    ╹',
  ],
  split: [
    '◆       ◆',
    ' ╲     ╱',
    '  ╲   ╱',
    '   ╲ ╱',
    '   ╭┻╮',
    '   ┃◇┃',
    '   ┗━┛',
  ],
  explosive: [
    ' ╲  ╻  ╱',
    '  ╲ ┃ ╱',
    '   ╱ ╲',
    '╺━╸ ◆ ╺━╸',
    '   ╲ ╱',
    '  ╱ ┃ ╲',
    ' ╱  ╹  ╲',
  ],
  gas: [
    '   ╭━╮',
    ' ╭━╯ ╰╮',
    '╭╯    ╰━╮',
    '┃  ╭╯   ┃',
    '╰━╮   ╭━╯',
    '  ╰━━━╯',
    ' ~    ~',
  ],
  incendiary: [
    '    ╱╲',
    '   ╱  ╲',
    ' ╭╯   ╰╮',
    '╭╯  ╱╲ ╰╮',
    '┃  ╱ ◆╲ ┃',
    '╰╮ ╲  ╱╭╯',
    ' ╰━━┻━━╯',
  ],
  magnet: [
    '┏━┓   ┏━┓',
    '┃ ┃ ✧ ┃ ┃',
    '┣━┫   ┣━┫',
    '┃ ┃   ┃ ┃',
    '┃ ╰━━━╯ ┃',
    '╰╮     ╭╯',
    ' ╰━━━━━╯',
  ],
  napalm: [
    ' ┏━┓   ✧',
    '╭┻━┻━╮',
    '┃╲  ╱┃ ╱╲',
    '┃ ╲╱ ┃╱◆╲',
    '┃ ╱╲ ┃╲ ╱',
    '┃╱  ╲┃',
    '╰━━━━╯',
  ],
};

const detailed = {
  gun: [
    '    ╻         ╻',
    '    ┃         ┃',
    ' ╭━━┻━━━╮     ┃',
    '╭╯  ┅┅  ╰┳━━━━┻━┳┓',
    '┃  ╭━╮   ┃      ┃┃',
    '┃  ┃◇┃   ┣━━━━━━┻┛',
    '╰╮ ╰━╯  ╭╯',
    ' ╰┳━━━━┳╯',
    '  ┃ ╎  ┃',
    '  ┃ ╎  ┃',
    '  ┣━━━━┫',
    ' ╱      ╲',
    '╭┻━━━━━━┻━╮',
    '╰━━━━━━━━━╯',
  ],
  mg: [
    ' ╭━━━━━━┳━━━━━━┳━╮',
    ' ┃ ┅┅┅┅ ┣━━━━━━╋━╯',
    ' ┃      ┃      ┃',
    ' ┣━━━━━━╋━━━━━━╋━╮',
    '╭┻┳┳┳┳━╮┣━━━━━━╋━╯',
    '┃ ┃┃┃┃ ┃┃      ┃',
    '┣━┻┻┻┻━┻╋━━━━━━╋━╮',
    '┣━┳┳━━━┳┻━━━━━━┻━╯',
    '┣━┫┃   ┃',
    '┣━┫┃ ◆ ┃',
    '┣━┫┃   ┃',
    '┣━╯┣━━━┫',
    '╹ ╭┻━━━┻━━╮',
    '  ╰━━━━━━━╯',
  ],
  sniper: [
    ' ╭╮     ╭━╮',
    ' ┃┣━━━━━┫ ┃',
    ' ┃┣━┳━┳━┫ ┃',
    ' ╰╯ ┃ ┃ ╰━╯',
    '╭━━━┻━┻━━╮      ╻',
    '┃ •  ┅┅┅ ┣━━━━━━┻┫',
    '╰━━┳━━━┳━╯       ╹',
    '   ╰┳┳┳╯',
    '   ╱ ┃ ╲',
    '  ╱  ┃  ╲',
    ' ╱   ┃   ╲',
    '╱    ┃    ╲',
    '┃    ┃    ┃',
    '┻╸  ╺┻╸  ╺┻╸',
  ],
  artillery: [
    '           ╱╲',
    '          ╱  ╲',
    '         ╱╲   ╲',
    '        ╱  ╲   ╲',
    '       ╱  ╱ ╲   ╲',
    '      ╱  ╱   ╲  ╱',
    '     ╱  ╱   ╱ ╲╱',
    '  ╭━━━━╮   ╱',
    ' ╭╯ ╭╮ ╰╮ ╱',
    ' ┃  ╰╯  ┃╱',
    ' ╰┳━━━━┳╯╲',
    ' ╱      ╲ ╲',
    '╭┻━━━━━━┻━━┻━━━━━╮',
    '╰━━━━━━━━━━━━━━━━╯',
  ],
  grenade: [
    '        ╱╲     ╭━╮',
    '       ╱  ╲    ╰━╯',
    '      ╱    ╲  ╱',
    '     ╱      ╲·',
    '   ╭━━━━╮   ╱',
    ' ╭━╯╭╮╭╮╰━╮╱',
    '╭╯  ╰╯╰╯  ╰╮',
    '┃ ╭╮ ╭╮ ╭╮ ┃',
    '┃ ╰╯ ╰╯ ╰╯ ┃',
    '╰╮  ╭╮╭╮  ╭╯',
    ' ╰━╮╰╯╰╯╭━╯',
    '   ┣━━━━┫',
    ' ╭━┻━━━━┻━╮',
    ' ╰━━━━━━━━╯',
  ],
  flame: [
    ' ╻  ╻         ╱╲',
    '╭┻╮╭┻╮       ╱  ╰╮',
    '┣━┫┣━┫     ╻╱  ╭╯',
    '┃ ┃┃ ┣━━━━━┫  ╱ ✧',
    '┃ ┃┃ ┃     ┃ ╱◆╲ ╮',
    '┃ ┃┃ ┣━━┳━━┫ ╲ ╱╭╯',
    '┃ ┃┃ ┃  ┃  ╹╲ ╰━╯',
    '┃ ┃┃ ┃  ┃    ╰╯',
    '┃ ┃┃ ┃  ┃',
    '┃ ┃┃ ┃  ┃',
    '┣━┫┣━┫  ┃',
    '╰┳╯╰┳╯  ┃',
    '╭┻━━┻━━━┻╮',
    '╰━━━━━━━━╯',
  ],
};

const cache = new Map();
export function renderStamp(id, mini, art, color) {
  const key = id + (mini ? '-small' : '');
  if (!cache.has(key)) {
    const tint = Number.parseInt(color.slice(1), 16);
    const high = art.warm ? 0xffe2a0 : 0xddfaff;
    const { url, width, height } = glyphImage(mini ? art.mini : art.standard, tint, high);
    // At 2× the compact buttons have room for the entire 9×7 profile.
    const large = mini ? [...art.standard, ' '.repeat(10)] : art.dense;
    const image = `<img class="stamp ${id}${mini ? ' mini' : ''}" data-glyph="${key}" width="${width}" height="${height}" src="${url}" alt="">`;
    // Like the action buttons, explicitly select the dense drawing. Chromium
    // can otherwise shrink a cached 2× data URL and erase diagonal strokes.
    // Hide the source so display: contents doesn't add a grid or flex item.
    cache.set(key, large
      ? `<picture><source hidden media="(min-resolution: 1.5dppx)" srcset="${glyphImage(large, tint, high).url} 2x">${image}</picture>`
      : image);
  }
  return cache.get(key);
}

export function stamp(id, mini = false) {
  return renderStamp(id, mini, {
    mini: miniatures[id], standard: motifs[id], dense: detailed[id],
    warm: ['mg', 'flame', 'split', 'explosive', 'incendiary', 'napalm'].includes(id),
  }, (family(id) ?? part(id)).color);
}
