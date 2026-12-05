/**
 * Optional heads-up email to maintainers when something new arrives.
 * It deliberately contains no personal details: reviewers open the Supabase dashboard to read them.
 * Requires RESEND_API_KEY, SUBMISSION_NOTIFY_EMAIL and SUBMISSION_FROM_EMAIL; otherwise does nothing.
 */
export async function notifyMaintainers(subject: string, text: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.SUBMISSION_NOTIFY_EMAIL;
  const from = process.env.SUBMISSION_FROM_EMAIL;
  if (!apiKey || !to || !from) return;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: to.split(",").map((value) => value.trim()), subject, text })
    });
    if (!response.ok) console.error("[submissions] notification failed", response.status);
  } catch (error) {
    console.error("[submissions] notification failed", (error as Error).message);
  }
}

/**
 * Emails a full submission to SUGGESTIONS_INBOX (used when there is no database).
 * The email is the record: keep it, it holds the consent wording version and time.
 */
export async function emailSubmission(subject: string, text: string, replyTo?: string, inbox?: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = inbox || process.env.SUGGESTIONS_INBOX;
  const from = process.env.SUBMISSION_FROM_EMAIL;
  if (!apiKey || !to || !from) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: to.split(",").map((value) => value.trim()),
        subject,
        text,
        ...(replyTo ? { reply_to: replyTo } : {})
      })
    });
    if (!response.ok) console.error("[submissions] email delivery failed", response.status);
    return response.ok;
  } catch (error) {
    console.error("[submissions] email delivery failed", (error as Error).message);
    return false;
  }
}
