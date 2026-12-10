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
- Upload and analyze a small video with Gemini; Burmese recap and an AI-suggested keep/omit edit decision list.
- Download recap text and the edit decision list separately.
- Generate Burmese AI narration as sentence-aligned WAV segments.
- Download an SRT subtitle file whose sentence time ranges are based on the actual duration of each generated narration segment.
- Local video preview.

## Important current limits

- Video upload is still a 3 MB prototype limit. It is not a 90-minute upload workflow.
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

A 90-minute source video cannot be sent as a base64 request through the current Vercel function endpoint. The next production phase requires direct browser-to-object-storage upload (for example, Cloudflare R2 using short-lived presigned URLs), resumable/multipart upload for large files, a durable job queue and status store, a long-running media worker with FFmpeg or a managed video-rendering service, and temporary storage/cleanup for source and output assets. Gemini analysis must be performed in supported segments and the timestamps reconciled into a verified edit decision list before rendering.

Do not expose storage credentials or signing secrets in browser code. Do not begin charging customers until authentication, usage enforcement, payment verification/webhooks, failure handling, and provider costs are implemented and tested.

## Copyright and responsible use

Use video, music, dialogue, and images that you own, have licensed, or are otherwise legally permitted to use. Favor original commentary and analysis, only the excerpts genuinely needed for the review, original narration and subtitles, licensed music, and appropriate attribution. Cropping, mirroring, changing pitch/speed, or hiding watermarks to bypass copyright detection is not supported. Editing does not itself make copyrighted material lawful to use.
