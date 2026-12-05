const mongoose = require("mongoose");

const shortsSchema = new mongoose.Schema(
  {
    videoId: {
      type: String,
      required: true,
      unique: true,
      match: /^[\w-]{11}$/,
    },
    title: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Shorts", shortsSchema);
