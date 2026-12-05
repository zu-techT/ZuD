const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();
const { getStatus, testDb, setup } = require("../controllers/installController");

const lockFilePath = path.join(__dirname, "../../installed.lock");

// Guard middleware to block all setup actions once installed
const lockWhenInstalled = (req, res, next) => {
  if (process.env.IS_INSTALLED === "true" || fs.existsSync(lockFilePath)) {
    return res.status(403).json({
      success: false,
      message: "System installation is completed and locked for security. Changes must be made in configuration files."
    });
  }
  next();
};

router.get("/status", getStatus);
router.post("/test-db", lockWhenInstalled, testDb);
router.post("/setup", lockWhenInstalled, setup);

module.exports = router;
