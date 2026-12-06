const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();
const User = require("./models/userModel");
const port = process.env.PORT || 7100;

// routers

const userRoutes = require("./routes/userRoutes");
const newsRoutes = require("./routes/newsRoute");
const logoRouter = require("./routes/logoRoutes");
const categoryRouter = require("./routes/categoriesRoutes");
const subCategoryRouter = require("./routes/subCategoryRoutes");
const advertiseRouter = require("./routes/advertiseRoutes");
const social = require("./routes/socialRoutes");
const seo = require("./routes/seoRoutes");
const contact = require("./routes/contactRoutes");
const shorts = require("./routes/shortsRoutes");
const pcbdRoutes = require("./routes/pcbdRoutes");

const app = express();
app.use(cors());
app.use("/pcbd", pcbdRoutes);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("uploads"));

app.use("/user", userRoutes);
app.use("/news", newsRoutes);
app.use("/logo", logoRouter);
app.use("/category", categoryRouter);
app.use("/subCategory", subCategoryRouter);
app.use("/advertise", advertiseRouter);
app.use("/social", social);
app.use("/seo", seo);
app.use("/contact", contact);
app.use("/shorts", shorts);

app.get("/", (req, res) => {
  res.send(`Server is Running on port ${port}`);
});

async function ensureDefaultAdmin() {
  if (await User.exists({ role: "admin" })) {
    return;
  }

  const name = process.env.DEFAULT_ADMIN_NAME?.trim();
  const userName = process.env.DEFAULT_ADMIN_USERNAME?.trim();
  const password = process.env.DEFAULT_ADMIN_PASSWORD;

  if (!name || !userName || !password) {
    throw new Error(
      "No admin account exists. Set DEFAULT_ADMIN_NAME, DEFAULT_ADMIN_USERNAME, and DEFAULT_ADMIN_PASSWORD to create one."
    );
  }

  try {
    await User.create({ name, userName, password, role: "admin" });
    console.log("Created default admin account");
  } catch (error) {
    if (error?.code === 11000 && (await User.exists({ role: "admin" }))) {
      return;
    }

    throw error;
  }
}

async function startServer() {
  await mongoose.connect(process.env.DB_URL);
  console.log("Database connection is successful");

  await ensureDefaultAdmin();

  app.listen(port, () => {
    console.log(`Server is Running on port ${port}`);
  });
}

startServer().catch(async (error) => {
  console.error("Server startup failed:", error);

  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error("Failed to disconnect MongoDB after startup failure:", disconnectError);
  }

  process.exitCode = 1;
});
