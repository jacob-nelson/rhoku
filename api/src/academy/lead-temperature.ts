export type LeadTemperature = 'hot' | 'warm' | 'cold';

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

export const DEFAULT_LEAD_TEMPERATURE_SETTINGS: LeadTemperatureSettings = {
  hot: {
    description: 'Wants to join within a week, asked for fee details, or visited the centre.',
    followUpDays: 1,
  },
  warm: {
    description: 'Interested but comparing options or waiting for a decision.',
    followUpDays: 3,
  },
  cold: {
    description: 'Not responding, or said "maybe later".',
    followUpDays: 14,
  },
  hotInactivityDays: 5,
  whatsappTemplates: {
    hot: 'Hi {{name}}, following up on your enquiry for {{course}}. I can share fee details and the next batch start. Reply if you would like to visit or join.',
    warm: 'Hi {{name}}, checking in about {{course}} at {{academy}}. Happy to answer questions or arrange a visit when you are ready.',
    cold: 'Hi {{name}}, a new batch for {{course}} is starting soon at {{academy}}. Reply if you would like details.',
  },
};

export function parseLeadTemperatureSettings(raw: unknown): LeadTemperatureSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_LEAD_TEMPERATURE_SETTINGS;
  const value = raw as Record<string, unknown>;
  return {
    hot: level(value.hot, DEFAULT_LEAD_TEMPERATURE_SETTINGS.hot),
    warm: level(value.warm, DEFAULT_LEAD_TEMPERATURE_SETTINGS.warm),
    cold: level(value.cold, DEFAULT_LEAD_TEMPERATURE_SETTINGS.cold),
    hotInactivityDays: positiveInt(value.hotInactivityDays, DEFAULT_LEAD_TEMPERATURE_SETTINGS.hotInactivityDays),
    whatsappTemplates: {
      hot: template(value.whatsappTemplates, 'hot', DEFAULT_LEAD_TEMPERATURE_SETTINGS.whatsappTemplates.hot),
      warm: template(value.whatsappTemplates, 'warm', DEFAULT_LEAD_TEMPERATURE_SETTINGS.whatsappTemplates.warm),
      cold: template(value.whatsappTemplates, 'cold', DEFAULT_LEAD_TEMPERATURE_SETTINGS.whatsappTemplates.cold),
    },
  };
}

export function leadTemperatureLabel(value: LeadTemperature) {
  return value === 'hot' ? 'Hot' : value === 'warm' ? 'Warm' : 'Cold';
}

export function addDays(isoDay: string, days: number) {
  const date = new Date(`${isoDay}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function nextFollowUpFromTemperature(
  temperature: LeadTemperature,
  settings: LeadTemperatureSettings,
  fromIsoDay = new Date().toISOString().slice(0, 10),
) {
  const days = settings[temperature].followUpDays;
  return addDays(fromIsoDay, days);
}

export function daysSince(isoDayOrDate: string | Date | null | undefined) {
  if (!isoDayOrDate) return Number.POSITIVE_INFINITY;
  const day = typeof isoDayOrDate === 'string' ? isoDayOrDate.slice(0, 10) : isoDayOrDate.toISOString().slice(0, 10);
  const then = new Date(`${day}T00:00:00.000Z`).getTime();
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).getTime();
  return Math.floor((today - then) / 86_400_000);
}

export function shouldSuggestCooling(input: {
  temperature: LeadTemperature | null | undefined;
  lastActivityAt: Date | string | null | undefined;
  temperatureUpdatedAt: Date | string | null | undefined;
  settings: LeadTemperatureSettings;
}) {
  if (input.temperature !== 'hot') return false;
  const anchor = input.lastActivityAt ?? input.temperatureUpdatedAt;
  if (!anchor) return false;
  return daysSince(anchor) >= input.settings.hotInactivityDays;
}

function level(raw: unknown, fallback: LeadTemperatureLevelSettings): LeadTemperatureLevelSettings {
  if (!raw || typeof raw !== 'object') return fallback;
  const value = raw as Record<string, unknown>;
  return {
    description: typeof value.description === 'string' ? value.description : fallback.description,
    followUpDays: positiveInt(value.followUpDays, fallback.followUpDays),
  };
}

function template(raw: unknown, key: LeadTemperature, fallback: string) {
  if (!raw || typeof raw !== 'object') return fallback;
  const value = (raw as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : fallback;
}

function positiveInt(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}