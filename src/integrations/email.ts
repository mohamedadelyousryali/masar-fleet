import "server-only";

// Outgoing email: the password-reset link and the invite link. With
// RESEND_API_KEY set it sends through Resend's API; without it, nothing
// leaves the server: in development the link is printed to the terminal so
// the flow can be tested end to end. The demo has no email provider on
// purpose (free tier, no real inboxes), and the page tells the user the same
// thing either way.
async function send(to: string, subject: string, text: string, logLine: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV !== "production") console.info(`[email] ${logLine}`);
    return;
  }
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "Masar <onboarding@resend.dev>", to, subject, text }),
  });
}

export async function sendPasswordResetEmail(to: string, link: string) {
  await send(
    to,
    "Reset your Masar password",
    `Use this link to choose a new password. It works once and expires in 30 minutes.\n\n${link}`,
    `password reset for ${to}: ${link}`
  );
}

export async function sendInviteEmail(to: string, invitedBy: string, link: string, days: number) {
  await send(
    to,
    "You're invited to Masar",
    `${invitedBy} invited you to Masar Fleet. Open this link to set your password and sign in. It works once and expires in ${days} days.\n\n${link}`,
    `invite for ${to}: ${link}`
  );
}
