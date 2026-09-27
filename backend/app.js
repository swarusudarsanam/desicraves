const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Order = require('./models/Order');
const express = require('express');
const crypto = require('crypto');
const nodemailer = require('nodemailer');


dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const HOST = process.env.HOST || '0.0.0.0';
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'desicraves-dev-secret-change-me';
const DB_NAME = process.env.DB_NAME || 'desicraves';
const MONGO_URI = process.env.mongodb_uri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/desicraves';
const OWNER_WHATSAPP_NUMBER = process.env.OWNER_WHATSAPP_NUMBER || '918500054741';
const OWNER_EMAIL = process.env.OWNER_EMAIL || 'desicraves8@gmail.com';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@desicraves.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER || OWNER_EMAIL;
const SMTP_PASS = process.env.SMTP_PASS || '';
const EMAIL_FROM = process.env.EMAIL_FROM || OWNER_EMAIL;
const users = new Map();
const cartStore = new Map();
const orderStore = new Map();
const notificationStore = new Map();
const revokedTokens = new Set();

async function connectMongo() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  try {
    await mongoose.connect(MONGO_URI, {
      dbName: DB_NAME,
      serverSelectionTimeoutMS: 15000,
    });
    console.log(`Connected to MongoDB database: ${DB_NAME}`);
    return mongoose.connection;
  } catch (error) {
    console.warn('MongoDB connection failed, falling back to in-memory storage:', error.message);
    return null;
  }
}

async function findUserByEmail(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();

  const connection = await connectMongo();
  if (connection) {
    return User.findOne({ email: normalizedEmail }).lean();
  }

  return users.get(normalizedEmail) || null;
}

async function saveUser(user) {
  const normalizedEmail = String(user.email || '').trim().toLowerCase();

  const connection = await connectMongo();
  if (connection) {
    const existing = await User.findOne({ email: normalizedEmail });
    if (!existing) {
      await User.create({
        id: user.id,
        name: user.name,
        email: normalizedEmail,
        password: user.password,
      });
    }
    return user;
  }

  users.set(normalizedEmail, user);
  return user;
}

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role || 'user',
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || 'user',
  };
}

function getCartSummary(cart) {
  const itemCount = cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const total = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.quantity) || 0)), 0);

  return { itemCount, total };
}

function buildOwnerNotification(order) {
  const phone = String(order.phone || '').trim() || 'Not provided';
  const itemsText = Array.isArray(order.items)
    ? order.items.map((item) => `${item.name} x ${item.quantity}`).join(', ')
    : 'No item details';

  const message = [
    'New order received!',
    `Order ID: ${order.id}`,
    `Customer: ${order.customerName || 'Unknown customer'}`,
    `Phone: ${phone}`,
    `Email: ${order.customerEmail || 'Not provided'}`,
    `Address: ${order.address || 'Not provided'}`,
    `Items: ${itemsText}`,
    `Total: ₹${Number(order.total || 0).toLocaleString('en-IN')}`,
    `Note: ${order.note || 'No note'}`,
  ].join('\n');

  const whatsappText = encodeURIComponent(message);
  const whatsappLink = `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${whatsappText}`;

  return {
    message,
    whatsappLink,
  };
}

function getUserNotifications(userId) {
  return (notificationStore.get(userId) || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function addUserNotification(userId, { title, message, type = 'info', orderId = null, relatedUserId = null }) {
  if (!userId) return null;

  const list = notificationStore.get(userId) || [];
  const notification = {
    id: crypto.randomUUID(),
    title,
    message,
    type,
    orderId,
    relatedUserId,
    read: false,
    createdAt: new Date().toISOString(),
  };

  list.unshift(notification);
  notificationStore.set(userId, list.slice(0, 50));
  return notification;
}

function markNotificationRead(userId, notificationId) {
  const list = notificationStore.get(userId) || [];
  let updated = false;

  const next = list.map((notification) => {
    if (notification.id === notificationId) {
      updated = true;
      return { ...notification, read: true };
    }

    return notification;
  });

  if (updated) {
    notificationStore.set(userId, next);
  }

  return updated;
}

function markAllNotificationsRead(userId) {
  const list = notificationStore.get(userId) || [];
  const next = list.map((notification) => ({ ...notification, read: true }));
  notificationStore.set(userId, next);
  return next;
}

async function sendOrderConfirmationEmail(customerEmail, order) {
  const normalizedEmail = String(customerEmail || '').trim();
  if (!normalizedEmail) {
    return { success: false, skipped: true, reason: 'No customer email provided' };
  }

  if (!SMTP_PASS) {
    console.log(`Email not sent to ${normalizedEmail}: SMTP app password missing for ${SMTP_USER}.`);
    return {
      success: false,
      skipped: true,
      reason: 'SMTP app password missing. Add SMTP_PASS in the environment for the sender account.',
    };
  }

  const itemsText = Array.isArray(order?.items)
    ? order.items.map((item) => `• ${item.name} x ${item.quantity}`).join('<br/>')
    : 'No item details';

  const orderId = order?.id || 'N/A';
  const language = order?.language || 'en';
  const totalText = Number(order?.total || 0).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  const emailText = [
    'Thank you for your order!',
    `Order ID: ${orderId}`,
    `Order total: ${totalText}`,
    `Delivery address: ${order?.address || 'Not provided'}`,
    '',
    'Items:',
    itemsText.replace(/<br\/>/g, '\n'),
  ].join('\n');

  const emailHtml = `
    <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
      <h2 style="margin-bottom: 12px; color: #4a2c2a;">Thank you for your order!</h2>
      <p><strong>Order ID:</strong> ${orderId}</p>
      <p><strong>Order total:</strong> ${totalText}</p>
      <p><strong>Delivery address:</strong> ${order?.address || 'Not provided'}</p>
      <p><strong>Items:</strong></p>
      <div>${itemsText}</div>
      <p style="margin-top: 18px;">We will keep you updated as your order progresses.</p>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: EMAIL_FROM,
      to: normalizedEmail,
      subject: `DesiCraves order confirmation - ${orderId}`,
      text: emailText,
      html: emailHtml,
    });

    return {
      success: true,
      messageId: info.messageId,
      language,
    };
  } catch (error) {
    console.error('Failed to send order confirmation email:', error.message);
    return {
      success: false,
      skipped: false,
      error: error.message,
    };
  }
}

async function sendOwnerOrderEmail(order) {
  const ownerEmail = String(OWNER_EMAIL || '').trim();
  if (!ownerEmail || !SMTP_PASS) {
    return { success: false, skipped: true, reason: 'Owner email or SMTP password missing' };
  }

  const orderId = order?.id || 'N/A';
  const totalText = Number(order?.total || 0).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });
  const itemsText = Array.isArray(order?.items)
    ? order.items.map((item) => `• ${item.name} x ${item.quantity}`).join('<br/>')
    : 'No item details';

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  try {
    const info = await transporter.sendMail({
      from: EMAIL_FROM,
      to: ownerEmail,
      subject: `New order received - ${orderId}`,
      text: [
        'New order received!',
        `Order ID: ${orderId}`,
        `Customer: ${order?.customerName || 'Unknown customer'}`,
        `Phone: ${order?.phone || 'Not provided'}`,
        `Email: ${order?.customerEmail || 'Not provided'}`,
        `Address: ${order?.address || 'Not provided'}`,
        `Total: ${totalText}`,
        '',
        'Items:',
        itemsText.replace(/<br\/>/g, '\n'),
      ].join('\n'),
      html: `
        <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
          <h2 style="margin-bottom: 12px; color: #4a2c2a;">New order received!</h2>
          <p><strong>Order ID:</strong> ${orderId}</p>
          <p><strong>Customer:</strong> ${order?.customerName || 'Unknown customer'}</p>
          <p><strong>Phone:</strong> ${order?.phone || 'Not provided'}</p>
          <p><strong>Email:</strong> ${order?.customerEmail || 'Not provided'}</p>
          <p><strong>Address:</strong> ${order?.address || 'Not provided'}</p>
          <p><strong>Total:</strong> ${totalText}</p>
          <p><strong>Items:</strong></p>
          <div>${itemsText}</div>
        </div>
      `,
    });

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Failed to send owner order email:', error.message);
    return { success: false, skipped: false, error: error.message };
  }
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: no token provided',
    });
  }

  if (revokedTokens.has(token)) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: token revoked',
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: invalid token',
    });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: admin access required',
    });
  }

  next();
}

app.get('/', (req, res) => {
  res.json({ message: 'DesiCraves API is running' });
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  const user = await findUserByEmail(req.user.email);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }

  return res.status(200).json({
    success: true,
    user: sanitizeUser(user),
  });
});

app.post('/api/auth/logout', authenticateToken, (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (token) {
    revokedTokens.add(token);
  }

  cartStore.delete(req.user.id);

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

app.get('/api/cart', authenticateToken, (req, res) => {
  const cart = cartStore.get(req.user.id) || [];
  const summary = getCartSummary(cart);

  return res.status(200).json({
    success: true,
    cart,
    itemCount: summary.itemCount,
    total: summary.total,
  });
});

app.post('/api/cart/add', authenticateToken, (req, res) => {
  const { id, name, price, image, quantity = 1 } = req.body || {};

  if (!id || !name || !price) {
    return res.status(400).json({
      success: false,
      message: 'Product details are required',
    });
  }

  const nextQuantity = Math.max(1, Number(quantity) || 1);
  const cart = cartStore.get(req.user.id) || [];
  const itemIndex = cart.findIndex((item) => item.id === id);

  if (itemIndex >= 0) {
    cart[itemIndex].quantity += nextQuantity;
  } else {
    cart.push({
      id,
      name,
      price: Number(price),
      image: image || '',
      quantity: nextQuantity,
    });
  }

  cartStore.set(req.user.id, cart);
  const summary = getCartSummary(cart);

  return res.status(200).json({
    success: true,
    cart,
    itemCount: summary.itemCount,
    total: summary.total,
  });
});

app.put('/api/cart/update', authenticateToken, (req, res) => {
  const { id, quantity } = req.body || {};
  const cart = cartStore.get(req.user.id) || [];
  const nextCart = cart
    .map((item) => (item.id === id ? { ...item, quantity: Math.max(0, Number(quantity) || 0) } : item))
    .filter((item) => item.quantity > 0);

  cartStore.set(req.user.id, nextCart);
  const summary = getCartSummary(nextCart);

  return res.status(200).json({
    success: true,
    cart: nextCart,
    itemCount: summary.itemCount,
    total: summary.total,
  });
});

app.delete('/api/cart/:id', authenticateToken, (req, res) => {
  const cart = cartStore.get(req.user.id) || [];
  const nextCart = cart.filter((item) => item.id !== req.params.id);
  cartStore.set(req.user.id, nextCart);
  const summary = getCartSummary(nextCart);

  return res.status(200).json({
    success: true,
    cart: nextCart,
    itemCount: summary.itemCount,
    total: summary.total,
  });
});

app.get('/api/orders', authenticateToken, async (req, res) => {
  const connection = await connectMongo();

  if (connection) {
    const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      orders: orders.map((order) => ({
        id: order.id,
        date: order.date ? new Date(order.date).toISOString().slice(0, 10) : '',
        status: order.status,
        total: `₹${Number(order.total || 0).toLocaleString('en-IN')}`,
        items: Array.isArray(order.items) ? order.items.map((item) => `${item.name} x ${item.quantity}`) : [],
        address: order.address,
        note: order.note,
      })),
    });
  }

  const orders = orderStore.get(req.user.id) || [];
  return res.status(200).json({
    success: true,
    orders,
  });
});

app.get('/api/notifications', authenticateToken, (req, res) => {
  const notifications = getUserNotifications(req.user.id);

  return res.status(200).json({
    success: true,
    notifications,
    unreadCount: notifications.filter((notification) => !notification.read).length,
  });
});

app.put('/api/notifications/:id/read', authenticateToken, (req, res) => {
  const didUpdate = markNotificationRead(req.user.id, req.params.id);

  if (!didUpdate) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found',
    });
  }

  return res.status(200).json({
    success: true,
    notifications: getUserNotifications(req.user.id),
  });
});

app.put('/api/notifications/read-all', authenticateToken, (req, res) => {
  const notifications = markAllNotificationsRead(req.user.id);

  return res.status(200).json({
    success: true,
    notifications,
    unreadCount: 0,
  });
});

app.post('/api/orders/checkout', authenticateToken, async (req, res) => {
  const { items, address, total, note, fullName, email, phone, customerPhone } = req.body || {};
  const currentCart = Array.isArray(items) && items.length > 0 ? items : cartStore.get(req.user.id) || [];

  if (!Array.isArray(currentCart) || currentCart.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Cart items are required',
    });
  }

  const normalizedPhone = String(phone || customerPhone || '').trim();
  const safeAddress = typeof address === 'string' && address.trim() ? address.trim() : 'Address not provided';
  const numericTotal = Number(total || 0);
  const orderPayload = {
    id: `DC-${Date.now()}`,
    userId: req.user.id,
    customerName: fullName || req.user.name || '',
    customerEmail: email || req.user.email || '',
    phone: normalizedPhone,
    date: new Date(),
    status: 'In Progress',
    total: numericTotal,
    items: currentCart.map((item) => ({
      id: item.id,
      name: item.name,
      price: Number(item.price) || 0,
      quantity: Number(item.quantity) || 0,
      image: item.image || '',
    })),
    address: safeAddress,
    note: note || '',
  };
  const ownerNotification = buildOwnerNotification(orderPayload);
  orderPayload.ownerMessage = ownerNotification.message;
  orderPayload.ownerWhatsappLink = ownerNotification.whatsappLink;
  const customerNotification = addUserNotification(req.user.id, {
    title: 'Order confirmed',
    message: `Your order ${orderPayload.id} has been placed and is now being prepared.`,
    type: 'order',
    orderId: orderPayload.id,
  });
  const customerEmailStatus = await sendOrderConfirmationEmail(orderPayload.customerEmail || req.user.email, orderPayload);
  const ownerEmailStatus = await sendOwnerOrderEmail(orderPayload);

  const connection = await connectMongo();

  if (connection) {
    const savedOrderDoc = await Order.create(orderPayload);
    const order = {
      id: savedOrderDoc.id,
      date: new Date(savedOrderDoc.date).toISOString().slice(0, 10),
      status: savedOrderDoc.status,
      total: `₹${Number(savedOrderDoc.total || 0).toLocaleString('en-IN')}`,
      items: Array.isArray(savedOrderDoc.items) ? savedOrderDoc.items.map((item) => `${item.name} x ${item.quantity}`) : [],
      address: savedOrderDoc.address,
      note: savedOrderDoc.note,
    };

    const orders = orderStore.get(req.user.id) || [];
    orders.unshift(order);
    orderStore.set(req.user.id, orders);
    cartStore.delete(req.user.id);

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order,
      orders,
      cart: [],
      ownerNotification,
      notification: customerNotification,
      emailStatus: customerEmailStatus,
      ownerEmailStatus,
    });
  }

  const order = {
    id: `DC-${Date.now()}`,
    date: new Date().toISOString().slice(0, 10),
    status: 'In Progress',
    total: `₹${Number(total || 0).toLocaleString('en-IN')}`,
    items: currentCart.map((item) => `${item.name} x ${item.quantity}`),
    address: safeAddress,
    note: note || '',
  };

  const orders = orderStore.get(req.user.id) || [];
  orders.unshift(order);
  orderStore.set(req.user.id, orders);
  cartStore.delete(req.user.id);

  return res.status(201).json({
    success: true,
    message: 'Order placed successfully',
    order,
    orders,
    cart: [],
    ownerNotification,
    notification: customerNotification,
    emailStatus: customerEmailStatus,
    ownerEmailStatus,
  });
});

app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and password are required',
    });
  }

  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address',
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existingUser = await findUserByEmail(normalizedEmail);

  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: 'User already exists with this email',
    });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = {
    id: crypto.randomUUID(),
    name: String(name).trim(),
    email: normalizedEmail,
    password: hashedPassword,
  };

  await saveUser(user);

  return res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token: createToken(user),
    user: sanitizeUser(user),
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required',
    });
  }

  const user = await findUserByEmail(String(email).trim().toLowerCase());

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  const isValidPassword = await bcrypt.compare(password, user.password);

  if (!isValidPassword) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    token: createToken({ ...user, role: 'user' }),
    user: sanitizeUser({ ...user, role: 'user' }),
  });
});

app.post('/api/admin/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Admin email and password are required',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (normalizedEmail !== ADMIN_EMAIL.toLowerCase() || String(password) !== ADMIN_PASSWORD) {
    return res.status(401).json({
      success: false,
      message: 'Invalid admin credentials',
    });
  }

  const adminUser = {
    id: 'admin-1',
    name: 'DesiCraves Admin',
    email: ADMIN_EMAIL,
    role: 'admin',
  };

  return res.status(200).json({
    success: true,
    message: 'Admin login successful',
    token: createToken(adminUser),
    user: sanitizeUser(adminUser),
  });
});

app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
  const connection = await connectMongo();

  if (connection) {
    const usersList = await User.find({}).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      users: usersList.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        role: 'user',
      })),
    });
  }

  const usersList = Array.from(users.values()).map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: new Date().toISOString(),
    role: 'user',
  }));

  return res.status(200).json({
    success: true,
    users: usersList,
  });
});

app.get('/api/admin/orders', authenticateToken, requireAdmin, async (req, res) => {
  const connection = await connectMongo();

  if (connection) {
    const orders = await Order.find({}).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      orders: orders.map((order) => ({
        id: order.id,
        customerName: order.customerName || order.userId || 'Unknown',
        customerEmail: order.customerEmail || '',
        phone: order.phone || '',
        total: Number(order.total || 0),
        status: order.status,
        address: order.address || '',
        note: order.note || '',
        createdAt: order.createdAt,
        items: Array.isArray(order.items) ? order.items : [],
      })),
    });
  }

  const orders = Array.from(orderStore.values()).flat().map((order) => ({
    id: order.id,
    customerName: order.customerName || 'Unknown',
    customerEmail: order.customerEmail || '',
    phone: order.phone || '',
    total: Number(order.total || 0),
    status: order.status,
    address: order.address || '',
    note: order.note || '',
    createdAt: new Date().toISOString(),
    items: Array.isArray(order.items) ? order.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      price: item.price,
    })) : [],
  }));

  return res.status(200).json({
    success: true,
    orders,
  });
});

app.put('/api/admin/orders/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params || {};
  const { status } = req.body || {};
  const allowedStatuses = ['In Progress', 'Delivered', 'Cancelled'];

  if (!id) {
    return res.status(400).json({
      success: false,
      message: 'Order id is required',
    });
  }

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid order status',
    });
  }

  const connection = await connectMongo();

  if (connection) {
    const updatedOrder = await Order.findOneAndUpdate(
      { id },
      { $set: { status } },
      { returnDocument: 'after' }
    ).lean();

    if (!updatedOrder) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    addUserNotification(updatedOrder.userId, {
      title: status === 'Cancelled' ? 'Order cancelled' : status === 'Delivered' ? 'Order delivered' : 'Order updated',
      message: `Your order ${updatedOrder.id} is now ${status}.`,
      type: 'status',
      orderId: updatedOrder.id,
    });

    return res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      order: {
        id: updatedOrder.id,
        status: updatedOrder.status,
      },
    });
  }

  let foundOrder = null;
  for (const [userId, userOrders] of orderStore.entries()) {
    const targetOrder = userOrders.find((orderItem) => orderItem.id === id);
    if (targetOrder) {
      foundOrder = targetOrder;
      targetOrder.status = status;
      if (status === 'Cancelled') {
        targetOrder.cancelledAt = new Date().toISOString();
      }
      break;
    }
  }

  if (!foundOrder) {
    return res.status(404).json({
      success: false,
      message: 'Order not found',
    });
  }

  addUserNotification(foundOrder.userId, {
    title: status === 'Cancelled' ? 'Order cancelled' : status === 'Delivered' ? 'Order delivered' : 'Order updated',
    message: `Your order ${foundOrder.id} is now ${status}.`,
    type: 'status',
    orderId: foundOrder.id,
  });

  return res.status(200).json({
    success: true,
    message: 'Order status updated successfully',
    order: {
      id: foundOrder.id,
      status: foundOrder.status,
    },
  });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`Server is running on http://${HOST}:${PORT}`);
  });
}

module.exports = {
  app,
  users,
  createToken,
  sanitizeUser,
  authenticateToken,
  findUserByEmail,
  saveUser,
  sendOrderConfirmationEmail,
};
