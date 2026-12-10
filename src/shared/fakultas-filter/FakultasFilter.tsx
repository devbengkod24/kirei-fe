"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useId, useTransition } from "react";
import { FilterSelect } from "@/components/form/FilterSelect";
import type { Fakultas } from "@/types/fakultas";
import { FAKULTAS_PARAM } from "./fakultasScope";

export interface FakultasFilterProps {
  options: Fakultas[];
  /** Current faculty id from the URL, or null for all faculties. */
  value: string | null;
}

/** Faculty filter kept in the URL (`?fakultas=`), so the page and its links share it. */
export function FakultasFilter({ options, value }: FakultasFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const id = useId();

  const change = (next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next) params.set(FAKULTAS_PARAM, next);
    else params.delete(FAKULTAS_PARAM);
    // A different faculty has different pages of results.
    params.delete("halaman");
    const query = params.toString();
    startTransition(() =>
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      }),
    );
  };

  return (
    <div className="flex w-full items-center gap-2 sm:w-auto">
      <label htmlFor={id} className="text-xs whitespace-nowrap text-primary">
        Fakultas
      </label>
      {/* The list hangs from this box and spans its width. */}
      <div
        className="relative min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 sm:w-60 sm:flex-none"
        aria-busy={pending || undefined}
      >
        <FilterSelect
          id={id}
          value={value ?? ""}
          options={[
            { value: "", label: "Semua fakultas" },
            ...options.map((fakultas) => ({
              value: fakultas.id,
              label: fakultas.name,
            })),
          ]}
          onChange={change}
        />
      </div>
    </div>
  );
}
