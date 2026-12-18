import { useCallback, useRef, useState, type KeyboardEvent, type Ref } from 'react';
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, dateKey, formatDate } from '@/lib/utils';
import { Field, type FieldProps } from './Field';
import { Popover } from './Popover';

type PickerProps<T> = FieldProps & {
  id?: string; name?: string; value?: string; onChange: (value: T) => void; onBlur?: () => void;
  placeholder?: string; disabled?: boolean; 'aria-label'?: string; ref?: Ref<HTMLButtonElement>;
};

const triggerClass = (open: boolean, error?: string, empty?: boolean) =>
  cn('input flex items-center justify-between gap-2 text-left', empty && 'text-forest-900/40', error && 'border-red-400', open && 'border-forest-500 ring-4 ring-lime-300/40');

/** Open/close state shared by the pickers; closing reports a blur to react-hook-form, whose ref is forwarded for focus-on-error. */
function usePicker(onBlur?: () => void, ref?: Ref<HTMLButtonElement>) {
  const anchor = useRef<HTMLButtonElement>(null);
  const setAnchor = (el: HTMLButtonElement | null) => {
    anchor.current = el;
    if (typeof ref === 'function') ref(el); else if (ref) ref.current = el;
  };
  const [open, setOpen] = useState(false);
  const close = useCallback(() => { setOpen(false); onBlur?.(); }, [onBlur]);
  const finish = () => { close(); anchor.current?.focus(); };
  return { anchor, setAnchor, open, setOpen, close, finish };
}

type Option<T extends string = string> = { value: T; label: string };

/** Styled listbox replacing the native <select>; full keyboard support (arrows, Enter, Home/End, Escape). */
export function Select<T extends string = string>({ label, error, hint, className, id, name, value = '', onChange, onBlur, options, placeholder, disabled, 'aria-label': ariaLabel, ref }:
  PickerProps<T> & { options: Option<T>[] }) {
  const { anchor, setAnchor, open, setOpen, close, finish } = usePicker(onBlur, ref);
  const items = placeholder ? [{ value: '' as T, label: placeholder }, ...options] : options;
  const current = items.findIndex((o) => o.value === value);
  const [active, setActive] = useState(0);
  const show = () => { setActive(Math.max(0, current)); setOpen(true); };
  const choose = (v: T) => { onChange(v); finish(); };

  const onKeyDown = (e: KeyboardEvent) => {
    const keys: Record<string, () => void> = open
      ? { ArrowDown: () => setActive((i) => Math.min(items.length - 1, i + 1)), ArrowUp: () => setActive((i) => Math.max(0, i - 1)),
        Home: () => setActive(0), End: () => setActive(items.length - 1), Enter: () => choose(items[active]!.value), ' ': () => choose(items[active]!.value) }
      : { ArrowDown: show, ArrowUp: show, Enter: show, ' ': show };
    if (keys[e.key]) { e.preventDefault(); keys[e.key]!(); }
    else if (e.key === 'Tab') close();
  };

  const fieldId = id ?? name;
  return (
    <Field {...{ label, error, hint, className }} id={fieldId}>
      <button ref={setAnchor} id={fieldId} type="button" disabled={disabled} aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open}
        onClick={() => (open ? close() : show())} onKeyDown={onKeyDown} className={triggerClass(open, error, !value)}>
        <span className="truncate">{items[current]?.label ?? placeholder ?? 'Select'}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-forest-900/50 transition', open && 'rotate-180')} />
      </button>
      <Popover anchor={anchor} open={open} onClose={close} matchWidth className="min-w-48">
        <ul role="listbox" className="max-h-64 overflow-y-auto">
          {items.map((o, i) => (
            <li key={o.value || 'placeholder'} role="option" aria-selected={o.value === value} onPointerEnter={() => setActive(i)} onClick={() => choose(o.value)}
              className={cn('flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm whitespace-nowrap transition-colors',
                i === active && 'bg-lime-50', o.value === value ? 'font-semibold text-forest-800' : 'text-forest-900/75', !o.value && 'text-forest-900/45')}>
              {o.label}{o.value === value && <Check className="h-4 w-4 shrink-0 text-forest-600" />}
            </li>
          ))}
        </ul>
      </Popover>
    </Field>
  );
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const parseKey = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y!, m! - 1, d!); };
const monthOf = (key?: string) => { const d = key ? parseKey(key) : new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); };
const NAV_BTN = 'grid h-8 w-8 place-items-center rounded-full transition hover:bg-forest-900/5 disabled:opacity-25';

/** Calendar date picker replacing <input type="date">; value is a local "YYYY-MM-DD" key. */
export function DatePicker({ label, error, hint, className, id, name, value = '', onChange, onBlur, min, max, placeholder = 'Select a date', disabled, ref }:
  PickerProps<string> & { min?: string; max?: string }) {
  const { anchor, setAnchor, open, setOpen, close, finish } = usePicker(onBlur, ref);
  const [view, setView] = useState(() => monthOf(value));
  const y = view.getFullYear(), m = view.getMonth();
  const today = dateKey(new Date());
  const allowed = (key: string) => (!min || key >= min) && (!max || key <= max);
  const cells = [
    ...Array<null>(new Date(y, m, 1).getDay()).fill(null),
    ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => dateKey(new Date(y, m, i + 1))),
  ];
  const pick = (key: string) => { onChange(key); finish(); };
  const toggle = () => { if (open) return close(); setView(monthOf(value)); setOpen(true); };

  const fieldId = id ?? name;
  return (
    <Field {...{ label, error, hint, className }} id={fieldId}>
      <button ref={setAnchor} id={fieldId} type="button" disabled={disabled} aria-haspopup="dialog" aria-expanded={open} onClick={toggle} className={triggerClass(open, error, !value)}>
        <span className="truncate">{value ? formatDate(parseKey(value).toISOString()) : placeholder}</span>
        <CalendarDays className="h-4 w-4 shrink-0 text-forest-900/50" />
      </button>
      <Popover anchor={anchor} open={open} onClose={close} panelWidth={296} className="p-3">
        <div role="dialog" aria-label="Choose a date">
          <div className="flex items-center justify-between">
            <button type="button" className={NAV_BTN} onClick={() => setView(new Date(y, m - 1, 1))} disabled={!!min && dateKey(new Date(y, m, 0)) < min} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
            <p className="font-display text-base font-semibold">{view.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
            <button type="button" className={NAV_BTN} onClick={() => setView(new Date(y, m + 1, 1))} disabled={!!max && dateKey(new Date(y, m + 1, 1)) > max} aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((d) => <span key={d} className="py-1 text-[11px] font-bold tracking-wide text-forest-900/40 uppercase">{d}</span>)}
            {cells.map((key, i) => key === null ? <span key={`blank-${i}`} /> : (
              <button key={key} type="button" disabled={!allowed(key)} onClick={() => pick(key)} aria-pressed={key === value} aria-label={formatDate(parseKey(key).toISOString())}
                className={cn('h-9 rounded-xl text-sm font-medium transition disabled:cursor-not-allowed disabled:text-forest-900/20',
                  key === value ? 'bg-forest-800 font-bold text-white' : 'hover:bg-lime-100', key === today && key !== value && 'font-bold text-forest-700 ring-1 ring-forest-600/40 ring-inset')}>
                {Number(key.slice(8))}
              </button>
            ))}
          </div>
          {allowed(today) && (
            <div className="mt-3 border-t border-forest-900/8 pt-2.5">
              <button type="button" onClick={() => pick(today)} className="rounded-full px-2 py-1 text-xs font-bold text-forest-700 hover:bg-lime-50">Today</button>
            </div>
          )}
        </div>
      </Popover>
    </Field>
  );
}
