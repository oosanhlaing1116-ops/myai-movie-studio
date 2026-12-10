export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  return res.status(410).json({
    error: "ဤ Base64 upload endpoint ကို ပိတ်ထားပါပြီ။ 1 GB အထိ ဗီဒီယိုတင်ရန် /api/upload-url မှရသော Cloudflare R2 upload URL ကို အသုံးပြုပါ။ R2 configuration မရှိပါက Vercel environment variables တွင် R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME ထည့်ရန်လိုအပ်သည်။",
    uploadEndpoint: "/api/upload-url",
    maximumBytes: 1024 * 1024 * 1024
  });
}
