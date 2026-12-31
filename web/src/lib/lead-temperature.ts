export type LeadTemperature = "hot" | "warm" | "cold";

export type LeadTemperatureLevelSettings = {
  description: string;
  followUpDays: number;
};

export type LeadTemperatureSettings = {
  hot: LeadTemperatureLevelSettings;
  warm: LeadTemperatureLevelSettings;
  cold: LeadTemperatureLevelSettings;
  hotInactivityDays: number;
  whatsappTemplates: Record<LeadTemperature, string>;
};

export const ENQUIRY_TEMPERATURES = ["Hot", "Warm", "Cold"] as const;
export type EnquiryTemperatureLabel = (typeof ENQUIRY_TEMPERATURES)[number];

export const DEFAULT_LEAD_TEMPERATURE_SETTINGS: LeadTemperatureSettings = {
  hot: {
    description: "Wants to join within a week, asked for fee details, or visited the centre.",
    followUpDays: 1,
  },
  warm: {
    description: "Interested but comparing options or waiting for a decision.",
    followUpDays: 3,
  },
  cold: {
    description: 'Not responding, or said "maybe later".',
    followUpDays: 14,
  },
  hotInactivityDays: 5,
  whatsappTemplates: {
    hot: "Hi {{name}}, following up on your enquiry for {{course}}. I can share fee details and the next batch start. Reply if you would like to visit or join.",
    warm: "Hi {{name}}, checking in about {{course}} at {{academy}}. Happy to answer questions or arrange a visit when you are ready.",
    cold: "Hi {{name}}, a new batch for {{course}} is starting soon at {{academy}}. Reply if you would like details.",
  },
};

const TEMP_TO_UI: Record<LeadTemperature, EnquiryTemperatureLabel> = {
  hot: "Hot",
  warm: "Warm",
  cold: "Cold",
};

export const TEMPERATURE_TO_API: Record<EnquiryTemperatureLabel, LeadTemperature> = {
  Hot: "hot",
  Warm: "warm",
  Cold: "cold",
};

export function temperatureFromApi(value: string | null | undefined): EnquiryTemperatureLabel | "" {
  if (value === "hot") return "Hot";
  if (value === "warm") return "Warm";
  if (value === "cold") return "Cold";
  return "";
}

export function temperatureToApi(value: EnquiryTemperatureLabel | ""): LeadTemperature | undefined {
  if (!value) return undefined;
  return TEMPERATURE_TO_API[value];
}

export function temperaturePillClass(value: EnquiryTemperatureLabel | "") {
  if (value === "Hot") return "bg-red-100 text-red-900 border-red-200";
  if (value === "Warm") return "bg-amber-100 text-amber-950 border-amber-200";
  if (value === "Cold") return "bg-slate-200 text-slate-900 border-slate-300";
  return "bg-muted text-muted-foreground border-border";
}

export function parseLeadTemperatureSettings(raw: unknown): LeadTemperatureSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_LEAD_TEMPERATURE_SETTINGS;
  const value = raw as Record<string, unknown>;
  return {
    hot: level(value.hot, DEFAULT_LEAD_TEMPERATURE_SETTINGS.hot),
    warm: level(value.warm, DEFAULT_LEAD_TEMPERATURE_SETTINGS.warm),
    cold: level(value.cold, DEFAULT_LEAD_TEMPERATURE_SETTINGS.cold),
    hotInactivityDays: positiveInt(value.hotInactivityDays, DEFAULT_LEAD_TEMPERATURE_SETTINGS.hotInactivityDays),
    whatsappTemplates: {
      hot: template(value.whatsappTemplates, "hot", DEFAULT_LEAD_TEMPERATURE_SETTINGS.whatsappTemplates.hot),
      warm: template(value.whatsappTemplates, "warm", DEFAULT_LEAD_TEMPERATURE_SETTINGS.whatsappTemplates.warm),
      cold: template(value.whatsappTemplates, "cold", DEFAULT_LEAD_TEMPERATURE_SETTINGS.whatsappTemplates.cold),
    },
  };
}

export function shouldSuggestCooling(input: {
  temperature: EnquiryTemperatureLabel | "";
  lastActivityAt: string;
  temperatureUpdatedAt: string;
  settings: LeadTemperatureSettings;
}) {
  if (input.temperature !== "Hot") return false;
  const anchor = input.lastActivityAt || input.temperatureUpdatedAt;
  if (!anchor) return false;
  const then = new Date(`${anchor.slice(0, 10)}T00:00:00.000Z`).getTime();
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const days = Math.floor((today - then) / 86_400_000);
  return days >= input.settings.hotInactivityDays;
}

export function enquiryFollowUpDue(enquiry: { followUpDate: string; nextFollowUpAt: string }) {
  return enquiry.nextFollowUpAt || enquiry.followUpDate;
}

export function fillWhatsAppTemplate(
  template: string,
  vars: { name: string; course: string; academy: string; batchDate?: string },
) {
  return template
    .replaceAll("{{name}}", vars.name)
    .replaceAll("{{course}}", vars.course || "your course")
    .replaceAll("{{academy}}", vars.academy)
    .replaceAll("{{batchDate}}", vars.batchDate || "soon");
}

function level(raw: unknown, fallback: LeadTemperatureLevelSettings): LeadTemperatureLevelSettings {
  if (!raw || typeof raw !== "object") return fallback;
  const value = raw as Record<string, unknown>;
  return {
    description: typeof value.description === "string" ? value.description : fallback.description,
    followUpDays: positiveInt(value.followUpDays, fallback.followUpDays),
  };
}

function template(raw: unknown, key: LeadTemperature, fallback: string) {
  if (!raw || typeof raw !== "object") return fallback;
  const value = (raw as Record<string, unknown>)[key];
  return typeof value === "string" ? value : fallback;
}

function positiveInt(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}