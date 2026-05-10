import { describe, it, expect } from 'vitest';
import { queryKeys } from '@/hooks/queryKeys';

describe('queryKeys', () => {
  it('has projects keys', () => {
    expect(queryKeys.projects.all).toEqual(['projects']);
    expect(queryKeys.projects.list(0, 100)).toEqual(['projects', 0, 100]);
    expect(queryKeys.projects.detail(1)).toEqual(['projects', 1]);
  });

  it('has characters keys', () => {
    expect(queryKeys.characters.byProject(1)).toEqual(['characters', 'project', 1]);
    expect(queryKeys.characters.detail(1, 2)).toEqual(['characters', 1, 2]);
  });

  it('has chapters keys', () => {
    expect(queryKeys.chapters.byProject(1)).toEqual(['chapters', 'project', 1]);
    expect(queryKeys.chapters.detail(5)).toEqual(['chapters', 'detail', 5]);
  });

  it('has outlines keys', () => {
    expect(queryKeys.outlines.byProject(1)).toEqual(['outlines', 'project', 1]);
  });

  it('has versions keys', () => {
    expect(queryKeys.versions.byChapter(1)).toEqual(['versions', 1]);
  });

  it('has tasks keys', () => {
    expect(queryKeys.tasks.detail('abc')).toEqual(['tasks', 'abc']);
  });
});
