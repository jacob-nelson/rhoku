import type { Organization } from "@/lib/types";

export const seedOrganization: Organization = {
  name: "Tech Masters",
  tagline: "Academy desk",
  address: "Thankam Towers, Pattoor, Thiruvananthapuram",
  phone: "9847001000",
  email: "office@gotechmasters.com",
  website: "https://gotechmasters.com",
  logo: "/icon-192.png",
};

export function organizationInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "TM";
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function organizationChangeDetail(before: Organization, after: Organization) {
  const changes: string[] = [];
  const fields: [Exclude<keyof Organization, "logo">, string][] = [
    ["name", "Name"],
    ["tagline", "Tagline"],
    ["address", "Address"],
    ["phone", "Phone"],
    ["email", "Email"],
    ["website", "Website"],
  ];
  for (const [key, label] of fields) {
    if (before[key] === after[key]) continue;
    changes.push(`${label} changed from ${shown(before[key])} to ${shown(after[key])}.`);
  }
  if (before.logo !== after.logo) {
    if (!after.logo) changes.push("Logo removed.");
    else if (!before.logo) changes.push("Logo added.");
    else changes.push("Logo replaced.");
  }
  return changes.join(" ");
}

function shown(value: string) {
  return value.trim() || "blank";
}
