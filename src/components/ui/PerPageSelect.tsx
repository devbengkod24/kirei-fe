"use client";

import { SelectInput } from "@/components/form/SelectInput";
import { usePathname, useRouter } from "next/navigation";
import { useId } from "react";

export interface PerPageSelectProps {
  value: number;
  options: readonly number[];
  /** The current search params minus page and page size, kept when the size changes. */
  baseParams: Record<string, string>;
  /** Search param that holds the page size. */
  paramName: string;
}

/** Page size picker. Changing it goes back to page 1 by dropping the page param. */
export function PerPageSelect({
  value,
  options,
  baseParams,
  paramName,
}: PerPageSelectProps) {
  const router = useRouter();
  const pathname = usePathname();
  const id = useId();

  const onChange = (next: number) => {
    const params = new URLSearchParams(baseParams);
    params.set(paramName, String(next));
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="flex items-center gap-2 text-xs">
      <SelectInput
        id={id}
        compact
        listClassName="top-auto bottom-full mt-0 mb-2 min-w-24"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-[4.5rem]"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </SelectInput>
      <label htmlFor={id}>per halaman</label>
    </div>
  );
}
