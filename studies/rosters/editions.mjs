import original from './games.mjs';
import { rematch as grove } from './garden.mjs';
import { rematch as loom } from './foundry.mjs';
import { rematch as mill } from './wildcard.mjs';
export const revised = [grove, loom, mill];
export const editions = [...original, ...revised];
export const alternate = (game) => editions.find((g) => g.id === game.id + '2' || game.id === g.id + '2');
