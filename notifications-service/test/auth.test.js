const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-jwt-secret-for-unit-tests-123456';
process.env.JWT_ISSUER = 'VerbMasterAPI';
process.env.JWT_AUDIENCE = 'VerbMasterUsers';
process.env.INTERNAL_API_KEY = 'test-internal-key-123';

const {
  verifyJwt,
  optionalJwt,
  verifyInternalKey,
  setMinTokenVersion,
  clearTokenVersionCache,
} = require('../src/middleware/auth');

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function signToken({ id = 10, role = 'User', tv = 0, name = 'Alumno', email = 'a@test.com' } = {}) {
  return jwt.sign({ id, role, tv, sub: name, email }, process.env.JWT_SECRET, {
    issuer: process.env.JWT_ISSUER,
    audience: process.env.JWT_AUDIENCE,
    expiresIn: '1h',
  });
}

test('verifyJwt rejects missing token and demo-jwt-token with 401', async () => {
  clearTokenVersionCache();
  const res1 = createRes();
  let called = false;
  await verifyJwt({ headers: {} }, res1, () => { called = true; });
  assert.equal(called, false);
  assert.equal(res1.statusCode, 401);

  const res2 = createRes();
  await verifyJwt({ headers: { authorization: 'Bearer demo-jwt-token' } }, res2, () => { called = true; });
  assert.equal(called, false);
  assert.equal(res2.statusCode, 401);
});

test('verifyJwt accepts valid Bearer and vm_jwt cookie tokens', async () => {
  clearTokenVersionCache();
  const token = signToken({ id: 77, role: 'Admin', tv: 0 });

  const reqBearer = { headers: { authorization: `Bearer ${token}` } };
  const resBearer = createRes();
  let nextCalled = false;
  await verifyJwt(reqBearer, resBearer, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(reqBearer.user.id, 77);
  assert.equal(reqBearer.user.role, 'Admin');

  const reqCookie = { headers: { cookie: `other=1; vm_jwt=${encodeURIComponent(token)}` } };
  const resCookie = createRes();
  let nextCookie = false;
  await verifyJwt(reqCookie, resCookie, () => { nextCookie = true; });
  assert.equal(nextCookie, true);
  assert.equal(reqCookie.user.id, 77);
});

test('verifyJwt & optionalJwt immediately reject tokens below revoked TokenVersion', async () => {
  clearTokenVersionCache();
  const oldToken = signToken({ id: 88, tv: 0 });
  const newToken = signToken({ id: 88, tv: 1 });

  await setMinTokenVersion(88, 1);

  const resOld = createRes();
  let oldAllowed = false;
  await verifyJwt({ headers: { authorization: `Bearer ${oldToken}` } }, resOld, () => { oldAllowed = true; });
  assert.equal(oldAllowed, false);
  assert.equal(resOld.statusCode, 401);

  const reqOpt = { headers: { authorization: `Bearer ${oldToken}` } };
  await optionalJwt(reqOpt, createRes(), () => {});
  assert.equal(reqOpt.user, null);

  const reqNew = { headers: { authorization: `Bearer ${newToken}` } };
  const resNew = createRes();
  let newAllowed = false;
  await verifyJwt(reqNew, resNew, () => { newAllowed = true; });
  assert.equal(newAllowed, true);
  assert.equal(reqNew.user.id, 88);
  assert.equal(reqNew.user.tokenVersion, 1);
});

test('verifyInternalKey validates x-internal-key strictly', () => {
  const resBad = createRes();
  let badCalled = false;
  verifyInternalKey({ headers: { 'x-internal-key': 'wrong' } }, resBad, () => { badCalled = true; });
  assert.equal(badCalled, false);
  assert.equal(resBad.statusCode, 403);

  const resOk = createRes();
  let okCalled = false;
  verifyInternalKey({ headers: { 'x-internal-key': 'test-internal-key-123' } }, resOk, () => { okCalled = true; });
  assert.equal(okCalled, true);
});
