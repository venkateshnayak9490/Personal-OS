import { describe, expect, it } from 'vitest';
import { islandNight } from './use-island';

const at = (hhmm: string) => new Date(`2026-12-09T${hhmm}:00`);

describe('night on the island', () => {
  it('runs from three hours before bed until you wake', () => {
    expect(islandNight(at('06:59'), '07:00', '23:00')).toBe(true);
    expect(islandNight(at('07:00'), '07:00', '23:00')).toBe(false);
    expect(islandNight(at('19:59'), '07:00', '23:00')).toBe(false);
    expect(islandNight(at('20:00'), '07:00', '23:00')).toBe(true);
  });
  it('works when bedtime is after midnight', () => {
    expect(islandNight(at('21:30'), '09:00', '01:00')).toBe(false);
    expect(islandNight(at('22:00'), '09:00', '01:00')).toBe(true);
    expect(islandNight(at('08:00'), '09:00', '01:00')).toBe(true);
    expect(islandNight(at('12:00'), '09:00', '01:00')).toBe(false);
  });
});
