import { formatDistance, formatDuration, formatPace } from '../src/services/format';

describe('formatDuration', () => {
  test('under an hour shows minutes and seconds', () => {
    expect(formatDuration(1260)).toBe('21:00');
  });

  test('an hour or more also shows the hours', () => {
    expect(formatDuration(4500)).toBe('1:15:00');
  });
});

describe('formatDistance', () => {
  test('metric shows kilometres', () => {
    expect(formatDistance(5, 'metric')).toBe('5.00 km');
  });

  test('imperial turns kilometres into miles', () => {
    expect(formatDistance(1.609, 'imperial')).toBe('1.00 mi');
  });
});

describe('formatPace', () => {
  test('no distance shows dashes', () => {
    expect(formatPace(600, 0, 'metric')).toBe('--:--');
  });

  test('25 minutes for 5 km is 5:00 per km', () => {
    expect(formatPace(1500, 5, 'metric')).toBe('5:00 /km');
  });
});