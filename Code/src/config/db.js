const mongoose = require('mongoose');

/**
 * Connect to MongoDB instance
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`[Database] MongoDB Connected successfully: ${conn.connection.host}/${conn.connection.name}`);

    // Auto-migration: Ensure all primary admin users without granular restrictions have Super Admin and ['all'] permissions
    try {
      const User = require('../models/User');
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
    } catch (migrationErr) {
      // Non-blocking
    }
  } catch (error) {
    console.error(`[Database] MongoDB Connection Error: ${error.message}`);
    if (process.env.DEMO_MODE === 'true') {
      console.warn('[Database] Running in DEMO_MODE without persistent DB connection.');
    } else {
      console.error('[Database] Critical DB connection error. Please verify MONGODB_URI in .env');
    }
  }
};

module.exports = connectDB;
