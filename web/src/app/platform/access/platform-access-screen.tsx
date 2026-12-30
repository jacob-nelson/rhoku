"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { DataTable, type AppColumn } from "@/components/data-table";
import { Field } from "@/components/field";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { PlatformOperator } from "@/lib/platform";
import { operatorSchema, type OperatorInput } from "@/lib/schemas";
import { DEMO_PASSWORD } from "@/lib/demo/accounts";
import { useAcademy } from "@/lib/store";

export function PlatformAccessScreen() {
  const data = useAcademy();
  const form = useForm<OperatorInput>({
    resolver: zodResolver(operatorSchema),
    defaultValues: { name: "", email: "" },
  });

  const columns = useMemo<AppColumn<PlatformOperator>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        sortFn: "text",
        cell: (info) => <span className="font-medium">{String(info.getValue())}</span>,
      },
      { accessorKey: "email", header: "Email", sortFn: "text" },
      {
        id: "state",
        header: "Status",
        accessorFn: (row) => (row.active ? "Active" : "Inactive"),
        sortFn: "text",
        cell: (info) => <StatusBadge value={String(info.getValue())} />,
      },
      {
        id: "action",
        header: "",
        enableSorting: false,
        cell: (info) => {
          const person = info.row.original;
          return (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async (event) => {
                  event.stopPropagation();
                  const result = await data.resetOperatorPassword(person.id);
                  if (!result.ok) toast.error(result.message);
                  else toast.success(`Password set to ${DEMO_PASSWORD}`);
                }}
              >
                Reset password
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async (event) => {
                  event.stopPropagation();
                  const result = await data.setOperatorActive(person.id, !person.active);
                  if (!result.ok) toast.error(result.message);
                  else toast.success(person.active ? "Login deactivated" : "Login restored");
                }}
              >
                {person.active ? "Deactivate" : "Restore"}
              </Button>
            </div>
          );
        },
      },
    ],
    [data],
  );

  async function submit(values: OperatorInput) {
    const result = await data.addOperator(values);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    form.reset();
    toast.success("Platform admin added");
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Access"
        title="Platform admins"
        description="People who run the service. A platform login is never a staff role inside an academy."
      />
      {data.operators.length === 0 ? (
        <EmptyState
          title="No platform admins yet"
          description="Add the first platform login to run the service."
        />
      ) : (
        <DataTable data={data.operators} columns={columns} searchPlaceholder="Search platform admins" />
      )}
      <Card>
        <CardHeader>
          <CardTitle>Add a platform admin</CardTitle>
          <CardDescription>The new login uses the demo password until it is reset.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" noValidate onSubmit={form.handleSubmit(submit)}>
            <Field label="Name" htmlFor="operator-name" error={form.formState.errors.name?.message}>
              <Input id="operator-name" {...form.register("name")} />
            </Field>
            <Field label="Email" htmlFor="operator-email" error={form.formState.errors.email?.message}>
              <Input id="operator-email" type="email" {...form.register("email")} />
            </Field>
            <Button type="submit" className="w-fit">
              Add login
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
