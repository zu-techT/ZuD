/**
 * Dramora - Super Admin Promotion CLI Utility
 * Usage: node src/scripts/promoteAdmin.js <user-email>
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

async function promoteAdmin() {
  const email = process.argv[2];

  if (!email) {
    console.error('Error: Please specify the user email address.');
    console.log('Usage: node src/scripts/promoteAdmin.js user@example.com');
    process.exit(1);
  }

  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('Error: MONGODB_URI is not defined in your .env file.');
    process.exit(1);
  }

  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoUri);

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      console.error(`Error: User with email "${email}" not found.`);
      process.exit(1);
    }

    user.role = 'admin';
    user.isSuperAdmin = true;
    user.permissions = [
      'movies',
      'series',
      'short_dramas',
      'genres',
      'languages',
      'users',
      'subscriptions',
      'plans',
      'settings',
      'ads',
      'reports',
    ];

    await user.save();
    console.log(`Success: User "${user.email}" has been promoted to administrator with full permissions.`);
    process.exit(0);
  } catch (err) {
    console.error('Database error:', err.message);
    process.exit(1);
  }
}

promoteAdmin();
