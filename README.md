# MY AI MOVIE RECAP

A Vercel-hosted movie recap prototype with Burmese-first recap writing, video analysis, AI narration, and subtitle export.

## Gemini setup

1. Create a Gemini API key in Google AI Studio: https://aistudio.google.com/app/apikey
2. In Vercel, open the project → Settings → Environment Variables.
3. Add `GEMINI_API_KEY` as a server-side environment variable. Never expose this key in browser code or commit it to GitHub.
4. Enable the variable for the required deployment environments, save, and redeploy.
5. Optional model overrides: `GEMINI_MODEL`, `GEMINI_VIDEO_MODEL`, and `GEMINI_TTS_MODEL`.

## Current prototype features

- Burmese / English interface.
- Recap text generation from a user-provided synopsis or script.
- Upload a video up to 1 GiB directly to private Cloudflare R2 storage; AI analysis is not yet connected to this upload flow.
- Download recap text and the edit decision list separately.
- Generate Burmese AI narration as sentence-aligned WAV segments.
- Download an SRT subtitle file whose sentence time ranges are based on the actual duration of each generated narration segment.
- Local video preview.

## Deployment diagnostics

- Added `GET /api/health`, a safe configuration check that reports whether Gemini, Cloudflare R2, and FAL environment variables are present without exposing their values.
- After deployment, open `/api/health` on the app domain to inspect configuration flags and the currently unavailable production capabilities. A successful health response does not mean video rendering, payments, or copyright scanning are implemented.

## In-app diagnostics and source validation

- The home page now includes a system-status panel that calls `GET /api/health` and shows whether Gemini, R2, and FAL environment variables are present.
- The panel also explicitly reports that long-video processing, rendered MP4 export, payments, and fingerprint matching are unavailable until their backend services are implemented.
- Added a GitHub Actions workflow at `.github/workflows/validate.yml` to check API and inline browser JavaScript syntax on pushes and pull requests.
- A health check only verifies environment-variable presence; it does not validate credentials with providers or prove that an end-to-end job succeeds.

## Large-video upload foundation

- Added `POST /api/upload-url`, which issues a short-lived, private Cloudflare R2 presigned PUT URL. The browser can upload directly to R2 instead of sending a large video through a Vercel Function.
- Required Vercel environment variables: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME`. Create a private R2 bucket and an R2 API token with object write permission. Never put these credentials in browser code or GitHub.
- The endpoint enforces a 1 GiB maximum single PUT and returns a 15-minute upload URL.
- This endpoint is infrastructure only: it does not yet start AI analysis or MP4 rendering. The front end and a durable background processing worker still need to be connected.

## Important current limits

- The previous small Base64 upload path has been retired. The video upload UI now uses the R2 direct-upload flow and enforces a 1 GiB limit. R2 credentials and bucket CORS must be configured for browser uploads to succeed. This is upload testing only, not a 90-minute AI recap workflow.
- The AI edit decision list is guidance only. The app does not yet cut, join, or render the uploaded source video.
- WAV narration segments and the SRT file are separate outputs. A final MP4 with the selected source clips, Burmese narration, embedded/synchronized subtitles, transitions, and licensed background music is not implemented yet.
- Subtitle timing follows each generated narration segment's measured duration; it is sentence-level timing, not word-level karaoke timing.
- Copyright matching / fingerprint scanning is not implemented. A recap or edit does not guarantee copyright clearance or prevent a claim.
- Authentication, one-free-use-per-account enforcement, payment processing, subscription management, refunds, and usage history are not implemented.

## Product plan decisions

- One free use per account.
- Pay-per-recap: RM 5 per recap.
- Premium subscription: RM 50 per month, up to 100 recaps per month.
- Both pay-per-recap and monthly subscription are intended.
- The prices are displayed for planning only; the app does not currently collect money or enforce limits.

## Architecture required for the requested 90-minute workflow

A 90-minute source video cannot be sent as a base64 request through the current Vercel function endpoint. A first R2 presigned-upload endpoint is now present, but it is not wired into the UI or processing pipeline yet. Production still requires resumable/multipart upload, a durable job queue and status store, a long-running media worker with FFmpeg or a managed video-rendering service, and temporary storage/cleanup for source and output assets. Gemini analysis must be performed in supported segments and the timestamps reconciled into a verified edit decision list before rendering.

Do not expose storage credentials or signing secrets in browser code. Do not begin charging customers until authentication, usage enforcement, payment verification/webhooks, failure handling, and provider costs are implemented and tested.

## Copyright and responsible use

Use video, music, dialogue, and images that you own, have licensed, or are otherwise legally permitted to use. Favor original commentary and analysis, only the excerpts genuinely needed for the review, original narration and subtitles, licensed music, and appropriate attribution. Cropping, mirroring, changing pitch/speed, or hiding watermarks to bypass copyright detection is not supported. Editing does not itself make copyrighted material lawful to use.
