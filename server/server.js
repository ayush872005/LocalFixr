const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});
app.set('io', io);

const jwt = require('jsonwebtoken');
const Booking = require('./models/Booking');
const { participantRole, validCoordinates } = require('./utils/bookingAccess');

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.user?.id) return next(new Error('Unauthorized'));
    socket.userId = decoded.user.id;
    next();
  } catch {
    next(new Error('Unauthorized'));
  }
});

async function bookingParticipant(bookingId, userId) {
  if (!mongoose.isValidObjectId(bookingId)) return null;
  const booking = await Booking.findById(bookingId).select('customerId providerId');
  return participantRole(booking, userId);
}

io.on('connection', (socket) => {
  async function authorized(event, operation) {
    socket.on(event, async (...args) => {
      try { await operation(...args); }
      catch { socket.emit('request_error', { message: 'Request could not be completed.' }); }
    });
  }

  authorized('join_chat', async (bookingId) => {
    if (await bookingParticipant(bookingId, socket.userId)) socket.join(String(bookingId));
  });

  authorized('join_tracking_room', async (bookingId) => {
    if (await bookingParticipant(bookingId, socket.userId)) socket.join(`track-${bookingId}`);
  });

  authorized('provider_location', async (data) => {
    if (!data) return;
    const { bookingId, lat, lng, accuracy } = data;
    if (await bookingParticipant(bookingId, socket.userId) !== 'provider') return;
    if (!validCoordinates(lat, lng)) return;
    io.to(`track-${bookingId}`).emit('provider_location_update', {
      lat, lng, accuracy: Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : null, ts: Date.now()
    });
  });

  authorized('stop_tracking', async (bookingId) => {
    if (await bookingParticipant(bookingId, socket.userId) === 'provider') {
      io.to(`track-${bookingId}`).emit('tracking_stopped');
    }
  });

  socket.on('join_user_room', (userId) => {
    if (String(userId) === String(socket.userId)) socket.join(`user-${socket.userId}`);
  });

  authorized('join_booking_room', async (bookingId) => {
    if (await bookingParticipant(bookingId, socket.userId)) socket.join(`booking-${bookingId}`);
  });

  socket.join(`user-${socket.userId}`);
  socket.on('disconnect', () => console.log('Socket disconnected'));
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors({
  origin: (origin, callback) => { callback(null, true); },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/verify', require('./routes/verification'));
app.use('/api/providers', require('./routes/providers'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/notifications', require('./routes/notifications'));

// Serve static build assets & SPA fallback for page reloads (e.g. /provider-dashboard, /customer-dashboard)
const distPath = path.join(__dirname, '../dist');
if (require('fs').existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}


const PORT = process.env.PORT || 5000;
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('Set JWT_SECRET to a randomly generated secret of at least 32 characters.');
  process.exit(1);
}

const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) throw new Error('MONGO_URI must be configured explicitly.');
    await mongoose.connect(uri);
    console.log('MongoDB Connected!');
    server.listen(PORT, () => console.log('Server started on port ' + PORT));
  } catch (err) {
    console.error('Failed to connect to MongoDB', err);
    process.exit(1);
  }
};

connectDB();
