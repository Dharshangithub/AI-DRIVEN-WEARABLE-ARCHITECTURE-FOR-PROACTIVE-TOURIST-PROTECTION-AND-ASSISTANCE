require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const morgan = require('morgan');
const bodyParser = require('body-parser');
const axios = require('axios');
const { Server } = require('socket.io');
const twilio = require('twilio');
const mongoose = require('mongoose');
const SensorData = require('./models/SensorData');
const AlertModel = require('./models/Alert');
const rateLimit = require('express-rate-limit');
const validator = require('validator');
const SmsLog = require('./models/SmsLog');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(morgan('dev'));
app.use(bodyParser.json());
// basic body size limit
app.use(bodyParser.json({ limit: '200kb' }));

const PORT = process.env.PORT || 4000;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5000';
const ADMIN_PHONE = process.env.ADMIN_PHONE || '';

// Simple in-memory stores (used as fallback when MongoDB is not configured)
const sensorStore = [];
const alerts = [];

let dbConnected = false;
if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => { dbConnected = true; console.log('Connected to MongoDB') })
    .catch(err => { dbConnected = false; console.error('MongoDB connection error:', err.message) });
} else {
  console.log('MONGODB_URI not set — running with in-memory storage')
}

// simple API key middleware
function apiKeyMiddleware(req, res, next) {
  const key = process.env.API_KEY;
  if (!key) return next();
  const v = req.header('x-api-key');
  if (v === key) return next();
  return res.status(401).json({ error: 'Unauthorized' });
}

app.use(apiKeyMiddleware);

// Rate limiters
const sensorLimiter = rateLimit({ windowMs: 60 * 1000, max: 60, message: { error: 'Too many sensor posts, slow down' } });
const smsLimiter = rateLimit({ windowMs: 60 * 1000, max: 10, message: { error: 'Too many sms requests, try later' } });
const alertLimiter = rateLimit({ windowMs: 60 * 1000, max: 30, message: { error: 'Too many alerts, try later' } });

// helper validators
function validPhone(p) {
  if (!p || typeof p !== 'string') return false;
  // allow + and digits, basic check
  const s = p.replace(/\s|-/g, '');
  return /^\+?\d{7,15}$/.test(s);
}

function validateSensorPayload(data) {
  if (!data) return 'empty payload';
  if (!data.userId) return 'missing userId';
  if (data.heartRate != null && typeof data.heartRate !== 'number') return 'heartRate must be number';
  if (data.SpO2 != null && typeof data.SpO2 !== 'number') return 'SpO2 must be number';
  if (data.latitude != null && typeof data.latitude !== 'number') return 'latitude must be number';
  if (data.longitude != null && typeof data.longitude !== 'number') return 'longitude must be number';
  return null;
}

app.post('/api/sensorData', sensorLimiter, async (req, res) => {
  const data = req.body || {};
  // validation
  const vErr = validateSensorPayload(data);
  if (vErr) return res.status(400).json({ error: vErr });
  data.receivedAt = Date.now();

  // persist in DB if available, otherwise keep in-memory
  try {
    if (dbConnected) {
      const sd = new SensorData({
        userId: data.userId || 'unknown',
        timestamp: data.timestamp || Date.now(),
        heartRate: data.heartRate,
        SpO2: data.SpO2,
        temp: data.temp,
        latitude: data.latitude,
        longitude: data.longitude,
        accel: data.accel,
        receivedAt: data.receivedAt
      });
      await sd.save();
      io.emit('sensorData', sd);
    } else {
      sensorStore.push(data);
      io.emit('sensorData', data);
    }
  } catch (err) {
    console.error('Error saving sensor data:', err.message);
  }

  // forward to AI service
  try {
    const r = await axios.post(`${AI_SERVICE_URL}/analyze`, data, { timeout: 5000 });
    const result = r.data;
    if (result && result.alert) {
      const alertObj = {
        alertType: result.type || 'anomaly',
        userId: data.userId,
        location: { lat: data.latitude, lng: data.longitude },
        timestamp: Date.now(),
        resolvedStatus: false,
        raw: result
      };

      try {
        if (dbConnected) {
          const a = new AlertModel(alertObj);
          await a.save();
          io.emit('alert', a);
        } else {
          alerts.push(alertObj);
          io.emit('alert', alertObj);
        }
      } catch (err2) {
        console.error('Error saving alert to DB:', err2.message);
        alerts.push(alertObj);
        io.emit('alert', alertObj);
      }

      // trigger SMS/email via Twilio if configured
      if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && ADMIN_PHONE) {
        const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
        client.messages.create({
          body: `ALERT: ${alertObj.alertType} for user ${alertObj.userId} at ${alertObj.location.lat},${alertObj.location.lng}`,
          from: process.env.TWILIO_FROM_NUMBER,
          to: ADMIN_PHONE
        }).then(m => console.log('Twilio sent', m.sid)).catch(err => console.error('Twilio error', err.message));
      } else {
        console.log('Alert triggered (no Twilio configured):', alertObj);
      }
    }
  } catch (err) {
    console.error('AI service error', err && err.message);
  }

  res.json({ status: 'ok' });
});

app.get('/api/touristData', async (req, res) => {
  try {
    if (dbConnected) {
      const docs = await SensorData.find().sort({ timestamp: -1 }).limit(100).lean();
      return res.json(docs);
    }
    const last = sensorStore.slice(-100);
    return res.json(last);
  } catch (err) {
    console.error('Error fetching touristData', err.message);
    return res.status(500).json({ error: 'internal' });
  }
});

app.post('/api/alert', alertLimiter, async (req, res) => {
  const a = req.body || {};
  a.timestamp = Date.now();
  a.resolvedStatus = false;
  try {
    if (dbConnected) {
      const am = new AlertModel(a);
      await am.save();
      io.emit('alert', am);
    } else {
      alerts.push(a);
      io.emit('alert', a);
    }
    return res.json({ status: 'alert recorded' });
  } catch (err) {
    console.error('Error saving alert', err.message);
    return res.status(500).json({ error: 'failed to record' });
  }
});

app.get('/api/alerts', async (req, res) => {
  try {
    if (dbConnected) {
      const docs = await AlertModel.find().sort({ timestamp: -1 }).limit(200).lean();
      return res.json(docs);
    }
    return res.json(alerts.slice().reverse());
  } catch (err) {
    console.error('Error fetching alerts', err.message);
    return res.status(500).json({ error: 'internal' });
  }
});

// Helper to send Twilio SMS if configured, with persistence and retries
async function sendTwilioSMS(message, to, opts = {}) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  const maxAttempts = opts.maxAttempts || 3;
  const backoffMs = opts.backoffMs || 1000;

  // create a log entry (DB if available)
  let log;
  try {
    if (dbConnected) {
      log = new SmsLog({ to, from, body: message, status: 'pending', attempts: 0 });
      await log.save();
    } else {
      log = { to, from, body: message, status: 'pending', attempts: 0 };
    }
  } catch (e) {
    console.error('Failed creating SmsLog:', e.message);
    log = { to, from, body: message, status: 'pending', attempts: 0 };
  }

  if (!sid || !token || !from) {
    console.log('Twilio not configured. Would send:', { to, from, body: message });
    if (dbConnected && log && log._id) {
      await SmsLog.findByIdAndUpdate(log._id, { status: 'mocked', attempts: 0, result: { mocked: true } });
    }
    return { mocked: true };
  }

  const client = twilio(sid, token);
  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (dbConnected && log && log._id) {
        await SmsLog.findByIdAndUpdate(log._id, { attempts: attempt, status: 'pending' });
      }
      const res = await client.messages.create({ body: message, from, to });
      // success
      if (dbConnected && log && log._id) {
        await SmsLog.findByIdAndUpdate(log._id, { status: 'sent', attempts: attempt, result: res, sentAt: new Date() });
      }
      return res;
    } catch (err) {
      lastErr = err;
      console.error(`Twilio send attempt ${attempt} failed:`, err && err.message);
      if (dbConnected && log && log._id) {
        await SmsLog.findByIdAndUpdate(log._id, { attempts: attempt, error: err && err.message });
      }
      if (attempt < maxAttempts) await new Promise(r => setTimeout(r, backoffMs * attempt));
    }
  }

  // all attempts failed
  if (dbConnected && log && log._id) {
    await SmsLog.findByIdAndUpdate(log._id, { status: 'failed', error: lastErr && lastErr.message });
  }
  throw lastErr || new Error('Twilio send failed');
}

// Endpoint to trigger a test SMS via backend (useful during setup)
app.post('/api/test-sms', smsLimiter, async (req, res) => {
  const { to, body } = req.body || {};
  const target = to || process.env.ADMIN_PHONE;
  if (!target) return res.status(400).json({ error: 'No target phone number provided and ADMIN_PHONE not set' });
  const msg = body || 'Test alert from Smart Tourist Safety System';
  if (!validPhone(target)) return res.status(400).json({ error: 'invalid phone number format' });
  if (typeof msg !== 'string' || msg.length > 1000) return res.status(400).json({ error: 'invalid message' });
  try {
    const result = await sendTwilioSMS(msg, target, { maxAttempts: 3, backoffMs: 1000 });
    return res.json({ status: 'sent', result });
  } catch (err) {
    console.error('Twilio send error', err && err.message);
    return res.status(500).json({ error: err && err.message });
  }
});

// SMS logs retrieval
app.get('/api/sms-logs', async (req, res) => {
  try {
    if (!dbConnected) return res.status(400).json({ error: 'DB not configured' });
    const docs = await SmsLog.find().sort({ createdAt: -1 }).limit(200).lean();
    return res.json(docs);
  } catch (err) {
    console.error('Error fetching sms logs', err.message);
    return res.status(500).json({ error: 'internal' });
  }
});

io.on('connection', (socket) => {
  console.log('socket connected', socket.id);
  socket.on('disconnect', () => console.log('socket disconnected', socket.id));
});

server.listen(PORT, () => console.log(`Backend started on ${PORT}`));
