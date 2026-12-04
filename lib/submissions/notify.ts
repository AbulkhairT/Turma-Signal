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
