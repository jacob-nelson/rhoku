import { hmacSha256Hex, razorpaySignatureValid, whatsappSignatureValid } from './signature.js';

describe('webhook signatures', () => {
  const body = Buffer.from('{"ok":true}');
  const secret = 'webhook-secret';

  it('accepts a matching Razorpay signature', () => {
    expect(razorpaySignatureValid(secret, body, hmacSha256Hex(secret, body))).toBe(true);
  });

  it('rejects a WhatsApp signature that does not match', () => {
    expect(whatsappSignatureValid(secret, body, 'sha256=deadbeef')).toBe(false);
  });
});
