"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Field } from "@/components/field";
import { DateField } from "@/components/forms/date-field";
import { OptionSelect } from "@/components/forms/option-select";
import { PhotoField } from "@/components/forms/photo-field";
import { AccessDenied, MissingRecord } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DEMO_PASSWORD } from "@/lib/demo/accounts";
import { FIELD_INFO } from "@/lib/field-info";
import { accessLevel } from "@/lib/permissions";
import { writesBlocked } from "@/lib/platform";
import { staffEditSchema, type StaffEditInput } from "@/lib/schemas";
import { useAcademy } from "@/lib/store";
import { BLOOD_GROUPS, GENDERS, ROLES, STAFF_KINDS } from "@/lib/types";

export function StaffEditScreen({ id }: { id: string }) {
  const data = useAcademy();
  const router = useRouter();
  const person = data.staff.find((item) => item.id === id);
  const level = data.user ? accessLevel(data.user.role, "staff", data.permissions) : "none";
  const form = useForm<StaffEditInput>({
    resolver: zodResolver(staffEditSchema),
    values: person
      ? {
          name: person.name,
          email: person.email,
          contact: person.contact,
          photo: person.photo,
          gender: person.gender,
          bloodGroup: person.bloodGroup,
          address: person.address,
          qualifications: person.qualifications.length
            ? person.qualifications.map((title) => ({ title }))
            : [{ title: "" }],
          joinedOn: person.joinedOn,
          relievedOn: person.relievedOn,
          kind: person.kind,
          role: person.role,
          active: person.active,
        }
      : undefined,
  });
  const qualifications = useFieldArray({ control: form.control, name: "qualifications" });

  if (level !== "write" || !data.user) return <AccessDenied />;
  if (!person) return <MissingRecord href="/staff" label="Back to staff" />;

  const tenant = data.tenants.find((item) => item.kind === "live");
  const loginLocked = tenant ? writesBlocked(tenant.status) : false;

  return (
    <Card>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handleSubmit(async (values) => {
            const result = await data.updateStaff(person.id, values, data.user!.name);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }
            toast.success("Staff record updated");
            router.push(`/staff/${person.id}`);
          })}
        >
          <Controller
            control={form.control}
            name="photo"
            render={({ field }) => (
              <PhotoField
                value={field.value}
                onChange={field.onChange}
                error={form.formState.errors.photo?.message}
                onInvalid={(message) => form.setError("photo", { message })}
                allowClear
              />
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="edit-name" error={form.formState.errors.name?.message}>
              <Input id="edit-name" {...form.register("name")} />
            </Field>
            <Field label="Contact number" htmlFor="edit-contact" error={form.formState.errors.contact?.message}>
              <Input id="edit-contact" inputMode="numeric" {...form.register("contact")} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Gender" error={form.formState.errors.gender?.message}>
              <Controller
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <OptionSelect
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    options={[...GENDERS]}
                    placeholder="Gender"
                  />
                )}
              />
            </Field>
            <Field label="Blood group" error={form.formState.errors.bloodGroup?.message}>
              <Controller
                control={form.control}
                name="bloodGroup"
                render={({ field }) => (
                  <OptionSelect
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    options={[...BLOOD_GROUPS]}
                    placeholder="Blood group"
                  />
                )}
              />
            </Field>
          </div>
          <Field label="Address" htmlFor="edit-address" error={form.formState.errors.address?.message}>
            <Textarea id="edit-address" {...form.register("address")} />
          </Field>
          <div className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium">Qualifications</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => qualifications.append({ title: "" })}
                disabled={qualifications.fields.length >= 8}
              >
                <Plus />
                Add qualification
              </Button>
            </div>
            {qualifications.fields.map((item, index) => (
              <div key={item.id} className="flex items-start gap-2">
                <Field
                  className="grid flex-1 gap-1.5"
                  label={index === 0 ? "Highest qualification" : `Qualification ${index + 1}`}
                  htmlFor={`edit-qualification-${index}`}
                  error={form.formState.errors.qualifications?.[index]?.title?.message}
                >
                  <Input id={`edit-qualification-${index}`} {...form.register(`qualifications.${index}.title`)} />
                </Field>
                {qualifications.fields.length > 1 ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="mt-6"
                    aria-label={`Remove qualification ${index + 1}`}
                    onClick={() => qualifications.remove(index)}
                  >
                    <Trash2 />
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Joining date" info="Date they joined the organization." error={form.formState.errors.joinedOn?.message}>
              <Controller
                control={form.control}
                name="joinedOn"
                render={({ field }) => (
                  <DateField label="Joining date" value={field.value} onChange={field.onChange} />
                )}
              />
            </Field>
            <Field label="Relieving date" info="When set, marks them as no longer on staff." error={form.formState.errors.relievedOn?.message}>
              <Controller
                control={form.control}
                name="relievedOn"
                render={({ field }) => (
                  <DateField label="Relieving date" value={field.value} onChange={field.onChange} />
                )}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" info="Teaching staff usually take classes; non-teaching cover desk roles." error={form.formState.errors.kind?.message}>
              <Controller
                control={form.control}
                name="kind"
                render={({ field }) => (
                  <OptionSelect value={field.value} onChange={field.onChange} options={STAFF_KINDS} />
                )}
              />
            </Field>
            <Field label="Desk role" info={FIELD_INFO.staffDeskRole} error={form.formState.errors.role?.message}>
              <Controller
                control={form.control}
                name="role"
                render={({ field }) => (
                  <OptionSelect value={field.value} onChange={field.onChange} options={ROLES} />
                )}
              />
            </Field>
          </div>
          <Field label="Email" htmlFor="edit-email" info="Sign-in email for the desk—must be unique in this academy." error={form.formState.errors.email?.message}>
            <Input id="edit-email" type="email" {...form.register("email")} />
          </Field>
          <Controller
            control={form.control}
            name="active"
            render={({ field }) => (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="edit-active"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
                <Label htmlFor="edit-active">Active</Label>
              </div>
            )}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              className="w-fit"
              disabled={loginLocked}
              onClick={async () => {
                const result = await data.resetStaffAccess(person.id, data.user!.name);
                if (!result.ok) toast.error(result.message);
                else toast.success(`Password set to ${DEMO_PASSWORD}`);
              }}
            >
              Reset login password
            </Button>
            <div className="flex gap-2">
              <Button asChild variant="outline" className="w-fit">
                <Link href={`/staff/${person.id}`}>Cancel</Link>
              </Button>
              <Button type="submit" className="w-fit">
                Save
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
