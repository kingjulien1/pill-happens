"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export const labelTypography = "text-[13px] leading-5 font-semibold";

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        labelTypography,
        "flex items-center gap-1.5 select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
