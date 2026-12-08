// Needs a running MongoDB. Uses its own database, which is dropped afterwards.
const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'test-only-secret';
const app = require('../app');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const calculateCharge = require('../utils/charge');
const parcelEvents = require('../events/parcelEvents');

require('dotenv').config({ quiet: true });
const dbUrl = new URL(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017');
dbUrl.pathname = '/swiftparcel_test'; // never the real database
const URI = dbUrl.toString();
const PASSWORD = 'pass123';
let server;
let base;
let openHub;
let closedHub;

async function api(method, path, { token, body, raw } = {}) {
  const res = await fetch(`${base}/api/v1${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: raw ?? (body && JSON.stringify(body)),
  });
  return { status: res.status, cache: res.headers.get('x-cache'), json: await res.json() };
}

async function login(email) {
  return (await api('POST', '/auth/login', { body: { email, password: PASSWORD } })).json;
}

async function signUp(email, role) {
  await api('POST', '/auth/register', { body: { name: 'T', email, password: PASSWORD } });
  if (role) await Customer.updateOne({ email }, { role });
  return login(email);
}

test.before(async () => {
  console.log = () => {}; // keep request logs out of the test output
  await mongoose.connect(URI);
  await mongoose.connection.dropDatabase();
  await Promise.all([Customer.init(), Hub.init(), Parcel.init()]);
  openHub = await Hub.create({ name: 'Open', city: 'Anand', pincode: '388001' });
  closedHub = await Hub.create({ name: 'Closed', city: 'Surat', pincode: '395003', isOperational: false });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('charge rule matches the paper', () => {
  assert.equal(calculateCharge(2, 'express'), 135);
  assert.equal(calculateCharge(2, 'standard'), 90);
  assert.equal(calculateCharge(1.15, 'express'), 110);
});

test('register ignores role, hides the hash and rejects duplicates', async () => {
  const body = { name: 'A', email: 'A@x.com', password: PASSWORD, role: 'admin' };
  const first = await api('POST', '/auth/register', { body });
  assert.equal(first.status, 201);
  assert.equal(first.json.data.role, 'customer');
  assert.equal(first.json.data.email, 'a@x.com');
  assert.equal(first.json.data.password, undefined);
  assert.equal((await api('POST', '/auth/register', { body })).status, 409);
  assert.equal((await api('POST', '/auth/register', { body: { password: PASSWORD } })).status, 400);
});

test('login rejects wrong passwords and injection', async () => {
  await signUp('b@x.com');
  const wrong = await api('POST', '/auth/login', { body: { email: 'b@x.com', password: 'nope123' } });
  assert.equal(wrong.status, 401);
  const inject = await api('POST', '/auth/login', { body: { email: { $ne: null }, password: 'x' } });
  assert.equal(inject.status, 400);
});

test('booking, ownership, cancel and status flow', async () => {
  const owner = await signUp('owner@x.com');
  const other = await signUp('other@x.com');
  const agent = await signUp('agent@x.com', 'agent');

  const good = {
    originHubId: String(openHub._id),
    destinationCity: 'Surat',
    weightKg: 2,
    serviceType: 'express',
    charge: 1,
  };
  assert.equal((await api('POST', '/parcels', { body: good })).status, 401);
  assert.equal((await api('POST', '/parcels', { token: 'junk', body: good })).status, 401);
  assert.equal((await api('POST', '/parcels', { token: agent.token, body: good })).status, 403);

  const bad = [
    { destinationCity: ' ' },
    { weightKg: '2' },
    { weightKg: 31 },
    { weightKg: 0 },
    { serviceType: 'drone' },
    { originHubId: String(closedHub._id) },
    { originHubId: { $ne: null } },
    { originHubId: 'abc' },
  ];
  for (const change of bad) {
    const res = await api('POST', '/parcels', { token: owner.token, body: { ...good, ...change } });
    assert.equal(res.status, 400, JSON.stringify(change));
  }

  const booked = await api('POST', '/parcels', { token: owner.token, body: good });
  assert.equal(booked.status, 201);
  assert.equal(booked.json.data.charge, 135);
  assert.equal(booked.json.data.status, 'booked');
  assert.match(booked.json.data.trackingId, /^SP\d+$/);
  const id = booked.json.data._id;

  const mine = await api('GET', '/parcels/my', { token: owner.token });
  assert.equal(mine.json.data[0].originHubId.name, 'Open');
  assert.equal((await api('GET', '/parcels/my', { token: other.token })).json.data.length, 0);

  const move = (status, pid = id) =>
    api('PATCH', `/parcels/${pid}/status`, { token: agent.token, body: { status } });
  const cancel = (token, pid = id) => api('PATCH', `/parcels/${pid}/cancel`, { token });

  assert.equal((await cancel(other.token)).status, 403);
  const asOwner = await api('PATCH', `/parcels/${id}/status`, {
    token: owner.token,
    body: { status: 'in-transit' },
  });
  assert.equal(asOwner.status, 403);
  assert.equal((await move('delivered')).status, 400);
  assert.equal((await move('in-transit')).status, 200);
  assert.equal((await move('booked')).status, 400);
  assert.equal((await cancel(owner.token)).status, 400);
  assert.equal((await move('out-for-delivery')).status, 200);
  assert.equal((await move('delivered')).status, 200);

  const second = (await api('POST', '/parcels', { token: owner.token, body: good })).json.data._id;
  assert.equal((await cancel(owner.token, second)).json.data.status, 'cancelled');
  assert.equal((await move('in-transit', second)).status, 400);
  assert.equal((await move('in-transit', 'not-an-id')).status, 400);
  assert.equal((await move('in-transit', String(new mongoose.Types.ObjectId()))).status, 404);
});

test('booking emits parcel-booked with the customer email', async () => {
  const user = await signUp('event@x.com');
  const seen = new Promise((resolve) => parcelEvents.once('parcel-booked', resolve));
  await api('POST', '/parcels', {
    token: user.token,
    body: { originHubId: String(openHub._id), destinationCity: 'Rajkot', weightKg: 1 },
  });
  const payload = await seen;
  assert.equal(payload.email, 'event@x.com');
  assert.equal(payload.destinationCity, 'Rajkot');
});

test('hub list is cached and invalidated by an agent toggle', async () => {
  const agent = await signUp('hubagent@x.com', 'agent');

  assert.equal((await api('GET', '/hubs')).cache, 'MISS');
  assert.equal((await api('GET', '/hubs')).cache, 'HIT');
  assert.equal((await api('PATCH', `/hubs/${openHub._id}`)).status, 401);
  const toggled = await api('PATCH', `/hubs/${openHub._id}`, { token: agent.token });
  assert.equal(toggled.json.data.isOperational, false);
  const after = await api('GET', '/hubs');
  assert.equal(after.cache, 'MISS');
  assert.equal(after.json.data.find((h) => h.name === 'Open').isOperational, false);
});

test('unknown routes and bad JSON return structured errors', async () => {
  const missing = await api('GET', '/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.json.success, false);
  const broken = await api('POST', '/auth/login', { raw: '{bad' });
  assert.equal(broken.status, 400);
  assert.equal(broken.json.stack, undefined);
});

// The hub-cache test closes openHub, so these tests use their own operational hub
let liveHub;
test('create an operational hub for the tests below', async () => {
  liveHub = await Hub.create({ name: 'Live', city: 'Anand', pincode: '388001' });
});

test('cities list and unknown destinations', async () => {
  const cities = await api('GET', '/cities');
  assert.ok(cities.json.data.some((c) => c.name === 'Mumbai' && c.lat && c.lng));

  const user = await signUp('cities@x.com');
  const body = { originHubId: String(liveHub._id), weightKg: 1 };
  const unknown = await api('POST', '/parcels', { token: user.token, body: { ...body, destinationCity: 'Atlantis' } });
  assert.equal(unknown.status, 400);
  const lower = await api('POST', '/parcels', { token: user.token, body: { ...body, destinationCity: ' mumbai ' } });
  assert.equal(lower.status, 201);
  assert.equal(lower.json.data.destinationCity, 'Mumbai');
});

test('public tracking shows route, progress, ETA and history', async () => {
  const user = await signUp('track@x.com');
  const agent = await signUp('trackagent@x.com', 'agent');
  const booked = await api('POST', '/parcels', {
    token: user.token,
    body: { originHubId: String(liveHub._id), destinationCity: 'Delhi', weightKg: 3, serviceType: 'express' },
  });
  const { _id: id, trackingId } = booked.json.data;

  const first = await api('GET', `/parcels/track/${trackingId}`);
  assert.equal(first.status, 200);
  assert.equal(first.json.data.origin.city, 'Anand');
  assert.equal(first.json.data.destination.city, 'Delhi');
  assert.ok(first.json.data.distanceKm > 700);
  assert.equal(first.json.data.progress, 0);
  assert.ok(new Date(first.json.data.eta) > new Date());
  assert.equal(first.json.data.customerId, undefined);

  await api('PATCH', `/parcels/${id}/status`, { token: agent.token, body: { status: 'in-transit' } });
  const moving = (await api('GET', `/parcels/track/${trackingId}`)).json.data;
  assert.deepEqual(moving.history.map((h) => h.status), ['booked', 'in-transit']);
  assert.ok(moving.progress >= 0 && moving.progress < 1);

  await api('PATCH', `/parcels/${id}/status`, { token: agent.token, body: { status: 'out-for-delivery' } });
  await api('PATCH', `/parcels/${id}/status`, { token: agent.token, body: { status: 'delivered' } });
  const done = (await api('GET', `/parcels/track/${trackingId}`)).json.data;
  assert.equal(done.progress, 1);
  assert.equal(done.eta, null);
  assert.ok(done.deliveredAt);

  assert.equal((await api('GET', '/parcels/track/SP000')).status, 404);
});

test('agents can list every parcel, customers cannot', async () => {
  const user = await signUp('list@x.com');
  const agent = await signUp('listagent@x.com', 'agent');
  assert.equal((await api('GET', '/parcels', { token: user.token })).status, 403);
  const list = await api('GET', '/parcels', { token: agent.token });
  assert.equal(list.status, 200);
  assert.ok(list.json.data.length > 0);
  assert.equal(list.json.data[0].customerId.email, undefined);
  assert.ok(list.json.data[0].customerId.name);
});

test('price keeps the paper rule and adds distance and handle-with-care fees', async () => {
  const user = await signUp('price@x.com');
  const base = { originHubId: String(liveHub._id), weightKg: 2, serviceType: 'express' };
  const near = (await api('POST', '/parcels', { token: user.token, body: { ...base, destinationCity: 'Vadodara' } })).json.data;
  const far = (await api('POST', '/parcels', {
    token: user.token,
    body: { ...base, destinationCity: 'Guwahati', fragile: true, totalCharge: 1, distanceFee: 0 },
  })).json.data;

  assert.equal(near.charge, 135);
  assert.equal(far.charge, 135);
  assert.ok(far.distanceFee > near.distanceFee * 10);
  assert.equal(near.handlingFee, 0);
  assert.equal(far.handlingFee, 100);
  assert.equal(far.totalCharge, far.charge + far.distanceFee + far.handlingFee);
  assert.equal(far.fragile, true);

  const bad = await api('POST', '/parcels', { token: user.token, body: { ...base, destinationCity: 'Pune', fragile: 'yes' } });
  assert.equal(bad.status, 400);
});
