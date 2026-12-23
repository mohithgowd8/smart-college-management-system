import React, { useMemo, useState } from 'react';
import { Search, ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState } from './StatCard';

export interface ColumnDef<T> {
  key: string;
  label: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T extends { id: string }> {
  rows: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  searchKeys?: Array<(row: T) => string | number | null | undefined>;
  toolbarExtra?: React.ReactNode;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  searchPlaceholder = 'Search records...',
  searchKeys,
  toolbarExtra,
  pageSize = 8,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria, or add a new record.',
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let result = rows;
    if (q && searchKeys && searchKeys.length > 0) {
      result = rows.filter((r) =>
        searchKeys.some((fn) => String(fn(r) ?? '').toLowerCase().includes(q)),
      );
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col) {
        result = [...result].sort((a, b) => {
          const av = col.sortValue ? col.sortValue(a) : (a as Record<string, unknown>)[col.key];
          const bv = col.sortValue ? col.sortValue(b) : (b as Record<string, unknown>)[col.key];
          const cmp =
            typeof av === 'number' && typeof bv === 'number'
              ? av - bv
              : String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true });
          return sortDir === 'asc' ? cmp : -cmp;
        });
      }
    }
    return result;
  }, [rows, search, searchKeys, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  return (
    <div>
      {(searchKeys?.length || toolbarExtra) && (
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E7E9ED] bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-3">
          {searchKeys?.length ? (
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-[#7B8490] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-[#E7E9ED] bg-white pl-9 pr-3 py-2 text-sm text-[#252A31] placeholder:text-[#9AA2AC] focus:outline-none focus:ring-2 focus:ring-[#16866A]/20 focus:border-[#16866A] transition-colors"
              />
            </div>
          ) : <div />}
          {toolbarExtra && <div className="flex items-center gap-2 flex-wrap">{toolbarExtra}</div>}
        </div>
      )}

      {paginated.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F8FA] border-b border-[#E7E9ED]">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 sm:px-5 py-3 text-[11px] font-semibold text-[#7B8490] uppercase tracking-[0.05em] whitespace-nowrap ${col.className || ''}`}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-[#252A31] transition-colors cursor-pointer"
                      >
                        {col.label}
                        {sortKey === col.key ? (
                          sortDir === 'asc' ? <ArrowUp className="h-3 w-3 text-[#16866A]" /> : <ArrowDown className="h-3 w-3 text-[#16866A]" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-45" />
                        )}
                      </button>
                    ) : col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F3]">
              {paginated.map((row) => (
                <tr key={row.id} className="hover:bg-[#F7F8FA]/80 transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 sm:px-5 py-3.5 text-sm text-[#252A31] align-middle ${col.className || ''}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="px-4 sm:px-5 py-3 border-t border-[#E7E9ED] flex flex-wrap items-center justify-between gap-2 text-xs text-[#7B8490]">
          <span>
            Showing <strong className="text-[#252A31]">{(currentPage - 1) * pageSize + 1}</strong>–
            <strong className="text-[#252A31]">{Math.min(currentPage * pageSize, filtered.length)}</strong> of{' '}
            <strong className="text-[#252A31]">{filtered.length}</strong> records
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-[#E7E9ED] bg-white hover:bg-[#F7F8FA] text-[#252A31] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2.5 font-medium text-[#252A31]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-[#E7E9ED] bg-white hover:bg-[#F7F8FA] text-[#252A31] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
