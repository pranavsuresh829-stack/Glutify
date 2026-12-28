// Web3Forms documents this access key as a public form routing identifier, not a secret API key.
const WEB3FORMS_ACCESS_KEY = "3dec7ef1-6a40-4f79-9066-f405ab304cc9";
export const FEEDBACK_ENDPOINT = "https://api.web3forms.com/submit";
export const FEEDBACK_CATEGORIES = {
  ingredient: "Incorrect ingredient flag",
  barcode: "Missing or wrong product",
  bug: "Something isn't working",
  idea: "Feature suggestion",
  other: "Other feedback",
} as const;
export type FeedbackCategory = keyof typeof FEEDBACK_CATEGORIES;
export const FEEDBACK_LIMIT = 1500;
export const EMAIL_LIMIT = 254;
export type FeedbackDraft = { category: FeedbackCategory; message: string; email: string; captchaToken?: string };

export function feedbackPayload(draft: FeedbackDraft, requireCaptcha = false): { ok: true; payload: Record<string, string> } | { ok: false; message: string } {
  if (!Object.prototype.hasOwnProperty.call(FEEDBACK_CATEGORIES, draft.category)) return { ok: false, message: "Choose a feedback category." };
  const message = draft.message.trim();
  const email = draft.email.trim();
  if (message.length < 5 || message.length > FEEDBACK_LIMIT) return { ok: false, message: "Enter a message between 5 and 1,500 characters." };
  if (email && (email.length > EMAIL_LIMIT || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { ok: false, message: "Enter a valid email, or leave it blank." };
  }
  const token = draft.captchaToken;
  if (requireCaptcha && (!token || token.length > 8192 || /\s/.test(token))) return { ok: false, message: "Complete the spam verification before sending." };
  const category = FEEDBACK_CATEGORIES[draft.category];
  const payload: Record<string, string> = {
    access_key: WEB3FORMS_ACCESS_KEY,
    subject: "Glutify feedback — " + category,
    from_name: "Glutify app",
    category,
    message,
    botcheck: "",
  };
  if (email) { payload.email = email; payload.replyto = email; }
  if (requireCaptcha && token) payload["h-captcha-response"] = token;
  return { ok: true, payload };
}

export async function submitFeedback(payload: Record<string, string>, request: typeof fetch = fetch): Promise<boolean> {
  try {
    const response = await request(FEEDBACK_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return false;
    const data: unknown = await response.json();
    return typeof data === "object" && data !== null && "success" in data && data.success === true;
  } catch { return false; }
}
