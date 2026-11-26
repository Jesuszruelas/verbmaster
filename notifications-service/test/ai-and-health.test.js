const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-jwt-secret-for-unit-tests-123456';
process.env.JWT_ISSUER = 'VerbMasterAPI';
process.env.JWT_AUDIENCE = 'VerbMasterUsers';
process.env.INTERNAL_API_KEY = 'test-internal-key-123';
delete process.env.GEMINI_API_KEY;

const { app } = require('../src/server');
const { clearTokenVersionCache } = require('../src/middleware/auth');

function makeJwt(id = 50, tv = 0) {
  return jwt.sign({ id, role: 'User', tv, sub: 'Tester', email: 't@test.com' }, process.env.JWT_SECRET, {
    issuer: process.env.JWT_ISSUER,
    audience: process.env.JWT_AUDIENCE,
    expiresIn: '1h',
  });
}

async function withServer(fn) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    return await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('Health and AI status endpoints respond with 200 and expected fields', async () => {
  await withServer(async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.database, 'MongoDB Atlas');
    assert.equal(health.mongoState, 'disconnected');

    const aiStatusRes = await fetch(`${baseUrl}/api/ai/status`);
    assert.equal(aiStatusRes.status, 200);
    const aiStatus = await aiStatusRes.json();
    assert.equal(aiStatus.configured, false);
    assert.equal(aiStatus.freeTierMode, true);
  });
});

test('AI endpoints enforce auth, input validation, magic-byte image checks, and rate limiting', async () => {
  clearTokenVersionCache();
  await withServer(async (baseUrl) => {
    const unauth = await fetch(`${baseUrl}/api/ai/explain-quiz-error`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(unauth.status, 401);

    const token = makeJwt(51, 0);

    const badExplain = await fetch(`${baseUrl}/api/ai/explain-quiz-error`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ verbName: 'go' }),
    });
    assert.equal(badExplain.status, 400);

    // Fake PNG header claiming image/png must be rejected with 400
    const badAvatar = await fetch(`${baseUrl}/api/ai/moderate-avatar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        imageDataUrl: 'data:image/png;base64,bm90LWEtcG5n',
      }),
    });
    assert.equal(badAvatar.status, 400);

    // Rate limit on /moderate-avatar (max 15 requests per 5 min window; 1 already sent above)
    let got429 = false;
    for (let i = 0; i < 16; i += 1) {
      const r = await fetch(`${baseUrl}/api/ai/moderate-avatar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ imageDataUrl: 'invalid' }),
      });
      if (r.status === 429) {
        got429 = true;
        break;
      }
    }
    assert.equal(got429, true);
  });
});

test('Internal token-version sync endpoint requires x-internal-key and revokes old JWTs immediately', async () => {
  clearTokenVersionCache();
  await withServer(async (baseUrl) => {
    const forbidden = await fetch(`${baseUrl}/api/notifications/internal/token-version`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuarioId: 65, minTokenVersion: 2 }),
    });
    assert.equal(forbidden.status, 403);

    const syncRes = await fetch(`${baseUrl}/api/notifications/internal/token-version`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-key': 'test-internal-key-123',
      },
      body: JSON.stringify({ usuarioId: 65, minTokenVersion: 2 }),
    });
    assert.equal(syncRes.status, 200);
    const syncBody = await syncRes.json();
    assert.equal(syncBody.synced, true);

    const oldJwt = makeJwt(65, 1);
    const rejected = await fetch(`${baseUrl}/api/ai/explain-quiz-error`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${oldJwt}`,
      },
      body: JSON.stringify({ correctAnswer: 'went' }),
    });
    assert.equal(rejected.status, 401);

    const freshJwt = makeJwt(65, 2);
    const allowed = await fetch(`${baseUrl}/api/ai/explain-quiz-error`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freshJwt}`,
      },
      body: JSON.stringify({}),
    });
    assert.equal(allowed.status, 400);
  });
});
