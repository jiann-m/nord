import {
  bodyGroup, buildManualWorkout, hasErrors, parseDate, suggestPlan, validateManualWorkout, weekMinutes,
} from '../src/features/home/api';

// A fixed "now" so the tests give the same result every day: 8 Dec 2026, 6 pm
const NOW = new Date(2026, 11, 8, 18, 0);
const GOOD = { type: 'running' as const, distance: '5', minutes: '30', date: '2026-12-07' };

describe('parseDate', () => {
  test('reads a real date', () => {
    expect(parseDate('2026-12-07')?.getDate()).toBe(7);
  });

  test('rejects a day that does not exist', () => {
    expect(parseDate('2026-02-31')).toBeNull();
  });

  test('rejects text that is not a date', () => {
    expect(parseDate('yesterday')).toBeNull();
  });
});

describe('validateManualWorkout', () => {
  test('a normal run has no errors', () => {
    expect(hasErrors(validateManualWorkout(GOOD, NOW))).toBe(false);
  });

  test('empty fields get a message each', () => {
    const errors = validateManualWorkout({ type: 'running', distance: '', minutes: '', date: '' }, NOW);
    expect(errors.distance).toBe('Enter the distance in km');
    expect(errors.minutes).toBe('Enter the time in whole minutes');
    expect(errors.date).toBe('Write the date like 2026-12-08');
  });

  test('distance and time must be in range', () => {
    const errors = validateManualWorkout({ ...GOOD, distance: '250', minutes: '0' }, NOW);
    expect(errors.distance).toBe('Distance must be between 0.1 and 100 km');
    expect(errors.minutes).toBe('Time must be between 1 and 600 minutes');
  });

  test('a future date is rejected', () => {
    expect(validateManualWorkout({ ...GOOD, date: '2026-12-09' }, NOW).date).toBe('The date cannot be in the future');
  });

  test('a date older than 30 days is rejected', () => {
    expect(validateManualWorkout({ ...GOOD, date: '2026-10-01' }, NOW).date).toBe('Only the last 30 days can be logged');
  });

  test('an impossible speed is caught (10 km walked in 30 minutes)', () => {
    const errors = validateManualWorkout({ ...GOOD, type: 'walking', distance: '10' }, NOW);
    expect(errors.distance).toBe('That is faster than anyone can walk. Check the distance or the time.');
  });

  test('the same speed is fine on a bike', () => {
    expect(hasErrors(validateManualWorkout({ ...GOOD, type: 'cycling', distance: '10' }, NOW))).toBe(false);
  });
});

describe('buildManualWorkout', () => {
  test('makes a workout with no route, steps or calories', () => {
    const workout = buildManualWorkout(GOOD, 'id-1', NOW);
    expect(workout.durationSec).toBe(1800);
    expect(workout.distanceKm).toBe(5);
    expect(workout.route).toEqual([]);
    expect(workout.steps).toBe(0);
    expect(new Date(workout.startedAt).getHours()).toBe(12);
  });

  test('a workout logged for this morning cannot end in the future', () => {
    const morning = new Date(2026, 11, 8, 9, 0);
    const workout = buildManualWorkout({ ...GOOD, date: '2026-12-08' }, 'id-2', morning);
    const end = new Date(workout.startedAt).getTime() + workout.durationSec * 1000;
    expect(end).toBeLessThanOrEqual(morning.getTime());
  });
});

describe('Suggested for you', () => {
  test('puts each body in the right BMI group', () => {
    expect(bodyGroup(50, 175)).toBe('Underweight'); // BMI 16.3
    expect(bodyGroup(70, 175)).toBe('Healthy'); // BMI 22.9
    expect(bodyGroup(85, 170)).toBe('Overweight'); // BMI 29.4
    expect(bodyGroup(100, 170)).toBe('Obese'); // BMI 34.6
  });

  test('a healthy adult gets running, 150 minutes a week', () => {
    const plan = suggestPlan(25, 70, 175);
    expect(plan.workout).toBe('running');
    expect(plan.minutesPerWeek).toBe(150);
  });

  test('an overweight adult gets cycling, 300 minutes a week', () => {
    const plan = suggestPlan(30, 85, 170);
    expect(plan.workout).toBe('cycling');
    expect(plan.minutesPerWeek).toBe(300);
  });

  test('a teenager gets 60 minutes a day and over 65 gets walking', () => {
    expect(suggestPlan(15, 55, 165).minutesPerWeek).toBe(420);
    expect(suggestPlan(70, 70, 175).workout).toBe('walking');
  });

  test('weekMinutes counts only the last 7 days', () => {
    const today = new Date().toISOString();
    const old = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
    const workouts = [
      buildManualWorkout({ ...GOOD, minutes: '30' }, 'a', NOW),
      buildManualWorkout({ ...GOOD, minutes: '20' }, 'b', NOW),
    ];
    workouts[0].startedAt = today;
    workouts[1].startedAt = old;
    expect(weekMinutes(workouts)).toBe(30);
  });
});