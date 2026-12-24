import { createHmac, timingSafeEqual } from 'node:crypto';

export function hmacSha256Hex(secret: string, body: Buffer) {
  return createHmac('sha256', secret).update(body).digest('hex');
}

export function signaturesMatch(expected: string, actual: string) {
  const left = Buffer.from(expected);
  const right = Buffer.from(actual);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function razorpaySignatureValid(secret: string, body: Buffer, header: string | undefined) {
  if (!header) return false;
  return signaturesMatch(hmacSha256Hex(secret, body), header);
}

export function whatsappSignatureValid(secret: string, body: Buffer, header: string | undefined) {
  if (!header?.startsWith('sha256=')) return false;
  return signaturesMatch(hmacSha256Hex(secret, body), header.slice('sha256='.length));
}
