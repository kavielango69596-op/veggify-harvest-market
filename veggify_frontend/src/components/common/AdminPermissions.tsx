import { Check, Crown } from 'lucide-react';
import { ADMIN_PERMISSIONS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Display';
import type { AdminPermission, User } from '@/types';

const LABEL = Object.fromEntries(ADMIN_PERMISSIONS.map((p) => [p.value, p.label])) as Record<AdminPermission, string>;

/** Read-only summary of an admin's access. */
export function PermissionChips({ admin }: { admin: Pick<User, 'isSuperAdmin' | 'permissions'> }) {
  if (admin.isSuperAdmin) return <Badge tone="lime"><Crown className="h-3 w-3" />Full access · manages the admin team</Badge>;
  const granted = admin.permissions ?? [];
  if (!granted.length) return <Badge tone="gray">No sections assigned</Badge>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {ADMIN_PERMISSIONS.filter((p) => granted.includes(p.value)).map((p) => <Badge key={p.value} tone="green">{LABEL[p.value]}</Badge>)}
    </div>
  );
}

/** Checkbox grid for choosing a sub-admin's sections, with select-all. */
export function PermissionPicker({ value, onChange, error }: { value: AdminPermission[]; onChange: (v: AdminPermission[]) => void; error?: string }) {
  const all = value.length === ADMIN_PERMISSIONS.length;
  const toggle = (p: AdminPermission) => onChange(value.includes(p) ? value.filter((v) => v !== p) : [...value, p]);
  return (
    <fieldset>
      <div className="mb-2 flex items-center justify-between gap-3">
        <legend className="label mb-0">Access</legend>
        <button type="button" onClick={() => onChange(all ? [] : ADMIN_PERMISSIONS.map((p) => p.value))} className="text-xs font-bold text-forest-600 hover:underline">
          {all ? 'Clear all' : 'Select all'}
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {ADMIN_PERMISSIONS.map((p) => {
          const on = value.includes(p.value);
          return (
            <label key={p.value} className={cn('flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 transition',
              on ? 'border-forest-700 bg-lime-50' : 'border-forest-900/8 bg-white/70 hover:border-forest-900/20')}>
              <input type="checkbox" className="peer sr-only" checked={on} onChange={() => toggle(p.value)} />
              <span className={cn('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition peer-focus-visible:ring-4 peer-focus-visible:ring-lime-300/50',
                on ? 'border-forest-700 bg-forest-700 text-white' : 'border-forest-900/20 bg-white')}>
                {on && <Check className="h-3.5 w-3.5" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{p.label}</span>
                <span className="block text-xs text-forest-900/55">{p.description}</span>
              </span>
            </label>
          );
        })}
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
    </fieldset>
  );
}
