"use client";

import { Plus } from "lucide-react";

import { cn } from "cn";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function OptionSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled,
  invalid,
  id,
  className,
  action,
}: {
  value: string;
  onChange: (value: string) => void;
  options: readonly (string | { value: string; label: string })[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
  className?: string;
  action?: { label: string; onSelect: () => void };
}) {
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} className={cn("w-full", className)} aria-invalid={invalid}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" className="z-[80]">
        {options.map((option) => {
          const choice = typeof option === "string" ? { value: option, label: option } : option;
          return (
            <SelectItem key={choice.value} value={choice.value}>
              {choice.label}
            </SelectItem>
          );
        })}
        {action ? (
          <>
            {options.length > 0 ? <SelectSeparator className="mx-0 my-1" /> : null}
            <button
              type="button"
              className="flex w-full items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-sm font-medium text-primary hover:bg-muted"
              onPointerDown={(event) => event.preventDefault()}
              onClick={action.onSelect}
            >
              <Plus className="size-4" />
              {action.label}
            </button>
          </>
        ) : null}
      </SelectContent>
    </Select>
  );
}
