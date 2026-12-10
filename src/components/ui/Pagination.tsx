"use client";

import Image from "next/image";
import { SelectInput } from "@/components/form/SelectInput";
import { useId } from "react";

export const PAGE_SIZE_OPTIONS = [5, 10, 20] as const;

export interface PaginationProps {
  page: number;
  pageCount: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

/** Callback-driven pagination for client lists; looks the same as LinkPagination, which uses URLs. */
const ARROW_BUTTON =
  "flex size-11 items-center justify-center rounded-xl hover:bg-page active:bg-border disabled:opacity-30 disabled:hover:bg-transparent";

export function Pagination({
  page,
  pageCount,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const sizeId = useId();

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
      <div className="flex items-center gap-2">
        <SelectInput
          id={sizeId}
          compact
          listClassName="top-auto bottom-full mt-0 mb-2 min-w-24"
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          className="w-[4.5rem]"
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </SelectInput>
        <label htmlFor={sizeId}>per halaman</label>
      </div>

      <nav aria-label="Halaman" className="flex items-center gap-1">
        <span
          className="flex size-8 items-center justify-center rounded-lg bg-secondary-strong font-semibold text-on-secondary"
          aria-current="page"
        >
          {page}
        </span>
        <span>dari {pageCount} halaman</span>
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Halaman sebelumnya"
          className={ARROW_BUTTON}
        >
          <Image src="/icons/page-prev.svg" alt="" width={20} height={20} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          aria-label="Halaman berikutnya"
          className={`${ARROW_BUTTON} -ml-2`}
        >
          <Image src="/icons/page-next.svg" alt="" width={20} height={20} />
        </button>
      </nav>
    </div>
  );
}
