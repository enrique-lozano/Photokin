import { describe, expect, it } from 'vitest';
import { TagInClient } from '@/db/models/TagDTO';
import { buildTagTree, filterTagTree, pendingTagId, pendingTagsFor, type TagTreeNode } from './tagTree';

function _node(name: string, fullPath: string, children: TagTreeNode[] = []): TagTreeNode {
  return {
    id: fullPath,
    name,
    fullPath,
    color: null,
    rootId: fullPath.split('/')[0],
    isNew: false,
    children,
  };
}

const tree = [
  _node('Animals', 'Animals', [_node('Cat', 'Animals/Cat'), _node('Dog', 'Animals/Dog')]),
  _node('Cat toys', 'Cat toys'),
];

describe('filterTagTree', () => {
  it('returns everything for a blank query', () => {
    expect(filterTagTree(tree, '  ')).toBe(tree);
  });

  it('matches names and keeps ancestors', () => {
    const result = filterTagTree(tree, 'cat');
    expect(result.map((n) => n.name)).toEqual(['Animals', 'Cat toys']);
    expect(result[0].children.map((n) => n.name)).toEqual(['Cat']);
  });

  it('matches the full path when the query has a slash', () => {
    const result = filterTagTree(tree, 'animals/ca');
    expect(result.map((n) => n.name)).toEqual(['Animals']);
    expect(result[0].children.map((n) => n.name)).toEqual(['Cat']);
  });
});

describe('pendingTagsFor', () => {
  const trips = TagInClient.fromDB({
    id: 'trips-id',
    parentId: null,
    name: 'Trips',
    color: '#f00',
    rootId: 'trips-id',
    fullPath: 'Trips',
    depth: 0,
  });

  it('nests a new tag under an existing parent', () => {
    const [japan, ...rest] = pendingTagsFor([trips], ['Trips/Japan']);
    expect(rest).toEqual([]);
    expect(japan).toMatchObject({
      id: pendingTagId('Trips/Japan'),
      parentId: 'trips-id',
      rootId: 'trips-id',
    });
  });

  it('adds missing ancestors once, even when paths share them', () => {
    const tags = pendingTagsFor([], ['A/B', 'A/C']);
    expect(tags.map((t) => t.fullPath)).toEqual(['A', 'A/B', 'A/C']);
    expect(tags[2].parentId).toBe(pendingTagId('A'));
  });

  it('sorts new tags before existing siblings', () => {
    const tree = buildTagTree([trips, ...pendingTagsFor([trips], ['Zebra'])]);
    expect(tree.map((n) => [n.name, n.isNew])).toEqual([
      ['Zebra', true],
      ['Trips', false],
    ]);
  });
});
