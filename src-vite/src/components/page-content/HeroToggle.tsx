import { Switch } from '@/components/ui/switch';
import { useId } from 'react';

interface HeroToggleProps {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

/** Labelled switch for an optional gallery scope, shown next to the page title. */
export function HeroToggle({ label, checked, onCheckedChange }: HeroToggleProps) {
  const id = useId();
  return (
    <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-2 select-none">
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <span>{label}</span>
    </label>
  );
}
