"use client";
import type { ListFilter } from "lucide-react";
import {
  ChoiceMenuHeader,
  ChoiceOptionContent,
} from "@/components/ui/choice-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import styles from "./medication-picker.module.css";

export function PickerSelect<T extends string>({
  label,
  Icon,
  choices,
  value,
  onChange,
}: {
  label: string;
  Icon: typeof ListFilter;
  choices: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <Select
      items={choices}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <SelectTrigger
        aria-label={label}
        size="sm"
        className={styles.selectField}
      >
        <Icon aria-hidden />
        <span className={styles.fieldLabel}>
          <small>{label}</small>
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="start"
        data-choice-menu="library-filter"
        sideOffset={6}
        className={styles.menu}
      >
        <ChoiceMenuHeader title={label} count={choices.length} />
        {choices.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            label={item.label}
            data-choice-option
            data-current={item.value === value || undefined}
          >
            <ChoiceOptionContent
              icon={<Icon size={15} aria-hidden />}
              label={item.label}
              current={item.value === value}
            />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
