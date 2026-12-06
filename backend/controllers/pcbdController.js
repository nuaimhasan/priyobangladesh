const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");
const sanitizeHtml = require("sanitize-html");
const slugify = require("slugify");
const Categories = require("../models/categoriesModel");
const News = require("../models/newsModel");
const User = require("../models/userModel");

const imageDirectory = path.resolve(__dirname, "../uploads/news");
const maxImageBytes = 8 * 1024 * 1024;
const imageExtensions = {
  "image/avif": ".avif",
  "image/gif": ".gif",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const httpError = (status, message) => Object.assign(new Error(message), { status });

function isAllowedImageUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }

  return (
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    (url.hostname === "photocardbd.com" ||
      url.hostname.endsWith(".photocardbd.com"))
  );
}

async function downloadImage(imageUrl, storyId) {
  let currentUrl = imageUrl;
  let response;
  const timeout = AbortSignal.timeout(10000);

  for (let redirects = 0; redirects <= 3; redirects += 1) {
    if (!isAllowedImageUrl(currentUrl)) {
      throw httpError(400, "Image URL must use the Photo Card BD HTTPS host");
    }

    response = await fetch(currentUrl, {
      redirect: "manual",
      signal: timeout,
    });

    if (![301, 302, 303, 307, 308].includes(response.status)) {
      break;
    }

    const location = response.headers.get("location");
    await response.body?.cancel();
    if (!location || redirects === 3) {
      throw httpError(502, "Image URL redirected too many times");
    }
    currentUrl = new URL(location, currentUrl).toString();
  }

  if (!response?.ok || !response.body) {
    throw httpError(502, "Unable to download the Photo Card BD image");
  }

  const contentType = response.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  const extension = imageExtensions[contentType];
  if (!extension) {
    await response.body.cancel();
    throw httpError(415, "Photo Card BD image has an unsupported file type");
  }

  const declaredLength = Number(response.headers.get("content-length"));
  if (declaredLength > maxImageBytes) {
    await response.body.cancel();
    throw httpError(413, "Photo Card BD image exceeds the 8 MB limit");
  }

  const reader = response.body.getReader();
  const chunks = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxImageBytes) {
      await reader.cancel();
      throw httpError(413, "Photo Card BD image exceeds the 8 MB limit");
    }
    chunks.push(Buffer.from(value));
  }

  await fs.mkdir(imageDirectory, { recursive: true });
  const filename = `pcbd-${storyId}-${crypto.randomUUID()}${extension}`;
  await fs.writeFile(path.join(imageDirectory, filename), Buffer.concat(chunks), {
    flag: "wx",
  });
  return filename;
}

function sanitizeStoryHtml(value) {
  return sanitizeHtml(value, {
    allowedTags: [
      "a",
      "blockquote",
      "br",
      "em",
      "h2",
      "h3",
      "li",
      "ol",
      "p",
      "strong",
      "u",
      "ul",
    ],
    allowedAttributes: {
      a: ["href", "name", "target"],
      p: ["class"],
    },
    allowedSchemes: ["http", "https", "mailto"],
  });
}

async function getCategory(categoryName) {
  const matchingCategory = categoryName
    ? await Categories.findOne({
        $or: [{ category: categoryName }, { categoryEN: categoryName }],
      })
    : null;

  const category =
    matchingCategory || (await Categories.findOne({ category: "জাতীয়" }));
  if (!category) {
    throw httpError(500, "No matching category or default জাতীয় category exists");
  }
  return category;
}

async function getWriter() {
  const writerId = process.env.PCBD_WRITER_ID;
  if (!mongoose.Types.ObjectId.isValid(writerId || "")) {
    throw httpError(503, "PCBD_WRITER_ID must be set to a valid writer account ID");
  }

  const writer = await User.findOne({
    _id: writerId,
    role: "writer",
    status: "active",
  });
  if (!writer) {
    throw httpError(503, "PCBD_WRITER_ID must identify an active writer account");
  }
  return writer._id;
}

async function uniqueNewsFields(story, excludeId) {
  const idSuffix = String(story.id);
  const baseSlug = slugify(story.slug || story.title, {
    lower: true,
    strict: true,
  });
  const slug = baseSlug || `pcbd-${idSuffix}`;
  const titleEN = slugify(story.slug || story.title, {
    lower: true,
    strict: true,
  }) || `pcbd-${idSuffix}`;
  const otherNews = excludeId ? { _id: { $ne: excludeId } } : {};
  const [titleExists, slugExists, titleENExists] = await Promise.all([
    News.exists({ ...otherNews, title: story.title }),
    News.exists({ ...otherNews, slug }),
    News.exists({ ...otherNews, titleEN }),
  ]);

  return {
    title: titleExists ? `${story.title} (${idSuffix})` : story.title,
    titleEN: titleENExists ? `${titleEN}-${idSuffix}` : titleEN,
    slug: slugExists ? `${slug}-${idSuffix}` : slug,
  };
}

function validateStory(story) {
  if (
    typeof story.title !== "string" ||
    !story.title.trim() ||
    story.title.length > 250 ||
    typeof story.html !== "string" ||
    typeof story.slug !== "string" ||
    !story.slug.trim()
  ) {
    throw httpError(400, "Story must include a title, HTML body, and slug");
  }
  if (
    story.image_url &&
    (typeof story.image_url !== "string" || !isAllowedImageUrl(story.image_url))
  ) {
    throw httpError(400, "Image URL must use the Photo Card BD HTTPS host");
  }
}

function mapPcbdStory(story, category, fields, image) {
  return {
    ...fields,
    details: sanitizeStoryHtml(story.html),
    image,
    category: category._id,
    seoDescription:
      typeof story.excerpt === "string" ? story.excerpt.slice(0, 500) : "",
    focusKeyword:
      typeof story.focus === "string" ? story.focus.slice(0, 200) : "",
    keywords: [
      ...(typeof story.focus === "string" ? [story.focus] : []),
      ...(Array.isArray(story.tags)
        ? story.tags.filter((tag) => typeof tag === "string")
        : []),
    ]
      .map((keyword) => keyword.trim().slice(0, 100))
      .filter(Boolean)
      .slice(0, 50),
    imageCredit:
      typeof story.image_credit === "string"
        ? story.image_credit.slice(0, 500)
        : "",
    sources: Array.isArray(story.sources)
      ? story.sources
          .filter((source) => typeof source === "string")
          .map((source) => source.slice(0, 200))
          .slice(0, 30)
      : [],
  };
}

async function savePcbdNews(story) {
  validateStory(story);
  const pcbdId = String(story.id);
  const existing = await News.findOne({ pcbdId });
  if (existing) {
    if (existing.status !== "active") {
      existing.status = "active";
      await existing.save();
    }
    return existing;
  }

  const [category, writer, fields] = await Promise.all([
    getCategory(story.category),
    getWriter(),
    uniqueNewsFields(story),
  ]);
  const image = story.image_url
    ? await downloadImage(story.image_url, pcbdId)
    : "";

  try {
    return await News.create({
      pcbdId,
      ...mapPcbdStory(story, category, fields, image),
      writer,
      status: "active",
    });
  } catch (error) {
    if (image) {
      await fs.unlink(path.join(imageDirectory, image)).catch((unlinkError) => {
        console.error("Failed to remove unreferenced Photo Card BD image:", unlinkError);
      });
    }

    if (error?.code === 11000 && error.keyPattern?.pcbdId) {
      const duplicate = await News.findOne({ pcbdId });
      if (duplicate) return duplicate;
    }
    throw error;
  }
}

async function updatePcbdNews(story) {
  validateStory(story);
  const pcbdId = String(story.id);
  const existing = await News.findOne({ pcbdId });
  if (!existing) {
    throw httpError(404, "Photo Card BD story was not found for update");
  }

  const [category, fields] = await Promise.all([
    getCategory(story.category),
    uniqueNewsFields(story, existing._id),
  ]);
  const downloadedImage = story.image_url
    ? await downloadImage(story.image_url, pcbdId)
    : "";
  const image = downloadedImage || existing.image || "";

  let updated;
  try {
    updated = await News.findByIdAndUpdate(
      existing._id,
      mapPcbdStory(story, category, fields, image),
      { new: true, runValidators: true }
    );
    if (!updated) {
      throw httpError(404, "Photo Card BD story was not found for update");
    }
  } catch (error) {
    if (downloadedImage) {
      await fs
        .unlink(path.join(imageDirectory, downloadedImage))
        .catch((unlinkError) => {
          console.error("Failed to remove unreferenced Photo Card BD image:", unlinkError);
        });
    }
    throw error;
  }

  if (downloadedImage && existing.image && existing.image !== downloadedImage) {
    await fs.unlink(path.join(imageDirectory, existing.image)).catch((error) => {
      console.error("Failed to remove replaced Photo Card BD image:", error);
    });
  }

  return updated;
}

function articleUrl(slug) {
  const frontendUrl = (
    process.env.FRONTEND_URL || "https://www.priyobangladesh.com"
  ).replace(/\/$/, "");
  return `${frontendUrl}/news/details/${encodeURIComponent(slug)}`;
}

exports.receivePcbdWebhook = async (req, res) => {
  const secret = process.env.PCBD_WEBHOOK_SECRET;
  if (!secret) {
    return res.status(503).json({
      ok: false,
      message: "PCBD_WEBHOOK_SECRET is not configured",
    });
  }

  const signature = req.get("x-pcbd-signature") || "";
  const expected = `sha256=${crypto
    .createHmac("sha256", secret)
    .update(req.body)
    .digest("hex")}`;
  const suppliedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    suppliedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)
  ) {
    return res.status(401).json({ ok: false, message: "bad signature" });
  }

  let payload;
  try {
    payload = JSON.parse(req.body.toString("utf8"));
  } catch {
    return res.status(400).json({ ok: false, message: "invalid JSON body" });
  }

  const eventHeader = req.get("x-pcbd-event");
  if (eventHeader && eventHeader !== payload?.event) {
    return res.status(400).json({ ok: false, message: "event header mismatch" });
  }

  if (payload?.event === "test") {
    return res.json({
      ok: true,
      id: 0,
      url:
        process.env.FRONTEND_URL || "https://www.priyobangladesh.com",
    });
  }
  if (!["news", "update"].includes(payload?.event)) {
    return res.status(400).json({ ok: false, message: "invalid event" });
  }
  if (!payload?.news || typeof payload.news !== "object" || Array.isArray(payload.news)) {
    return res.status(400).json({ ok: false, message: "missing news story" });
  }
  if (
    !/^[1-9]\d*$/.test(String(payload.news.id ?? "")) ||
    String(payload.news.id).length > 32
  ) {
    return res.status(400).json({ ok: false, message: "invalid story id" });
  }

  try {
    const saved =
      payload.event === "update"
        ? await updatePcbdNews(payload.news)
        : await savePcbdNews(payload.news);
    return res.json({
      ok: true,
      id: String(saved._id),
      url: articleUrl(saved.slug),
    });
  } catch (error) {
    console.error("Photo Card BD webhook failed:", error);
    return res
      .status(error.status || 500)
      .json({ ok: false, message: String(error.message || error).slice(0, 200) });
  }
};
