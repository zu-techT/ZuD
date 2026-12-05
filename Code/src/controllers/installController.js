const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const User = require("../models/User");
const Settings = require("../models/Settings");
const crypto = require("crypto");

// Persistent filesystem lock file (guarantees immutability regardless of environment variables)
const lockFilePath = path.join(__dirname, "../../installed.lock");

/**
 * Checks whether the platform has already been installed and locked
 */
function isSystemInstalled() {
  if (fs.existsSync(lockFilePath)) {
    return true;
  }
  if (process.env.IS_INSTALLED === "true") {
    return true;
  }
  return false;
}

/**
 * @desc    Check installation status
 * @route   GET /api/v1/install/status
 * @access  Public
 */
exports.getStatus = async (req, res) => {
  let installed = isSystemInstalled();

  // If not locked by file yet, check if database already has an administrator
  if (!installed) {
    try {
      if (mongoose.connection.readyState === 1) {
        const adminExists = await User.exists({ role: "admin" });
        const settings = await Settings.findOne();
        if (adminExists || settings?.isInstalled) {
          installed = true;
          // Create persistent server-side lock file immediately
          try {
            fs.writeFileSync(
              lockFilePath,
              `INSTALLED=true\nTIMESTAMP=${new Date().toISOString()}\nLOCK=PERMANENT\n`
            );
          } catch (_) {}
        }
      }
    } catch (_) {}
  }

  // Read .env directly to get MONGODB_URI if not in process.env
  let envMongoUri = process.env.MONGODB_URI || "";
  if (!envMongoUri) {
    try {
      const envPath = path.join(__dirname, "../../.env");
      if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, "utf8").split("\n");
        for (const line of lines) {
          const match = line.match(/^\s*MONGODB_URI\s*=\s*(.*)$/);
          if (match) {
            envMongoUri = match[1].trim().replace(/^["']|["']$/g, "");
            break;
          }
        }
      }
    } catch (_) {}
  }

  res.json({
    isInstalled: installed,
    envMongoUri: envMongoUri || "mongodb://localhost:27017/dramora",
  });
};

/**
 * @desc    Test Database Connection
 * @route   POST /api/v1/install/test-db
 * @access  Public (Installer only)
 */
exports.testDb = async (req, res) => {
  if (isSystemInstalled()) {
    return res.status(403).json({
      success: false,
      message: "System is already installed and locked.",
    });
  }

  let { mongoUri } = req.body;
  if (!mongoUri) {
    mongoUri = process.env.MONGODB_URI;
  }
  if (!mongoUri) {
    try {
      const envPath = path.join(__dirname, "../../.env");
      if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, "utf8").split("\n");
        for (const line of lines) {
          const match = line.match(/^\s*MONGODB_URI\s*=\s*(.*)$/);
          if (match) {
            mongoUri = match[1].trim().replace(/^["']|["']$/g, "");
            break;
          }
        }
      }
    } catch (_) {}
  }

  if (!mongoUri) {
    return res.status(400).json({ success: false, message: "MongoDB connection URI required" });
  }

  try {
    const conn = await mongoose.createConnection(mongoUri, { serverSelectionTimeoutMS: 5000 }).asPromise();
    const dbName = conn.name;
    await conn.close();
    res.json({ success: true, message: "Database connection successful", dbName });
  } catch (error) {
    res.status(400).json({ success: false, message: "Failed to connect to database. Check URI." });
  }
};

/**
 * @desc    Run First-Time Installation Setup
 *          - Creates initial Super Administrator
 *          - Initializes Settings
 *          - Writes persistent server-side lock file installed.lock
 * @route   POST /api/v1/install/setup
 * @access  Public (Installer only)
 */
exports.setup = async (req, res) => {
  if (isSystemInstalled()) {
    return res.status(403).json({
      success: false,
      message: "System is already permanently installed. Re-installation is permanently locked.",
    });
  }

  let { mongoUri, siteName, siteUrl, email, username, password } = req.body;
  if (!mongoUri) {
    mongoUri = process.env.MONGODB_URI;
  }
  if (!mongoUri) {
    try {
      const envPath = path.join(__dirname, "../../.env");
      if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, "utf8").split("\n");
        for (const line of lines) {
          const match = line.match(/^\s*MONGODB_URI\s*=\s*(.*)$/);
          if (match) {
            mongoUri = match[1].trim().replace(/^["']|["']$/g, "");
            break;
          }
        }
      }
    } catch (_) {}
  }

  if (!mongoUri || !email || !password) {
    return res.status(400).json({ success: false, message: "All required fields must be provided." });
  }

  try {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(mongoUri);
    }

    const existingAdmin = await User.findOne({ email });
    if (!existingAdmin) {
      await User.create({
        name: username || "Administrator",
        email,
        password,
        role: "admin",
        isSuperAdmin: true,
        permissions: ["all"],
      });
    }

    const randomStreamSecret = crypto.randomBytes(32).toString("hex");
    let existingSettings = await Settings.findOne();
    if (!existingSettings) {
      existingSettings = await Settings.create({
        siteName: siteName || "Dramora",
        siteUrl: siteUrl || "http://localhost:5000",
        isInstalled: true,
        videoProtection: {
          enabled: true,
          tokenExpiryHours: 24,
          blockDirectAccess: true,
          restrictIp: false,
          antiDevTools: true,
          showWatermark: true,
          secretKey: randomStreamSecret,
        },
      });
    } else {
      existingSettings.isInstalled = true;
      if (!existingSettings.videoProtection) {
        existingSettings.videoProtection = {
          enabled: true,
          tokenExpiryHours: 24,
          blockDirectAccess: true,
          restrictIp: false,
          antiDevTools: true,
          showWatermark: true,
          secretKey: randomStreamSecret,
        };
      } else if (!existingSettings.videoProtection.secretKey) {
        existingSettings.videoProtection.secretKey = randomStreamSecret;
      }
      await existingSettings.save();
    }

    const envPath = path.join(__dirname, "../../.env");
    let envContent = "";
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, "utf8");
    }

    const jwtSecret = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");
    const streamSecret = process.env.STREAM_SECRET_KEY || existingSettings.videoProtection?.secretKey || randomStreamSecret;

    const envUpdates = {
      IS_INSTALLED: "true",
      MONGODB_URI: mongoUri,
      JWT_SECRET: jwtSecret,
      STREAM_SECRET_KEY: streamSecret,
      NODE_ENV: "production",
    };

    let newEnvContent = envContent;
    for (const [key, value] of Object.entries(envUpdates)) {
      const regex = new RegExp("^\\s*" + key + "=.*", "m");
      if (regex.test(newEnvContent)) {
        newEnvContent = newEnvContent.replace(regex, key + "=" + value);
      } else {
        newEnvContent += "\n" + key + "=" + value;
      }
    }

    fs.writeFileSync(envPath, newEnvContent.trim() + "\n");

    // Create permanent filesystem lock file
    fs.writeFileSync(
      lockFilePath,
      `INSTALLED=true\nTIMESTAMP=${new Date().toISOString()}\nLOCK=PERMANENT\n`
    );

    process.env.IS_INSTALLED = "true";
    process.env.MONGODB_URI = mongoUri;
    process.env.JWT_SECRET = jwtSecret;
    process.env.STREAM_SECRET_KEY = streamSecret;

    res.json({ success: true, message: "Installation completed successfully. System is now locked." });
  } catch (error) {
    console.error("Installation error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
