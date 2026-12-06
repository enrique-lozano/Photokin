import { describe, expect, it } from 'vitest';
import { DuplicateRelationship, DuplicateSet } from './duplicateTypes';
import { filterAndSortSets } from './duplicateSelectors';

function _set(id: string, relationship: DuplicateRelationship, matchPercent: number): DuplicateSet {
  const member = (memberId: string, percent: number) => ({
    asset: { id: memberId } as DuplicateSet['members'][number]['asset'],
    pHash: null,
    contentHash: null,
    matchPercent: percent,
  });
  return {
    id,
    relationship,
    members: [member(`${id}-a`, 100), member(`${id}-b`, matchPercent)],
    representativeIndex: 0,
    capturedAt: null,
    title: id,
  };
}

describe('filterAndSortSets - similarity', () => {
  it('lists exact sets before similar sets with the same percentage', () => {
    const sets = [
      _set('similar-100', DuplicateRelationship.Similar, 100),
      _set('exact', DuplicateRelationship.Exact, 100),
      _set('similar-90', DuplicateRelationship.Similar, 90),
    ];
    const ids = filterAndSortSets(sets, 'all', 'similarity', {}).map((set) => set.id);
    expect(ids).toEqual(['exact', 'similar-100', 'similar-90']);
  });
});
