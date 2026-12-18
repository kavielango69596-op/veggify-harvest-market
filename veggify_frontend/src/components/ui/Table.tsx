import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type Column<T> = { header: string; cell: (row: T) => ReactNode; className?: string };

/** Round icon button for a row's actions column (edit, delete, approve…); add colour classes per action. */
export const rowAction = 'grid h-9 w-9 place-items-center rounded-full transition';

/** Desktop: a classic table. Phones: one card per row, with the first column as its title and the rest as label/value pairs. */
export function Table<T extends { _id: string }>({ columns, rows, onRowClick }: { columns: Column<T>[]; rows: T[]; onRowClick?: (row: T) => void }) {
  const [title, ...fields] = columns;
  return (
    <>
      <ul className="space-y-3 md:hidden">
        {rows.map((row) => (
          <li key={row._id} onClick={() => onRowClick?.(row)} className={cn('card p-4', onRowClick && 'cursor-pointer transition active:scale-[.99]')}>
            {title && <div className="mb-3 font-semibold">{title.cell(row)}</div>}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {fields.map((c) => (
                <div key={c.header} className={cn('min-w-0', !c.header && 'col-span-2 flex justify-end border-t border-forest-900/6 pt-3')}>
                  {c.header && <dt className="text-[11px] font-semibold tracking-wider text-forest-900/45 uppercase">{c.header}</dt>}
                  <dd className="mt-0.5 break-words">{c.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <div className="card hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-forest-900/[.03] text-xs tracking-wider text-forest-900/55 uppercase">
              <tr>{columns.map((c) => <th key={c.header} className={cn('px-5 py-3.5 font-semibold', c.className)}>{c.header}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-forest-900/6">
              {rows.map((row) => (
                <tr key={row._id} onClick={() => onRowClick?.(row)} className={cn('transition hover:bg-lime-50/60', onRowClick && 'cursor-pointer')}>
                  {columns.map((c) => <td key={c.header} className={cn('px-5 py-3.5 align-middle', c.className)}>{c.cell(row)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  const btn = 'grid h-10 w-10 place-items-center rounded-full bg-white/80 transition hover:bg-white disabled:opacity-40';
  return (
    <div className="mt-6 flex items-center justify-center gap-3">
      <button className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
      <span className="text-sm font-semibold text-forest-900/70">Page {page} of {pages}</span>
      <button className={btn} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}
