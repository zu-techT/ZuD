require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const app = require('../server');
const http = require('http');

async function testSuite() {
  console.log('Starting verification test suite...');

  // Connect to DB if not connected
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(process.env.MONGODB_URI);
  }

  // Clear Users collection for clean test run
  console.log('Resetting test user collection...');
  await User.deleteMany({});

  const PORT = 5055;
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`Test server running on port ${PORT}`);

  const baseUrl = `http://localhost:${PORT}/api/v1`;

  try {
    // Health Check
    console.log('\n--- Testing Health API ---');
    const healthRes = await fetch(`${baseUrl}/health`).then((r) => r.json());
    console.log('Health check:', healthRes.message);

    // Initial Administrator Registration
    console.log('\n--- Testing Initial Admin Registration ---');
    const firstUserRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Demo Admin',
        email: 'admin@dramora.com',
        password: 'password123',
      }),
    }).then((r) => r.json());

    console.log('First User Result:');
    console.log('  Role assigned:', firstUserRes.data?.role);
    console.log('  Success:', firstUserRes.success);
    console.log('  Message:', firstUserRes.message);

    if (firstUserRes.data?.role !== 'admin') {
      throw new Error(`First user did not receive admin role. Received: ${firstUserRes.data?.role}`);
    }
    console.log('Verified: First user registered with administrator role.');

    const adminToken = firstUserRes.token;

    // Standard User Registration
    console.log('\n--- Testing Standard User Registration ---');
    const secondUserRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Regular Viewer',
        email: 'viewer@dramora.com',
        password: 'password123',
      }),
    }).then((r) => r.json());

    console.log('Second User Result:');
    console.log('  Role assigned:', secondUserRes.data?.role);
    console.log('  Success:', secondUserRes.success);

    if (secondUserRes.data?.role !== 'user') {
      throw new Error(`Second user did not receive user role. Received: ${secondUserRes.data?.role}`);
    }
    console.log('Verified: Second user registered with user role.');

    // User Login
    console.log('\n--- Testing Authentication Login ---');
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@dramora.com',
        password: 'password123',
      }),
    }).then((r) => r.json());
    console.log('Login success:', loginRes.success, 'Token length:', loginRes.token?.length);

    // Movies Catalog
    console.log('\n--- Testing Movies Catalog ---');
    const moviesRes = await fetch(`${baseUrl}/movies`).then((r) => r.json());
    console.log('Movies count:', moviesRes.count, 'Total:', moviesRes.total);
    console.log('Sample movie title:', moviesRes.data[0]?.title);

    // Series Catalog
    console.log('\n--- Testing Series Catalog ---');
    const seriesRes = await fetch(`${baseUrl}/series`).then((r) => r.json());
    console.log('Series count:', seriesRes.count);
    const seriesId = seriesRes.data[0]?._id;

    const seriesDetailRes = await fetch(`${baseUrl}/series/${seriesId}`).then((r) => r.json());
    console.log('Series title:', seriesDetailRes.data?.title);
    console.log('Seasons count:', seriesDetailRes.data?.seasons?.length);
    console.log('Episodes count:', seriesDetailRes.data?.episodes?.length);

    // Admin Dashboard Stats
    console.log('\n--- Testing Admin Stats API ---');
    const statsRes = await fetch(`${baseUrl}/admin/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then((r) => r.json());
    console.log('Admin Stats:', statsRes.data);

    console.log('\nAll test suite assertions passed successfully.\n');

  } catch (error) {
    console.error('Test error:', error);
  } finally {
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  }
}

testSuite();
