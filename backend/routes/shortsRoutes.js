const router = require("express").Router();
const verifyAdmin = require("../middleware/verifyAdmin");
const {
  getAllShorts,
  addShort,
  updateShort,
  deleteShort,
} = require("../controllers/shortsController");

router.get("/", getAllShorts);
router.post("/", verifyAdmin, addShort);
router.patch("/:id", verifyAdmin, updateShort);
router.delete("/:id", verifyAdmin, deleteShort);

module.exports = router;
