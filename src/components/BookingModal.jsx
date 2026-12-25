import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Calendar, Clock, CheckCircle, MapPin, Lock, ArrowLeft, ArrowRight, Sparkles, Check, ShoppingBag, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { getCurrentDetailedAddress } from '../utils/geolocation';
import { isValidPincode, sanitizeDigits } from '../utils/validation';
import { API_URL } from '../config';
import '../pages/Auth.css';
import './BookingModal.css';

const formatConfirmationDate = (dateStr, timeStr) => {
  if (!dateStr) return 'Flexible Schedule';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return `${dateStr} • ${timeStr || 'Flexible'}`;
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const day = d.getDate();
    const month = d.toLocaleDateString('en-US', { month: 'short' });
    const year = d.getFullYear();
    return `${dayName}, ${day} ${month} ${year} • ${timeStr || 'Flexible'}`;
  } catch {
    return `${dateStr} • ${timeStr || 'Flexible'}`;
  }
};

// Suggestion chips tailored to service categories
const CATEGORY_SUGGESTIONS = {
  'Electrician': ['MCB tripping / short circuit', 'Ceiling fan repair', 'Switchboard sparking', 'Wiring inspection', 'Appliance installation'],
  'Plumber': ['Water pipe leakage', 'Tap replacement', 'Bathroom drain blockage', 'Water tank overflow', 'Low water pressure'],
  'AC Repair': ['AC not cooling', 'Water leaking from indoor unit', 'Gas leak & refill', 'Annual deep maintenance', 'Noisy blower motor'],
  'Carpenter': ['Door alignment & lock repair', 'Furniture assembly', 'Cabinet hinge loose', 'Custom wooden shelf', 'Window latch repair'],
  'Painter': ['Full room painting', 'Damp wall waterproofing', 'Wall crack putty & touch up', 'Texture wall painting'],
  'House Cleaning': ['Full home deep cleaning', 'Kitchen & tiles scrubbing', 'Bathroom sanitation', 'Sofa & upholstery shampooing'],
  'Cleaning': ['Full home deep cleaning', 'Kitchen & tiles scrubbing', 'Bathroom sanitation', 'Sofa & upholstery shampooing'],
  'Pest Control': ['Cockroach pest control', 'Termite inspection & treatment', 'Bed bug elimination', 'General pest spray'],
  'Car / Bike Mechanic': ['Bike / scooter general service', 'Car breakdown / starting issue', 'Puncture / tyre replacement', 'Engine oil change & tuning', 'Brake pad replacement', 'Battery jumpstart & check'],
  'Mechanic': ['Bike / scooter general service', 'Car breakdown / starting issue', 'Puncture / tyre replacement', 'Engine oil change & tuning', 'Brake pad replacement', 'Battery jumpstart & check'],
  'cat-11': ['Bike / scooter general service', 'Car breakdown / starting issue', 'Puncture / tyre replacement', 'Engine oil change & tuning', 'Brake pad replacement', 'Battery jumpstart & check']
};

const BookingModal = ({ provider, initialDate, initialTime, onClose, onSuccess }) => {
  const { user, token, updateProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const initialLocationRef = useRef(location.pathname + location.search);

  // Close modal if route/query changes from bottom nav or external navigation
  useEffect(() => {
    if (initialLocationRef.current !== location.pathname + location.search) {
      onClose();
    }
  }, [location.pathname, location.search, onClose]);

  // Steps: 1 = Service Description, 2 = Address Verification & Live Location, 3 = Confirmation
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationSuccess, setLocationSuccess] = useState('');
  const [createdBooking, setCreatedBooking] = useState(null);

  // Lock body scroll while modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Pre-determined Date & Time (from provider profile carousel or smart defaults)
  const scheduledDate = initialDate || new Date().toISOString().split('T')[0];
  const scheduledTime = initialTime || '10:00 AM';

  // Step 1: Service Description
  const [description, setDescription] = useState('');

  // Step 2: Address Verification (pre-filled from user profile)
  const [addressData, setAddressData] = useState({
    street: '',
    city: '',
    state: '',
    pincode: ''
  });
  const [saveToProfile, setSaveToProfile] = useState(true);

  // Pre-populate address when user is loaded
  useEffect(() => {
    if (user) {
      const addr = user.addressDetails || {};
      setAddressData({
        street: addr.street || '',
        city: addr.city || user.city || '',
        state: addr.state || '',
        pincode: addr.pincode || ''
      });
    }
  }, [user]);

  if (!provider) return null;

  const categoryName = provider.providerDetails?.categoryName || 'Service Professional';
  const suggestions = CATEGORY_SUGGESTIONS[categoryName] || CATEGORY_SUGGESTIONS[provider.providerDetails?.category] || [
    'General inspection & diagnosis',
    'Emergency repair needed',
    'Standard maintenance service',
    'Component replacement'
  ];

  // Geolocation handler using Drop Pin
  const handleFetchLiveLocation = async () => {
    setIsLocating(true);
    setError('');
    setLocationSuccess('');

    try {
      const geoResult = await getCurrentDetailedAddress();
      setAddressData({
        street: geoResult.street || addressData.street,
        city: geoResult.city || addressData.city,
        state: geoResult.state || addressData.state,
        pincode: geoResult.pincode || addressData.pincode
      });
      setLocationSuccess(`Live location detected: ${geoResult.formatted || geoResult.city}`);
    } catch (err) {
      setError(`Location Error: ${err.message}. Please type your address manually below.`);
    } finally {
      setIsLocating(false);
    }
  };

  const handleSelectSavedAddress = (saved) => {
    setAddressData({
      street: saved.street || '',
      city: saved.city || '',
      state: saved.state || '',
      pincode: saved.pincode || ''
    });
  };

  // Step 1 Submit: Validate Description -> Advance to Step 2
  const handleProceedToAddress = (e) => {
    e.preventDefault();
    if (!description.trim()) {
      setError('Please provide a brief description of the issue.');
      return;
    }
    setError('');
    setStep(2);
  };

  // Step 2 Submit: Submit Booking to Backend
  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setError('');

    const fullAddress = [
      addressData.street,
      addressData.city,
      addressData.state,
      addressData.pincode
    ].filter(Boolean).join(', ');

    if (!addressData.street.trim() || !addressData.city.trim()) {
      setError('Please verify that street and city are filled in.');
      return;
    }

    if (addressData.pincode && !isValidPincode(addressData.pincode)) {
      setError('Please enter a valid 6-digit Indian postal pincode (e.g. 110001).');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        providerId: provider._id || provider.id,
        date: scheduledDate,
        timePreference: scheduledTime,
        description: description.trim(),
        serviceAddress: fullAddress
      };

      const res = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to create booking');
      }

      // Optionally update user's profile address in background
      if (saveToProfile && updateProfile) {
        updateProfile({
          addressDetails: {
            street: addressData.street,
            city: addressData.city,
            state: addressData.state,
            pincode: addressData.pincode
          }
        }).catch(() => {});
      }

      setCreatedBooking(data);
      setStep(3); // Confirmation screen
      onSuccess?.(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="modal-overlay fade-in">
      <div className={`modal-content ${step === 3 ? 'confirmation-step' : ''}`}>
        
        {/* Top Step Progress Bar & Close Button (Hidden on confirmation step) */}
        {step !== 3 && (
          <div className="lp-booking-top-bar">
            {(!user || user.role === 'provider') ? (
              <div style={{ fontWeight: 900, fontSize: '0.92rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#111111' }}>
                {!user ? 'Account Required' : 'Account Notice'}
              </div>
            ) : (
              <div className="lp-booking-steps-wrap">
                <div className="lp-booking-step-badge">
                  <span className={`lp-booking-step-num ${step === 1 ? 'active' : 'done'}`}>
                    {step === 1 ? '1' : '✔'}
                  </span>
                  <span className={`lp-booking-step-label ${step === 1 ? 'active' : ''}`}>
                    1. Issue Details
                  </span>
                </div>

                <div className={`lp-booking-step-divider ${step === 2 ? 'active' : 'inactive'}`} />

                <div className="lp-booking-step-badge">
                  <span className={`lp-booking-step-num ${step === 2 ? 'active' : 'inactive'}`}>
                    2
                  </span>
                  <span className={`lp-booking-step-label ${step === 2 ? 'active' : 'inactive'}`}>
                    2. Address Check
                  </span>
                </div>
              </div>
            )}

            <button 
              type="button"
              className="lp-booking-close-btn" 
              onClick={onClose}
              title="Close"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Provider & Schedule Header Strip */}
        {user && user.role !== 'provider' && step < 3 && (
          <div className="lp-booking-provider-strip">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <img 
                src={provider.providerDetails?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100'} 
                alt={provider.name} 
                style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #111111', flexShrink: 0 }}
              />
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#111111' }}>{provider.name}</div>
                <div style={{ fontSize: '0.74rem', color: '#555555', fontWeight: 600 }}>
                  {categoryName} • Starts ₹{provider.providerDetails?.hourlyRate || 199}/hr
                </div>
              </div>
            </div>

            <div style={{ 
              background: '#FFFFFF', 
              border: '1.5px solid #111111', 
              borderRadius: '4px', 
              padding: '0.3rem 0.55rem', 
              fontSize: '0.74rem', 
              fontWeight: 800, 
              color: '#111111',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              flexShrink: 0
            }}>
              <Calendar size={12} color="#111111" />
              <span>{scheduledDate}</span>
              <span>•</span>
              <Clock size={12} color="#111111" />
              <span>{scheduledTime}</span>
            </div>
          </div>
        )}

        {!user ? (
          <div className="lp-booking-scroll-body" style={{ padding: '2.5rem 1.5rem', textAlign: 'center' }}>
            <div style={{ 
              width: '60px', 
              height: '60px', 
              background: '#FFFFFF', 
              border: '2.5px solid #111111', 
              boxShadow: '3px 3px 0 #111111', 
              borderRadius: '50%', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              margin: '0 auto 1.25rem auto',
              color: '#111111'
            }}>
              <Lock size={26} strokeWidth={2.5} />
            </div>
            <div className="auth-tag">ACCESS REQUIRED</div>
            <h2 className="auth-title" style={{ fontSize: '1.6rem', marginBottom: '0.5rem' }}>
              SIGN IN TO BOOK
            </h2>
            <p className="auth-subtitle" style={{ marginBottom: '1.75rem' }}>
              You must be signed in as a Customer to book <strong>{provider.name}</strong> and track order status.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexDirection: 'column' }}>
              <button 
                className="auth-submit-btn"
                onClick={() => {
                  onClose?.();
                  navigate(`/auth/login?redirect=${encodeURIComponent(window.location.pathname)}`);
                }}
              >
                SIGN IN TO CONTINUE →
              </button>
              <button 
                className="btn btn-outline"
                style={{ 
                  padding: '0.8rem', 
                  fontWeight: 800, 
                  border: '2px solid #111111', 
                  borderRadius: '6px', 
                  boxShadow: '2px 2px 0 #111111',
                  background: '#FFFFFF',
                  color: '#111111',
                  textTransform: 'uppercase',
                  fontSize: '0.85rem'
                }}
                onClick={() => {
                  onClose?.();
                  navigate(`/auth/signup?redirect=${encodeURIComponent(window.location.pathname)}`);
                }}
              >
                CREATE A FREE ACCOUNT
              </button>
            </div>
          </div>
        ) : user.role === 'provider' ? (
          <div className="lp-booking-scroll-body" style={{ padding: '2.5rem 1.5rem', textAlign: 'center' }}>
            <div style={{ 
              width: '56px', 
              height: '56px', 
              background: '#FEE2E2', 
              border: '2.5px solid #111111', 
              boxShadow: '3px 3px 0 #111111', 
              borderRadius: '50%', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              margin: '0 auto 1rem auto',
              color: '#DC2626'
            }}>
              <X size={28} strokeWidth={2.5} />
            </div>
            <div className="auth-tag">PROVIDER ACCOUNT</div>
            <h2 className="auth-title" style={{ fontSize: '1.45rem', marginBottom: '0.5rem' }}>
              CUSTOMER ONLY
            </h2>
            <p className="auth-subtitle" style={{ marginBottom: '1.5rem' }}>
              Service Partner accounts cannot book services. Please sign in with a Customer account.
            </p>
            <button 
              className="auth-submit-btn" 
              onClick={() => { onClose?.(); navigate('/provider-dashboard'); }}
            >
              GO TO PROVIDER DASHBOARD →
            </button>
          </div>
        ) : (
          <>
            {error && (
              <div style={{ margin: '0.75rem 1.25rem 0' }}>
                <div className="error-alert">
                  ⚠️ {error}
                </div>
              </div>
            )}

            {/* ── STEP 1: SERVICE DESCRIPTION ONLY ── */}
            {step === 1 && (
              <form onSubmit={handleProceedToAddress} className="lp-booking-step-form">
                <div className="lp-booking-scroll-body">
                  <div>
                    <div className="auth-tag" style={{ marginBottom: '0.4rem' }}>STEP 1 OF 2</div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#111111', margin: '0 0 0.35rem 0', textTransform: 'uppercase' }}>
                      Describe Your Issue
                    </h3>
                    <p style={{ fontSize: '0.82rem', color: '#555555', margin: '0 0 0.85rem 0', lineHeight: 1.4 }}>
                      Explain the repair or task in your words so the technician brings the exact tools needed.
                    </p>
                    
                    <textarea
                      rows={4}
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g. Ceiling fan is making humming noise and running slow, switchboard sparks when turned on..."
                      style={{ 
                        width: '100%', 
                        padding: '0.75rem 1rem', 
                        borderRadius: '5px', 
                        border: '2px solid #111111', 
                        fontWeight: 500, 
                        fontSize: '0.9rem',
                        fontFamily: 'inherit',
                        boxSizing: 'border-box',
                        outline: 'none',
                        background: '#FFFFFF',
                        boxShadow: '2px 2px 0 #111111',
                        resize: 'vertical',
                        minHeight: '100px'
                      }}
                      onFocus={(e) => { e.target.style.boxShadow = '4px 4px 0 #D2FE00'; }}
                      onBlur={(e) => { e.target.style.boxShadow = '2px 2px 0 #111111'; }}
                    />
                  </div>

                  {/* Quick Suggestion Chips */}
                  <div style={{ marginTop: '1rem', marginBottom: '0.5rem' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#111111', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Sparkles size={13} color="#111111" /> Quick Suggestions (Click to Add):
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {suggestions.map((chip, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setDescription(prev => {
                              if (!prev.trim()) return chip;
                              if (prev.includes(chip)) return prev;
                              return `${prev}, ${chip}`;
                            });
                          }}
                          style={{
                            background: '#FFFFFF',
                            border: '1.5px solid #111111',
                            boxShadow: '1.5px 1.5px 0 #111111',
                            borderRadius: '4px',
                            padding: '0.35rem 0.65rem',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            color: '#111111',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => { 
                            e.currentTarget.style.background = '#D2FE00'; 
                            e.currentTarget.style.transform = 'translate(1px, 1px)';
                          }}
                          onMouseLeave={(e) => { 
                            e.currentTarget.style.background = '#FFFFFF'; 
                            e.currentTarget.style.transform = 'none';
                          }}
                        >
                          + {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sticky Footer: Cancel and Proceed Buttons */}
                <div className="lp-booking-sticky-footer">
                  <button 
                    type="button" 
                    onClick={onClose}
                    style={{ 
                      padding: '0.75rem 1.25rem', 
                      fontWeight: 800,
                      background: '#FFFFFF',
                      color: '#111111',
                      border: '2px solid #111111',
                      boxShadow: '2px 2px 0 #111111',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      textTransform: 'uppercase'
                    }}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={!description.trim()}
                    className="auth-submit-btn"
                    style={{ 
                      width: 'auto',
                      padding: '0.75rem 1.4rem', 
                      margin: 0,
                      fontSize: '0.88rem',
                      opacity: description.trim() ? 1 : 0.5,
                      cursor: description.trim() ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    Proceed to Address Check <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            )}

            {/* ── STEP 2: ADDRESS VERIFICATION & LIVE LOCATION ── */}
            {step === 2 && (
              <form onSubmit={handleConfirmBooking} className="lp-booking-step-form">
                <div className="lp-booking-scroll-body">
                  <div>
                  <div className="auth-tag" style={{ marginBottom: '0.4rem' }}>STEP 2 OF 2</div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#111111', margin: '0 0 0.35rem 0', textTransform: 'uppercase' }}>
                    Verify Service Address
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: '#555555', margin: '0 0 0.85rem 0', lineHeight: 1.4 }}>
                    Confirm the service destination so <strong>{provider.name}</strong> arrives at the exact spot.
                  </p>

                  {/* Drop Pin Live Location Button */}
                  <div style={{ marginBottom: '1.15rem' }}>
                    <button
                      type="button"
                      onClick={handleFetchLiveLocation}
                      disabled={isLocating}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        background: '#FFFFFF',
                        border: '2px solid #111111',
                        borderRadius: '6px',
                        boxShadow: '3px 3px 0 #111111',
                        fontWeight: 800,
                        fontSize: '0.86rem',
                        color: '#111111',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        cursor: isLocating ? 'wait' : 'pointer',
                        transition: 'all 0.15s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#D2FE00';
                        e.currentTarget.style.transform = 'translate(1px, 1px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#FFFFFF';
                        e.currentTarget.style.transform = 'none';
                      }}
                    >
                      <MapPin size={18} color="#EF4444" fill="#FEE2E2" />
                      <span>{isLocating ? 'Acquiring GPS Live Location...' : 'Use Current Live Location'}</span>
                    </button>

                    {locationSuccess && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#16A34A', fontSize: '0.78rem', fontWeight: 700, marginTop: '0.4rem' }}>
                        <CheckCircle size={14} /> {locationSuccess}
                      </div>
                    )}
                  </div>

                  {/* Saved Addresses Quick Selector */}
                  {user.savedAddresses && user.savedAddresses.length > 0 && (
                    <div style={{ marginBottom: '1rem' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#111111', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                        Or select a saved location:
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {user.savedAddresses.map((addr, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSelectSavedAddress(addr)}
                            style={{
                              padding: '0.35rem 0.65rem',
                              borderRadius: '4px',
                              border: addressData.street === addr.street ? '2px solid #111111' : '1.5px solid #111111',
                              background: addressData.street === addr.street ? '#D2FE00' : '#FFFFFF',
                              boxShadow: '2px 2px 0 #111111',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              color: '#111111'
                            }}
                          >
                            <MapPin size={13} color="#111111" />
                            <span>{addr.label || 'Saved Address'} ({addr.city})</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Address Fields */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div>
                      <label>
                        House / Flat / Street Address *
                      </label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. Flat 402, Green Valley Apartments, MG Road"
                        value={addressData.street}
                        onChange={(e) => setAddressData({ ...addressData, street: e.target.value })}
                      />
                    </div>

                    <div className="booking-grid-2col">
                      <div>
                        <label>City / Town *</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. Mumbai"
                          value={addressData.city}
                          onChange={(e) => setAddressData({ ...addressData, city: e.target.value })}
                        />
                      </div>
                      <div>
                        <label>State</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Maharashtra"
                          value={addressData.state}
                          onChange={(e) => setAddressData({ ...addressData, state: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="booking-grid-2col" style={{ alignItems: 'center' }}>
                      <div>
                        <label>Pincode</label>
                        <input 
                          type="text" 
                          maxLength={6}
                          placeholder="e.g. 400001"
                          value={addressData.pincode}
                          onChange={(e) => setAddressData({ ...addressData, pincode: sanitizeDigits(e.target.value, 6) })}
                          style={{
                            borderColor: addressData.pincode && !isValidPincode(addressData.pincode) ? '#EF4444' : undefined
                          }}
                        />
                        {addressData.pincode && !isValidPincode(addressData.pincode) && (
                          <div style={{ color: '#EF4444', fontSize: '0.68rem', fontWeight: 700, marginTop: '2px' }}>
                            6-digit pincode
                          </div>
                        )}
                      </div>

                      <div style={{ paddingTop: '1.25rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.78rem', textTransform: 'none', fontWeight: 600 }}>
                          <input 
                            type="checkbox" 
                            checked={saveToProfile}
                            onChange={(e) => setSaveToProfile(e.target.checked)}
                            style={{ width: 'auto', margin: 0 }}
                          />
                          <span>Save as default address</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Destination Overview Preview Box */}
                  <div style={{ 
                    marginTop: '1rem', 
                    padding: '0.75rem 1rem', 
                    background: '#FAF9F6', 
                    border: '1.5px solid #111111', 
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.8rem',
                    color: '#111111'
                  }}>
                    <MapPin size={16} color="#111111" style={{ flexShrink: 0 }} />
                    <div>
                      <strong>Target: </strong>
                      {[addressData.street, addressData.city, addressData.state, addressData.pincode].filter(Boolean).join(', ') || 'Address not filled yet'}
                    </div>
                    </div>
                  </div>
                </div>

                {/* Sticky Footer: Back and Confirm Booking */}
                <div className="lp-booking-sticky-footer">
                  <button 
                    type="button" 
                    onClick={() => setStep(1)}
                    style={{ 
                      padding: '0.75rem 1.25rem', 
                      fontWeight: 800, 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.4rem',
                      background: '#FFFFFF',
                      color: '#111111',
                      border: '2px solid #111111',
                      boxShadow: '2px 2px 0 #111111',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      textTransform: 'uppercase'
                    }}
                  >
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button 
                    type="submit" 
                    disabled={loading || !addressData.street.trim() || !addressData.city.trim()}
                    className="auth-submit-btn"
                    style={{ 
                      width: 'auto',
                      padding: '0.75rem 1.5rem', 
                      margin: 0,
                      fontSize: '0.88rem',
                      opacity: (addressData.street.trim() && addressData.city.trim()) ? 1 : 0.5,
                      cursor: loading ? 'wait' : 'pointer'
                    }}
                  >
                    {loading ? 'DISPATCHING...' : 'CONFIRM & REQUEST BOOKING →'}
                  </button>
                </div>
              </form>
            )}

            {/* ── STEP 3: BOOKING CONFIRMATION SCREEN (MATCHING REFERENCE EXACTLY) ── */}
            {step === 3 && (
              <div className="lf-booking-confirmation-container fade-in">
                {/* Close Button top-right */}
                <button
                  type="button"
                  className="lf-confirmation-close-btn"
                  onClick={() => {
                    onClose?.();
                    navigate('/customer-dashboard?tab=bookings');
                  }}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>

                {/* Top Section with Neon Green Checkmark */}
                <div className="lf-confirmation-header">
                  <div className="lf-confirmation-badge">
                    <Check size={28} strokeWidth={3.5} color="#000000" />
                  </div>
                  <h2 className="lf-confirmation-title">Booking Confirmed!</h2>
                  <p className="lf-confirmation-subtitle">
                    Your service has been booked successfully.
                  </p>
                </div>

                {/* Main White Confirmation Card */}
                <div className="lf-confirmation-card">
                  {/* Provider Info Row */}
                  <div className="lf-confirmation-provider-row">
                    <img 
                      src={provider.avatar || provider.providerDetails?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120'} 
                      alt={provider.name}
                      className="lf-confirmation-avatar" 
                    />
                    <div className="lf-confirmation-provider-info">
                      <h3 className="lf-confirmation-provider-name">{provider.name}</h3>
                      <p className="lf-confirmation-provider-sub">
                        {categoryName || 'Specialist'} &bull; {provider.experience || provider.providerDetails?.experience || 5}+ years experience
                      </p>
                      <div className="lf-confirmation-provider-rating">
                        <Star size={12} fill="#f59e0b" color="#f59e0b" />
                        <span className="lf-confirmation-rating-text">
                          {provider.rating || provider.providerDetails?.rating || 4.8} ({provider.reviewsCount || provider.reviews?.length || provider.providerDetails?.totalJobs || 124} reviews)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="lf-confirmation-divider" />

                  {/* Details Rows with Icons */}
                  <div className="lf-confirmation-details-list">
                    {/* Date & Time */}
                    <div className="lf-confirmation-detail-item">
                      <div className="lf-confirmation-detail-icon">
                        <Calendar size={18} strokeWidth={2.2} />
                      </div>
                      <div className="lf-confirmation-detail-text">
                        <span className="lf-confirmation-detail-label">Date &amp; Time</span>
                        <span className="lf-confirmation-detail-value">
                          {formatConfirmationDate(scheduledDate, scheduledTime)}
                        </span>
                      </div>
                    </div>

                    {/* Service Address */}
                    <div className="lf-confirmation-detail-item">
                      <div className="lf-confirmation-detail-icon">
                        <MapPin size={18} strokeWidth={2.2} />
                      </div>
                      <div className="lf-confirmation-detail-text">
                        <span className="lf-confirmation-detail-label">Service Address</span>
                        <span className="lf-confirmation-detail-value">
                          {[addressData.street, addressData.city, addressData.state, addressData.pincode].filter(Boolean).join(', ') || '123, Sector 17, Chandigarh'}
                        </span>
                      </div>
                    </div>

                    {/* Estimated Price */}
                    <div className="lf-confirmation-detail-item">
                      <div className="lf-confirmation-detail-icon">
                        <ShoppingBag size={18} strokeWidth={2.2} />
                      </div>
                      <div className="lf-confirmation-detail-text">
                        <span className="lf-confirmation-detail-label">Estimated Price</span>
                        <span className="lf-confirmation-detail-value">
                          ₹{provider.providerDetails?.hourlyRate || provider.hourlyRate || 600} - ₹{(provider.providerDetails?.hourlyRate || provider.hourlyRate || 600) + 200}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="lf-confirmation-actions">
                    <button
                      type="button"
                      className="lf-confirmation-primary-btn"
                      onClick={() => {
                        onClose?.();
                        navigate('/customer-dashboard?tab=bookings');
                      }}
                    >
                      View Booking Details
                    </button>
                    <button
                      type="button"
                      className="lf-confirmation-secondary-btn"
                      onClick={() => {
                        onClose?.();
                        navigate('/');
                      }}
                    >
                      Back to Home
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
};

export default BookingModal;
