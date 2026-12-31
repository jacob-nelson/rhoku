"use client";

import { toast } from "sonner";

import { StaffPanel } from "@/components/screens/staff-detail";
import { Button } from "@/components/ui/button";
import { fillWhatsAppTemplate, temperatureToApi } from "@/lib/lead-temperature";
import { accessLevel } from "@/lib/permissions";
import { isOpenEnquiry } from "@/lib/records";
import { useAcademy } from "@/lib/store";

import { FollowUpForm, followUpDefaults } from "./enquiry-shared";

export function EnquiryFollowUpScreen({ id }: { id: string }) {
  const data = useAcademy();
  const enquiry = data.enquiries.find((item) => item.id === id);
  const level = data.user ? accessLevel(data.user.role, "enquiries", data.permissions) : "none";

  if (!enquiry || !data.user) return null;

  const whatsappKey = enquiry.temperature ? (temperatureToApi(enquiry.temperature) ?? "warm") : "warm";
  const whatsappText = fillWhatsAppTemplate(data.leadTemperatureSettings.whatsappTemplates[whatsappKey], {
    name: enquiry.studentName,
    course: enquiry.course,
    academy: data.organization.name,
  });
  const whatsappHref = `https://wa.me/${enquiry.contact.replace(/\D/g, "")}?text=${encodeURIComponent(whatsappText)}`;
  const canFollowUp = level === "write";

  return (
    <div className="grid gap-4">
      <StaffPanel title="WhatsApp" description="Message uses the template for this lead’s temperature.">
        <p className="text-sm whitespace-pre-wrap">{whatsappText}</p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm" className="w-fit">
            <a href={whatsappHref} target="_blank" rel="noreferrer">
              Open in WhatsApp
            </a>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-fit"
            onClick={async () => {
              await navigator.clipboard.writeText(whatsappText);
              toast.success("Message copied");
            }}
          >
            Copy text
          </Button>
        </div>
      </StaffPanel>

      {canFollowUp ? (
        <StaffPanel
          title={isOpenEnquiry(enquiry.status) ? "Log a call or visit" : "Follow-up notes"}
          description="Pick temperature after each conversation — next follow-up is calculated automatically."
        >
          <FollowUpForm
            defaultValues={followUpDefaults(enquiry)}
            onSubmit={async (values) => {
              await data.saveFollowUp(enquiry, values, data.user!.name);
              toast.success("Follow-up saved");
            }}
          />
        </StaffPanel>
      ) : null}
    </div>
  );
}