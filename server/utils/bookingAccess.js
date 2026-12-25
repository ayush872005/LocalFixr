function participantRole(booking, userId) {
  if (!booking || !userId) return null;
  const id = String(userId);
  if (String(booking.customerId?._id || booking.customerId) === id) return 'customer';
  if (String(booking.providerId?._id || booking.providerId) === id) return 'provider';
  return null;
}

function validCoordinates(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng) &&
    lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

module.exports = { participantRole, validCoordinates };
