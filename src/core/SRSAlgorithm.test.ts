import { isDue, calculateProgress, DEFAULT_INTERVALS } from './SRSAlgorithm';

describe('SRSAlgorithm - isDue', () => {
  test('item with no lastDate is due', () => {
    expect(isDue({ level: 0 })).toBe(true);
  });

  test('item recently reviewed is not due', () => {
    const today = '2025-11-24';
    // level 2 interval = DEFAULT_INTERVALS[2] === 3 days
    const lastDate = '2025-11-23';
    expect(isDue({ level: 2, lastDate }, today)).toBe(false);
  });

  test('item past interval is due', () => {
    const today = '2025-11-24';
    const lastDate = '2025-11-01';
    expect(isDue({ level: 3, lastDate }, today)).toBe(true);
  });
});

describe('SRSAlgorithm - calculateProgress', () => {
  test('failure grade resets to L1', () => {
    const res = calculateProgress({ currentLevel: 4, lastDate: '2025-11-20', grade: 2, today: '2025-11-24' });
    expect(res.reset).toBe(true);
    expect(res.newLevel).toBe(1);
  });

  test('success within window promotes', () => {
    // current level 1 interval = 1. If elapsed <= 3 => promote
    const res = calculateProgress({ currentLevel: 1, lastDate: '2025-11-23', grade: 4, today: '2025-11-24' });
    expect(res.promoted).toBe(true);
    expect(res.newLevel).toBe(2);
  });

  test('success but elapsed too long resets to L1', () => {
    // current level 2 interval = 3. elapsed 20 > 3*3 => reset
    const res = calculateProgress({ currentLevel: 2, lastDate: '2025-10-01', grade: 5, today: '2025-11-24' });
    expect(res.reset).toBe(true);
    expect(res.newLevel).toBe(1);
  });
});
