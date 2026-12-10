export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const checks = {
    gemini: Boolean(process.env.GEMINI_API_KEY),
    cloudflareR2: Boolean(
      process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME
    ),
    fal: Boolean(process.env.FAL_KEY)
  };

  return res.status(200).json({
    ok: true,
    app: "MY AI MOVIE RECAP",
    checks,
    capabilities: {
      textRecap: checks.gemini,
      smallVideoAnalysis: checks.gemini,
      directLargeVideoUpload: checks.cloudflareR2,
      renderedEditedMp4: false,
      persistentJobs: false,
      payments: false,
      copyrightFingerprintDatabase: false
    },
    message: "This endpoint reports configuration only; it does not start a video job."
  });
}
