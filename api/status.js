export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.FAL_KEY;
  const id = typeof req.query.request_id === "string" ? req.query.request_id : "";
  if (!key) return res.status(500).json({ error: "Server is missing FAL_KEY." });
  if (!/^[a-zA-Z0-9-]{10,100}$/.test(id)) return res.status(400).json({ error: "Invalid request_id." });
  const endpoint = "https://queue.fal.run/fal-ai/kling-video/v2.6/pro/text-to-video/requests/" + encodeURIComponent(id);
  try {
    const s = await fetch(endpoint, { headers: { "Authorization": "Key " + key } });
    const data = await s.json();
    if (!s.ok) return res.status(s.status).json({ error: data.detail || data.error || "Status lookup failed" });
    if (data.status !== "COMPLETED") return res.status(200).json({ status: data.status, queue_position: data.queue_position });
    const resultUrl = "https://queue.fal.run/fal-ai/kling-video/v2.6/pro/text-to-video/requests/" + encodeURIComponent(id);
    const resultResponse = await fetch(resultUrl + "/response", { headers: { "Authorization": "Key " + key } });
    const result = await resultResponse.json();
    if (!resultResponse.ok) return res.status(resultResponse.status).json({ error: "Could not retrieve generated video." });
    return res.status(200).json({ status: "COMPLETED", video: result.video || result });
  } catch (e) {
    return res.status(502).json({ error: "Could not check generation status." });
  }
}