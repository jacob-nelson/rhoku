import Image from "next/image";
import Link from "next/link";

import { academyBrand } from "@/lib/academy-brand";
import { cn } from "@/lib/utils";

export function AcademyBrand({
  href,
  className,
  surface = "dark",
}: {
  href?: string;
  className?: string;
  surface?: "dark" | "light";
}) {
  const mark = academyBrand.logoSrc ? (
    <Image
      src={academyBrand.logoSrc}
      alt=""
      width={36}
      height={36}
      className="size-9 rounded-full"
    />
  ) : (
    <span className="grid size-9 place-items-center rounded-lg bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
      {academyBrand.initials}
    </span>
  );

  const content = (
    <>
      {mark}
      <span>
        <span className="block font-heading text-lg leading-none font-bold">
          {academyBrand.name}
        </span>
        <span
          className={cn(
            "text-xs leading-[18px]",
            surface === "dark" ? "text-sidebar-foreground/65" : "text-muted-foreground",
          )}
        >
          {academyBrand.tagline}
        </span>
      </span>
    </>
  );

  const classes = cn("flex items-center gap-3", className);
  if (!href) return <div className={classes}>{content}</div>;

  return (
    <Link href={href} className={classes}>
      {content}
    </Link>
  );
}

/** Reversed lockup on dark surfaces, outlined lockup on light ones. The wordmark stays in the file. */
export function PoweredByRhoku({
  surface,
  priority = false,
}: {
  surface: "dark" | "light";
  priority?: boolean;
}) {
  const src =
    surface === "dark"
      ? "/brand/rhoku-reversed-horizontal.png"
      : "/brand/rhoku-outline-horizontal.png";

  return (
    <div className="grid w-fit gap-1.5">
      <p
        className={cn(
          "text-xs leading-[18px]",
          surface === "dark" ? "text-sidebar-foreground/60" : "text-muted-foreground",
        )}
      >
        Powered by
      </p>
      <Image
        src={src}
        alt="rhoku"
        width={128}
        height={61}
        priority={priority}
        className="h-auto w-32"
      />
    </div>
  );
}
