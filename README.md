# MY AI MOVIE STUDIO

Front-end and API intended to deploy together on Vercel.

## fal.ai setup

1. Import this GitHub repository into Vercel.
2. In Vercel Project Settings → Environment Variables, add `FAL_KEY` with your fal.ai API key.
3. Redeploy after adding the variable.
4. Open your Vercel deployment URL. The browser calls the same-origin `/api/generate` and `/api/status` routes.

Never put the fal API key in HTML, JavaScript, or GitHub.

## API routes

- `POST /api/generate` with JSON `{"prompt":"..."}` queues a Kling 2.6 Pro text-to-video job.
- `GET /api/status?request_id=...` checks the job and returns the completed video URL.

fal.ai generation consumes prepaid credits. Review current model pricing before use.

## Not production-ready for paid customers

User login, a database-backed one-free-generation-per-user limit, RM 5 payment collection, verified payment webhooks, refunds, abuse prevention, and persistent job history are not implemented. Do not charge users until these are built and tested. RM 5 may not cover the provider generation cost.
