// Marks text our own AI wrote for an interview, so /api/speak reads only that
// and can't be used as a free voice service for anything else. Server only.
import { createHmac, timingSafeEqual } from "crypto";

export function signText(sessionId: string, text: string): string {
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update(`speak\n${sessionId}\n${text}`)
    .digest("hex");
}

export function isSignedText(sessionId: string, text: string, signature: string): boolean {
  const expected = Buffer.from(signText(sessionId, text));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
