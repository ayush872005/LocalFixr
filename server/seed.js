const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const User = require('./models/User');

async function bootstrapAdmin() {
  const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    throw new Error('Set MONGO_URI, ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 12 characters.');
  }
  await mongoose.connect(MONGO_URI);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') throw new Error('That email already belongs to a non-admin account.');
    console.log('Administrator already exists; no changes made.');
    return;
  }
  await User.create({ name: 'Administrator', email, password: ADMIN_PASSWORD, role: 'admin', emailVerified: true });
  console.log('Administrator created.');
}

bootstrapAdmin()
  .catch(err => { console.error('Admin bootstrap failed:', err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
