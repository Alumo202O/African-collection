const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('password reset OTP is hashed, attempt-limited, expires, and can only be used once', async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousRandomInt = crypto.randomInt;
  const previousFindOne = User.findOne;
  let expiresAt = null;
  const user = {
    email: 'person@example.com',
    isActive: true,
    passwordResetOtpHash: null,
    passwordResetOtpAttempts: 0,
    password: null,
    passwordChangedAt: null,
    otp: 'old-login-code',
    otpExpiry: new Date(),
    get passwordResetOtpExpiresAt() {
      return expiresAt;
    },
    set passwordResetOtpExpiresAt(value) {
      expiresAt = value == null ? null : new Date(value);
    },
    async save() {},
  };
  const query = {
    select: async () => user,
    then(resolve, reject) {
      return Promise.resolve(user).then(resolve, reject);
    },
  };

  process.env.NODE_ENV = 'test';
  crypto.randomInt = () => 123456;
  User.findOne = () => query;

  try {
    const authController = require('../controllers/authController');
    const requestResponse = createResponse();
    await authController.requestPasswordReset(
      { body: { email: ' PERSON@example.com ' } },
      requestResponse
    );

    assert.equal(requestResponse.statusCode, 200);
    assert.match(user.passwordResetOtpHash, /^[a-f0-9]{64}$/);
    assert.notEqual(user.passwordResetOtpHash, '123456');
    assert.equal(user.passwordResetOtpAttempts, 0);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const badCodeResponse = createResponse();
      await authController.resetPassword(
        { body: { email: user.email, otp: '123457', password: 'new-password-123' } },
        badCodeResponse
      );
      assert.equal(badCodeResponse.statusCode, 400);
    }
    assert.equal(user.passwordResetOtpHash, null);

    const expiredRequestResponse = createResponse();
    await authController.requestPasswordReset(
      { body: { email: user.email } },
      expiredRequestResponse
    );
    user.passwordResetOtpExpiresAt = Date.now() - 1;
    const expiredCodeResponse = createResponse();
    await authController.resetPassword(
      { body: { email: user.email, otp: '123456', password: 'new-password-123' } },
      expiredCodeResponse
    );
    assert.equal(expiredCodeResponse.statusCode, 400);
    assert.equal(user.passwordResetOtpHash, null);

    await authController.requestPasswordReset({ body: { email: user.email } }, createResponse());

    const resetResponse = createResponse();
    await authController.resetPassword(
      { body: { email: user.email, otp: '123456', password: 'new-password-123' } },
      resetResponse
    );
    assert.equal(resetResponse.statusCode, 200);
    assert.equal(await bcrypt.compare('new-password-123', user.password), true);
    assert.equal(user.passwordResetOtpHash, null);
    assert.equal(user.otp, null);
    assert.ok(user.passwordChangedAt instanceof Date);

    const replayResponse = createResponse();
    await authController.resetPassword(
      { body: { email: user.email, otp: '123456', password: 'another-password' } },
      replayResponse
    );
    assert.equal(replayResponse.statusCode, 400);

    User.findOne = () => ({
      then(resolve, reject) {
        return Promise.resolve(null).then(resolve, reject);
      },
    });
    const unknownAccountResponse = createResponse();
    await authController.requestPasswordReset(
      { body: { email: 'unknown@example.com' } },
      unknownAccountResponse
    );
    assert.equal(unknownAccountResponse.statusCode, 200);
    assert.equal(unknownAccountResponse.body.message, requestResponse.body.message);
  } finally {
    process.env.NODE_ENV = previousNodeEnv;
    crypto.randomInt = previousRandomInt;
    User.findOne = previousFindOne;
  }
});
