import { NOTE_LIMIT, buildRecap, validateNote } from '../src/features/details/api';

describe('validateNote', () => {
  test('a short note is fine', () => {
    expect(validateNote('Felt strong on the last lap.')).toBe('');
  });

  test('an empty note is fine (it removes the note)', () => {
    expect(validateNote('   ')).toBe('');
  });

  test('a note over the limit gets an error', () => {
    const long = 'a'.repeat(NOTE_LIMIT + 1);
    expect(validateNote(long)).toBe(`The note can be at most ${NOTE_LIMIT} characters (${NOTE_LIMIT + 1} now)`);
  });

  test('spaces around the note do not count', () => {
    const exact = `  ${'a'.repeat(NOTE_LIMIT)}  `;
    expect(validateNote(exact)).toBe('');
  });
});

describe('buildRecap', () => {
  test('adds the note in quotes when there is one', () => {
    expect(buildRecap('Run', '8 Dec', '5.00 km', 'Windy')).toBe('My run on Nord · 8 Dec\n5.00 km\n"Windy"');
  });

  test('leaves the note out when there is none', () => {
    expect(buildRecap('Walk', '8 Dec', '3.00 km')).toBe('My walk on Nord · 8 Dec\n3.00 km');
  });
});