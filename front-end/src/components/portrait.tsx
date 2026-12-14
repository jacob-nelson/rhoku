import { cn } from "cn";

function initialsFrom(name: string, src?: string) {
  if (src?.startsWith("data:image/svg+xml")) {
    const match = decodeURIComponent(src).match(/>([A-Za-z]{1,3})</);
    if (match) return match[1].toUpperCase();
  }
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function Portrait({
  src,
  name,
  className,
}: {
  src?: string;
  name: string;
  className?: string;
}) {
  const generated = !src || src.startsWith("data:image/svg+xml");
  if (generated) {
    return (
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-lg bg-primary font-heading text-lg font-bold text-primary-foreground",
          className,
        )}
      >
        {initialsFrom(name, src)}
      </span>
    );
  }
  return <img src={src} alt="" className={cn("shrink-0 rounded-lg object-cover", className)} />;
}
