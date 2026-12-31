"use client";

import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Facts } from "@/components/facts";
import { Field } from "@/components/field";
import { PhotoField } from "@/components/forms/photo-field";
import { PageHeader } from "@/components/page-header";
import { AccessDenied } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { organizationInitials } from "@/lib/academy-brand";
import { FIELD_INFO } from "@/lib/field-info";
import { formatPhone } from "@/lib/format";
import { accessLevel } from "@/lib/permissions";
import { organizationSchema, type OrganizationInput } from "@/lib/schemas";
import { useAcademy } from "@/lib/store";

export function OrganizationScreen() {
  const data = useAcademy();
  const level = data.user ? accessLevel(data.user.role, "organization", data.permissions) : "none";
  const organization = data.organization;
  const form = useForm<OrganizationInput>({
    resolver: zodResolver(organizationSchema),
    defaultValues: organization,
  });

  if (level === "none" || !data.user) return <AccessDenied />;

  const editable = level === "write";

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeader
        eyebrow="Organization"
        title={organization.name}
        description="Name, contact details, and logo shown on the desk and the sign-in page."
      />
      <Card>
        <CardHeader>
          <CardTitle>Fee collection</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-3 text-sm">
          <p className="text-muted-foreground">
            Partial payments, minimum amounts, clear-by dates, and reminder timing.
          </p>
          <Button variant="outline" asChild>
            <Link href="/organization/fee-collection">Configure</Link>
          </Button>
        </CardContent>
      </Card>
      {editable ? (
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-4"
              noValidate
              onSubmit={form.handleSubmit(async (values) => {
                const result = await data.updateOrganization(values, data.user!.name);
                if (!result.ok) {
                  toast.error(result.message);
                  return;
                }
                form.reset(values);
                toast.success("Organization saved");
              })}
            >
              <Controller
                control={form.control}
                name="logo"
                render={({ field }) => (
                  <PhotoField
                    label="Logo"
                    info={FIELD_INFO.orgLogo}
                    emptyLabel={organizationInitials(organization.name)}
                    addLabel="Add logo"
                    changeLabel="Change logo"
                    allowClear
                    invalidMessage="Choose an image file"
                    tooLargeMessage="Use a logo under 1.5 MB"
                    value={field.value}
                    onChange={field.onChange}
                    error={form.formState.errors.logo?.message}
                    onInvalid={(message) => form.setError("logo", { message })}
                  />
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Organization name" htmlFor="name" error={form.formState.errors.name?.message}>
                  <Input id="name" {...form.register("name")} />
                </Field>
                <Field
                  label="Tagline"
                  htmlFor="tagline"
                  info={FIELD_INFO.orgTagline}
                  error={form.formState.errors.tagline?.message}
                >
                  <Input id="tagline" {...form.register("tagline")} />
                </Field>
              </div>
              <Field label="Address" htmlFor="address" error={form.formState.errors.address?.message}>
                <Textarea id="address" rows={3} {...form.register("address")} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone" htmlFor="phone" error={form.formState.errors.phone?.message}>
                  <Input id="phone" inputMode="numeric" {...form.register("phone")} />
                </Field>
                <Field label="Email" htmlFor="email" error={form.formState.errors.email?.message}>
                  <Input id="email" type="email" {...form.register("email")} />
                </Field>
              </div>
              <Field
                label="Website"
                htmlFor="website"
                info="Public website for your academy. Include https:// if you have one."
                error={form.formState.errors.website?.message}
              >
                <Input id="website" {...form.register("website")} placeholder="https://" />
              </Field>
              <div className="flex justify-end">
                <Button type="submit" disabled={!form.formState.isDirty}>
                  Save changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6">
            <div className="flex items-center gap-3">
              {organization.logo ? (
                organization.logo.startsWith("data:") ? (
                  // Data URLs from the logo upload cannot go through next/image.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={organization.logo} alt="" className="size-16 rounded-full object-cover" />
                ) : (
                  <Image
                    src={organization.logo}
                    alt=""
                    width={64}
                    height={64}
                    className="size-16 rounded-full object-cover"
                  />
                )
              ) : (
                <span className="grid size-16 place-items-center rounded-full bg-muted text-sm font-semibold">
                  {organizationInitials(organization.name)}
                </span>
              )}
              <span>
                <span className="block font-medium">{organization.name}</span>
                <span className="text-sm text-muted-foreground">{organization.tagline}</span>
              </span>
            </div>
            <Facts
              items={[
                { label: "Address", value: organization.address },
                { label: "Phone", value: formatPhone(organization.phone) },
                { label: "Email", value: organization.email },
                {
                  label: "Website",
                  value: organization.website ? (
                    <a href={organization.website} className="text-primary underline-offset-4 hover:underline">
                      {organization.website.replace(/^https?:\/\//, "")}
                    </a>
                  ) : (
                    ""
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
