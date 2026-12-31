"use client";

import { EnquiryTemperaturePill } from "@/components/enquiry-temperature-pill";
import { StaffPanel } from "@/components/screens/staff-detail";
import { EmptyState } from "@/components/states";
import { formatDateTime } from "@/lib/format";
import { useAcademy } from "@/lib/store";

import { enquiryLogDetail } from "./enquiry-shared";

export function EnquiryActivityScreen({ id }: { id: string }) {
  const data = useAcademy();
  const enquiry = data.enquiries.find((item) => item.id === id);

  if (!enquiry) return null;

  const logs = data.enquiryLogs.filter(
    (event) => event.enquiryCode === enquiry.id || event.detail.includes(enquiry.id),
  );
  const tempHistory = data.enquiryTemperatureHistory.filter((row) => row.enquiryId === enquiry.id);

  return (
    <div className="grid gap-4">
      {tempHistory.length > 0 ? (
        <StaffPanel title="Temperature history">
          <ol className="grid gap-3">
            {tempHistory.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center gap-2 text-sm">
                <EnquiryTemperaturePill value={row.temperature} />
                <span className="text-muted-foreground">
                  {row.actorName || "System"} · {formatDateTime(row.changedAt)}
                </span>
                {row.note ? <span className="w-full text-muted-foreground">{row.note}</span> : null}
              </li>
            ))}
          </ol>
        </StaffPanel>
      ) : null}

      <StaffPanel title="Change log" description="Status, temperature, follow-up, and other updates.">
        {logs.length === 0 ? (
          <EmptyState
            plain
            title="No activity yet"
            description="Changes to this enquiry will appear here with who made them and when."
          />
        ) : (
          <ol className="grid gap-4">
            {logs.map((event) => (
              <li key={event.id} className="grid gap-1 border-b pb-4 last:border-b-0 last:pb-0">
                <p className="text-sm">{enquiryLogDetail(event.detail, enquiry.id)}</p>
                <p className="text-xs text-muted-foreground">
                  {event.actor} · {formatDateTime(event.at)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </StaffPanel>
    </div>
  );
}