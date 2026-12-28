// Bound decoded bytes before parsing remote responses. Content-Length alone is not trustworthy.
export async function boundedResponseText(response: Response, maxBytes: number): Promise<string> {
  const announced = response.headers.get("content-length");
  if (announced && /^\d+$/.test(announced) && Number(announced) > maxBytes) {
    await response.body?.cancel().catch(() => {});
    throw new Error("Upstream response too large");
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let total = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      total += value.byteLength;
      if (total > maxBytes) throw new Error("Upstream response too large");
      text += decoder.decode(value, { stream: true });
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally { reader.releaseLock(); }
}
