const STATUS_LABEL: Record<string, string> = {
  new: 'New',
  contacted: 'Contacted',
  followUp: 'Follow-up',
  interested: 'Interested',
  joined: 'Joined',
  notInterested: 'Not interested',
  closed: 'Closed',
};

const TEMPERATURE_LABEL: Record<string, string> = {
  hot: 'Hot',
  warm: 'Warm',
  cold: 'Cold',
};

const SOURCE_LABEL: Record<string, string> = {
  walkIn: 'Walk-in',
  phone: 'Walk-in',
  website: 'Website',
  referral: 'Referral',
  instagram: 'Instagram',
  google: 'Google',
  whatsapp: 'WhatsApp',
};

export type EnquirySnapshot = {
  enquiryCode: string;
  name: string;
  phone: string;
  email: string;
  course: string;
  enquiryDate: string;
  source: string;
  status: string;
  remarks: string;
  followUpDate: string;
  nextFollowUpAt: string;
  nextActionDate: string;
  nextAction: string;
  groupAdded: boolean;
  temperature: string;
  temperatureNote: string;
};

export function enquiryStatusLabel(value: string) {
  return STATUS_LABEL[value] ?? value;
}

export function enquirySnapshot(input: {
  code: string;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  course?: string | null;
  enquiryDate?: unknown;
  source?: string | null;
  status?: string | null;
  remarks?: string | null;
  followUpDate?: unknown;
  nextFollowUpAt?: unknown;
  nextActionDate?: unknown;
  nextAction?: string | null;
  groupAdded?: boolean | null;
  temperature?: string | null;
  temperatureNote?: string | null;
}): EnquirySnapshot {
  return {
    enquiryCode: input.code,
    name: input.name ?? '',
    phone: input.phone ?? '',
    email: input.email ?? '',
    course: input.course ?? '',
    enquiryDate: isoDay(input.enquiryDate),
    source: input.source ?? '',
    status: input.status ?? '',
    remarks: input.remarks ?? '',
    followUpDate: isoDay(input.followUpDate),
    nextFollowUpAt: isoDay(input.nextFollowUpAt),
    nextActionDate: isoDay(input.nextActionDate),
    nextAction: input.nextAction ?? '',
    groupAdded: Boolean(input.groupAdded),
    temperature: input.temperature ?? '',
    temperatureNote: input.temperatureNote ?? '',
  };
}

export function enquiryChanges(before: EnquirySnapshot, after: EnquirySnapshot) {
  const changes: Array<{ action: string; detail: string; field: string }> = [];

  if (before.status !== after.status) {
    changes.push({
      action: 'status',
      field: 'status',
      detail: `Status changed from ${label(STATUS_LABEL, before.status)} to ${label(STATUS_LABEL, after.status)}`,
    });
  }
  if (before.nextAction !== after.nextAction) {
    changes.push({
      action: 'next-action',
      field: 'nextAction',
      detail: after.nextAction
        ? `Next action updated to ${after.nextAction}`
        : 'Next action cleared',
    });
  }
  if (before.nextActionDate !== after.nextActionDate) {
    changes.push({
      action: 'next-action-date',
      field: 'nextActionDate',
      detail: dateChange('Next action date', before.nextActionDate, after.nextActionDate),
    });
  }
  if (before.followUpDate !== after.followUpDate) {
    changes.push({
      action: 'follow-up',
      field: 'followUpDate',
      detail: dateChange('Follow-up date', before.followUpDate, after.followUpDate),
    });
  }
  if (before.nextFollowUpAt !== after.nextFollowUpAt) {
    changes.push({
      action: 'next-follow-up',
      field: 'nextFollowUpAt',
      detail: dateChange('Next follow-up', before.nextFollowUpAt, after.nextFollowUpAt),
    });
  }
  if (before.temperature !== after.temperature) {
    changes.push({
      action: 'temperature',
      field: 'temperature',
      detail: `Temperature changed from ${label(TEMPERATURE_LABEL, before.temperature)} to ${label(TEMPERATURE_LABEL, after.temperature)}`,
    });
  }
  if (before.remarks !== after.remarks) {
    changes.push({
      action: 'remarks',
      field: 'remarks',
      detail: after.remarks ? 'Remarks updated' : 'Remarks cleared',
    });
  }
  if (before.course !== after.course) {
    changes.push({
      action: 'course',
      field: 'course',
      detail: after.course
        ? `Course changed from ${before.course || 'none'} to ${after.course}`
        : 'Course cleared',
    });
  }
  if (before.source !== after.source) {
    changes.push({
      action: 'source',
      field: 'source',
      detail: `Source changed from ${label(SOURCE_LABEL, before.source)} to ${label(SOURCE_LABEL, after.source)}`,
    });
  }
  if (before.enquiryDate !== after.enquiryDate) {
    changes.push({
      action: 'enquiry-date',
      field: 'enquiryDate',
      detail: dateChange('Enquiry date', before.enquiryDate, after.enquiryDate),
    });
  }
  if (before.name !== after.name) {
    changes.push({
      action: 'name',
      field: 'name',
      detail: `Student name changed from ${before.name || 'none'} to ${after.name}`,
    });
  }
  if (before.phone !== after.phone) {
    changes.push({
      action: 'contact',
      field: 'phone',
      detail: `Contact changed from ${before.phone || 'none'} to ${after.phone}`,
    });
  }
  if (before.email !== after.email) {
    changes.push({
      action: 'email',
      field: 'email',
      detail: after.email
        ? `Email changed from ${before.email || 'none'} to ${after.email}`
        : 'Email cleared',
    });
  }
  if (before.groupAdded !== after.groupAdded) {
    changes.push({
      action: 'group',
      field: 'groupAdded',
      detail: after.groupAdded ? 'Added to the batch group' : 'Removed from the batch group',
    });
  }

  return changes;
}

function dateChange(labelText: string, before: string, after: string) {
  if (!before && after) return `${labelText} set to ${after}`;
  if (before && !after) return `${labelText} cleared`;
  return `${labelText} changed from ${before} to ${after}`;
}

function label(map: Record<string, string>, value: string) {
  return map[value] ?? value ?? 'none';
}

function isoDay(value: unknown) {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'string') return value.slice(0, 10);
  return '';
}
