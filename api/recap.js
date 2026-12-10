export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "Server setup မပြီးသေးပါ။ Vercel မှာ GEMINI_API_KEY ထည့်ရန်လိုအပ်ပါတယ်။"
    });
  }

  const body = req.body || {};
  const story = typeof body.story === "string" ? body.story.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 160) : "";
  const language = body.language === "en" ? "English" : "Burmese";

  if (story.length < 80) {
    return res.status(400).json({ error: "ဇာတ်လမ်းအကြောင်းအရာကို အနည်းဆုံး စာလုံး ၈၀ ခန့် ထည့်ပေးပါ။" });
  }
  if (story.length > 18000) {
    return res.status(413).json({ error: "စာသားရှည်လွန်းနေပါတယ်။ အပိုင်းခွဲပြီး ထည့်ပေးပါ။" });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const prompt = [
    "You are a careful movie-recap script editor.",
    "Create a clear, engaging recap using ONLY the synopsis or story text supplied by the user.",
    "Do not invent scenes, character names, events, dialogue, endings, or facts not present in the supplied text.",
    "If the source is incomplete, keep the recap limited to what is known.",
    "Do not reproduce copyrighted dialogue or long passages from any known movie.",
    "Write in " + language + ".",
    "Use a natural narration style with a short opening, coherent story flow, and a concise ending.",
    "Do not claim that the result is a verified summary of the full movie.",
    title ? "Movie title supplied by user: " + title : "",
    "User-provided story / synopsis:\n" + story
  ].filter(Boolean).join("\n\n");

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.45, maxOutputTokens: 1800 }
        })
      }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data?.error?.message || "AI service request failed";
      console.error("Gemini recap error:", response.status, message);
      return res.status(response.status === 429 ? 429 : 502).json({
        error: response.status === 429
          ? "AI အသုံးပြုမှုကန့်သတ်ချက် ပြည့်နေပါတယ်။ ခဏနားပြီး ပြန်ကြိုးစားပါ။"
          : "AI Recap ဝန်ဆောင်မှုကို ချိတ်ဆက်မရပါ။ API Key နှင့် Model သတ်မှတ်ချက်ကို စစ်ဆေးပါ။"
      });
    }

    const recap = (data?.candidates?.[0]?.content?.parts || [])
      .map(part => part.text || "")
      .join("\n")
      .trim();

    if (!recap) {
      return res.status(502).json({ error: "AI မှ Recap စာသား မရရှိခဲ့ပါ။ ပြန်ကြိုးစားပါ။" });
    }

    return res.status(200).json({ recap, model });
  } catch (error) {
    console.error("Recap API network error:", error);
    return res.status(502).json({ error: "AI ဝန်ဆောင်မှုနှင့် ချိတ်ဆက်ရာတွင် ပြဿနာဖြစ်နေပါတယ်။" });
  }
}
