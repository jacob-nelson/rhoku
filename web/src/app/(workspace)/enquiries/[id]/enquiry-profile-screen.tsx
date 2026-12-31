"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Calendar, Flame, Mail, MessageSquare, Phone, Users } from "lucide-react";
import { toast } from "sonner";

import { EnquiryTemperaturePill } from "@/components/enquiry-temperature-pill";
import { StaffDetailItem, StaffPanel } from "@/components/screens/staff-detail";
import { Button } from "@/components/ui/button";
import { enquiryFollowUpDue } from "@/lib/lead-temperature";
import { formatDate, formatPhone } from "@/lib/format";
import { accessLevel } from "@/lib/permissions";
import { isOpenEnquiry } from "@/lib/records";
import { useAcademy } from "@/lib/store";

import { JoinDialog } from "./enquiry-shared";

export function EnquiryProfileScreen({ id }: { id: string }) {
  const data = useAcademy();
  const router = useRouter();
  const enquiry = data.enquiries.find((item) => item.id === id);
  const level = data.user ? accessLevel(data.user.role, "enquiries", data.permissions) : "none";
  const [joinOpen, setJoinOpen] = useState(false);

  if (!enquiry || !data.user) return null;

  const admission = data.admissions.find((item) => item.enquiryId === enquiry.id);
  const placement = admission
    ? data.placements.find((item) => item.admissionId === admission.id)
    : undefined;
  const open = isOpenEnquiry(enquiry.status);
  const course = data.courses.find((item) => item.name === enquiry.course);

  return (
    <div className="grid gap-4">
      {enquiry.suggestCooling ? (
        <StaffPanel
          title="Suggest moving to warm"
          description={`No activity for ${data.leadTemperatureSettings.hotInactivityDays} days on a hot lead. Change temperature manually when you agree.`}
          action={
            level === "write" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  await data.setEnquiryTemperature(enquiry.id, "Warm", "Cooling after inactivity", data.user!.name);
                  toast.success("Marked as warm");
                }}
              >
                Mark warm
              </Button>
            ) : null
          }
        >
          {null}
        </StaffPanel>
      ) : null}

      {enquiry.status === "Joined" && admission ? (
        <StaffPanel
          title="Joined record"
          description={`This enquiry is linked to admission ${admission.id}.`}
          action={
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href={`/admissions/${admission.id}`}>Open admission</Link>
              </Button>
              {placement ? (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/placements/${placement.id}`}>Open placement</Link>
                </Button>
              ) : null}
            </div>
          }
        >
          {null}
        </StaffPanel>
      ) : null}

      <section className="overflow-hidden rounded-xl bg-white ring-1 ring-foreground/10">
        <div className="grid md:grid-cols-2">
          <div className="grid gap-5 p-5 md:border-r">
            <h2 className="font-heading text-base font-bold">Contact</h2>
            <StaffDetailItem icon={Phone} label="Phone" value={formatPhone(enquiry.contact) || "—"} />
            <StaffDetailItem icon={Mail} label="Email" value={enquiry.email || "—"} />
            <StaffDetailItem
              icon={Users}
              label="Batch group"
              value={enquiry.groupAdded ? "Added to group" : "Not added"}
            />
          </div>
          <div className="grid gap-5 border-t p-5 md:border-t-0">
            <h2 className="font-heading text-base font-bold">Enquiry</h2>
            <StaffDetailItem icon={Calendar} label="Enquiry date" value={formatDate(enquiry.enquiryDate) || "—"} />
            <StaffDetailItem icon={MessageSquare} label="Course" value={enquiry.course || "—"} />
            {course ? (
              <Link href={`/courses/${course.id}`} className="text-sm font-medium underline-offset-4 hover:underline">
                Open course
              </Link>
            ) : null}
            <StaffDetailItem icon={MessageSquare} label="Source" value={enquiry.source || "—"} />
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl bg-white ring-1 ring-foreground/10">
        <div className="grid md:grid-cols-2">
          <div className="grid gap-5 p-5 md:border-r">
            <h2 className="font-heading text-base font-bold">Lead temperature</h2>
            <div className="flex items-start gap-3">
              <Flame className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Temperature</p>
                <div className="mt-1">
                  {enquiry.temperature ? (
                    <EnquiryTemperaturePill value={enquiry.temperature} />
                  ) : (
                    <span className="text-sm font-medium">Not set</span>
                  )}
                </div>
              </div>
            </div>
            <StaffDetailItem
              icon={Calendar}
              label="Next follow-up"
              value={formatDate(enquiryFollowUpDue(enquiry)) || "—"}
            />
          </div>
          <div className="grid gap-5 border-t p-5 md:border-t-0">
            <h2 className="font-heading text-base font-bold">Next steps</h2>
            <StaffDetailItem icon={Calendar} label="Next action date" value={formatDate(enquiry.nextActionDate) || "—"} />
            <StaffDetailItem icon={MessageSquare} label="Next action" value={enquiry.nextAction || "—"} />
            <StaffDetailItem icon={MessageSquare} label="Remarks" value={enquiry.remarks || "—"} />
          </div>
        </div>
      </section>

      {level === "write" && open ? (
        <StaffPanel
          title="Mark as Joined"
          description={
            course?.opensPlacement
              ? "Creates the admission and opens an internal placement for this course."
              : "Creates the admission from this enquiry."
          }
          action={
            <Button size="sm" onClick={() => setJoinOpen(true)}>
              Continue to admission
            </Button>
          }
        >
          {null}
        </StaffPanel>
      ) : null}

      <JoinDialog
        open={joinOpen}
        onOpenChange={setJoinOpen}
        course={enquiry.course}
        onConfirm={async (values) => {
          const result = await data.markJoined(enquiry.id, values, data.user!.name);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(
            course?.opensPlacement
              ? "Joined. The fee record and a placement are ready."
              : "Joined. The fee record is ready.",
          );
          setJoinOpen(false);
          router.push(`/admissions/${result.admissionId}`);
        }}
      />
    </div>
  );
}