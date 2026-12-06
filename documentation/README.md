# SMART DAFTAR AI

Production-oriented debt management SaaS built with React, Express, PostgreSQL and Prisma.

## Setup
1. Install Node.js 20+
2. Start PostgreSQL and set `DATABASE_URL` in `.env`
3. Run `npm install`
4. Run `npm run db:generate && npm run db:push && npm run db:seed`
5. Run `npm run dev`

## SMART AI
Set `GOOGLE_API_KEY` in the root `.env` file to an active Google AI Studio API key. `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite` and can be changed there. If `GOOGLE_API_KEY` is not set, the backend can use `OPENAI_API_KEY` with `OPENAI_MODEL` (default `gpt-4o-mini`) instead. Keep API keys server-side; never add them to frontend environment variables or commit them. Restart the backend after changing `.env`. The AI chat uses the signed-in shop's debt and payment summaries to answer questions in Uzbek. Chat messages are stored per user and shop in PostgreSQL.

Frontend: http://localhost:5173
API: http://localhost:4000

## Paid subscriptions with Click
Paid plans use Click Merchant API invoice creation and Click Shop API callbacks. Add `CLICK_SERVICE_ID`, `CLICK_MERCHANT_USER_ID`, and `CLICK_SECRET_KEY` to the root `.env` file using the credentials issued for the merchant account. Keep these values server-side and never commit them.

Deploy the API at a public HTTPS address before enabling live payments. In the Click merchant settings, register these callback endpoints:
- Prepare: `https://your-api-domain/api/click/prepare`
- Complete: `https://your-api-domain/api/click/complete`

Set `PUBLIC_API_URL` to that public API origin for deployment documentation and set `FRONTEND_URL` to the public frontend origin. The invoice is sent to the shop owner's registered phone number in Click. A successful signed Complete callback activates the selected plan; an unpaid or cancelled invoice does not. Localhost is not reachable by Click, so local checkout cannot receive real callbacks.

The Starter plan includes core customer, debt, and payment workflows. Pro unlocks reports and CSV export; Premium unlocks SMART AI. The backend enforces these feature levels and returns to Starter when a paid subscription expires.
