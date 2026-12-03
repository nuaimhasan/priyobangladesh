const News = require("../models/newsModel");
const { calculatePagination } = require("../utils/calculatePagination");
const { pick } = require("../utils/pick");
const fs = require("fs");
const Categories = require("../models/categoriesModel");
const SubCategories = require("../models/subCategoryModel");
const slugify = require("slugify");

exports.addNews = async (req, res) => {
  const image = req.file.filename;
  const data = req.body;
  const user = req.user;
  const slug = slugify(data?.titleEN);

  const status = user?.role == "admin" ? "active" : "pending";

  if (!image) {
    return res.json({
      success: false,
      message: "Image is required",
    });
  }

  try {
    const news = {
      ...data,
      image,
      slug,
      status,
      subCategory: data?.subCategory ? data?.subCategory : undefined,
    };

    const result = await News.create(news);

    res.status(200).json({
      success: true,
      message: "News created successfully",
      data: result,
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });

    fs.unlink(`./uploads/news/${image}`, (err) => {
      if (err) {
        console.log(err);
      }
    });
  }
};

exports.updateNews = async (req, res) => {
  const { id } = req.params;
  const data = req.body;
  const image = req?.file?.filename;
  const slug = slugify(data?.titleEN);

  try {
    const news = await News.findById(id);
    const uploadedImage = news?.image;
    if (!news) {
      return res.json({
        success: false,
        message: "News not found",
      });
    }

    let updatedNews;
    if (image) {
      updatedNews = {
        ...data,
        image,
        slug,
        subCategory: data?.subCategory ? data?.subCategory : undefined,
      };

      fs.unlink(`./uploads/news/${uploadedImage}`, (err) => {
        if (err) {
          console.log(err);
        }
      });
    } else {
      updatedNews = {
        ...data,
        slug,
        subCategory: data?.subCategory ? data?.subCategory : undefined,
      };
    }

    await News.findByIdAndUpdate(id, updatedNews, { new: true });

    res.status(200).json({
      success: true,
      message: "News updated successfully",
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });

    fs.unlink(`./uploads/news/${image}`, (err) => {
      if (err) {
        console.log(err);
      }
    });
  }
};

exports.deleteNews = async (req, res) => {
  const { id } = req.params;

  try {
    const news = await News.findById(id);

    if (!news) {
      return res.json({
        success: false,
        message: "News not found",
      });
    }

    await News.findByIdAndDelete(id);

    fs.unlink(`./uploads/news/${news.image}`, (err) => {
      if (err) {
        console.log(err);
      }
    });

    res.status(200).json({
      success: true,
      message: "News deleted successfully",
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};

exports.getNewsById = async (req, res) => {
  const { id } = req.params;

  try {
    const news = await News.findById(id)
      .populate("category subCategory")
      .populate("writer");

    if (!news) {
      return res.json({
        success: false,
        message: "News not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "News found successfully",
      data: news,
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};

exports.getNewsBySlug = async (req, res) => {
  const { slug } = req.params;

  try {
    const news = await News.findOne({ slug })
      .populate("category subCategory")
      .populate("writer");

    if (!news) {
      return res.json({
        success: false,
        message: "News not found",
      });
    }

    const formateNews = {
      ...news._doc,
      imgurl: `${process.env.BASE_URL}/news/${news?.image}`,
    };

    res.status(200).json({
      success: true,
      message: "News found successfully",
      data: formateNews,
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};

exports.getNewsSharePreview = async (req, res) => {
  const { slug } = req.params;

  try {
    const news = await News.findOne({ slug, status: "active" });

    if (!news) {
      return res.status(404).send("News not found");
    }

    const userAgent = req.headers["user-agent"] || "";
    const isBot =
      /facebookexternalhit|Twitterbot|LinkedInBot|WhatsApp|Slackbot|TelegramBot|Pinterest|Discordbot/i.test(
        userAgent
      );
    const frontendUrl = (
      process.env.FRONTEND_URL || "https://www.priyobangladesh.com"
    ).replace(/\/$/, "");
    const articleUrl = `${frontendUrl}/news/details/${encodeURIComponent(
      news.slug
    )}`;

    if (!isBot) {
      return res.redirect(302, articleUrl);
    }

    const escapeHtml = (value = "") =>
      String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    const description = String(news.details || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200);
    const title = escapeHtml(news.title || "প্রিয় বাংলাদেশ");
    const image = news.image
      ? `${(process.env.BASE_URL || "").replace(/\/$/, "")}/news/${encodeURIComponent(
          news.image
        )}`
      : `${frontendUrl}/images/favicon.png`;

    res
      .type("html")
      .status(200)
      .send(`<!DOCTYPE html>
<html lang="bn">
  <head>
    <meta charset="UTF-8" />
    <title>${title}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="noindex,follow" />
    <link rel="canonical" href="${escapeHtml(articleUrl)}" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:url" content="${escapeHtml(articleUrl)}" />
    <meta property="og:site_name" content="প্রিয় বাংলাদেশ" />
    <meta property="og:locale" content="bn_BD" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <meta name="twitter:url" content="${escapeHtml(articleUrl)}" />
  </head>
  <body>
    <a href="${escapeHtml(articleUrl)}">${title}</a>
  </body>
</html>`);
  } catch (error) {
    console.error("News share preview failed:", error);
    res.status(500).send("Unable to load news preview");
  }
};

exports.getAllNews = async (req, res) => {
  const paginationOptions = pick(req.query, ["page", "limit"]);
  const filters = pick(req.query, [
    "category",
    "subCategory",
    "title",
    "status",
  ]);

  const { category, subCategory, title, status } = filters;
  const { page, limit, skip } = calculatePagination(paginationOptions);

  const IsCategory = await Categories.findOne({ slug: category });
  const categoryId = IsCategory?._id;

  const IsSubCategory = await SubCategories.findOne({ slug: subCategory });
  const subCategoryId = IsSubCategory?._id;

  try {
    const andConditions = [];

    if (categoryId) {
      andConditions.push({ category: categoryId });
    }

    if (subCategoryId) {
      andConditions.push({ subCategory: subCategoryId });
    }

    if (title) {
      andConditions.push({ title: { $regex: title, $options: "i" } });
    }

    if (status) {
      andConditions.push({ status: status });
    }

    const whereConditions =
      andConditions.length > 0 ? { $and: andConditions } : {};

    const newses = await News.find(whereConditions)
      .populate("category subCategory")
      .populate("writer")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await News.countDocuments(whereConditions);
    const pages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      message: "News found successfully",
      meta: {
        total,
        page,
        limit,
        pages,
      },
      data: newses,
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};

exports.updateStatus = async (req, res) => {
  const id = req.params.id;

  try {
    const news = await News.findById(id);

    if (!news) {
      return res.json({
        success: false,
        message: "News not found",
      });
    }

    const status =
      news?.status === "pending"
        ? "active"
        : news?.status === "active"
        ? "inactive"
        : news?.status === "inactive"
        ? "active"
        : "active";

    await News.findByIdAndUpdate(
      id,
      {
        $set: { status: status },
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: "News status updated successfully",
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};

exports.getNewsesByWriter = async (req, res) => {
  const { writerId } = req.params;
  const paginationOptions = pick(req.query, ["page", "limit"]);
  const filters = pick(req.query, ["title", "status"]);

  const { title, status } = filters;
  const { page, limit, skip } = calculatePagination(paginationOptions);

  try {
    const andConditions = [];

    if (title) {
      andConditions.push({ title: { $regex: title, $options: "i" } });
    }

    if (status) {
      andConditions.push({ status: status });
    }

    const whereConditions =
      andConditions.length > 0 ? { $and: andConditions } : {};

    const newses = await News.find({ writer: writerId, ...whereConditions })
      .populate("category subCategory")
      .populate("writer")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await News.countDocuments({
      writer: writerId,
      ...whereConditions,
    });

    const pages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      message: "News found successfully",
      meta: {
        total,
        page,
        limit,
        pages,
      },
      data: newses,
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};
