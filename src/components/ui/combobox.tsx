"use client";

import { Combobox as Primitive } from "@base-ui/react/combobox";
import { ChevronDown, Check } from "lucide-react";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { Input } from "./input";
import { cn } from "@/lib/utils";

export const Combobox = Primitive.Root;
export const ComboboxList = Primitive.List;
export const ComboboxEmpty = Primitive.Empty;

export function ComboboxField({
  children,
  label,
  leading,
  trailing,
  ...props
}: ComponentProps<typeof Input> & {
  label: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  children: ReactNode;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  return (
    <div ref={anchor} className="relative min-w-0">
      {leading && <span className="pointer-events-none absolute inset-y-0 left-2 z-1 grid place-items-center">{leading}</span>}
      {trailing && <span className="pointer-events-none absolute inset-y-0 right-9 z-1 grid place-items-center">{trailing}</span>}
      <Primitive.Input
        render={<Input {...props} className={cn("pr-9", props.className)} />}
      />
      <Primitive.Trigger
        type="button"
        aria-label={label}
        className="absolute inset-y-0 right-0 grid w-9 place-items-center text-muted-foreground"
      >
        <ChevronDown size={16} aria-hidden />
      </Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Positioner
          anchor={anchor}
          sideOffset={4}
          collisionPadding={8}
          className="isolate z-[110]"
        >
          <Primitive.Popup className="w-(--anchor-width) max-h-(--available-height) overflow-y-auto rounded-xl border border-input bg-popover p-1 text-sm text-popover-foreground shadow-lg">
            {children}
          </Primitive.Popup>
        </Primitive.Positioner>
      </Primitive.Portal>
    </div>
  );
}

export function ComboboxItem({
  children,
  ...props
}: ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item
      {...props}
      className="flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 data-highlighted:bg-accent data-highlighted:text-accent-foreground"
    >
      {children}
      <Primitive.ItemIndicator>
        <Check size={14} aria-hidden />
      </Primitive.ItemIndicator>
    </Primitive.Item>
  );
}
