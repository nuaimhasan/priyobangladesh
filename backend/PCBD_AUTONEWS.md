# Photo Card BD Auto News setup

The backend accepts signed story webhooks at `POST /pcbd/webhook`. Configure
Photo Card BD with the public URL `https://<your-api-host>/pcbd/webhook`.

Before enabling delivery:

1. Add `PCBD_WEBHOOK_SECRET` to the backend environment using the secret shown
   by Photo Card BD. Do not commit the secret.
2. Create an active writer account for imported stories and set its MongoDB ID
   as `PCBD_WRITER_ID`.
3. Ensure the `জাতীয়` category exists. Incoming categories are matched against
   either `category` or `categoryEN`; unmatched categories use `জাতীয়`.
4. Allow POST requests to `/pcbd/webhook` through the hosting firewall/WAF.
   The route must receive the raw request body; the Express app registers it
   before the JSON body parser.
5. Send the test event from Photo Card BD and confirm it receives `ok: true`.

Stories are saved with `pending` status for editorial review. The provider ID is
stored in the unique, sparse `pcbdId` field, so retries do not create duplicates.
Incoming article HTML is sanitized, and images are downloaded to
`uploads/news/`; image URLs must use HTTPS on `photocardbd.com` or one of its
subdomains and images are limited to 8 MB.

The webhook response uses the article URL pattern
`<FRONTEND_URL>/news/details/<slug>` (default:
`https://www.priyobangladesh.com`). If the hosting firewall cannot allow the
webhook request, use Photo Card BD's pull API instead; polling is not enabled by
this webhook integration.
