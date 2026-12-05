const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

/**
 * Connect to MongoDB instance
 */
const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    console.warn('[Database] MONGODB_URI is not configured yet. Waiting for installer or Railway environment variables.');
    return;
  }

  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[Database] MongoDB Connected successfully: ${conn.connection.host}/${conn.connection.name}`);

    // Restore installed state from MongoDB across ephemeral container restarts (e.g. Railway)
    try {
      const User = require('../models/User');
      const Settings = require('../models/Settings');

      await User.updateMany(
        {
          role: 'admin',
          $or: [
            { isSuperAdmin: { $ne: true }, permissions: { $size: 0 } },
            { permissions: { $exists: false } },
            { isSuperAdmin: { $exists: false } },
          ],
          adminTitle: { $in: ['', null] },
        },
        {
          $set: { isSuperAdmin: true, permissions: ['all'] },
        }
      );

      if (process.env.IS_INSTALLED !== 'true') {
        const [adminExists, settings] = await Promise.all([
          User.exists({ role: 'admin' }),
          Settings.findOne().select('isInstalled').lean(),
        ]);
        if (adminExists || settings?.isInstalled) {
          process.env.IS_INSTALLED = 'true';
          const lockFilePath = path.join(__dirname, '../../installed.lock');
          if (!fs.existsSync(lockFilePath)) {
            fs.writeFileSync(
              lockFilePath,
              `INSTALLED=true\nTIMESTAMP=${new Date().toISOString()}\nLOCK=PERMANENT\n`
            );
          }
        }
      }
    } catch (migrationErr) {
      // Non-blocking
    }
  } catch (error) {
    console.error(`[Database] MongoDB Connection Error: ${error.message}`);
    if (process.env.DEMO_MODE === 'true') {
      console.warn('[Database] Running in DEMO_MODE without persistent DB connection.');
    } else {
      console.error('[Database] Critical DB connection error. Please verify MONGODB_URI in environment variables.');
    }
  }
};

module.exports = connectDB;
