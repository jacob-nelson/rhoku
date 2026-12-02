"use client";

import { useState } from "react";
import { CalendarIcon, ChevronDownIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { isoDate, periodBounds, type Period } from "@/lib/dates";
import { cn } from "@/lib/utils";

const PRESETS: { id: Exclude<Period, "custom">; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "all", label: "All dates" },
];

export function PeriodFilter({
  period,
  from,
  to,
  onPeriod,
  onFrom,
  onTo,
}: {
  period: Period;
  from: string;
  to: string;
  onPeriod: (period: Period) => void;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>();
  const [month, setMonth] = useState<Date>(() => new Date());
  const label = periodLabel(period, from, to);

  function show(next: boolean) {
    if (next) {
      const range = selectionFor(period, from, to);
      setDraft(range);
      setMonth(range?.from ?? new Date());
    }
    setOpen(next);
  }

  function choosePreset(next: Exclude<Period, "custom">) {
    onPeriod(next);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={show}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-8 w-fit justify-start gap-1.5 border-input bg-transparent px-2.5 font-normal hover:bg-transparent aria-expanded:bg-transparent"
        >
          <CalendarIcon />
          {label}
          <ChevronDownIcon className="size-4 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto flex-row gap-0 bg-white p-0" align="start">
        <div className="flex flex-col gap-1 border-r border-border p-2">
          {PRESETS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => choosePreset(option.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-left text-sm whitespace-nowrap",
                period === option.id
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-accent hover:text-accent-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <Calendar
          mode="range"
          resetOnSelect
          selected={draft}
          month={month}
          onMonthChange={setMonth}
          onSelect={(range) => {
            setDraft(range);
            if (!range?.from || !range.to) return;
            onFrom(isoDate(range.from));
            onTo(isoDate(range.to));
            onPeriod("custom");
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function selectionFor(period: Period, from: string, to: string): DateRange | undefined {
  if (period === "all") return undefined;
  const bounds = periodBounds(period, from, to);
  return { from: parseIso(bounds.from), to: parseIso(bounds.to) };
}

function periodLabel(period: Period, from: string, to: string) {
  if (period === "all") return "All dates";
  const bounds = periodBounds(period, from, to);
  const span = formatSpan(bounds.from, bounds.to);
  if (period === "custom") return span;
  const name = PRESETS.find((option) => option.id === period)?.label ?? span;
  return `${name} · ${span}`;
}

function formatSpan(from: string, to: string) {
  const start = formatPart(from, from.slice(0, 4) !== to.slice(0, 4));
  if (from === to) return start;
  return `${start} – ${formatPart(to, from.slice(0, 4) !== to.slice(0, 4))}`;
}

function formatPart(iso: string, withYear: boolean) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: withYear ? "numeric" : undefined,
  }).format(new Date(year, month - 1, day));
}

function parseIso(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}
