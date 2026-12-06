import { TagInClient } from '@/db/models/TagDTO';

export interface TagTreeNode {
  id: string;
  name: string;
  fullPath: string;
  color: string | null;
  /** Seed for the fallback color: the root tag's id. */
  rootId: string;
  /** True for a tag that only exists in the dialog until Apply is pressed. */
  isNew: boolean;
  children: TagTreeNode[];
}

const PENDING_TAG_PREFIX = 'new:';

export const pendingTagId = (fullPath: string) => PENDING_TAG_PREFIX + fullPath;
export const isPendingTagId = (id: string) => id.startsWith(PENDING_TAG_PREFIX);
export const pendingTagPath = (id: string) => id.slice(PENDING_TAG_PREFIX.length);

/**
 * In-memory stand-ins for tags that Apply will create, plus any missing
 * ancestors, so they can be shown in the tree without touching the database.
 */
export function pendingTagsFor(existing: TagInClient[], paths: string[]): TagInClient[] {
  const byPath = new Map(existing.map((tag) => [tag.fullPath, tag]));
  const created: TagInClient[] = [];

  for (const path of paths) {
    const segments = path.split('/');
    for (let depth = 1; depth <= segments.length; depth++) {
      const fullPath = segments.slice(0, depth).join('/');
      if (byPath.has(fullPath)) continue;

      const parent = depth > 1 ? byPath.get(segments.slice(0, depth - 1).join('/')) : undefined;
      const id = pendingTagId(fullPath);
      const tag = TagInClient.fromDB({
        id,
        parentId: parent?.id ?? null,
        name: segments[depth - 1],
        color: parent?.color ?? null,
        rootId: parent?.rootId ?? id,
        fullPath,
        depth: depth - 1,
      });
      byPath.set(fullPath, tag);
      created.push(tag);
    }
  }

  return created;
}

/** Builds a `parentId`-linked tag list into a sorted hierarchy of tree nodes. */
export function buildTagTree(tags: TagInClient[]): TagTreeNode[] {
  const byId = new Map<string, TagTreeNode>();
  for (const tag of tags) {
    byId.set(tag.id, {
      id: tag.id,
      name: tag.name,
      fullPath: tag.fullPath,
      color: tag.color,
      rootId: tag.rootId,
      isNew: isPendingTagId(tag.id),
      children: [],
    });
  }

  const roots: TagTreeNode[] = [];
  for (const tag of tags) {
    const node = byId.get(tag.id)!;
    const parent = tag.parentId ? byId.get(tag.parentId) : null;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }

  const sort = (nodes: TagTreeNode[]): void => {
    // New tags go first so they are not lost in a long list.
    nodes.sort((a, b) => Number(b.isNew) - Number(a.isNew) || a.name.localeCompare(b.name));
    nodes.forEach((node) => sort(node.children));
  };
  sort(roots);

  return roots;
}

/**
 * Keeps nodes whose name matches the query (case-insensitive) plus their ancestors.
 * A query with a slash (`Parent/Child`) matches against the full path instead.
 */
export function filterTagTree(nodes: TagTreeNode[], query: string): TagTreeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;
  const byPath = q.includes('/');

  const walk = (list: TagTreeNode[]): TagTreeNode[] =>
    list
      .map((node) => {
        const children = walk(node.children);
        const haystack = byPath ? node.fullPath : node.name;
        if (haystack.toLowerCase().includes(q) || children.length > 0) {
          return { ...node, children };
        }
        return null;
      })
      .filter((node): node is TagTreeNode => node !== null);

  return walk(nodes);
}
