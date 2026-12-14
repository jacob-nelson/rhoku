import type { ReactNode } from "react";

import { AcademyBrand, PoweredByRhoku } from "@/components/brand";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-full lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-sidebar px-12 py-12 text-sidebar-foreground lg:flex">
        <div>
          <AcademyBrand />
          <p className="mt-4 max-w-sm text-sm leading-[22px] text-sidebar-foreground/70">
            Academy desk for enquiries, fees and placements. One student record, carried
            from the first conversation through to a joining.
          </p>
        </div>
        <ol className="grid max-w-sm gap-4 text-sm">
          {[
            ["01", "Enquiry", "Name, source, course and the next follow-up."],
            ["02", "Admission", "Joined students keep their record. Fees add up on their own."],
            ["03", "Placement", "Testing students become eligible without typing them again."],
          ].map(([step, title, copy]) => (
            <li key={step} className="grid grid-cols-[auto_1fr] gap-3">
              <span className="font-heading font-bold text-sidebar-primary">{step}</span>
              <span>
                <span className="block font-medium">{title}</span>
                <span className="text-sidebar-foreground/70">{copy}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="grid gap-6">
          <p className="text-xs leading-[18px] text-sidebar-foreground/60">
            Thankam Towers, Pattoor, Thiruvananthapuram
          </p>
          <PoweredByRhoku surface="dark" priority />
        </div>
      </section>
      <section className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mb-8 lg:hidden">
          <AcademyBrand surface="light" />
        </div>
        <div className="mx-auto w-full max-w-md">{children}</div>
        <div className="mx-auto mt-10 w-full max-w-md lg:hidden">
          <PoweredByRhoku surface="light" />
        </div>
      </section>
    </div>
  );
}
