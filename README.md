# MY AI MOVIE RECAP

This project is a Vercel-hosted movie recap writing app.

## Gemini AI setup

1. Create a Gemini API key in Google AI Studio: https://aistudio.google.com/app/apikey
2. In Vercel, open this project → Settings → Environment Variables.
3. Add `GEMINI_API_KEY` and paste the key as its value. Keep it private; never add it to HTML, JavaScript, or GitHub.
4. Enable it for Production (and Preview if needed), save, then redeploy the latest deployment.
5. The app calls the server-side `POST /api/recap` route. The API key is not sent to the browser.

Optional: set `GEMINI_MODEL` to a model enabled for your Google AI Studio project. The default is `gemini-2.5-flash`.

## Current features

- Burmese / English interface.
- AI recap draft from user-provided synopsis or story text.
- Browser speech playback where supported.
- Download recap text.
- Local video preview.

## Not yet implemented

- Automatic movie lookup from title.
- Upload processing, transcription, or automatic recap from video/audio.
- Automatic subtitle generation or rendered recap video.
- User accounts and server-enforced one-free-use-per-user.
- RM 5 payment collection, payment verification/webhooks, refunds, and customer history.
- Automated copyright matching or legal clearance.

The app must not claim a movie is copyright-free based only on a recap. Use content you own or have permission to use. Do not charge customers until authentication, usage limits, payments, provider costs, and failure handling are implemented and tested.
