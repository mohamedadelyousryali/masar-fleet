import "server-only";

// Outgoing email (only the password-reset link for now). With RESEND_API_KEY
// set it sends through Resend's API; without it, nothing leaves the server:
// in development the link is printed to the terminal so the flow can be
// tested end to end. The demo has no email provider on purpose (free tier,
// no real inboxes), and the page tells the user the same thing either way.
export async function sendPasswordResetEmail(to: string, link: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV !== "production") console.info(`[email] password reset for ${to}: ${link}`);
    return;
  }
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Masar <onboarding@resend.dev>",
      to,
      subject: "Reset your Masar password",
      text: `Use this link to choose a new password. It works once and expires in 30 minutes.\n\n${link}`,
    }),
  });
}
