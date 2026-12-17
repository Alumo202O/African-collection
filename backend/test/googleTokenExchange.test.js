const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authRoutes = require('../routes/authRoutes');

test('Google token exchange consumes a short-lived code only once', async () => {
  const previousFindOneAndUpdate = User.findOneAndUpdate;
  const code = 'a'.repeat(64);
  const user = {
    _id: 'user-id',
    email: 'person@example.com',
    name: 'Person',
    role: 'customer',
    avatar: '',
    storeName: '',
    vendorStatus: 'none',
  };
  let codeConsumed = false;

  User.findOneAndUpdate = async (filter) => {
    assert.match(filter.oauthCodeHash, /^[a-f0-9]{64}$/);
    assert.ok(filter.oauthCodeExpiresAt.$gt instanceof Date);
    if (codeConsumed) return null;
    codeConsumed = true;
    return user;
  };

  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  const server = app.listen(0);

  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}/api/auth/google-token`;
    const firstResponse = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    const firstBody = await firstResponse.json();

    assert.equal(firstResponse.status, 200);
    assert.equal(firstResponse.headers.get('cache-control'), 'no-store');
    assert.equal(jwt.decode(firstBody.token).id, user._id);
    assert.equal(firstBody.user.email, user.email);

    const replayResponse = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    assert.equal(replayResponse.status, 401);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    User.findOneAndUpdate = previousFindOneAndUpdate;
  }
});
