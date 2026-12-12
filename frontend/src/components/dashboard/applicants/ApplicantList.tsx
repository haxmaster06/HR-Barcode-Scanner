'use client';

import { AnimatePresence, motion } from 'framer-motion';
import clsx from 'clsx';
import StatusPill from '@/components/ui/StatusPill';
import Skeleton from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import Button from '@/components/ui/Button';
import { springSnappy, springSoft } from '@/lib/motion';
import { GENDER_LABELS } from './ApplicantFilterFields';
import ApplicantAvatar from './ApplicantAvatar';
import ScoreMeter from './ScoreMeter';
import { isScored, relativeDate, type Applicant, type SortColumn } from './types';

interface Props {
  applicants: Applicant[];
  loading: boolean;
  selectedId: number | null;
  onSelect: (id: number) => void;
  checked: Set<number>;
  onCheckedChange: (next: Set<number>) => void;
  sortColumn: SortColumn | null;
  sortDirection: 'asc' | 'desc';
  onSort: (column: SortColumn) => void;
  pagination: { total: number; last_page: number; per_page: number } | null;
  currentPage: number;
  onPageChange: (page: number) => void;
  hasFilters: boolean;
  onResetFilters: () => void;
}

/** Kolom tabel desktop: centang | pelamar | profil | skor | status */
const COLS = 'md:grid md:grid-cols-[2.75rem_minmax(0,1fr)_10rem_8rem_7.5rem] md:items-center';

function SortHeader({ column, label, active, direction, onSort, className }: {
  column: SortColumn; label: string; active: boolean; direction: 'asc' | 'desc'; onSort: (c: SortColumn) => void; className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onSort(column)}
      className={clsx('group inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider transition-colors', active ? 'text-primary' : 'text-on-surface-variant hover:text-primary', className)}
      aria-label={`Urutkan berdasarkan ${label}`}
    >
      {label}
      <span className={clsx('material-symbols-outlined text-[15px] transition-transform', active ? '' : 'opacity-30 group-hover:opacity-70', active && direction === 'desc' && 'rotate-180')}>
        {active ? 'arrow_upward' : 'unfold_more'}
      </span>
    </button>
  );
}

export default function ApplicantList(props: Props) {
  const { applicants, loading, selectedId, onSelect, checked, onCheckedChange, sortColumn, sortDirection, onSort, pagination, currentPage, onPageChange, hasFilters, onResetFilters } = props;

  const allChecked = applicants.length > 0 && applicants.every((a) => checked.has(a.id));
  const toggleAll = () => {
    const next = new Set(checked);
    applicants.forEach((a) => (allChecked ? next.delete(a.id) : next.add(a.id)));
    onCheckedChange(next);
  };
  const toggleOne = (id: number) => {
    const next = new Set(checked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onCheckedChange(next);
  };

  const sortProps = { direction: sortDirection, onSort };
  const from = pagination ? (currentPage - 1) * pagination.per_page + 1 : 0;
  const to = pagination ? Math.min(currentPage * pagination.per_page, pagination.total) : 0;

  return (
    <div className="relative rounded-2xl bg-white shadow-float">
      {/* Indikator memuat ulang (data lama tetap terlihat) */}
      <AnimatePresence>
        {loading && applicants.length > 0 && (
          <motion.div
            className="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden rounded-t-2xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div className="absolute inset-y-0 w-1/3 bg-primary" animate={{ x: ['-100%', '300%'] }} transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header tabel (desktop) / header ringkas (HP) */}
      <div className={clsx('sticky top-16 z-[5] flex items-center gap-3 rounded-t-2xl border-b border-outline-variant/30 bg-white/95 px-3 py-2.5 backdrop-blur md:px-0', COLS)}>
        <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center md:mx-auto">
          <input type="checkbox" checked={allChecked} onChange={toggleAll} className="h-4 w-4 cursor-pointer rounded accent-primary" aria-label="Pilih semua di halaman ini" />
        </label>
        <div className="flex flex-1 items-center gap-4 md:contents">
          <SortHeader column="name" label="Pelamar" active={sortColumn === 'name'} {...sortProps} />
          <span className="hidden text-[11px] font-bold uppercase tracking-wider text-on-surface-variant md:block">Profil</span>
          <SortHeader column="score" label="Skor" active={sortColumn === 'score'} {...sortProps} className="ml-auto md:ml-0" />
          <SortHeader column="status" label="Status" active={sortColumn === 'status'} {...sortProps} className="max-md:hidden" />
        </div>
        <SortHeader column="created_at" label="Terbaru" active={sortColumn === 'created_at'} {...sortProps} className="md:hidden" />
      </div>

      {/* Isi */}
      {loading && applicants.length === 0 ? (
        <div className="space-y-1 p-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-1 py-2.5">
              <Skeleton className="h-10 w-10" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-2/5" />
                <Skeleton className="h-3 w-3/5" />
              </div>
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : applicants.length === 0 ? (
        <EmptyState
          icon="person_search"
          title="Tidak ada pelamar yang cocok"
          description={hasFilters ? 'Coba longgarkan filter atau ubah kata kunci pencarian.' : 'Pelamar baru akan muncul di sini begitu ada yang mendaftar.'}
          action={hasFilters ? <Button variant="secondary" icon="restart_alt" onClick={onResetFilters}>Reset filter</Button> : undefined}
        />
      ) : (
        <ul className="p-1.5 md:p-2">
          <AnimatePresence initial={false} mode="popLayout">
            {applicants.map((app, i) => {
              const selected = selectedId === app.id;
              const isChecked = checked.has(app.id);
              const meta = [app.education, app.gender ? GENDER_LABELS[app.gender] : null].filter(Boolean).join(' · ');
              return (
                <motion.li
                  key={app.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0, transition: { ...springSoft, delay: Math.min(i, 12) * 0.03 } }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
                  transition={springSnappy}
                  onClick={() => onSelect(app.id)}
                  className={clsx(
                    'group relative flex cursor-pointer items-center gap-3 rounded-xl py-2.5 pr-3 transition-colors md:py-3 md:pr-2',
                    COLS,
                    selected ? 'bg-primary/[0.06]' : isChecked ? 'bg-error/[0.04]' : 'hover:bg-primary/[0.03]',
                  )}
                >
                  {selected && <motion.span layoutId="applicant-selected-bar" transition={springSnappy} className="absolute inset-y-2 left-0 w-1 rounded-full bg-primary" />}

                  <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center md:mx-auto" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={isChecked} onChange={() => toggleOne(app.id)} className="h-4 w-4 cursor-pointer rounded accent-primary" aria-label={`Pilih ${app.name}`} />
                  </label>

                  {/* Pelamar */}
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <ApplicantAvatar applicant={app} />
                    <div className="min-w-0 flex-1">
                      <p className={clsx('truncate text-[15px] md:text-sm', selected ? 'font-extrabold text-primary' : 'font-bold text-on-surface')}>{app.name}</p>
                      <p className="truncate text-[13px] text-on-surface-variant md:text-sm">{app.campaign?.title || 'Umum'}</p>
                      <p className="mt-0.5 truncate text-xs text-outline md:text-[11px]">
                        {meta && <span className="font-semibold text-on-surface-variant md:hidden">{meta} · </span>}
                        {relativeDate(app.created_at)}
                      </p>
                    </div>
                  </div>

                  {/* Profil (desktop) */}
                  <p className="hidden truncate text-sm text-on-surface md:block">
                    {app.education || '-'}
                    {app.gender && GENDER_LABELS[app.gender] && <span className="block text-[11px] text-on-surface-variant">{GENDER_LABELS[app.gender]}</span>}
                  </p>

                  {/* Skor + status: bertumpuk di HP, kolom di desktop */}
                  <div className="flex shrink-0 flex-col items-end gap-1.5 md:contents">
                    {isScored(app) ? <ScoreMeter score={app.score} /> : <span className="text-xs font-semibold text-outline" title="Skor dinonaktifkan">Tanpa skor</span>}
                    <StatusPill status={app.status} />
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {/* Paginasi */}
      {pagination && pagination.last_page > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-outline-variant/30 px-4 py-3">
          <p className="text-xs text-on-surface-variant">
            <span className="font-bold text-on-surface tabular-nums">{from}–{to}</span> dari <span className="font-bold text-on-surface tabular-nums">{pagination.total}</span>
          </p>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage === 1}
              onClick={() => onPageChange(currentPage - 1)}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant transition-colors hover:bg-primary/5 hover:text-primary disabled:opacity-30"
              aria-label="Halaman sebelumnya"
            >
              <span className="material-symbols-outlined">chevron_left</span>
            </button>
            <span className="px-2 text-sm font-semibold tabular-nums md:hidden">{currentPage} / {pagination.last_page}</span>
            <div className="hidden items-center gap-1 md:flex">
              {Array.from({ length: pagination.last_page }, (_, i) => i + 1).map((n) => {
                const far = pagination.last_page > 7 && n !== 1 && n !== pagination.last_page && Math.abs(n - currentPage) > 1;
                if (far) return Math.abs(n - currentPage) === 2 ? <span key={n} className="px-1 text-outline">…</span> : null;
                return (
                  <button
                    key={n}
                    onClick={() => onPageChange(n)}
                    aria-current={currentPage === n ? 'page' : undefined}
                    className={clsx('relative h-9 min-w-9 rounded-lg px-2 text-sm font-bold tabular-nums transition-colors', currentPage === n ? 'text-on-primary' : 'text-on-surface-variant hover:bg-primary/5')}
                  >
                    {currentPage === n && <motion.span layoutId="applicant-page" transition={springSnappy} className="absolute inset-0 rounded-lg bg-primary shadow-md shadow-primary/25" />}
                    <span className="relative">{n}</span>
                  </button>
                );
              })}
            </div>
            <button
              disabled={currentPage === pagination.last_page}
              onClick={() => onPageChange(currentPage + 1)}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant transition-colors hover:bg-primary/5 hover:text-primary disabled:opacity-30"
              aria-label="Halaman berikutnya"
            >
              <span className="material-symbols-outlined">chevron_right</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
