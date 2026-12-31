"use client";

import { ChevronDown } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { ENQUIRY_TEMPERATURES, type EnquiryTemperature } from "@/lib/types";
import { temperaturePillClass } from "@/lib/lead-temperature";

export function EnquiryTemperaturePill({
  value,
  disabled,
  onPick,
}: {
  value: EnquiryTemperature | "";
  disabled?: boolean;
  onPick?: (temperature: EnquiryTemperature) => void;
}) {
  const label = value || "Set temp";
  const body = (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        temperaturePillClass(value),
        onPick && !disabled && "cursor-pointer hover:opacity-90",
      )}
    >
      {label}
      {onPick && !disabled ? <ChevronDown className="size-3 opacity-70" aria-hidden /> : null}
    </span>
  );

  if (!onPick || disabled) return body;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {body}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {ENQUIRY_TEMPERATURES.map((option) => (
          <DropdownMenuItem key={option} onClick={() => onPick(option)}>
            <span className={cn("mr-2 size-2 rounded-full border", temperaturePillClass(option))} />
            {option}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}