import { useState, type ComponentProps, type ReactNode } from 'react';
import { Check, Eye, EyeOff } from 'lucide-react';
import { PASSWORD_RULES } from '@/lib/validation';
import { cn } from '@/lib/utils';

export type FieldProps = { label?: string; error?: string; hint?: string; className?: string };

/** Label + control + error/hint wrapper shared by every form control. */
export function Field({ label, error, hint, className, id, children }: FieldProps & { id?: string; children: ReactNode }) {
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="label">{label}</label>}
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
        : hint && <p className="mt-1.5 text-xs text-forest-900/50">{hint}</p>}
    </div>
  );
}

export function Input({ label, error, hint, className, id, name, ...props }: ComponentProps<'input'> & FieldProps) {
  const fieldId = id ?? name;
  return (
    <Field {...{ label, error, hint, className }} id={fieldId}>
      <input id={fieldId} name={name} className={cn('input', error && 'border-red-400')} aria-invalid={!!error} {...props} />
    </Field>
  );
}

export function Textarea({ label, error, hint, className, id, name, ...props }: ComponentProps<'textarea'> & FieldProps) {
  const fieldId = id ?? name;
  return (
    <Field {...{ label, error, hint, className }} id={fieldId}>
      <textarea id={fieldId} name={name} rows={4} className={cn('input resize-none', error && 'border-red-400')} aria-invalid={!!error} {...props} />
    </Field>
  );
}

/** Pill switch built on a native checkbox so it works with react-hook-form's register(). */
export function Switch({ label, description, className, ...props }: ComponentProps<'input'> & { label: string; description?: string }) {
  return (
    <label className={cn('flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-forest-900/10 bg-white/70 px-4 py-3', className)}>
      <span>
        <span className="block text-sm font-semibold text-forest-900">{label}</span>
        {description && <span className="block text-xs text-forest-900/55">{description}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" {...props} />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-forest-900/15 transition peer-checked:bg-forest-700 peer-focus-visible:ring-4 peer-focus-visible:ring-lime-300/50 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}

/** Standalone on/off switch for instant actions (e.g. table rows). */
export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn('relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors outline-none focus-visible:ring-4 focus-visible:ring-lime-300/50 disabled:cursor-wait disabled:opacity-60',
        checked ? 'bg-forest-700' : 'bg-forest-900/15')}>
      <span className={cn('h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200', checked && 'translate-x-5')} />
    </button>
  );
}

/** Password input with a show/hide toggle. */
export function PasswordInput({ label, error, hint, className, id, name, ...props }: ComponentProps<'input'> & FieldProps) {
  const [visible, setVisible] = useState(false);
  const fieldId = id ?? name;
  return (
    <Field {...{ label, error, hint, className }} id={fieldId}>
      <div className="relative">
        <input id={fieldId} name={name} type={visible ? 'text' : 'password'} className={cn('input pr-12', error && 'border-red-400')} aria-invalid={!!error} {...props} />
        <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute top-1/2 right-3 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-forest-900/50 transition hover:bg-forest-900/5 hover:text-forest-900">
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </Field>
  );
}

/** Live checklist of the password policy. */
export function PasswordChecklist({ value = '' }: { value?: string }) {
  return (
    <ul className="-mt-1 flex flex-wrap gap-1.5">
      {PASSWORD_RULES.map((r) => {
        const ok = r.test(value);
        return (
          <li key={r.label} className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition', ok ? 'bg-forest-100 text-forest-700' : 'bg-forest-900/5 text-forest-900/45')}>
            <Check className={cn('h-3 w-3', !ok && 'opacity-30')} />{r.label}
          </li>
        );
      })}
    </ul>
  );
}
