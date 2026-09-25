/* eslint-disable @typescript-eslint/no-require-imports */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const mongoose = require('mongoose');
const { app, sendOrderConfirmationEmail } = require('./app');
const Order = require('./models/Order');

function makeEmail(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`;
}

test('sendOrderConfirmationEmail is available for customer order confirmations', () => {
  assert.equal(typeof sendOrderConfirmationEmail, 'function');
});

test('POST /api/auth/signup creates a user', async () => {
  const email = makeEmail('john');

  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'John Doe', email, password: 'secret123' });

  assert.equal(res.status, 201);
  assert.equal(res.body.success, true);
  assert.equal(res.body.user.email, email);
  assert.equal(res.body.user.name, 'John Doe');
  assert.ok(res.body.user.id);
});

test('POST /api/auth/login accepts valid credentials', async () => {
  const email = makeEmail('jane');

  await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Jane Doe', email, password: 'secret123' });

  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'secret123' });

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.user.email, email);
  assert.ok(res.body.token);
});

test('POST /api/auth/login rejects invalid credentials', async () => {
  const email = makeEmail('error');

  await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Error User', email, password: 'secret123' });

  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'wrongpassword' });

  assert.equal(res.status, 401);
  assert.equal(res.body.success, false);
  assert.match(res.body.message, /invalid/i);
});

test('POST /api/orders/checkout saves the order to MongoDB', async () => {
  const email = makeEmail('order');
  const signupRes = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Order User', email, password: 'secret123' });

  assert.equal(signupRes.status, 201);
  const token = signupRes.body.token;

  await request(app)
    .post('/api/cart/add')
    .set('Authorization', `Bearer ${token}`)
    .send({
      id: 'p-1',
      name: 'Ragi Laddu',
      price: 299,
      image: '/img.jpg',
      quantity: 2,
    });

  const res = await request(app)
    .post('/api/orders/checkout')
    .set('Authorization', `Bearer ${token}`)
    .send({
      items: [{ id: 'p-1', name: 'Ragi Laddu', price: 299, image: '/img.jpg', quantity: 2 }],
      total: 598,
      note: 'Handle with care',
      phone: '+91 98765 43210',
      address: '2-107 High School Street, Amaravathi, AP, 533577',
    });

  assert.equal(res.status, 201);
  assert.equal(res.body.success, true);
  assert.ok(res.body.order);

  const savedOrder = await Order.findOne({ userId: signupRes.body.user.id }).lean();
  assert.ok(savedOrder);
  assert.equal(savedOrder.total, 598);
  assert.equal(savedOrder.items.length, 1);
  assert.equal(savedOrder.phone, '+91 98765 43210');

  await mongoose.disconnect();
});

test('POST /api/orders/checkout keeps customerPhone alias in MongoDB', async () => {
  const email = makeEmail('alias-order');
  const signupRes = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Alias User', email, password: 'secret123' });

  assert.equal(signupRes.status, 201);
  const token = signupRes.body.token;

  const res = await request(app)
    .post('/api/orders/checkout')
    .set('Authorization', `Bearer ${token}`)
    .send({
      items: [{ id: 'p-2', name: 'Millet Mix', price: 250, image: '/mix.jpg', quantity: 1 }],
      total: 250,
      customerPhone: '9876543210',
      fullName: 'Alias User',
      email,
      address: '12 Main Road, Vizag, Andhra Pradesh, 530001',
    });

  assert.equal(res.status, 201);
  const savedOrder = await Order.findOne({ userId: signupRes.body.user.id }).sort({ createdAt: -1 }).lean();
  assert.ok(savedOrder);
  assert.equal(savedOrder.phone, '9876543210');

  await mongoose.disconnect();
});

test('POST /api/orders/checkout stores owner notification message and link', async () => {
  const email = makeEmail('notify-owner');
  const signupRes = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Notify User', email, password: 'secret123' });

  assert.equal(signupRes.status, 201);
  const token = signupRes.body.token;

  const res = await request(app)
    .post('/api/orders/checkout')
    .set('Authorization', `Bearer ${token}`)
    .send({
      items: [{ id: 'p-3', name: 'Dry Fruit Laddu', price: 599, image: '/dry.jpg', quantity: 1 }],
      total: 599,
      fullName: 'Notify User',
      email,
      phone: '+91 98765 00001',
      address: '44 Market Road, Chennai, Tamil Nadu, 600001',
      note: 'Please call before delivery',
    });

  assert.equal(res.status, 201);
  assert.ok(res.body.ownerNotification);
  assert.match(res.body.ownerNotification.message, /New order received/i);
  assert.match(res.body.ownerNotification.whatsappLink, /wa\.me\/918500054741/i);

  const savedOrder = await Order.findOne({ userId: signupRes.body.user.id }).sort({ createdAt: -1 }).lean();
  assert.ok(savedOrder);
  assert.match(savedOrder.ownerMessage, /New order received/i);
  assert.match(savedOrder.ownerWhatsappLink, /wa\.me\/918500054741/i);

  await mongoose.disconnect();
});

test('GET /api/notifications returns user notifications after checkout', async () => {
  const email = makeEmail('notification-user');
  const signupRes = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Notification User', email, password: 'secret123' });

  assert.equal(signupRes.status, 201);
  const token = signupRes.body.token;

  const checkoutRes = await request(app)
    .post('/api/orders/checkout')
    .set('Authorization', `Bearer ${token}`)
    .send({
      items: [{ id: 'p-alert', name: 'Notification Snack', price: 199, image: '/alert.jpg', quantity: 1 }],
      total: 199,
      fullName: 'Notification User',
      email,
      phone: '+91 90000 00002',
      address: '7 Kernel Road, Hyderabad, Telangana, 500001',
    });

  assert.equal(checkoutRes.status, 201);

  const notificationsRes = await request(app)
    .get('/api/notifications')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(notificationsRes.status, 200);
  assert.equal(notificationsRes.body.success, true);
  assert.ok(Array.isArray(notificationsRes.body.notifications));
  assert.ok(notificationsRes.body.notifications.some((n) => n.message.includes('order')) || notificationsRes.body.notifications.length > 0);

  await mongoose.disconnect();
});

test('POST /api/admin/login includes the admin role in the JWT payload', async () => {
  const res = await request(app)
    .post('/api/admin/login')
    .send({ email: 'admin@desicraves.com', password: 'admin123' });

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.user.email, 'admin@desicraves.com');
  assert.equal(res.body.user.role, 'admin');
  assert.ok(res.body.token);

  const decoded = jwt.decode(res.body.token);
  assert.equal(decoded.role, 'admin');
});

test('PUT /api/admin/orders/:id/status updates the saved order status', async () => {
  const email = makeEmail('status-order');
  const signupRes = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Status User', email, password: 'secret123' });

  assert.equal(signupRes.status, 201);
  const userToken = signupRes.body.token;

  const orderRes = await request(app)
    .post('/api/orders/checkout')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      items: [{ id: 'p-status', name: 'Status Snack', price: 199, image: '/status.jpg', quantity: 1 }],
      total: 199,
      fullName: 'Status User',
      email,
      phone: '+91 90000 00001',
      address: '7 Market Road, Bangalore, Karnataka, 560001',
    });

  assert.equal(orderRes.status, 201);
  const orderId = orderRes.body.order.id;

  const loginRes = await request(app)
    .post('/api/admin/login')
    .send({ email: 'admin@desicraves.com', password: 'admin123' });

  assert.equal(loginRes.status, 200);
  const adminToken = loginRes.body.token;

  const deliveredRes = await request(app)
    .put(`/api/admin/orders/${orderId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Delivered' });

  assert.equal(deliveredRes.status, 200);
  assert.equal(deliveredRes.body.success, true);
  assert.equal(deliveredRes.body.order.status, 'Delivered');

  const cancelledRes = await request(app)
    .put(`/api/admin/orders/${orderId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Cancelled' });

  assert.equal(cancelledRes.status, 200);
  assert.equal(cancelledRes.body.order.status, 'Cancelled');

  const savedOrder = await Order.findOne({ id: orderId }).lean();
  assert.ok(savedOrder);
  assert.equal(savedOrder.status, 'Cancelled');
  await mongoose.disconnect();
});

test('GET /api/admin/users and /api/admin/orders are protected for admin users', async () => {
  const loginRes = await request(app)
    .post('/api/admin/login')
    .send({ email: 'admin@desicraves.com', password: 'admin123' });

  assert.equal(loginRes.status, 200);
  const token = loginRes.body.token;

  const usersRes = await request(app)
    .get('/api/admin/users')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(usersRes.status, 200);
  assert.equal(usersRes.body.success, true);
  assert.ok(Array.isArray(usersRes.body.users));

  const ordersRes = await request(app)
    .get('/api/admin/orders')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(ordersRes.status, 200);
  assert.equal(ordersRes.body.success, true);
  assert.ok(Array.isArray(ordersRes.body.orders));
});

test('POST /api/auth/logout revokes the current token', async () => {
  const email = makeEmail('logout');
  const signupRes = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Logout User', email, password: 'secret123' });

  const token = signupRes.body.token;

  const logoutRes = await request(app)
    .post('/api/auth/logout')
    .set('Authorization', `Bearer ${token}`)
    .send();

  assert.equal(logoutRes.status, 200);
  assert.equal(logoutRes.body.success, true);

  const meRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(meRes.status, 401);
  assert.equal(meRes.body.success, false);
});
