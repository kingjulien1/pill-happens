"use client";
import { ToggleGroup as Primitive } from "@base-ui/react/toggle-group";
import { Toggle } from "./toggle";

export function ToggleGroup<Value extends string>(
  props: Primitive.Props<Value>,
) {
  return <Primitive data-slot="toggle-group" {...props} />;
}
export { Toggle as ToggleGroupItem };
