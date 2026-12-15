/**
 * Transliteration-aware name matching for Indian names written in Latin script.
 * "K. Subramaniyan" and "K. Subramanian" must resolve to the same person;
 * "R. Laxmi" and "R. Lakshmi" too. Different people must not.
 */

const FOLDS: [RegExp, string][] = [
  [/ksh/g, "x"],
  [/iy(?=[aeiou])/g, "i"],
  [/aa/g, "a"],
  [/ee/g, "i"],
  [/oo/g, "u"],
  [/th/g, "t"],
  [/dh/g, "d"],
  [/sh/g, "s"],
  [/zh/g, "l"],
  [/w/g, "v"],
  [/y$/g, "i"],
  [/(.)\1/g, "$1"],
];

/** Lower-case, drop titles/initials punctuation, fold common transliteration variants. */
export function normaliseName(name: string): string {
  let s = name
    .toLowerCase()
    .replace(/\b(late|sri|smt|thiru|tmt|mr|mrs|ms|dr)\.?\s+/g, "")
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  for (const [re, to] of FOLDS) s = s.replace(re, to);
  return s;
}

/** Jaro-Winkler similarity in [0, 1]. */
export function jaroWinkler(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const range = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const aM = new Array<boolean>(a.length).fill(false);
  const bM = new Array<boolean>(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    const lo = Math.max(0, i - range);
    const hi = Math.min(i + range + 1, b.length);
    for (let j = lo; j < hi; j++) {
      if (bM[j] || a[i] !== b[j]) continue;
      aM[i] = bM[j] = true;
      matches++;
      break;
    }
  }
  if (!matches) return 0;
  let t = 0;
  let k = 0;
  for (let i = 0; i < a.length; i++) {
    if (!aM[i]) continue;
    while (!bM[k]) k++;
    if (a[i] !== b[k]) t++;
    k++;
  }
  const jaro = (matches / a.length + matches / b.length + (matches - t / 2) / matches) / 3;
  let prefix = 0;
  while (prefix < 4 && a[prefix] === b[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

export function nameSimilarity(a: string, b: string): number {
  const na = normaliseName(a);
  const nb = normaliseName(b);
  if (na === nb) return 1;
  // Initials must agree when both names carry them ("K. Ravi" is not "S. Ravi").
  const ia = na.split(" ").filter((p) => p.length === 1);
  const ib = nb.split(" ").filter((p) => p.length === 1);
  if (ia.length && ib.length && ia.join("") !== ib.join("")) return 0;
  const ca = na.split(" ").filter((p) => p.length > 1).join(" ");
  const cb = nb.split(" ").filter((p) => p.length > 1).join(" ");
  return jaroWinkler(ca, cb);
}

export const NAME_MATCH_THRESHOLD = 0.93;

export function sameName(a: string, b: string): boolean {
  return nameSimilarity(a, b) >= NAME_MATCH_THRESHOLD;
}

/** Text similarity for boundary descriptions ("Land of Ramasamy" vs "Land of Ramaswamy"). */
export function textSimilarity(a: string, b: string): number {
  return jaroWinkler(normaliseName(a), normaliseName(b));
}
