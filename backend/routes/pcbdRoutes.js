const router = require("express").Router();
const { receivePcbdWebhook } = require("../controllers/pcbdController");

router.post(
  "/webhook",
  require("express").raw({ type: "*/*", limit: "2mb" }),
  receivePcbdWebhook
);

module.exports = router;
