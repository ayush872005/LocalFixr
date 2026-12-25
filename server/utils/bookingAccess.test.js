const test = require('node:test');
const assert = require('node:assert/strict');
const { participantRole, validCoordinates } = require('./bookingAccess');

test('booking access is restricted to its actual participants', () => {
  const booking = { customerId: 'customer', providerId: 'provider' };
  assert.equal(participantRole(booking, 'customer'), 'customer');
  assert.equal(participantRole(booking, 'provider'), 'provider');
  assert.equal(participantRole(booking, 'other'), null);
  assert.equal(participantRole(null, 'customer'), null);
});

test('populated document IDs work and invalid coordinates are rejected', () => {
  assert.equal(participantRole({ customerId: { _id: 'customer' }, providerId: 'provider' }, 'customer'), 'customer');
  assert.equal(validCoordinates(30, 76), true);
  assert.equal(validCoordinates(91, 76), false);
  assert.equal(validCoordinates(30, -181), false);
  assert.equal(validCoordinates('30', 76), false);
  assert.equal(validCoordinates(NaN, 76), false);
});
