import { DEFAULT_FEE_COLLECTION_RULES } from "@/lib/fee-ledger";
import { DEFAULT_LEAD_TEMPERATURE_SETTINGS } from "@/lib/lead-temperature";
import { copyPermissions, DEFAULT_EXPORT_ROLES } from "@/lib/permissions";
import type { AcademyData } from "@/lib/types";

export function emptyAcademy(): AcademyData {
  return {
    permissions: copyPermissions(),
    exportRoles: DEFAULT_EXPORT_ROLES,
    courses: [],
    batches: [],
    enquiries: [],
    admissions: [],
    expenses: [],
    placements: [],
    consultancy: [],
    staff: [],
    tests: [],
    audit: [],
    enquiryLogs: [],
    enquiryTemperatureHistory: [],
    leadTemperatureSettings: DEFAULT_LEAD_TEMPERATURE_SETTINGS,
    feeCollectionRules: DEFAULT_FEE_COLLECTION_RULES,
    googleConnection: {
      status: "disconnected",
      accountEmail: "",
      connectedOn: "",
      connectedBy: "",
      lastSyncedAt: "",
      requireReplyApproval: true,
    },
    googleLocations: [],
    googleReviews: [],
    organization: {
      name: "Academy",
      tagline: "",
      address: "",
      phone: "",
      email: "",
      website: "",
      logo: "",
    },
  };
}
