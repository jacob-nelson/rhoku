const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID.test(value);
}

export function idOrCode(tenantId: string, value: string) {
  return isUuid(value) ? { tenantId, id: value } : { tenantId, code: value };
}

export function idOrKey(tenantId: string, value: string) {
  return isUuid(value) ? { tenantId, id: value } : { tenantId, key: value };
}
