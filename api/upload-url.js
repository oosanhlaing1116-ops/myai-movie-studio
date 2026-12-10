import { createHash, createHmac, randomUUID } from "node:crypto";

const MAX_BYTES = 1024 * 1024 * 1024;
const TYPES = new Set(["video/mp4", "video/webm", "video/quicktime", "video/mpeg"]);

function hmac(key, value) {
  return createHmac("sha256", key).update(value, "utf8").digest();
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function enc(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}
function signingKey(secret, date) {
  const kDate = hmac("AWS4" + secret, date);
  const kRegion = hmac(kDate, "auto");
  const kService = hmac(kRegion, "s3");
  return hmac(kService, "aws4_request");
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
    return res.status(503).json({
      error: "Cloud video storage is not configured yet. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME in the hosting environment."
    });
  }

  const { mimeType, fileSize } = req.body || {};
  if (!TYPES.has(mimeType)) {
    return res.status(400).json({ error: "Choose an MP4, WebM, MOV, or MPEG video." });
  }
  if (!Number.isSafeInteger(fileSize) || fileSize < 1 || fileSize > MAX_BYTES) {
    return res.status(413).json({ error: "Video must be between 1 byte and 1 GiB (1,073,741,824 bytes)." });
  }

  const ext = ({ "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "video/mpeg": "mpeg" })[mimeType];
  const key = "incoming/" + randomUUID() + "." + ext;
  const host = R2_ACCOUNT_ID + ".r2.cloudflarestorage.com";
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\\.\\d{3}/, "");
  const date = amzDate.slice(0, 8);
  const scope = date + "/auto/s3/aws4_request";
  const canonicalUri = "/" + enc(R2_BUCKET_NAME) + "/" + key.split("/").map(enc).join("/");
  const params = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": R2_ACCESS_KEY_ID + "/" + scope,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": "900",
    "X-Amz-SignedHeaders": "host"
  };
  const canonicalQuery = Object.keys(params).sort().map(k => enc(k) + "=" + enc(params[k])).join("&");

  // CanonicalHeaders already ends with a newline. Do not add a second blank
  // line before SignedHeaders; that produces a signature R2 will reject.
  const canonicalRequest =
    "PUT\n" +
    canonicalUri + "\n" +
    canonicalQuery + "\n" +
    "host:" + host + "\n" +
    "host\n" +
    "UNSIGNED-PAYLOAD";
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonicalRequest)].join("\n");
  const signature = createHmac("sha256", signingKey(R2_SECRET_ACCESS_KEY, date)).update(stringToSign).digest("hex");
  const uploadUrl = "https://" + host + canonicalUri + "?" + canonicalQuery + "&X-Amz-Signature=" + signature;

  return res.status(200).json({
    key,
    uploadUrl,
    method: "PUT",
    headers: { "Content-Type": mimeType },
    expiresIn: 900,
    maximumBytes: MAX_BYTES,
    note: "Upload directly from the browser to private R2 storage. A separate processing worker is required before this source can be analyzed and rendered."
  });
}
