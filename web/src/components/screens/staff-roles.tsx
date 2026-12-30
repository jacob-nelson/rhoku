"use client";

import { Fragment, useState } from "react";
import { Save, Shield } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { accessLevel, type PermissionMatrix } from "@/lib/permissions";
import { useAcademy } from "@/lib/store";
import { useStaffSearch } from "@/components/screens/staff-shell";
import { ROLES, type ModuleKey, type Role } from "@/lib/types";

type PermissionAction = "view" | "create" | "edit" | "delete" | "export";

type PermissionRow = {
  id: string;
  label: string;
  action: PermissionAction;
  module?: ModuleKey;
};

type PermissionGroup = {
  id: string;
  label: string;
  rows: PermissionRow[];
};

const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    rows: [{ id: "view-dashboard", label: "View", action: "view", module: "dashboard" }],
  },
  {
    id: "enquiries",
    label: "Enquiries",
    rows: [
      { id: "view-enquiries", label: "View", action: "view", module: "enquiries" },
      { id: "create-enquiries", label: "Create", action: "create", module: "enquiries" },
      { id: "edit-enquiries", label: "Edit", action: "edit", module: "enquiries" },
      { id: "delete-enquiries", label: "Delete", action: "delete", module: "enquiries" },
    ],
  },
  {
    id: "courses",
    label: "Courses",
    rows: [
      { id: "view-courses", label: "View", action: "view", module: "courses" },
      { id: "create-courses", label: "Create", action: "create", module: "courses" },
      { id: "edit-courses", label: "Edit", action: "edit", module: "courses" },
      { id: "delete-courses", label: "Delete", action: "delete", module: "courses" },
    ],
  },
  {
    id: "admissions",
    label: "Admissions and fees",
    rows: [
      { id: "view-fees", label: "View", action: "view", module: "admissions" },
      { id: "create-fees", label: "Create", action: "create", module: "admissions" },
      { id: "edit-fees", label: "Edit", action: "edit", module: "admissions" },
      { id: "delete-fees", label: "Delete", action: "delete", module: "admissions" },
    ],
  },
  {
    id: "expenses",
    label: "Expenses",
    rows: [
      { id: "view-expenses", label: "View", action: "view", module: "expenses" },
      { id: "create-expenses", label: "Create", action: "create", module: "expenses" },
      { id: "edit-expenses", label: "Edit", action: "edit", module: "expenses" },
      { id: "delete-expenses", label: "Delete", action: "delete", module: "expenses" },
    ],
  },
  {
    id: "placements",
    label: "Placements",
    rows: [
      { id: "view-placements", label: "View", action: "view", module: "placements" },
      { id: "create-placements", label: "Create", action: "create", module: "placements" },
      { id: "edit-placements", label: "Edit", action: "edit", module: "placements" },
      { id: "delete-placements", label: "Delete", action: "delete", module: "placements" },
    ],
  },
  {
    id: "consultancy",
    label: "Consultancy",
    rows: [
      { id: "view-consultancy", label: "View", action: "view", module: "consultancy" },
      { id: "create-consultancy", label: "Create", action: "create", module: "consultancy" },
      { id: "edit-consultancy", label: "Edit", action: "edit", module: "consultancy" },
      { id: "delete-consultancy", label: "Delete", action: "delete", module: "consultancy" },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    rows: [
      { id: "view-reports", label: "View", action: "view", module: "reports" },
      { id: "export-reports", label: "Export", action: "export" },
    ],
  },
  {
    id: "reviews",
    label: "Google reviews",
    rows: [
      { id: "view-reviews", label: "View", action: "view", module: "reviews" },
      { id: "edit-reviews", label: "Edit", action: "edit", module: "reviews" },
    ],
  },
  {
    id: "staff",
    label: "Staff",
    rows: [
      { id: "view-staff", label: "View", action: "view", module: "staff" },
      { id: "create-staff", label: "Create", action: "create", module: "staff" },
      { id: "edit-staff", label: "Edit", action: "edit", module: "staff" },
      { id: "delete-staff", label: "Delete", action: "delete", module: "staff" },
    ],
  },
  {
    id: "organization",
    label: "Organization",
    rows: [
      { id: "view-organization", label: "View", action: "view", module: "organization" },
      { id: "edit-organization", label: "Edit", action: "edit", module: "organization" },
    ],
  },
  {
    id: "audit",
    label: "Audit trail",
    rows: [{ id: "view-audit", label: "View", action: "view", module: "audit" }],
  },
];

function clonePermissions(source: PermissionMatrix): PermissionMatrix {
  return ROLES.reduce((matrix, role) => {
    matrix[role] = { ...source[role] };
    return matrix;
  }, {} as PermissionMatrix);
}

function samePermissions(left: PermissionMatrix, right: PermissionMatrix) {
  return ROLES.every((role) =>
    (Object.keys(left[role]) as ModuleKey[]).every((module) => left[role][module] === right[role][module]),
  );
}

function sameExports(left: readonly Role[], right: readonly Role[]) {
  if (left.length !== right.length) return false;
  const sorted = [...left].sort();
  return [...right].sort().every((role, index) => role === sorted[index]);
}

function isMutation(action: PermissionAction) {
  return action === "create" || action === "edit" || action === "delete";
}

function isChecked(row: PermissionRow, role: Role, permissions: PermissionMatrix, exportRoles: readonly Role[]) {
  if (role === "Administrator") return true;
  if (row.action === "export") return exportRoles.includes(role);
  const access = permissions[role][row.module!];
  return isMutation(row.action) ? access === "write" : access !== "none";
}

function matchesQuery(group: PermissionGroup, row: PermissionRow, query: string) {
  if (!query) return true;
  return `${group.label} ${row.label}`.toLowerCase().includes(query);
}

export function StaffRoles() {
  const data = useAcademy();
  const level = data.user ? accessLevel(data.user.role, "staff", data.permissions) : "none";
  const [draftPermissions, setDraftPermissions] = useState(() => clonePermissions(data.permissions));
  const [draftExports, setDraftExports] = useState<Role[]>(() => [...data.exportRoles]);
  const { query } = useStaffSearch();
  if (level === "none" || !data.user) return null;
  const editable = level === "write";
  const dirty =
    !samePermissions(draftPermissions, data.permissions) || !sameExports(draftExports, data.exportRoles);
  const needle = query.trim().toLowerCase();

  function toggle(role: Role, row: PermissionRow, checked: boolean) {
    if (!editable || role === "Administrator") return;
    if (row.action === "export") {
      setDraftExports((current) =>
        checked ? [...current, role] : current.filter((item) => item !== role),
      );
      return;
    }
    setDraftPermissions((current) => {
      const next = clonePermissions(current);
      const access = next[role][row.module!];
      if (isMutation(row.action)) next[role][row.module!] = checked ? "write" : access === "none" ? "none" : "read";
      else next[role][row.module!] = checked ? (access === "write" ? "write" : "read") : "none";
      return next;
    });
  }

  async function save() {
    const result = await data.saveRolePermissions(draftPermissions, draftExports, data.user!.name);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Role permissions saved");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="size-4" />
          Role permissions
        </CardTitle>
        <CardDescription>
          Each column is a desk role assigned to staff. Administrator has full access and cannot be modified.
        </CardDescription>
        {editable ? (
          <CardAction>
            <Button type="button" className="w-fit" disabled={!dirty} onClick={save}>
              <Save />
              Save changes
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full min-w-[52rem] border-separate border-spacing-0 text-left">
          <thead>
            <tr className="text-sm leading-5 text-muted-foreground">
              <th className="border-b px-3 py-2 text-left font-semibold">Permission</th>
              {ROLES.map((role) => (
                <th key={role} className="border-b px-2 py-2 text-center font-semibold">
                  {role}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSION_GROUPS.map((group) => {
              const rows = group.rows.filter((row) => matchesQuery(group, row, needle));
              if (rows.length === 0) return null;
              return (
                <Fragment key={group.id}>
                  <tr className="bg-muted/60">
                    <td className="px-3 py-2 text-sm font-semibold" colSpan={ROLES.length + 1}>
                      {group.label}
                    </td>
                  </tr>
                  {rows.map((row, index) => (
                    <tr key={row.id} className={index % 2 === 1 ? "bg-muted/40" : undefined}>
                      <td className="px-3 py-2.5 pl-6">{row.label}</td>
                      {ROLES.map((role) => {
                        const checked = isChecked(row, role, draftPermissions, draftExports);
                        const locked = !editable || role === "Administrator";
                        return (
                          <td key={role} className="px-2 py-2.5 text-center">
                            <Checkbox
                              className="mx-auto"
                              checked={checked}
                              disabled={locked}
                              aria-label={`${group.label} ${row.label} for ${role}`}
                              onCheckedChange={(value) => toggle(role, row, value === true)}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
