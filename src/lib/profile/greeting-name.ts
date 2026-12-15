export const MAX_GREETING_NAME_LENGTH = 40;

export type GreetingNameValidation = { ok: true; value: string | null } | { ok: false; error: string };

/** Empty input clears the custom greeting (the dashboard falls back to the first name). */
export function validateGreetingName(raw: unknown): GreetingNameValidation {
  if (raw === null || raw === undefined) return { ok: true, value: null };
  if (typeof raw !== 'string') return { ok: false, error: 'Neplatné oslovení' };
  const value = raw.trim().replace(/\s+/g, ' ');
  if (value === '') return { ok: true, value: null };
  if (value.length > MAX_GREETING_NAME_LENGTH) {
    return { ok: false, error: `Oslovení může mít nejvýš ${MAX_GREETING_NAME_LENGTH} znaků` };
  }
  return { ok: true, value };
}

/**
 * Female first names ending in a consonant: they don't decline, so they must not
 * fall into the masculine rules below. Lower-case.
 */
const INDECLINABLE_CONSONANT_NAMES = new Set([
  'abigail', 'agnes', 'carmen', 'dagmar', 'doris', 'ellen', 'ester', 'helen', 'ingrid',
  'iris', 'isabel', 'jasmin', 'karen', 'karin', 'kim', 'kristin', 'lilian', 'miriam',
  'mirjam', 'nicol', 'nikol', 'rachel', 'ráchel', 'rút', 'ruth', 'sharon', 'vivien',
]);

/** Masculine names ending in -el whose vocative is -eli (not Pavel → Pavle). Lower-case. */
const EL_TO_ELI_NAMES = new Set(['marcel']);

/** Vowels after which -el keeps its e (Daniel → Danieli, Samuel → Samueli). */
const VOWELS_BEFORE_EL = 'aeiouyáéíóúůý';

/** Consonants after which the vocative ending is -u. */
const U_ENDING_CONSONANTS = ['ch', 'k', 'h', 'g'] as const;

/** Soft consonants (and x, s) after which the vocative ending is -i. */
const I_ENDING_CONSONANTS = 'šžčřjcďťňxsz';

/** Hard consonants after which the vocative ending is -e. */
const E_ENDING_CONSONANTS = 'bdflmnprtvw';

/** ě before -k softens the preceding consonant once the e drops out (Zdeněk → Zdeňku). */
const SOFTENED_BEFORE_EK: Record<string, string> = { n: 'ň', d: 'ď', t: 'ť' };

const VOWEL = /[aeiouyáéíóúůý]$/i;

/** Keeps the case of the last letter when swapping endings (PETR → PETŘE stays upper-case). */
function withEnding(stem: string, ending: string, original: string): string {
  const isUpper = original === original.toUpperCase() && original !== original.toLowerCase();
  return stem + (isUpper ? ending.toUpperCase() : ending);
}

/**
 * Czech vocative (5. pád) of a single first name, by the regular patterns.
 * Anything it doesn't recognise (initials, very short words, unknown endings) is
 * returned unchanged, so the worst case is the nominative, as before.
 */
export function toVocative(name: string): string {
  if (name.length < 2 || !/^\p{L}+$/u.test(name)) return name;

  const lower = name.toLowerCase();
  if (INDECLINABLE_CONSONANT_NAMES.has(lower)) return name;

  // Jana → Jano, Kuba → Kubo
  if (lower.endsWith('a')) return withEnding(name.slice(0, -1), 'o', name);

  // Marie, Jiří, Hugo, … stay as they are.
  if (VOWEL.test(lower)) return name;

  // Vítek → Vítku, Zdeněk → Zdeňku
  if (/[^aeiouyáéíóúůý][eě]k$/.test(lower) && name.length > 3) {
    const beforeE = name.at(-3) ?? '';
    const softened = lower.at(-2) === 'ě' ? (SOFTENED_BEFORE_EK[beforeE] ?? beforeE) : beforeE;
    return withEnding(name.slice(0, -3) + softened, 'ku', name);
  }

  // Pavel → Pavle, Daniel → Danieli, Marcel → Marceli
  if (lower.endsWith('el')) {
    const beforeEl = lower.at(-3) ?? '';
    if (EL_TO_ELI_NAMES.has(lower) || VOWELS_BEFORE_EL.includes(beforeEl)) {
      return withEnding(name, 'i', name);
    }
    return withEnding(name.slice(0, -2) + name.at(-1), 'e', name);
  }

  // Petr → Petře, Alexandr → Alexandře
  if (/[^aeiouyáéíóúůý]r$/.test(lower)) return withEnding(name.slice(0, -1), 'ře', name);

  if (U_ENDING_CONSONANTS.some((ending) => lower.endsWith(ending))) return withEnding(name, 'u', name);

  const last = lower.at(-1) ?? '';
  if (I_ENDING_CONSONANTS.includes(last)) return withEnding(name, 'i', name);
  if (E_ENDING_CONSONANTS.includes(last)) return withEnding(name, 'e', name);

  return name;
}

/**
 * What the dashboard calls the person: their chosen greeting exactly as typed,
 * else the first word of their name in the vocative.
 */
export function greetingName(profile: { name: string | null; preferred_name?: string | null }): string {
  const preferred = profile.preferred_name?.trim();
  if (preferred) return preferred;
  return toVocative(profile.name?.trim().split(/\s+/)[0] ?? '');
}
