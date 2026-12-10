export const config = { api: { bodyParser: { sizeLimit: "4.5mb" } } };

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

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

  const { fileName, mimeType, videoBase64 } = req.body || {};
  const allowed = new Set([
    "video/mp4", "video/webm", "video/quicktime", "video/mpeg"
  ]);
  if (!allowed.has(mimeType) || typeof videoBase64 !== "string") {
    return res.status(400).json({ error: "MP4, WebM, MOV သို့မဟုတ် MPEG ဗီဒီယိုဖိုင်ကို ရွေးပါ။" });
  }

  const safeBase64 = videoBase64.replace(/^data:[^,]+,/, "");
  const estimatedBytes = Math.floor(safeBase64.length * 3 / 4);
  if (!estimatedBytes || estimatedBytes > 3 * 1024 * 1024) {
    return res.status(413).json({ error: "စမ်းသပ်ဗားရှင်းတွင် ဗီဒီယိုဖိုင် ၃ MB အထိသာ လက်ခံနိုင်ပါတယ်။" });
  }

  let uploadedName = "";
  try {
    const bytes = Buffer.from(safeBase64, "base64");
    const form = new FormData();
    form.append("metadata", new Blob([JSON.stringify({
      file: { display_name: String(fileName || "movie-upload").slice(0, 100) }
    })], { type: "application/json" }));
    form.append("file", new Blob([bytes], { type: mimeType }), "movie-upload");

    const upload = await fetch("https://generativelanguage.googleapis.com/upload/v1beta/files", {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "X-Goog-Upload-Protocol": "multipart" },
      body: form
    });
    const uploadData = await upload.json().catch(() => ({}));
    if (!upload.ok || !uploadData.file?.name) {
      console.error("Gemini video upload failed:", upload.status, uploadData?.error?.message);
      return res.status(502).json({ error: "ဗီဒီယိုကို AI ဝန်ဆောင်မှုသို့ ပို့မရပါ။ ဖိုင်အမျိုးအစားနှင့် API Key ကို စစ်ဆေးပါ။" });
    }
    uploadedName = uploadData.file.name;
    let file = uploadData.file;

    for (let attempt = 0; file.state === "PROCESSING" && attempt < 20; attempt++) {
      await sleep(1500);
      const check = await fetch("https://generativelanguage.googleapis.com/v1beta/" + uploadedName, {
        headers: { "x-goog-api-key": apiKey }
      });
      const checkData = await check.json().catch(() => ({}));
      if (!check.ok) throw new Error("AI video processing status could not be checked");
      file = checkData;
    }
    if (file.state !== "ACTIVE") {
      throw new Error("ဗီဒီယိုကို AI က ပြင်ဆင်မပြီးသေးပါ။ ပိုတိုသော ဗီဒီယိုဖြင့် ပြန်စမ်းပါ။");
    }

    const model = process.env.GEMINI_VIDEO_MODEL || process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const prompt = [
      "သင်သည် ရုပ်ရှင်ဇာတ်လမ်းကို နားလည်ပြီး မြန်မာဘာသာဖြင့် ဇာတ်ကြောင်းပြန်ရေးပေးသော ကျွမ်းကျင်သူဖြစ်သည်။",
      "ပူးတွဲထားသော ဗီဒီယိုကို သေချာကြည့်ရှုပြီး မြင်တွေ့ရသော ဇာတ်ကောင်များ၊ ဖြစ်ရပ်များနှင့် ဇာတ်လမ်းအစဉ်ကိုသာ အခြေခံ၍ မြန်မာဘာသာဖြင့် သဘာဝကျသော Movie Recap တစ်ခုရေးပါ။",
      "ဗီဒီယိုတွင် အင်္ဂလိပ်၊ မလေး၊ ထိုင်း၊ တရုတ်၊ ကိုရီးယား၊ ဂျပန် သို့မဟုတ် အခြားဘာသာစကား ပါဝင်နိုင်သည်။ မူရင်းဘာသာစကားကို ခွဲခြားပြီး နောက်ဆုံးအဖြေကို မြန်မာဘာသာတစ်မျိုးတည်းဖြင့် ရေးပါ။",
      "မမြင်ရသော အဖြစ်အပျက်၊ ဇာတ်ကောင်အမည်၊ နောက်ဆုံးအဆုံးသတ် သို့မဟုတ် စကားပြောခန်းကို မတီထွင်ပါနှင့်။ ဗီဒီယိုအပိုင်းသာ ပေးထားလျှင် အပိုင်းအတွင်း မြင်ရသမျှကိုသာ အကျဉ်းချုပ်ပါ။",
      "Recap တွင် ဇာတ်လမ်းကို နားလည်ရန် မရှိမဖြစ်လိုအပ်သော အချက်များကိုသာ ဦးစားပေးပါ—အဓိကဇာတ်ကောင်များ၊ ရည်ရွယ်ချက်၊ အရေးကြီးဖြစ်ရပ်များ၊ ပဋိပက္ခ၊ အလှည့်အပြောင်း၊ အကျိုးဆက်နှင့် မြင်တွေ့ရသော အဆုံးသတ်။",
      "ထပ်ခါတလဲလဲပြသမှု၊ ဇာတ်လမ်းမတိုးတက်စေသော အခန်းများနှင့် မလိုအပ်သော အသေးစိတ်များကို ချန်လှပ်ပြီး အရေးကြီးအခန်းများကို အကြောင်းအကျိုးဆက်စပ်မှုရှိအောင် ပြန်ဆက်ရေးပါ။",
      "ရနိုင်ပါက အရေးကြီးဖြစ်ရပ်တစ်ခုစီအတွက် ဗီဒီယိုအချိန်မှတ် (HH:MM:SS) ကို ထည့်ပါ။ အချိန်ကို တိတိကျကျ မသိပါက မခန့်မှန်းပါနှင့်။",
      "နောက်ဆုံးတွင် ‘တည်းဖြတ်ရန် အကြံပြုချက်’ ခေါင်းစဉ်ဖြင့် အချိန်မှတ် (HH:MM:SS)၊ ထားရန်/ချန်လှပ်ရန်၊ အကြောင်းပြချက်နှင့် အခန်းချိတ်ဆက်ရန် အကြံပြုချက်တို့ကို ဇယားပုံစံဖြင့် ဖော်ပြပါ။ အချိန်မှတ်ကို မသေချာလျှင် မခန့်မှန်းဘဲ ‘အချိန်မသေချာ’ ဟုရေးပါ။",
      "ဇာတ်လမ်းကို ဝေဖန်သုံးသပ်ခြင်းနှင့် ကိုယ်ပိုင်ရှင်းလင်းချက်/အမြင်ကို အဓိကထားသော မူရင်းမြန်မာ narration အသစ်ရေးပါ။ လိုအပ်သည့်အခါသာ အလွန်တိုတောင်းသော ဗီဒီယိုအပိုင်းကို ဥပမာအဖြစ် ထားရန် အကြံပြုပါ။",
      "မူရင်းရုပ်ရှင်အသံ၊ သီချင်း၊ စကားပြောခန်းနှင့် ရှည်လျားသော scene များကို အစားထိုးသုံးရန် မကြိုးစားပါနှင့်။ မူရင်းအသံ/သီချင်းကို မလိုအပ်လျှင် ဖယ်ရှားရန်၊ ကိုယ်ပိုင် narration၊ ခွင့်ပြုချက်ရှိသော music၊ ကိုယ်ပိုင် subtitle၊ title card နှင့် source credit ထည့်ရန် အကြံပြုပါ။",
      "Crop၊ mirror၊ pitch ပြောင်းခြင်း၊ speed ပြောင်းခြင်း သို့မဟုတ် watermark ဖုံးခြင်းတို့ဖြင့် copyright detection ကို ရှောင်ရန် မည်သည့်အကြံပြုချက်မျှ မပေးပါနှင့်။ Edit လုပ်ခြင်းက copyright ခွင့်ပြုချက်ရရှိခြင်း သို့မဟုတ် claim မဖြစ်ခြင်းကို အာမမခံပါ။",
      "ဤအဖြေသည် edit decision list နှင့် recap စာသားသာဖြစ်ပြီး ဗီဒီယိုဖိုင်ကို အမှန်တကယ် ဖြတ်တောက်/ပေါင်းစည်းပြီးကြောင်း မဆိုပါနှင့်။",
      "မူပိုင်ခွင့်ရှိသော မူရင်းစကားပြောခန်းများကို အရှည်ကြီး မကူးယူပါနှင့်။",
      "အပြည့်အစုံဇာတ်ကားတစ်ကားလုံးကို စစ်ဆေးပြီးကြောင်း မဆိုပါနှင့်။ ဗီဒီယိုထဲတွင် မပါသော အချက်အလက်များကို ခန့်မှန်းမရေးပါနှင့်။"
    ].join("\n");
    const generated = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [
              { file_data: { mime_type: file.mimeType || mimeType, file_uri: file.uri } },
              { text: prompt }
            ]
          }],
          generationConfig: { temperature: 0.35, maxOutputTokens: 3000 }
        })
      }
    );
    const data = await generated.json().catch(() => ({}));
    if (!generated.ok) {
      console.error("Gemini video recap failed:", generated.status, data?.error?.message);
      return res.status(502).json({ error: "AI က ဗီဒီယိုကို Recap မလုပ်နိုင်ပါ။ ပိုတိုသော/ပိုသေးသော ဗီဒီယိုဖြင့် ပြန်စမ်းပါ။" });
    }
    const recap = (data?.candidates?.[0]?.content?.parts || [])
      .map(part => part.text || "").join("\n").trim();
    if (!recap) return res.status(502).json({ error: "ဗီဒီယိုမှ Recap စာသား မရရှိခဲ့ပါ။" });
    return res.status(200).json({ recap, model });
  } catch (error) {
    console.error("Video recap error:", error);
    return res.status(502).json({
      error: error.message || "ဗီဒီယိုကို လုပ်ဆောင်ရာတွင် ပြဿနာဖြစ်နေပါတယ်။"
    });
  } finally {
    if (uploadedName) {
      try {
        await fetch("https://generativelanguage.googleapis.com/v1beta/" + uploadedName, {
          method: "DELETE",
          headers: { "x-goog-api-key": apiKey }
        });
      } catch (cleanupError) {
        console.error("Gemini temporary video cleanup failed:", cleanupError);
      }
    }
  }
}
