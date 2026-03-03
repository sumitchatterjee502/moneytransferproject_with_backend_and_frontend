'use client';
import { usePathname, useRouter } from 'next/navigation';
import React from 'react';

export type Column<T> = {
  key: keyof T | string;                    // accessor key (can be dotted path like 'meta.createdAt')
  header: React.ReactNode;                  // header label / node
  widthClass?: string;                      // optional Tailwind width (e.g., 'w-40')
  className?: string;                       // optional cell class
  render?: (row: T, rowIndex: number) => React.ReactNode; // custom cell renderer
  accessor?: (row: T) => React.ReactNode;  // alternative accessor (if not using key)
  sortable?: boolean;                       // optional future-proofing
};

export type PageChange = (page: number) => void;
export type LimitChange = (limit: number) => void;

export type DataTableProps<T> = {
  title?: React.ReactNode;
  columns: Column<T>[];
  data: T[];
  /** total number of rows on the server (for pagination) */
  total?: number;
  /** current page (1-based) */
  page?: number;
  /** page size */
  limit?: number;
  /** Loading state for fetches */
  loading?: boolean;
  /** Placeholder when no rows */
  emptyMessage?: string;
  /** Called when page changes (1-based) */
  onPageChange?: PageChange;
  /** Called when limit (page size) changes */
  onLimitChange?: LimitChange;
  /** Optional toolbar (e.g., search box, filters) */
  toolbar?: React.ReactNode;
  /** Optional right-side actions area (buttons, etc.) */
  actions?: React.ReactNode;
  /** Optional footer node (extra info) */
  footer?: React.ReactNode;
  /** Classnames */
  className?: string;
  /** Table id for a11y */
  id?: string;
  userId?: string
  rowActions?: (row: T) => React.ReactNode;   // ✅ NEW
  actionsHeader?: React.ReactNode;
};

function classNames(...xs: Array<string | undefined | false>) {
  return xs.filter(Boolean).join(' ');
}

export default function DashboardListing<T extends { id?: string | number }>({
  title,
  columns,
  data,
  total,
  page = 1,
  limit = 10,
  loading,
  emptyMessage = 'No data found',
  onPageChange,
  onLimitChange,
  toolbar,
  actions,
  footer,
  className,
  id,
  rowActions,
  actionsHeader = "Actions",
}: DataTableProps<T>) {
  const hasPrev = page > 1;
  const pageCount = total && limit ? Math.max(1, Math.ceil(total / limit)) : undefined;
  const hasNext = pageCount ? page < pageCount : true; // allow Next if unknown total
  console.log("abc", data)
  const pathname = usePathname()
  const router = useRouter()

  const handleRedirect = (id: any) => {
    if (pathname === "/admin/operator-management") {
      router.push(`/admin/listing-details/${id}`)
    }

  }

  return (
    <section className="p-4 lg:p-6 space-y-6 w-full" id={id}>
      <div className="bg-white rounded-2xl shadow-md border border-[#E5E4F1] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-[#E5E4F1] bg-[#F9F9FC] flex flex-wrap flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            {title ? (
              <h2 className="text-[18px] font-semibold text-[#5B2E91]">{title}</h2>
            ) : null}
          </div>
          <div className="flex flex-col md:flex-row gap-2 items-stretch md:items-center">
            {toolbar}
            {actions}
          </div>
        </div>

        {/* Table */}
        <div className="relative">
          {/* Loading overlay */}
          {loading ? (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex items-center justify-center z-10">
              <div className="animate-spin inline-block size-6 border-[3px] border-current border-t-transparent text-[#5B2E91] rounded-full" />
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-[3000px] lg:w-full text-left text-sm text-[#444]">
              <thead className="bg-[#F4F1FA] text-[#5B2E91] text-sm uppercase">
                <tr>
                  {columns.map((c, i) => (
                    <th key={i} className={classNames('px-2 py-3 font-semibold whitespace-nowrap', c.widthClass)}>
                      {c.header}
                    </th>
                  ))}
                  {/* 👇 NEW header cell if actions are provided */}
                  {rowActions ? (
                    <th className="px-2 py-3 font-semibold w-56 whitespace-nowrap">{actionsHeader}</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {data && data.length > 0 ? (
                  data.map((row, rowIndex) => (

                    <tr
                      key={(row.id ?? rowIndex) as React.Key} className="hover:bg-[#F8F5FF] transition border-b">
                      {columns.map((c, ci) => {
                        const content = c.render
                          ? c.render(row, rowIndex)
                          : c.accessor
                            ? c.accessor(row)
                            : (c.key in (row as any)
                              ? (row as any)[c.key as string]
                              : undefined);
                        return (
                          // <td key={ci} className={classNames('px-2 py-4', c.className)}
                          //   onClick={() => {
                          //     const r = row as any;
                          //     handleRedirect(r.userId)
                          //   }} >
                          //   {content as React.ReactNode}
                          // </td>
                          <td key={ci} className={classNames('px-2 py-4', c.className)}>
                            {content as React.ReactNode}
                          </td>
                        );
                      })}
                      {rowActions ? (
                        <td className="px-2 py-4">
                          {rowActions(row)}
                        </td>
                      ) : null}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={columns.length} className="px-6 py-10 text-center text-gray-500">
                      {emptyMessage}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer: pagination + page size */}
        <div className="p-4 border-t border-[#E5E4F1] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <select
              className="border rounded-lg px-3 py-2"
              value={limit}
              onChange={(e) => onLimitChange?.(Number(e.target.value))}
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
            {footer}
          </div>

          <div className="flex items-center gap-2">
            <button
              className="px-3 py-2 rounded-lg border disabled:opacity-50"
              disabled={!hasPrev}
              onClick={() => onPageChange?.(Math.max(1, page - 1))}
            >
              Prev
            </button>
            <span className="px-2">
              Page {page}
              {pageCount ? ` / ${pageCount}` : ''}
            </span>
            <button
              className="px-3 py-2 rounded-lg border disabled:opacity-50"
              disabled={!hasNext}
              onClick={() => onPageChange?.(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
