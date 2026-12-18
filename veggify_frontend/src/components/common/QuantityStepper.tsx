import { Minus, Plus } from 'lucide-react';

export function QuantityStepper({ value, max, onChange }: { value: number; max: number; onChange: (v: number) => void }) {
  const btn = 'grid h-9 w-9 place-items-center rounded-full bg-white transition hover:bg-lime-200 disabled:opacity-40';
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-forest-900/6 p-1">
      <button className={btn} disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
      <span className="w-9 text-center text-sm font-bold tabular-nums">{value}</span>
      <button className={btn} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
    </div>
  );
}
