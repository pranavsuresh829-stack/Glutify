import { boundedResponseText } from "./boundedResponse";

// Separate environment-specific form; deliberately public routing identifier, not a credential.
const formId = process.env.NEXT_PUBLIC_FEEDBACK_FORM_ID?.trim();
const activeFormId = formId ?? "";
// Explicit build-time opt-in after the provider CAPTCHA setting has been checked.
// This is a UI release gate, not a substitute for server-side CAPTCHA enforcement.
export function feedbackUiEnabled(id: string, enabled: string | undefined): boolean {
  return enabled === "true" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id);
}
export const feedbackConfigured = feedbackUiEnabled(activeFormId, process.env.NEXT_PUBLIC_FEEDBACK_UI_ENABLED);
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

function validCaptcha(token: unknown): token is string {
  return typeof token === "string" && token.length > 0 && token.length <= 8192 && !/\s/.test(token);
}

export function feedbackPayload(draft: FeedbackDraft): { ok: true; payload: Record<string, string> } | { ok: false; message: string } {
  if (!feedbackConfigured) return { ok: false, message: "Feedback is temporarily unavailable." };
  if (!Object.prototype.hasOwnProperty.call(FEEDBACK_CATEGORIES, draft.category)) return { ok: false, message: "Choose a feedback category." };
  const message = draft.message.trim();
  const email = draft.email.trim();
  if (message.length < 5 || message.length > FEEDBACK_LIMIT) return { ok: false, message: "Enter a message between 5 and 1,500 characters." };
  if (email && (email.length > EMAIL_LIMIT || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { ok: false, message: "Enter a valid email, or leave it blank." };
  }
  const token = draft.captchaToken;
  if (!validCaptcha(token)) return { ok: false, message: "Complete the spam verification before sending." };
  const category = FEEDBACK_CATEGORIES[draft.category];
  const payload: Record<string, string> = {
    access_key: activeFormId,
    subject: "Glutify feedback — " + category,
    from_name: "Glutify app",
    category,
    message,
    botcheck: "",
  };
  if (email) { payload.email = email; payload.replyto = email; }
  payload["h-captcha-response"] = token;
  return { ok: true, payload };
}

export async function submitFeedback(payload: Record<string, string>, request: typeof fetch = fetch): Promise<boolean> {
  if (!feedbackConfigured || payload.access_key !== activeFormId || !validCaptcha(payload["h-captcha-response"])) return false;
  try {
    const response = await request(FEEDBACK_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
      redirect: "error",
    });
    if (!response.ok) return false;
    const data: unknown = JSON.parse(await boundedResponseText(response, 64 * 1024));
    return typeof data === "object" && data !== null && "success" in data && data.success === true;
  } catch { return false; }
}
