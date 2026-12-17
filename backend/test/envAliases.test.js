const test = require('node:test');
const assert = require('node:assert/strict');
const nodemailer = require('nodemailer');

function setEnvironment(values) {
  const previous = new Map(Object.keys(values).map((key) => [key, process.env[key]]));

  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }

  return () => {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
}

async function assertSmtpKey(values, expected) {
  const restoreEnvironment = setEnvironment({
    NODE_ENV: 'development',
    EMAIL_USER: 'mailer@example.com',
    SMTP_KEY: undefined,
    EMAIL_APP_PASSWORD: undefined,
    ...values,
  });
  const originalCreateTransport = nodemailer.createTransport;
  const modulePath = require.resolve('../utils/sendEmail');
  const previousModule = require.cache[modulePath];
  let transportOptions;

  nodemailer.createTransport = (options) => {
    transportOptions = options;
    return { sendMail: async () => {} };
  };
  delete require.cache[modulePath];

  try {
    const sendOTPEmail = require('../utils/sendEmail');
    await sendOTPEmail('customer@example.com', '123456');
    assert.equal(transportOptions.auth.pass, expected);
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    restoreEnvironment();
    if (previousModule) require.cache[modulePath] = previousModule;
    else delete require.cache[modulePath];
  }
}

async function assertAiApiKey(values, expected) {
  const restoreEnvironment = setEnvironment({
    API_KEY: undefined,
    OPENAI_API_KEY: undefined,
    ...values,
  });
  const modulePath = require.resolve('openai');
  const routePath = require.resolve('../routes/aiRoutes');
  const previousOpenAiModule = require.cache[modulePath];
  const previousRouteModule = require.cache[routePath];
  let receivedApiKey;

  require.cache[modulePath] = {
    id: modulePath,
    filename: modulePath,
    loaded: true,
    exports: class MockOpenAI {
      constructor(options) {
        receivedApiKey = options.apiKey;
      }
    },
  };
  delete require.cache[routePath];

  try {
    require('../routes/aiRoutes');
    assert.equal(receivedApiKey, expected);
  } finally {
    restoreEnvironment();
    if (previousOpenAiModule) require.cache[modulePath] = previousOpenAiModule;
    else delete require.cache[modulePath];
    if (previousRouteModule) require.cache[routePath] = previousRouteModule;
    else delete require.cache[routePath];
  }
}

test('SMTP_KEY takes precedence over EMAIL_APP_PASSWORD', async () => {
  await assertSmtpKey({
    SMTP_KEY: 'new smtp key',
    EMAIL_APP_PASSWORD: 'legacy password',
  }, 'newsmtpkey');
});

test('EMAIL_APP_PASSWORD remains a fallback for SMTP_KEY', async () => {
  await assertSmtpKey({ EMAIL_APP_PASSWORD: 'legacy password' }, 'legacypassword');
});

test('API_KEY takes precedence over OPENAI_API_KEY', async () => {
  await assertAiApiKey({
    API_KEY: 'new-api-key',
    OPENAI_API_KEY: 'legacy-api-key',
  }, 'new-api-key');
});

test('OPENAI_API_KEY remains a fallback for API_KEY', async () => {
  await assertAiApiKey({ OPENAI_API_KEY: 'legacy-api-key' }, 'legacy-api-key');
});
