import { useHorizontalScrollFades } from '@/hooks/useHorizontalScrollFades';
import { useHorizontalWheelScroll } from '@/hooks/useHorizontalWheelScroll';
import { useRef, type ReactNode } from 'react';

interface ContentSubHeaderProps {
  /** Quick filter chips for the current item. */
  filters?: ReactNode;
}

/**
 * Secondary header below the hero. Hosts the intelligent quick-filter chips.
 * Sticks to the top of the scroll area so the filters stay reachable while
 * browsing the timeline.
 *
 * Renders nothing when there are no filter chips, so an item with no useful
 * recommendations doesn't show an empty bar.
 */
export function ContentSubHeader({ filters }: ContentSubHeaderProps) {
  const filtersRef = useRef<HTMLDivElement>(null);
  useHorizontalWheelScroll(filtersRef);
  useHorizontalScrollFades(filtersRef);

  const hasFilters = Array.isArray(filters) ? filters.length > 0 : Boolean(filters);

  if (!hasFilters) {
    return null;
  }

  return (
    <div className="content-subheader">
      <div ref={filtersRef} className="content-subheader__filters">
        {filters}
      </div>
    </div>
  );
}
