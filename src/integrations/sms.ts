import "server-only";

// Outgoing SMS (only the driver's "Forgot PIN" code for now). There's no SMS
// provider in the demo (it would be paid, and the phones are made up), so
// nothing leaves the server: in development the code is printed to the
// terminal so the flow can be tested end to end. A real provider (e.g. a
// Saudi SMS gateway) plugs in here; the screens don't change.
export async function sendPinResetSms(to: string, code: string) {
  if (process.env.NODE_ENV !== "production") console.info(`[sms] PIN reset code for ${to}: ${code}`);
}

// Incoming SMS (only the driver's offline SOS). A real gateway would POST it
// to app/api/sms/inbound; in the demo that route is called by hand, and the
// message is logged so the path can be followed end to end.
export function logInboundSms(from: string, summary: string) {
  if (process.env.NODE_ENV !== "production") console.info(`[sms] inbound from ${from}: ${summary}`);
}

// The office number the driver app texts when the phone has no internet.
// Made-up in the demo; a real company sets its gateway number here.
export const OFFICE_SOS_NUMBER = process.env.OFFICE_SOS_NUMBER || "+966110000000";
