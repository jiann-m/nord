import { conditionFor, hourLabel } from '../src/services/weather';

describe('conditionFor', () => {
  test('clear sky with little wind is sunny', () => {
    expect(conditionFor(0, 10)).toBe('sunny');
  });

  test('overcast is cloudy', () => {
    expect(conditionFor(3, 10)).toBe('cloudy');
  });

  test('strong wind is windy', () => {
    expect(conditionFor(1, 35)).toBe('windy');
  });

  test('rain is rainy, even when it is windy', () => {
    expect(conditionFor(61, 40)).toBe('rainy');
  });
});

describe('hourLabel', () => {
  test('the first hour is Now, then +1h, +2h', () => {
    expect(hourLabel(0)).toBe('Now');
    expect(hourLabel(1)).toBe('+1h');
    expect(hourLabel(2)).toBe('+2h');
  });
});