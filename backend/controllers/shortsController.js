const Shorts = require("../models/shortsModel");

const normalizeVideoId = (value) => {
  const input = String(value || "").trim();
  if (/^[\w-]{11}$/.test(input)) return input;
  if (!input) {
    throw new Error("Please provide a YouTube Shorts URL or video ID");
  }

  const url = new URL(
    /^https?:\/\//i.test(input) ? input : `https://${input}`
  );
  const hostname = url.hostname.toLowerCase();
  const youtubeHosts = [
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "www.youtu.be",
  ];

  if (!youtubeHosts.includes(hostname)) {
    throw new Error("Please provide a valid YouTube Shorts URL or video ID");
  }

  let videoId;
  if (hostname.endsWith("youtu.be")) {
    videoId = url.pathname.split("/").filter(Boolean)[0];
  } else if (url.pathname === "/watch") {
    videoId = url.searchParams.get("v");
  } else {
    videoId = url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1];
  }

  if (!videoId || !/^[\w-]{11}$/.test(videoId)) {
    throw new Error("Please provide a valid YouTube Shorts URL or video ID");
  }

  return videoId;
};

const getVideoId = (body) => normalizeVideoId(body.videoUrl || body.videoId);

exports.getAllShorts = async (req, res) => {
  try {
    const shorts = await Shorts.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      message: "Shorts found successfully",
      data: shorts,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addShort = async (req, res) => {
  let videoId;
  try {
    videoId = getVideoId(req.body);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }

  try {
    const short = await Shorts.create({
      videoId,
      title: String(req.body.title || "").trim(),
    });
    res.status(201).json({
      success: true,
      message: "Short added successfully",
      data: short,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This YouTube Short has already been added",
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateShort = async (req, res) => {
  const { id } = req.params;
  let videoId;
  try {
    videoId = getVideoId(req.body);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }

  try {
    const short = await Shorts.findByIdAndUpdate(
      id,
      {
        videoId,
        title: String(req.body.title || "").trim(),
      },
      { new: true, runValidators: true }
    );

    if (!short) {
      return res.status(404).json({
        success: false,
        message: "Short not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Short updated successfully",
      data: short,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This YouTube Short has already been added",
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteShort = async (req, res) => {
  try {
    const short = await Shorts.findByIdAndDelete(req.params.id);
    if (!short) {
      return res.status(404).json({
        success: false,
        message: "Short not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Short deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
