import { Button } from '@/components/ui/button';
import type { ReactNode } from 'react';

interface ScopeToggleProps {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Icon shown while the scope is on. */
  icon: ReactNode;
  /** Icon shown while it is off; defaults to `icon`. */
  offIcon?: ReactNode;
}

/** Icon-only toolbar toggle for an optional gallery scope (e.g. "Include sub-albums"). */
export function ScopeToggle({ label, checked, onCheckedChange, icon, offIcon = icon }: ScopeToggleProps) {
  return (
    <Button
      variant={checked ? 'outline-primary' : 'outline'}
      size="sm"
      className="secondary-toolbar__chip"
      aria-label={label}
      aria-pressed={checked}
      title={label}
      onClick={() => onCheckedChange(!checked)}
    >
      {checked ? icon : offIcon}
    </Button>
  );
}
