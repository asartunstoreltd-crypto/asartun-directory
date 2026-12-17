/**
 * Simplify text for searching - the same rule as normalize_search() in the database.
 * Location: src/utils/searchText.js
 *
 * ɗ->d  ƙ->k  ɓ->b  ƴ->y, small letters, apostrophes dropped, one space between words.
 * So "dinki" finds "ɗinki" and "kwalama" finds "ƙwalama".
 */
export function normalizeSearch(text) {
  return String(text || '')
    .replace(/[ɗƊ]/g, 'd')
    .replace(/[ƙƘ]/g, 'k')
    .replace(/[ɓƁ]/g, 'b')
    .replace(/[ƴƳ]/g, 'y')
    .toLowerCase()
    .replace(/[’‘ʼ'`´]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
