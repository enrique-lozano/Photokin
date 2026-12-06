import { AssetsService } from '@/db/api/services/assets.service';
import { BulkActionProgress } from '@/components/bulk-action/BulkActionProgress';
import { BulkActionResultStep } from '@/components/bulk-action/BulkActionResultStep';
import {
  useInertWhen,
  useBulkActionDialog,
  type BulkActionDialogPhaseKind,
} from '@/components/bulk-action/useBulkActionDialog';
import { TagsService } from '@/db/api/services/tags.service';
import { AssetInClient } from '@/db/models/AssetInClient';
import { TagInClient } from '@/db/models/TagDTO';
import {
  tagCheckState,
  tagTreeCheckState,
  tagTreeToggleChanges,
  type TagCheckState,
} from '@/media/metadata/tags/tagAssignments';
import { ThumbnailSize } from '@/media/thumbnails/thumbnailOptions.model';
import { AssetThumbnail } from '@/components/asset-thumbnail/AssetThumbnail';
import type { BulkOutcome } from '@/system/bulkOutcome';
import { IconPlus, IconSearch, IconTag, IconTagOff } from '@tabler/icons-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/button';
import { Collapse } from '../ui/collapse';
import { EmptyState } from '../ui/empty-state';
import { MetadataImpactNotice } from '../ui/confirmation-dialog';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { Kbd } from '../ui/kbd';
import { TagCheckboxTree } from './TagCheckboxTree';
import './editTags.css';
import { useEditTagsDialog } from './editTagsDialogStore';
import {
  buildTagTree,
  filterTagTree,
  isPendingTagId,
  pendingTagId,
  pendingTagPath,
  pendingTagsFor,
} from './tagTree';

const MAX_THUMBS = 14;

function EditTagsContent({
  assets,
  onClose,
  onRunningChange,
  onPhaseChange,
}: {
  assets: AssetInClient[];
  onClose: () => void;
  onRunningChange: (running: boolean) => void;
  onPhaseChange: (phase: BulkActionDialogPhaseKind) => void;
}) {
  const [allTags, setAllTags] = useState<TagInClient[] | null>(null);
  const [counts, setCounts] = useState<Map<string, number> | null>(null);
  const [actions, setActions] = useState<Map<string, boolean>>(new Map());
  const [pendingNewTags, setPendingNewTags] = useState<string[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const bulkAction = useBulkActionDialog(onRunningChange, onPhaseChange);
  const isApplying = bulkAction.phase.kind === 'running';
  const editorRef = useInertWhen(isApplying);

  const total = assets.length;

  useEffect(() => {
    let cancelled = false;
    const assetIds = assets.map((asset) => asset.id);
    void Promise.all([TagsService.getAll(), TagsService.getTagCountsForAssets(assetIds)]).then(
      ([tags, tagCounts]) => {
        if (cancelled) return;
        setAllTags(tags);
        setCounts(tagCounts);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [assets]);

  // Tags typed in but not yet created appear in the tree as stand-ins; the
  // database is only written to when Apply runs.
  const treeTags = useMemo(
    () => [...(allTags ?? []), ...pendingTagsFor(allTags ?? [], pendingNewTags)],
    [allTags, pendingNewTags],
  );
  const childrenByParent = useMemo(() => {
    const children = new Map<string, string[]>();
    for (const tag of treeTags) {
      if (!tag.parentId) continue;
      const siblings = children.get(tag.parentId) ?? [];
      siblings.push(tag.id);
      children.set(tag.parentId, siblings);
    }
    return children;
  }, [treeTags]);
  const idByFullPath = useMemo(
    () => new Map((allTags ?? []).map((tag) => [tag.fullPath, tag.id])),
    [allTags],
  );

  const tree = useMemo(() => buildTagTree(treeTags), [treeTags]);
  const filteredTree = useMemo(() => filterTagTree(tree, query), [tree, query]);
  const forceExpanded = query.trim().length > 0;

  const baseState = (id: string) => tagCheckState(counts?.get(id) ?? 0, total);
  const ownState = (id: string): TagCheckState => {
    if (isPendingTagId(id)) return pendingNewTags.includes(pendingTagPath(id)) ? 'checked' : 'unchecked';
    return actions.has(id) ? (actions.get(id) ? 'checked' : 'unchecked') : baseState(id);
  };
  const descendantIdsOf = (id: string): string[] => {
    const descendants: string[] = [];
    const pending = [...(childrenByParent.get(id) ?? [])];
    while (pending.length > 0) {
      const descendantId = pending.pop()!;
      descendants.push(descendantId);
      pending.push(...(childrenByParent.get(descendantId) ?? []));
    }
    return descendants;
  };
  const getState = (id: string): TagCheckState => {
    const descendantStates = descendantIdsOf(id).map(ownState);
    return tagTreeCheckState(ownState(id), descendantStates);
  };

  const toggle = (id: string) => {
    const changes = tagTreeToggleChanges(id, descendantIdsOf(id), getState(id));
    const existingChanges = [...changes].filter(([tagId]) => !isPendingTagId(tagId));
    const newPaths = [...changes].filter(([tagId]) => isPendingTagId(tagId));
    if (existingChanges.length > 0) setActions((prev) => new Map([...prev, ...existingChanges]));
    if (newPaths.length > 0) {
      setPendingNewTags((prev) => {
        const next = new Set(prev);
        for (const [tagId, desired] of newPaths) {
          if (desired) next.add(pendingTagPath(tagId));
          else next.delete(pendingTagPath(tagId));
        }
        return [...next];
      });
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const hasPresentTags = (counts?.size ?? 0) > 0;

  // Stage removal of every keyword currently on the selection (present tags are
  // exactly the keys of `counts`) and drop any not-yet-created additions.
  const clearAll = () => {
    setActions(new Map([...(counts?.keys() ?? [])].map((id) => [id, false])));
    setPendingNewTags([]);
  };

  const addTagIds = useMemo(
    () => [...actions].filter(([id, desired]) => desired && baseState(id) !== 'checked').map(([id]) => id),
    [actions, counts, total],
  );
  const removeTagIds = useMemo(
    () => [...actions].filter(([id, desired]) => !desired && baseState(id) !== 'unchecked').map(([id]) => id),
    [actions, counts, total],
  );

  // Kept separate from `canApply` so the write-back notice stays up while the
  // edit is being applied, instead of collapsing the moment the button locks.
  const hasPendingChanges = addTagIds.length > 0 || removeTagIds.length > 0 || pendingNewTags.length > 0;
  const canApply = !isApplying && counts !== null && hasPendingChanges;

  const normalizedQuery = query
    .split('/')
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join('/');
  const canCreate =
    normalizedQuery.length > 0 &&
    !idByFullPath.has(normalizedQuery) &&
    !pendingNewTags.includes(normalizedQuery);

  const createSegments = normalizedQuery.split('/');
  const createName = createSegments[createSegments.length - 1];
  const createParent = createSegments.slice(0, -1).join(' › ');

  function submitQuery() {
    const normalized = normalizedQuery;
    setQuery('');
    if (!normalized) return;

    const existingId = idByFullPath.get(normalized);
    if (existingId) setActions((prev) => new Map(prev).set(existingId, true));
    else setPendingNewTags((prev) => (prev.includes(normalized) ? prev : [...prev, normalized]));

    // Reveal the tag: open every ancestor, whether it exists yet or not.
    const segments = normalized.split('/');
    const ancestorIds = segments
      .slice(0, -1)
      .map((_, index) => segments.slice(0, index + 1).join('/'))
      .map((path) => idByFullPath.get(path) ?? pendingTagId(path));
    setExpandedIds((prev) => new Set([...prev, ...ancestorIds]));
  }

  async function handleApply() {
    if (!canApply) return;
    await bulkAction.run({
      label: 'Updating tags',
      summary: (outcome) =>
        `Updated tags on ${outcome.total.toLocaleString()} ${outcome.total === 1 ? 'file' : 'files'}`,
      action: async (onFileProgress): Promise<BulkOutcome> => {
        const assetIds = assets.map((asset) => asset.id);
        const beforeByAsset = await AssetsService.getTagIdsByAsset(assetIds);
        let additions = [...addTagIds];
        if (pendingNewTags.length > 0) {
          const created = await TagsService.parseAndInsertNeccesaryTags(pendingNewTags);
          additions = [...additions, ...created.map((tag) => tag.id)];
        }

        const filenameById = new Map(assets.map((asset) => [asset.id, asset.filename]));
        const { updated, fileFailures } = await AssetsService.updateAssetsTags(
          { assetIds, addTagIds: additions, removeTagIds },
          onFileProgress,
        );
        const afterByAsset = await AssetsService.getTagIdsByAsset(assetIds);
        const changedAssets = assets.filter((asset) => {
          const before = [...(beforeByAsset.get(asset.id) ?? [])].sort();
          const after = [...(afterByAsset.get(asset.id) ?? [])].sort();
          return JSON.stringify(before) !== JSON.stringify(after);
        });
        const undo =
          changedAssets.length > 0
            ? () =>
                AssetsService.restoreAssetsTags(
                  changedAssets.map((asset) => ({
                    id: asset.id,
                    beforeTagIds: [...(beforeByAsset.get(asset.id) ?? [])],
                    expectedTagIds: [...(afterByAsset.get(asset.id) ?? [])],
                  })),
                ).then((failures) => {
                  if (failures.size > 0) throw new Error([...failures.values()].join('; '));
                })
            : undefined;

        return {
          total: updated,
          fileCount: updated,
          undo,
          fileFailures: [...fileFailures].map(([id, message]) => ({
            id,
            label: filenameById.get(id) ?? id,
            reason: `could not write to file (${message})`,
          })),
        };
      },
    });
  }

  const shownThumbs = assets.slice(0, MAX_THUMBS);
  const extraThumbs = assets.length - shownThumbs.length;
  const isLoading = allTags === null || counts === null;

  if (bulkAction.phase.kind === 'result') {
    return (
      <BulkActionResultStep
        summary={bulkAction.phase.summary}
        outcome={bulkAction.phase.outcome}
        isUndoing={bulkAction.isUndoing}
        onUndo={() => void bulkAction.undo(onClose)}
        onDone={onClose}
      />
    );
  }

  return (
    <>
      <DialogBody
        ref={editorRef}
        className={`flex flex-col gap-3 overflow-hidden ${isApplying ? 'pointer-events-none select-none opacity-60' : ''}`}
        aria-busy={isApplying}
      >
        <div className="edit-tags-thumbs">
          {shownThumbs.map((asset) => (
            <div className="edit-tags-thumb" key={asset.id} title={asset.filename}>
              <AssetThumbnail asset={asset} size={ThumbnailSize.XS} />
            </div>
          ))}
          {extraThumbs > 0 && <span className="edit-tags-thumbs-more">+{extraThumbs}</span>}
        </div>

        <form
          className="edit-tags-search"
          onSubmit={(event) => {
            event.preventDefault();
            submitQuery();
          }}
        >
          <IconSearch size={16} className="edit-tags-search-icon" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search or create a tag (use Parent/Child for a nested one)"
            aria-label="Search or create a tag"
            // Tag names are typed verbatim: no macOS auto-capitalize/correct on blur or click.
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
          />
        </form>

        <div className="edit-tags-tree-scroll">
          {canCreate && (
            <button
              type="button"
              className={`edit-tags-create${filteredTree.length === 0 ? ' edit-tags-create--large' : ''}`}
              // Keep focus in the search box so the click never races a blur.
              onMouseDown={(event) => event.preventDefault()}
              onClick={submitQuery}
            >
              <span className="edit-tags-create-icon">
                <IconPlus size={16} />
              </span>
              <span className="edit-tags-create-text">
                <span className="edit-tags-create-title">Create “{createName}”</span>
                <span className="edit-tags-create-sub">
                  {createParent ? `inside ${createParent}` : 'new tag'}
                </span>
              </span>
              <Kbd aria-hidden>↵</Kbd>
            </button>
          )}
          {isLoading ? (
            <p className="edit-tags-empty">Loading tags…</p>
          ) : filteredTree.length === 0 ? (
            canCreate ? null : tree.length === 0 ? (
              <EmptyState
                size="panel"
                icon={IconTag}
                title="No tags yet"
                description="Type a name above to create your first one."
              />
            ) : (
              <EmptyState
                size="panel"
                icon={IconSearch}
                title="No matching tags"
                description="Try a different word, or clear the search."
              />
            )
          ) : (
            <TagCheckboxTree
              nodes={filteredTree}
              getState={getState}
              onToggle={toggle}
              expandedIds={expandedIds}
              onToggleExpand={toggleExpand}
              forceExpanded={forceExpanded}
            />
          )}
        </div>
        {/* Spacing lives inside the collapsing region so it leaves no gap when closed. */}
        <Collapse open={hasPendingChanges} className="-mt-3">
          <MetadataImpactNotice impact="automatic" showReadOnly className="mt-3" />
        </Collapse>
      </DialogBody>

      <DialogFooter>
        {bulkAction.phase.kind === 'running' ? (
          <BulkActionProgress label={bulkAction.phase.label} progress={bulkAction.phase.progress} />
        ) : (
          <>
            <Button
              variant="ghost"
              className="mr-auto text-muted-foreground hover:text-destructive-text"
              onClick={clearAll}
              disabled={isApplying || !hasPresentTags}
            >
              <IconTagOff size={16} />
              Clear all
            </Button>
            <Button variant="outline" onClick={onClose} disabled={isApplying}>
              Cancel
            </Button>
            <Button onClick={handleApply} disabled={!canApply}>
              Apply
            </Button>
          </>
        )}
      </DialogFooter>
    </>
  );
}

export function EditTagsDialog() {
  const open = useEditTagsDialog((state) => state.open);
  const assets = useEditTagsDialog((state) => state.assets);
  const close = useEditTagsDialog((state) => state.close);
  const [rendered, setRendered] = useState(assets);
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState<BulkActionDialogPhaseKind>('edit');

  useEffect(() => {
    if (open) {
      setRendered(assets);
    } else {
      setIsRunning(false);
      setPhase('edit');
    }
  }, [assets, open]);

  return (
    <Dialog open={open} onOpenChange={(value) => !value && !isRunning && close()}>
      <DialogContent
        className={`${phase === 'result' ? '' : 'h-[min(85vh,44rem)]'} w-[min(92vw,40rem)]`}
        hideCloseButton={isRunning}
      >
        <DialogHeader>
          <DialogTitle>Edit tags</DialogTitle>
          <DialogDescription>
            {phase === 'running'
              ? 'Saving tag changes to the library and photo files.'
              : phase === 'result'
                ? 'Review what was updated and any files that could not be written.'
                : rendered.length === 1
                  ? 'Check the tags to apply to this photo.'
                  : `Check the tags to apply to all ${rendered.length} photos. A dash means only some already have that tag.`}
          </DialogDescription>
        </DialogHeader>
        {open && rendered.length > 0 && (
          <EditTagsContent
            key={rendered.map((asset) => asset.id).join(',')}
            assets={rendered}
            onClose={close}
            onRunningChange={setIsRunning}
            onPhaseChange={setPhase}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
