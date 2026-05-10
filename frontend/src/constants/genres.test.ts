import { describe, it, expect } from 'vitest';
import { GENRE_MAP, GENRE_OPTIONS, GENRE_GROUPS } from '@/constants/genres';

describe('genres constants', () => {
  it('has more than 50 genres', () => {
    expect(Object.keys(GENRE_MAP).length).toBeGreaterThanOrEqual(50);
  });

  it('GENRE_OPTIONS matches GENRE_MAP entries', () => {
    expect(GENRE_OPTIONS).toHaveLength(Object.keys(GENRE_MAP).length);
    expect(GENRE_OPTIONS[0]).toHaveProperty('value');
    expect(GENRE_OPTIONS[0]).toHaveProperty('label');
  });

  it('all group genres exist in GENRE_MAP', () => {
    for (const group of GENRE_GROUPS) {
      for (const genre of group.genres) {
        expect(GENRE_MAP).toHaveProperty(genre);
      }
    }
  });

  it('has correct genre groups', () => {
    expect(GENRE_GROUPS.length).toBeGreaterThanOrEqual(10);
    expect(GENRE_GROUPS[0].label).toBe('玄幻奇幻');
  });

  it('has key genres', () => {
    const keys = Object.keys(GENRE_MAP);
    expect(keys).toContain('fantasy');
    expect(keys).toContain('scifi');
    expect(keys).toContain('romance');
    expect(keys).toContain('wuxia');
    expect(keys).toContain('xianxia');
    expect(keys).toContain('mystery');
    expect(keys).toContain('kongbu');
    expect(keys).toContain('historical');
    expect(keys).toContain('urban');
    expect(keys).toContain('chongsheng');
    expect(keys).toContain('chuanyue');
  });
});
