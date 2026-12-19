import type { ReactNode } from "react";

/** Paired readings align at either edge across all collection pages. */
export function LibrarySummary({
  title,
  value,
  detail,
  detailValue,
}: {
  title: string;
  value: ReactNode;
  detail: ReactNode;
  detailValue: ReactNode;
}) {
  return (
    <header className="my-4 grid gap-2 px-1" data-library-summary>
      <div className="flex items-center justify-between gap-3 text-[17.5px] font-[740] leading-tight">
        <h2 className="font-[inherit]">{title}</h2>
        <span className="text-right tabular-nums">{value}</span>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs font-medium text-muted-foreground">
        <span>{detail}</span>
        <span className="text-right tabular-nums">{detailValue}</span>
      </div>
    </header>
  );
}
