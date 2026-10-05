import "server-only";

// Outgoing SMS (only the driver's "Forgot PIN" code for now). There's no SMS
// provider in the demo (it would be paid, and the phones are made up), so
// nothing leaves the server: in development the code is printed to the
// terminal so the flow can be tested end to end. A real provider (e.g. a
// Saudi SMS gateway) plugs in here; the screens don't change.
export async function sendPinResetSms(to: string, code: string) {
  if (process.env.NODE_ENV !== "production") console.info(`[sms] PIN reset code for ${to}: ${code}`);
}
