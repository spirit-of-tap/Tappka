import { describe, expect, it } from 'vitest';

import { greetingName, toVocative, validateGreetingName } from './greeting-name';

describe('validateGreetingName', () => {
  it('trims and collapses whitespace', () => {
    expect(validateGreetingName('  Páťa   K. ')).toEqual({ ok: true, value: 'Páťa K.' });
  });

  it('treats empty input as clearing the greeting', () => {
    expect(validateGreetingName('   ')).toEqual({ ok: true, value: null });
    expect(validateGreetingName(null)).toEqual({ ok: true, value: null });
  });

  it('rejects non-strings and overly long names', () => {
    expect(validateGreetingName(42).ok).toBe(false);
    expect(validateGreetingName('x'.repeat(41)).ok).toBe(false);
  });
});

describe('greetingName', () => {
  it('prefers the chosen greeting', () => {
    expect(greetingName({ name: 'Patrik Koudelka', preferred_name: 'Páťo' })).toBe('Páťo');
  });

  it('falls back to the first word of the name in the vocative', () => {
    expect(greetingName({ name: 'Patrik Koudelka', preferred_name: null })).toBe('Patriku');
    expect(greetingName({ name: 'Jana Hvozdová' })).toBe('Jano');
    expect(greetingName({ name: null })).toBe('');
  });

  it('keeps the chosen greeting exactly as typed', () => {
    expect(greetingName({ name: 'Patrik Koudelka', preferred_name: 'Patrik' })).toBe('Patrik');
  });
});

describe('toVocative', () => {
  it.each([
    // -a → -o
    ['Jana', 'Jano'],
    ['Tereza', 'Terezo'],
    ['Anežka', 'Anežko'],
    ['Kuba', 'Kubo'],
    ['Páťa', 'Páťo'],
    // -k / -h / -g / -ch → -u
    ['Patrik', 'Patriku'],
    ['Dominik', 'Dominiku'],
    ['Vojtěch', 'Vojtěchu'],
    // -ek → -ku (with softening)
    ['Vítek', 'Vítku'],
    ['Marek', 'Marku'],
    ['Zdeněk', 'Zdeňku'],
    // -el
    ['Pavel', 'Pavle'],
    ['Karel', 'Karle'],
    ['Daniel', 'Danieli'],
    ['Samuel', 'Samueli'],
    ['Marcel', 'Marceli'],
    // consonant + r → -ře
    ['Petr', 'Petře'],
    ['Alexandr', 'Alexandře'],
    // soft consonants → -i
    ['Tomáš', 'Tomáši'],
    ['Ondřej', 'Ondřeji'],
    ['Matěj', 'Matěji'],
    ['Alex', 'Alexi'],
    ['Denis', 'Denisi'],
    // hard consonants → -e
    ['Jakub', 'Jakube'],
    ['Adam', 'Adame'],
    ['David', 'Davide'],
    ['Jan', 'Jane'],
    ['Michal', 'Michale'],
    ['Filip', 'Filipe'],
    ['Viktor', 'Viktore'],
    // unchanged
    ['Marie', 'Marie'],
    ['Lucie', 'Lucie'],
    ['Jiří', 'Jiří'],
    ['Hugo', 'Hugo'],
    ['Nikol', 'Nikol'],
    ['Ester', 'Ester'],
    ['Karin', 'Karin'],
  ])('%s → %s', (name, expected) => {
    expect(toVocative(name)).toBe(expected);
  });

  it('leaves empty input, initials and non-Czech-looking words alone', () => {
    expect(toVocative('')).toBe('');
    expect(toVocative('J.')).toBe('J.');
    expect(toVocative('A')).toBe('A');
  });
});
