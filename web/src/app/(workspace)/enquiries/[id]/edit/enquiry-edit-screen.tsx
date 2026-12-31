"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { EnquiryForm } from "@/components/forms/enquiry-form";
import { AccessDenied } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { accessLevel } from "@/lib/permissions";
import { isOpenEnquiry } from "@/lib/records";
import { useAcademy } from "@/lib/store";

export function EnquiryEditScreen({ id }: { id: string }) {
  const data = useAcademy();
  const router = useRouter();
  const enquiry = data.enquiries.find((item) => item.id === id);
  const level = data.user ? accessLevel(data.user.role, "enquiries", data.permissions) : "none";

  if (level !== "write" || !data.user) return <AccessDenied />;
  if (!enquiry || !isOpenEnquiry(enquiry.status)) return null;

  return (
    <Card>
      <CardContent>
        <EnquiryForm
          defaultValues={enquiry}
          submitLabel="Save changes"
          onSubmit={async (values) => {
            await data.updateEnquiry({ ...enquiry, ...values }, data.user!.name);
            toast.success("Enquiry updated");
            router.push(`/enquiries/${enquiry.id}`);
          }}
        />
        <div className="mt-4">
          <Button asChild variant="outline" size="sm">
            <Link href={`/enquiries/${enquiry.id}`}>Cancel</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}