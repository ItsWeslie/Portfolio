// Preserve the existing single-message API contract; do not send chat history.
export async function requestWesMindReply(url, question, signal, fetcher = fetch) {
  if (typeof url !== "string" || !url.trim()) throw new Error("WesMind API URL is not configured");
  const response = await fetcher(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: question }),
    signal,
  });
  if (!response.ok) throw new Error(`WesMind request failed (${response.status})`);
  const data = await response.json();
  if (typeof data?.reply !== "string" || !data.reply.trim()) {
    throw new Error("WesMind returned an empty or invalid reply");
  }
  return data.reply.trim();
}
