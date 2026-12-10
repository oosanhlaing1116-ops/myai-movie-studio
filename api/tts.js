export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "Vercel မှာ GEMINI_API_KEY ထည့်ရန်လိုအပ်ပါတယ်။" });
  }

  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) return res.status(400).json({ error: "အသံဖတ်ရန် Recap စာသားမရှိပါ။" });
  if (Buffer.byteLength(text, "utf8") > 24000) {
    return res.status(413).json({ error: "စာသားရှည်လွန်းနေပါတယ်။ Recap ကို အပိုင်းတိုအဖြစ် ပြန်ထုတ်ပါ။" });
  }

  // Split on sentence/paragraph boundaries so each TTS request remains small.
  const sentences = text.split(/(?<=[။.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const chunks = [];
  let current = "";
  for (const sentence of sentences) {
    if (Buffer.byteLength(sentence, "utf8") > 3000) {
      if (current) chunks.push(current);
      current = "";
      let part = "";
      for (const char of sentence) {
        if (Buffer.byteLength(part + char, "utf8") > 2500) {
          if (part) chunks.push(part);
          part = char;
        } else part += char;
      }
      current = part;
      continue;
    }
    const candidate = current ? current + " " + sentence : sentence;
    if (Buffer.byteLength(candidate, "utf8") > 3000) {
      if (current) chunks.push(current);
      current = sentence;
    } else current = candidate;
  }
  if (current) chunks.push(current);

  const audio = [];
  const model = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";
  try {
    for (const chunk of chunks) {
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          model,
          input: [{
            type: "user_input",
            content: [{
              type: "text",
              text: chunk,
              annotations: [{
                type: "speech_metadata",
                style: "Warm, clear Burmese movie recap narration. Natural conversational pace, expressive but easy to understand."
              }]
            }]
          }],
          response_format: { type: "audio" },
          generation_config: { speech_config: [{ voice: "Kore" }] }
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.error("Gemini TTS error:", response.status, data?.error?.message);
        return res.status(502).json({
          error: "မြန်မာ AI အသံထုတ်မရပါ။ GEMINI_API_KEY ၏ TTS model အသုံးပြုခွင့်ကို စစ်ဆေးပါ။"
        });
      }
      let encoded = data?.output_audio?.data;
      if (!encoded && Array.isArray(data?.steps)) {
        for (const step of data.steps) {
          for (const part of step.content || []) {
            if (part.type === "audio" && part.data) encoded = part.data;
          }
        }
      }
      if (!encoded) {
        return res.status(502).json({ error: "AI မှ အသံဖိုင် မရရှိခဲ့ပါ။" });
      }
      audio.push(encoded);
    }
    return res.status(200).json({ audio, format: "audio/wav", model });
  } catch (error) {
    console.error("TTS network error:", error);
    return res.status(502).json({ error: "အသံဖန်တီးရာတွင် ချိတ်ဆက်မှု ပြဿနာဖြစ်နေပါတယ်။" });
  }
}
