"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import {
  Banknote,
  Building2,
  Calendar,
  Hash,
  IndianRupee,
  Landmark,
  User,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable, type AppColumn } from "@/components/data-table";
import { StaffDetailItem, StaffPanel } from "@/components/screens/staff-detail";
import { EmptyState } from "@/components/states";
import { Field } from "@/components/field";
import { DateField } from "@/components/forms/date-field";
import { OptionSelect } from "@/components/forms/option-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatInr, formatMonth } from "@/lib/format";
import { isoDate } from "@/lib/dates";
import { FIELD_INFO } from "@/lib/field-info";
import { currentRevision, nextRevision, offeredRevision } from "@/lib/records";
import {
  salaryRevisionSchema,
  salaryTransferSchema,
  staffBankSchema,
  type SalaryRevisionInput,
  type SalaryTransferInput,
  type StaffBankInput,
} from "@/lib/schemas";
import { useAcademy } from "@/lib/store";
import { PAYMENT_MODES, type SalaryRevision, type SalaryTransfer, type StaffUser } from "@/lib/types";

const plainNumber =
  "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

export function StaffPay({ person, canWrite }: { person: StaffUser; canWrite: boolean }) {
  const data = useAcademy();
  const actor = data.user?.name ?? "";
  const [editingBank, setEditingBank] = useState(false);
  const [editingSalary, setEditingSalary] = useState(false);
  const [revising, setRevising] = useState(false);
  const today = isoDate(new Date());
  const month = today.slice(0, 7);
  const current = currentRevision(person.revisions, today);
  const offered = offeredRevision(person.revisions, today);
  const upcoming = current ? nextRevision(person.revisions, today) : null;
  const monthPaid = person.transfers
    .filter((item) => item.period === month)
    .reduce((sum, item) => sum + item.amount, 0);
  const totalPaid = person.transfers.reduce((sum, item) => sum + item.amount, 0);

  const bankForm = useForm<StaffBankInput>({
    resolver: zodResolver(staffBankSchema),
    defaultValues: person.bank,
  });
  const revisionForm = useForm<SalaryRevisionInput>({
    resolver: zodResolver(salaryRevisionSchema),
    defaultValues: { effectiveOn: today, amount: undefined as unknown as number, reason: "" },
  });
  const transferForm = useForm<SalaryTransferInput>({
    resolver: zodResolver(salaryTransferSchema),
    defaultValues: {
      paidOn: today,
      period: month,
      amount: current?.amount ?? (undefined as unknown as number),
      mode: "Bank transfer",
      reference: "",
      note: "",
    },
  });

  const revisionColumns: AppColumn<SalaryRevision>[] = [
    {
      accessorKey: "effectiveOn",
      header: "From",
      sortFn: "alphanumeric",
      cell: (info) => formatDate(String(info.getValue())),
    },
    {
      accessorKey: "amount",
      header: "Salary",
      sortFn: "basic",
      cell: (info) => formatInr(Number(info.getValue())),
    },
    { accessorKey: "reason", header: "Reason", sortFn: "text" },
    {
      id: "action",
      header: "",
      enableSorting: false,
      cell: (info) =>
        canWrite ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={async (event) => {
              event.stopPropagation();
              const result = await data.removeSalaryRevision(person.id, info.row.original.id, actor);
              if (!result.ok) toast.error(result.message);
              else toast.success("Revision removed");
            }}
          >
            Remove
          </Button>
        ) : null,
    },
  ];

  const transferColumns: AppColumn<SalaryTransfer>[] = [
    {
      accessorKey: "paidOn",
      header: "Paid on",
      sortFn: "alphanumeric",
      cell: (info) => formatDate(String(info.getValue())),
    },
    {
      accessorKey: "period",
      header: "Salary for",
      sortFn: "alphanumeric",
      cell: (info) => formatMonth(String(info.getValue())),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      sortFn: "basic",
      cell: (info) => formatInr(Number(info.getValue())),
    },
    { accessorKey: "mode", header: "Paid by", sortFn: "text" },
    {
      accessorKey: "reference",
      header: "Reference",
      sortFn: "text",
      cell: (info) => String(info.getValue() || "—"),
    },
    {
      accessorKey: "note",
      header: "Note",
      sortFn: "text",
      cell: (info) => String(info.getValue() || "—"),
    },
    {
      id: "action",
      header: "",
      enableSorting: false,
      cell: (info) =>
        canWrite ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={async (event) => {
              event.stopPropagation();
              const result = await data.removeSalaryTransfer(person.id, info.row.original.id, actor);
              if (!result.ok) toast.error(result.message);
              else toast.success("Transfer removed");
            }}
          >
            Remove
          </Button>
        ) : null,
    },
  ];

  const monthLine = current
    ? monthPaid === current.amount
      ? `${formatInr(monthPaid)} transferred`
      : `${formatInr(monthPaid)} of ${formatInr(current.amount)} transferred`
    : formatInr(monthPaid);

  function openSalaryEdit() {
    revisionForm.reset({
      effectiveOn: offered?.effectiveOn || (person.joinedOn && person.joinedOn <= today ? person.joinedOn : today),
      amount: offered?.amount ?? (undefined as unknown as number),
      reason: offered?.reason || "Offered salary",
    });
    setRevising(false);
    setEditingSalary(true);
  }

  async function saveSalary(values: SalaryRevisionInput, message: string, revisionId?: string) {
    const result = revisionId
      ? await data.updateStaffSalary(person.id, revisionId, values, actor)
      : await data.reviseStaffSalary(person.id, values, actor);
    if (!result.ok) {
      toast.error(result.message);
      return false;
    }
    toast.success(message);
    revisionForm.reset({ effectiveOn: today, amount: undefined as unknown as number, reason: "" });
    setEditingSalary(false);
    setRevising(false);
    return true;
  }

  return (
    <div className="grid gap-4">
      <StaffPanel
        title="Salary"
        description="The salary offered now, and how much has been transferred."
        action={
          canWrite && !editingSalary ? (
            <Button type="button" size="sm" variant="outline" onClick={openSalaryEdit}>
              Edit
            </Button>
          ) : null
        }
      >
        {editingSalary ? (
          <form
            className="grid gap-3"
            noValidate
            onSubmit={revisionForm.handleSubmit(async (values) => {
              await saveSalary(values, offered ? "Salary updated" : "Offered salary saved", offered?.id);
            })}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Offered"
                htmlFor="salary-offered"
                info="Starting salary offer before revisions or payouts."
                error={revisionForm.formState.errors.amount?.message}
              >
                <Input
                  id="salary-offered"
                  type="number"
                  min={1}
                  className={plainNumber}
                  {...revisionForm.register("amount", { valueAsNumber: true })}
                />
              </Field>
              <Field label="Since" info="Date this offered amount applies from." error={revisionForm.formState.errors.effectiveOn?.message}>
                <Controller
                  control={revisionForm.control}
                  name="effectiveOn"
                  render={({ field }) => <DateField label="Since" value={field.value} onChange={field.onChange} />}
                />
              </Field>
            </div>
            <Field label="Reason" htmlFor="salary-reason" info={FIELD_INFO.salaryRevision} error={revisionForm.formState.errors.reason?.message}>
              <Input id="salary-reason" {...revisionForm.register("reason")} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  revisionForm.reset({ effectiveOn: today, amount: undefined as unknown as number, reason: "" });
                  setEditingSalary(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" className="w-fit">
                Save salary
              </Button>
            </div>
          </form>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            <StaffDetailItem
              icon={IndianRupee}
              label="Offered"
              value={offered ? `${formatInr(offered.amount)} / month` : "—"}
            />
            <StaffDetailItem
              icon={Calendar}
              label="Since"
              value={offered ? formatDate(offered.effectiveOn) : "—"}
            />
            {upcoming ? (
              <StaffDetailItem
                icon={Calendar}
                label="Next revision"
                value={`${formatInr(upcoming.amount)} / month from ${formatDate(upcoming.effectiveOn)}`}
              />
            ) : null}
            <StaffDetailItem icon={Wallet} label={formatMonth(month)} value={monthLine} />
            <StaffDetailItem icon={Banknote} label="Total transferred" value={formatInr(totalPaid)} />
          </div>
        )}
      </StaffPanel>

      <StaffPanel
        title="Revisions"
        description="Later changes to the offered salary."
        action={
          canWrite && !revising ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={async () => {
                revisionForm.reset({
                  effectiveOn: today,
                  amount: offered?.amount ?? (undefined as unknown as number),
                  reason: "",
                });
                setEditingSalary(false);
                setRevising(true);
              }}
            >
              Revise
            </Button>
          ) : null
        }
      >
        <div className="grid gap-3">
          {revising ? (
            <form
              className="grid gap-3 border-b pb-4"
              noValidate
              onSubmit={revisionForm.handleSubmit(async (values) => {
                await saveSalary(values, "Salary revised");
              })}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="New salary"
                  htmlFor="revision-amount"
                  info="Revised monthly gross; future payouts use the effective revision."
                  error={revisionForm.formState.errors.amount?.message}
                >
                  <Input
                    id="revision-amount"
                    type="number"
                    min={1}
                    className={plainNumber}
                    {...revisionForm.register("amount", { valueAsNumber: true })}
                  />
                </Field>
                <Field label="Effective from" info="First day the new salary applies." error={revisionForm.formState.errors.effectiveOn?.message}>
                  <Controller
                    control={revisionForm.control}
                    name="effectiveOn"
                    render={({ field }) => (
                      <DateField label="Effective from" value={field.value} onChange={field.onChange} />
                    )}
                  />
                </Field>
              </div>
              <Field label="Reason" htmlFor="revision-reason" info="Why the salary changed—shown in revision history." error={revisionForm.formState.errors.reason?.message}>
                <Input id="revision-reason" {...revisionForm.register("reason")} />
              </Field>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    revisionForm.reset({ effectiveOn: today, amount: undefined as unknown as number, reason: "" });
                    setRevising(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" className="w-fit">
                  Revise
                </Button>
              </div>
            </form>
          ) : null}
          {person.revisions.length === 0 ? (
            <EmptyState
              plain
              title="No pay revisions yet"
              description="Salary changes appear here after the first revision."
            />
          ) : (
            <DataTable
              data={[...person.revisions].sort((a, b) => b.effectiveOn.localeCompare(a.effectiveOn))}
              columns={revisionColumns}
              searchPlaceholder="Search revisions"
            />
          )}
        </div>
      </StaffPanel>

      <StaffPanel title="Transfers" description="Each amount paid out.">
        <div className="grid gap-3">
          {canWrite ? (
            <form
              className="grid gap-3 border-b pb-4"
              noValidate
              onSubmit={transferForm.handleSubmit(async (values) => {
                const result = await data.recordSalaryTransfer(person.id, values, actor);
                if (!result.ok) {
                  toast.error(result.message);
                  return;
                }
                toast.success("Salary transferred");
                transferForm.reset({
                  paidOn: today,
                  period: month,
                  amount: current?.amount ?? (undefined as unknown as number),
                  mode: "Bank transfer",
                  reference: "",
                  note: "",
                });
              })}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Paid on" info="Date salary was transferred or handed over." error={transferForm.formState.errors.paidOn?.message}>
                  <Controller
                    control={transferForm.control}
                    name="paidOn"
                    render={({ field }) => <DateField label="Paid on" value={field.value} onChange={field.onChange} />}
                  />
                </Field>
                <Field label="Salary for" htmlFor="salary-period" info={FIELD_INFO.salaryTransferPeriod} error={transferForm.formState.errors.period?.message}>
                  <Input id="salary-period" type="month" {...transferForm.register("period")} />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Amount" htmlFor="transfer-amount" info="Net amount paid for this period." error={transferForm.formState.errors.amount?.message}>
                  <Input
                    id="transfer-amount"
                    type="number"
                    min={1}
                    className={plainNumber}
                    {...transferForm.register("amount", { valueAsNumber: true })}
                  />
                </Field>
                <Field label="Paid by" info="How salary was disbursed—cash, bank transfer, or UPI." error={transferForm.formState.errors.mode?.message}>
                  <Controller
                    control={transferForm.control}
                    name="mode"
                    render={({ field }) => (
                      <OptionSelect value={field.value} onChange={field.onChange} options={PAYMENT_MODES} />
                    )}
                  />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Reference" htmlFor="transfer-reference" info="Bank UTR or cheque number for this payout." error={transferForm.formState.errors.reference?.message}>
                  <Input id="transfer-reference" {...transferForm.register("reference")} />
                </Field>
                <Field label="Note" htmlFor="transfer-note" error={transferForm.formState.errors.note?.message}>
                  <Input id="transfer-note" {...transferForm.register("note")} />
                </Field>
              </div>
              <div className="flex justify-end">
                <Button type="submit" className="w-fit">
                  Record transfer
                </Button>
              </div>
            </form>
          ) : null}
          {person.transfers.length === 0 ? (
            <EmptyState
              plain
              title="No transfers yet"
              description="Salary payouts appear here after the first transfer."
            />
          ) : (
            <DataTable
              data={[...person.transfers].sort((a, b) => b.paidOn.localeCompare(a.paidOn) || b.period.localeCompare(a.period))}
              columns={transferColumns}
              searchPlaceholder="Search transfers"
            />
          )}
        </div>
      </StaffPanel>

      <StaffPanel
        title="Bank"
        description="Account the salary is transferred to."
        action={
          canWrite && !editingBank ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={async () => {
                bankForm.reset(person.bank);
                setEditingBank(true);
              }}
            >
              Edit
            </Button>
          ) : null
        }
      >
        {editingBank ? (
          <form
            className="grid gap-3"
            noValidate
            onSubmit={bankForm.handleSubmit(async (values) => {
              const result = await data.updateStaffBank(person.id, values, actor);
              if (!result.ok) {
                toast.error(result.message);
                return;
              }
              toast.success("Bank details updated");
              setEditingBank(false);
            })}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Account holder name" htmlFor="edit-account-name" error={bankForm.formState.errors.accountName?.message}>
                <Input id="edit-account-name" {...bankForm.register("accountName")} />
              </Field>
              <Field label="Bank" htmlFor="edit-bank-name" error={bankForm.formState.errors.bankName?.message}>
                <Input id="edit-bank-name" {...bankForm.register("bankName")} />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Account number" htmlFor="edit-account-number" error={bankForm.formState.errors.accountNumber?.message}>
                <Input id="edit-account-number" inputMode="numeric" {...bankForm.register("accountNumber")} />
              </Field>
              <Field label="IFSC" htmlFor="edit-ifsc" info={FIELD_INFO.ifsc} error={bankForm.formState.errors.ifsc?.message}>
                <Input id="edit-ifsc" {...bankForm.register("ifsc")} />
              </Field>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  bankForm.reset(person.bank);
                  setEditingBank(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" className="w-fit">
                Save bank details
              </Button>
            </div>
          </form>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            <StaffDetailItem icon={User} label="Account holder name" value={person.bank.accountName || "—"} />
            <StaffDetailItem icon={Landmark} label="Bank" value={person.bank.bankName || "—"} />
            <StaffDetailItem icon={Hash} label="Account number" value={person.bank.accountNumber || "—"} />
            <StaffDetailItem icon={Building2} label="IFSC" value={person.bank.ifsc || "—"} />
          </div>
        )}
      </StaffPanel>
    </div>
  );
}
