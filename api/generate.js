export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.FAL_KEY;
  if (!key) return res.status(500).json({ error: "Server is missing FAL_KEY. Add it in your hosting environment variables." });
  const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
  if (prompt.length < 5 || prompt.length > 2000) return res.status(400).json({ error: "Prompt must be between 5 and 2000 characters." });
  const duration = req.body?.duration === "10" ? "10" : "5";
  try {
    const upstream = await fetch("https://queue.fal.run/fal-ai/kling-video/v2.6/pro/text-to-video", {
      method: "POST",
      headers: { "Authorization": "Key " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, duration, aspect_ratio: "16:9", generate_audio: true })
    });
    const data = await upstream.json();
    if (!upstream.ok) return res.status(upstream.status).json({ error: data.detail || data.error || "fal request failed" });
    if (!data.request_id) return res.status(502).json({ error: "Video service did not return a request ID." });
    return res.status(202).json({ request_id: data.request_id, status_url: data.status_url, response_url: data.response_url });
  } catch (e) {
    return res.status(502).json({ error: "Could not reach video generation service." });
  }
}