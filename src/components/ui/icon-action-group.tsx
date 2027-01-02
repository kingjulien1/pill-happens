/** Shared icon-and-caption action strip for expanded notices and floating menus. */
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import styles from "./icon-action-group.module.css";

type IconActionGroupProps = ComponentProps<"div"> & {
  /** Use `compact` for a shallow, single-line menu. The default wraps larger sets. */
  density?: "regular" | "compact";
  /** Use `floating` in a portal to reproduce the layers supplied by an expanded notice. */
  surface?: "embedded" | "floating";
};

/**
 * Arranges direct button, link, or menuitem children in equal-width columns.
 * Each child owns its action and accessible name, typically an aria-hidden icon
 * followed by a visible caption. Disabled and highlighted menuitems use the
 * same paint as native controls without losing the parent menu's keyboard model.
 *
 * @param props - Native div attributes, including children, className and ref,
 * plus independent density and surface options. The default surface is translucent
 * and picks up its parent's paint. In a portal, select the floating surface to
 * supply the complete notification background beneath the same group border.
 * @returns One div. A popup primitive can render this element directly and supply
 * its role, focus handlers and positioning ref. Add a decorative arrow as a child
 * with absolute positioning. For standalone groups, pass role="group" and a name.
 *
 * @example
 * <IconActionGroup role="group" aria-label="Draft actions">
 *   <IconActionButton onClick={save}><Check aria-hidden />Save</IconActionButton>
 * </IconActionGroup>
 */
export function IconActionGroup({
  density = "regular",
  surface = "embedded",
  className,
  ...props
}: IconActionGroupProps) {
  return (
    <div
      {...props}
      data-slot="icon-action-group"
      data-density={density}
      data-surface={surface}
      className={cn(styles.group, className)}
    />
  );
}

/**
 * Renders the project's Button with defaults for an icon above a caption.
 * @param props - Standard Button props. Pass an icon and visible label as
 * children, plus the action's handler and disabled or expanded state as needed.
 * For a link, use an anchor directly inside IconActionGroup. For menu semantics
 * use the menu primitive's Item directly so it retains roving keyboard focus.
 * @returns A single Button. Its default type is "button" to avoid submitting
 * a surrounding form. The parent group supplies dimensions, tint and spacing.
 */
export function IconActionButton(props: ComponentProps<typeof Button>) {
  return <Button type="button" variant="ghost" size="icon" {...props} />;
}
