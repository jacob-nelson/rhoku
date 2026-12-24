import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

export function StarRating({ value }: { value: number }) {
  const rounded = Math.round(value);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className={cn(
            "size-3.5",
            index < rounded ? "fill-amber-400 text-amber-500" : "text-muted-foreground/35",
          )}
        />
      ))}
    </span>
  );
}
