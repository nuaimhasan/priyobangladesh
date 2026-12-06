# Photo Card BD Auto News — Integration Guide for priyobangladesh.com

**For:** the priyobangladesh.com developer (React + Node/Express API at `api.priyobangladesh.com`)

Photo Card BD writes news for your site every day, with an image, category, SEO summary and slug. Your API needs one way to receive it. Pick **one** of these:

| Option                             | When to use it                                                                    |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| **A) Webhook** (recommended) | We POST each story to your API as soon as it is ready. You add one Express route. |
| **B) Pull every 5 minutes**  | Your firewall blocks outside POSTs, or you already run node-cron.                 |

---

## What you get from us

| Item                                     | Where it comes from                                     | Where to keep it                    |
| ---------------------------------------- | ------------------------------------------------------- | ----------------------------------- |
| **API key**                        | Photo Card BD account → Website section                | `.env` → `PCBD_API_KEY`        |
| **Webhook secret** (option A only) | Shown after the webhook URL is saved in Auto News setup | `.env` → `PCBD_WEBHOOK_SECRET` |

Full documentation: https://photocardbd.com/news-card/api-docs

Never put the keys in code, GitHub or chat — `.env` only.

## What we need from you

1. The full webhook URL, e.g. `https://www.api.priyobangladesh.com/pcbd/webhook` (option A only).
2. Your published article URL pattern: `https://priyobangladesh.com/news/details/<slug>`.
3. Your list of category names, so we can map ours to yours.

---

## Story format (same for both options)

```json
{
  "id": 881,
  "title": "Headline",
  "html": "<p>…</p><p class=\"pcbd-sources\">Sources: …</p>",
  "excerpt": "SEO summary",
  "slug": "english-slug-for-url",
  "focus": "focus keyword",
  "category": "খেলা",
  "tags": ["…"],
  "image_url": "https://photocardbd.com/…jpg",
  "image_credit": "Photo: …",
  "sources": ["Prothom Alo", "Dhaka Post"],
  "created_at": "2026-12-05T10:15:00+06:00"
}
```

Suggested mapping to your News model:

| Our field                        | Your side                                                                                                  |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `title`                        | title                                                                                                      |
| `html`                         | body (safe to render as HTML)                                                                              |
| `slug`                         | slug (if it already exists, append `-<id>`)                                                              |
| `excerpt`, `focus`, `tags` | SEO description, keywords                                                                                  |
| `category`                     | Bangla name (e.g. জাতীয়, খেলা) → look up your category `_id` by name; fall back to a default |
| `image_url`                    | download it into your `news/` upload folder and store the file name in `image`                         |
| —                               | status: `fulfilled` to publish directly, `pending` to review first                                     |
| `id`                           | store in its own field (e.g. `pcbdId`, unique index) so the same story is never saved twice              |

---

## A) Webhook (Express)

```js
// routes/pcbd.js
const express = require("express");
const crypto = require("crypto");
const router = express.Router();

// The signature is computed over the raw body, so use express.raw on this route
router.post("/pcbd/webhook", express.raw({ type: "*/*", limit: "2mb" }), async (req, res) => {
  const body = req.body.toString("utf8");
  const sig = req.get("x-pcbd-signature") || "";
  const expect = "sha256=" + crypto.createHmac("sha256", process.env.PCBD_WEBHOOK_SECRET).update(body).digest("hex");
  if (sig.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) {
    return res.status(401).json({ ok: false, message: "bad signature" });
  }

  const p = JSON.parse(body);
  if (p.event === "test") return res.json({ ok: true, id: 0, url: "https://priyobangladesh.com/" }); // test ping — don't save

  try {
    const saved = await saveNews(p.news);               // see saveNews below
    return res.json({
      ok: true,
      id: String(saved._id),
      url: `https://priyobangladesh.com/news/details/${saved.slug}`,
    });
  } catch (e) {
    return res.status(500).json({ ok: false, message: String(e.message || e).slice(0, 200) });
  }
});

module.exports = router;
```

Mount it in `app.js` **before** `app.use(express.json())`, otherwise the body is parsed first and the signature won't match:

```js
app.use(require("./routes/pcbd"));
app.use(express.json());
```

Then switch it on:

1. Photo Card BD → **Auto News setup** → enter `https://www.api.priyobangladesh.com/pcbd/webhook` as the webhook URL → save.
2. Put the **secret** it shows into `PCBD_WEBHOOK_SECRET` and restart the server.
3. Press **"Send test"**. When the "Last sent: … OK" line appears below, it works.

**Rules:**

- Reply with `ok: true` **plus `url` or `id`**. If you send only `ok`, we treat the story as not saved and resend it a few minutes later.
- Reply within 15 seconds. If image download is slow, save the story and reply first, then fetch the image.
- **Firewall:** your server answers plain (non-browser) requests with "406 Not Acceptable" — we saw this when we checked the site. Our POSTs may be blocked too. Add a ModSecurity/Imunify exception for the `/pcbd/webhook` path; our User-Agent is `PhotoCardBD-Webhook/1.0`. If you can't add an exception, use option B — your server calls us, so no exception is needed.

---

## B) Pull every 5 minutes (node-cron)

```js
const cron = require("node-cron");
const API = "https://photocardbd.com/news-card/wp-api.php";
const auth = { Authorization: "Bearer " + process.env.PCBD_API_KEY };

async function pullPcbdNews() {
  const r = await fetch(`${API}?action=autonews_pull`, { method: "POST", headers: auth });
  const { items = [] } = await r.json();

  for (const n of items) {
    let ack;
    try {
      const saved = await saveNews(n);
      ack = { id: String(n.id), ok: "1", wp_post_id: String(saved._id),
              url: `https://priyobangladesh.com/news/details/${saved.slug}` };
    } catch (e) {
      ack = { id: String(n.id), ok: "0", message: String(e.message || "save failed").slice(0, 200) };
    }
    // Always ack each story — otherwise the same story keeps coming back
    await fetch(`${API}?action=autonews_ack`, { method: "POST", headers: auth, body: new URLSearchParams(ack) });
  }
}

cron.schedule("*/5 * * * *", () => pullPcbdNews().catch(console.error));
```

- At most 5 stories per pull; the rest come next time.
- Sending `ok=0` with a `message` marks the story "not published" in our panel, with your reason.
- Node 18+ is needed for the built-in `fetch`.

---

## saveNews — sample (Mongoose)

Rename the fields to match your model.

```js
const fs = require("fs/promises");
const path = require("path");

async function saveNews(n) {
  const old = await News.findOne({ pcbdId: n.id });          // never save the same story twice
  if (old) return old;

  // download the image into your own news/ folder
  let image = "";
  if (n.image_url) {
    const r = await fetch(n.image_url);
    if (r.ok) {
      image = `${Date.now()}-${n.slug}.jpg`;
      await fs.writeFile(path.join(__dirname, "../uploads/news", image), Buffer.from(await r.arrayBuffer()));
    }
  }

  const cat = await Category.findOne({ name: n.category }) || await Category.findOne({ name: "জাতীয়" });
  let slug = n.slug;
  if (await News.exists({ slug })) slug = `${slug}-${n.id}`;

  return News.create({
    pcbdId: n.id,
    title: n.title,
    description: n.html,
    slug,
    image,
    category: cat?._id,
    keywords: [n.focus, ...(n.tags || [])].filter(Boolean),
    seoDescription: n.excerpt,
    status: "fulfilled",                // "pending" if you want to review first
    writer: process.env.PCBD_WRITER_ID,  // create a writer like "Desk Report" and use its id
  });
}
```

---

## How to check it works

On Photo Card BD → **Auto News**, the "published today" count goes up and each story shows its priyobangladesh.com link. If something goes wrong, send us a screenshot of the "Last sent" line in Auto News setup.
