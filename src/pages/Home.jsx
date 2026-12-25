import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  MapPin, ArrowRight, ArrowUpRight, ShieldCheck, CreditCard, 
  Clock, Search, Menu, Smartphone
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCurrentLocationName } from '../utils/geolocation';
import MobileSideDrawer from '../components/MobileSideDrawer';
import './Home.css';

/* ─── Google Play SVG Badge ─── */
const GooglePlayIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M3.609 1.814L13.793 12 3.61 22.186A2.37 2.37 0 0 1 3 20.5V3.5c0-.66.224-1.267.609-1.686z" fill="#00D2FF"/>
    <path d="M17.436 8.357L13.793 12l3.643 3.643 4.148-2.396a1.458 1.458 0 0 0 0-2.494l-4.148-2.396z" fill="#FFC800"/>
    <path d="M3.61 1.814l10.183 10.186 3.643-3.643L5.457.777C4.69.334 3.992.83 3.61 1.814z" fill="#00F076"/>
    <path d="M13.793 12L3.61 22.186c.382.984 1.08 1.48 1.847 1.037l11.979-6.92L13.793 12z" fill="#FF3A44"/>
  </svg>
);

/* ─── Service Category Icons ─── */
const IconBolt = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
    <path d="M13 2L4.5 13.5H11L10 22L19.5 10.5H13L13 2Z" />
  </svg>
);

const IconFaucet = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 8h14" /><path d="M5 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
    <path d="M19 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
    <path d="M12 8v5" /><path d="M9 21v-4a3 3 0 0 1 6 0v4" />
    <path d="M8 21h8" />
  </svg>
);

const IconHammer = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m15 12-8.5 8.5a2.12 2.12 0 0 1-3-3L12 9" />
    <path d="M17.64 15 22 10.64" />
    <path d="m20.91 11.7-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.56 5.56 0 0 0-3.94-1.64H9l.92.82A6.18 6.18 0 0 1 12 8.4v1.56l2 2h2.47l2.26 1.91" />
  </svg>
);

const IconPaint = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="11" height="5" rx="1" />
    <path d="M14 5h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-1" />
    <path d="M8 8v13" /><line x1="5" y1="21" x2="11" y2="21" />
  </svg>
);

const IconScissors = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" />
    <line x1="20" y1="4" x2="8.12" y2="15.88" />
    <line x1="14.47" y1="14.48" x2="20" y2="20" />
    <line x1="8.12" y1="8.12" x2="12" y2="12" />
  </svg>
);

const IconSnowflake = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="2" x2="12" y2="22" />
    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <line x1="4.93" y1="19.07" x2="19.07" y2="4.93" />
    <polyline points="8 2 12 6 16 2" />
    <polyline points="2 16 6 12 2 8" />
    <polyline points="16 22 12 18 8 22" />
    <polyline points="22 8 18 12 22 16" />
  </svg>
);

const IconWrench = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  </svg>
);

const IconSparkles = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2l2.4 5 5 2.4-5 2.4L12 17l-2.4-5.2-5-2.4 5-2.4z" />
    <path d="M19 15l1.2 2.5 2.5 1.2-2.5 1.2L19 22l-1.2-2.1-2.5-1.2 2.5-1.2z" />
  </svg>
);

const popularServices = [
  { id: 'ps-1', name: 'Electrician', icon: <IconBolt />,     categoryId: 'cat-5' },
  { id: 'ps-2', name: 'Plumber',     icon: <IconFaucet />,   categoryId: 'cat-6' },
  { id: 'ps-3', name: 'Carpenter',   icon: <IconHammer />,   categoryId: 'cat-2' },
  { id: 'ps-4', name: 'Painter',     icon: <IconPaint />,    categoryId: 'cat-3' },
  { id: 'ps-5', name: 'Tailor',      icon: <IconScissors />, categoryId: 'cat-1' },
  { id: 'ps-6', name: 'AC Repair',   icon: <IconSnowflake />,categoryId: 'cat-7' },
  { id: 'ps-7', name: 'Mechanic',    icon: <IconWrench />,   categoryId: 'cat-11' },
  { id: 'ps-8', name: 'Cleaning',    icon: <IconSparkles />, categoryId: 'cat-8' },
];

const Home = () => {
  const { user, userLocation, saveLocation } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSideDrawerOpen, setIsSideDrawerOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // On desktop screens, redirect authenticated users directly to their hub
  useEffect(() => {
    if (user && !isMobile) {
      if (user.role === 'provider') {
        navigate('/provider-dashboard', { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin-dashboard', { replace: true });
      } else {
        navigate('/search', { replace: true });
      }
    }
  }, [user, isMobile, navigate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    navigate(searchQuery.trim() ? `/search?q=${encodeURIComponent(searchQuery.trim())}` : '/search');
  };

  const handleServiceClick = (categoryId) => {
    navigate(`/search?category=${categoryId}`);
  };

  const handleLocateMe = async () => {
    setIsLocating(true);
    try {
      const loc = await getCurrentLocationName();
      if (loc && saveLocation) {
        saveLocation(loc);
      }
    } catch (err) {
      console.warn('Geolocation lookup:', err.message);
    } finally {
      setIsLocating(false);
    }
  };

  const displayLocation = userLocation?.name || user?.addressDetails?.city || user?.city || 'Chandigarh';

  // ══════════════════════════════════════════════════════════════════
  // POST-LOGIN MOBILE-FIRST VIEW (MATCHING IMAGE 2 EXACTLY)
  // ONLY ACTIVE ON SMARTPHONE SCREENS (<= 768px)
  // ══════════════════════════════════════════════════════════════════
  if (user && isMobile) {
    return (
      <div className="lf-signedin-container">
        {/* Top App Bar with Dark Header Styling */}
        <header className="lf-signedin-header">
          <div className="lf-signedin-brand-wrap">
            <img src="/logo.png" alt="Localfixr" className="lf-signedin-logo-img" />
            <span className="lf-signedin-brand">Localfixr</span>
          </div>
          <button 
            type="button" 
            className="lf-signedin-menu-btn"
            onClick={() => setIsSideDrawerOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={24} strokeWidth={2.2} />
          </button>
        </header>

        <main className="lf-signedin-content">
          {/* Search Bar matching Image 2 */}
          <form onSubmit={handleSearchSubmit} className="lf-signedin-search-form">
            <div className="lf-signedin-search-box">
              <Search size={18} className="lf-signedin-search-icon" />
              <input 
                type="text" 
                placeholder="Search for a service..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="lf-signedin-search-input"
              />
            </div>
          </form>

          {/* Hero Banner Card matching desktop site */}
          <div 
            className="lf-signedin-hero-card"
            onClick={() => navigate('/search')}
            role="button"
            tabIndex={0}
          >
            <div className="lf-signedin-hero-overlay">
              <h2 className="lf-signedin-hero-title">
                LOCAL<br />
                SERVICES.<br />
                <span className="lf-lime">REAL PEOPLE.</span>
              </h2>
              <p className="lf-signedin-hero-subtitle">
                Skilled professionals, verified and nearby to help — just around the corner.
              </p>
            </div>
            <div className="lf-signedin-trust-badge">
              <div className="lf-badge-row">
                <span>LOCAL</span>
                <ArrowUpRight size={11} strokeWidth={3} />
              </div>
              <div className="lf-badge-row">
                <span>TRUSTED</span>
                <ArrowUpRight size={11} strokeWidth={3} />
              </div>
              <div className="lf-badge-row">
                <span>VERIFIED</span>
                <ArrowUpRight size={11} strokeWidth={3} />
              </div>
            </div>
          </div>

          {/* Popular Services Section matching Image 2 */}
          <section className="lf-signedin-services-section">
            <div className="lf-signedin-services-head">
              <h3 className="lf-signedin-services-title">Popular Services</h3>
              <Link to="/search" className="lf-signedin-view-all">View all →</Link>
            </div>

            <div className="lf-signedin-services-grid">
              {popularServices.map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  className="lf-signedin-service-tile"
                  onClick={() => handleServiceClick(svc.categoryId)}
                >
                  <div className="lf-signedin-tile-icon">{svc.icon}</div>
                  <span className="lf-signedin-tile-name">{svc.name}</span>
                </button>
              ))}
            </div>
          </section>
        </main>

        {/* Right Side Slide-Over Navigation Drawer (Image 1) */}
        <MobileSideDrawer 
          isOpen={isSideDrawerOpen} 
          onClose={() => setIsSideDrawerOpen(false)} 
        />
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════
  // PRE-LOGIN VIEW (PERFECT SMARTPHONE ALIGNMENT, NO DOWNLOAD SECTION)
  // ══════════════════════════════════════════════════════════════════
  return (
    <div className="lf-home">

      {/* ═══ HERO — responsive background image & layout ═══ */}
      <section className="lf-hero">
        <div className="lf-hero-bg">

          {/* Text content overlaid on left */}
          <div className="lf-hero-inner">
            <h1 className="lf-hero-title">
              LOCAL<br />
              SERVICES.<br />
              <span className="lf-lime">REAL PEOPLE.</span>
            </h1>

            <p className="lf-hero-sub">
              Skilled professionals, verified and nearby<br />
              to help — just around the corner.
            </p>

            <form onSubmit={handleSearchSubmit} className="lf-search-form">
              <div className="lf-search-pill">
                <MapPin size={18} className="lf-pin-icon" />
                <input
                  type="text"
                  placeholder="Search for a service (e.g, electrician, plumber..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="lf-search-input"
                />
                <button type="submit" className="lf-search-btn" aria-label="Search">
                  <ArrowRight size={18} />
                </button>
              </div>
            </form>
          </div>

          {/* Trust badge — bottom-right corner on photo matching Image 2 */}
          <div className="lf-trust-badge">
            <div className="lf-badge-row">
              <span>LOCAL</span>
              <ArrowUpRight size={14} strokeWidth={3} />
            </div>
            <div className="lf-badge-row">
              <span>TRUSTED</span>
              <ArrowUpRight size={14} strokeWidth={3} />
            </div>
            <div className="lf-badge-row">
              <span>VERIFIED</span>
              <ArrowUpRight size={14} strokeWidth={3} />
            </div>
          </div>
        </div>

        {/* ─── Dark value strip ─── */}
        <div className="lf-value-strip">
          <div className="lf-strip-item">
            <ShieldCheck size={22} className="lf-strip-icon" />
            <div>
              <div className="lf-strip-title">Verified Professionals</div>
              <div className="lf-strip-sub">Background checked &amp; rated</div>
            </div>
          </div>
          <div className="lf-strip-item">
            <Clock size={22} className="lf-strip-icon" />
            <div>
              <div className="lf-strip-title">Quick &amp; Easy Booking</div>
              <div className="lf-strip-sub">Book in a few clicks</div>
            </div>
          </div>
          <div className="lf-strip-item">
            <CreditCard size={22} className="lf-strip-icon" />
            <div>
              <div className="lf-strip-title">Secure Payments</div>
              <div className="lf-strip-sub">Multiple payment options</div>
            </div>
          </div>
          <button
            className="lf-strip-cta"
            onClick={() => navigate(user ? '/search' : '/auth/signup')}
            aria-label={user ? 'Explore Services' : 'Get Started'}
          >
            <span>{user ? 'EXPLORE SERVICES' : <>GET<span className="lf-cta-space"> </span><br className="lf-cta-br" />STARTED</>}</span>
            <ArrowRight size={22} className="lf-cta-arrow" />
          </button>
        </div>
      </section>

      {/* ═══ POPULAR SERVICES ═══ */}
      <section className="lf-services-section">
        <div className="lf-services-inner">
          <div className="lf-services-head">
            <h2 className="lf-services-title">Popular Services</h2>
            <Link to="/search" className="lf-view-all">View all →</Link>
          </div>
          <div className="lf-services-grid">
            {popularServices.map((svc) => (
              <button
                key={svc.id}
                className="lf-service-card"
                onClick={() => handleServiceClick(svc.categoryId)}
              >
                <div className="lf-service-icon">{svc.icon}</div>
                <span className="lf-service-name">{svc.name}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ DESKTOP-ONLY APP ADVERTISEMENT & PLAY STORE SHOWCASE ═══ */}
      <section className="lf-desktop-ad-section">
        <div className="lf-desktop-ad-inner">
          {/* Main Advertisement Poster Banner */}
          <div className="lf-desktop-ad-poster-card">
            <img 
              src="/app-advertisement.jpg" 
              alt="LocalFixr Mobile App - Local Services, Real People" 
              className="lf-desktop-ad-img"
            />
          </div>

          {/* Download Action & Play Store Hub */}
          <div className="lf-desktop-ad-bar">
            <div className="lf-desktop-ad-info">
              <div className="lf-desktop-ad-tag">
                <Smartphone size={13} />
                <span>OFFICIAL MOBILE APP</span>
              </div>
              <h3 className="lf-desktop-ad-title">
                Get the LocalFixr App on Google Play
              </h3>
              <p className="lf-desktop-ad-sub">
                Book verified doorstep experts, track live GPS arrivals, and make seamless instant UPI payments directly from your phone.
              </p>
            </div>

            <div className="lf-desktop-ad-actions">
              {/* Google Play Store Badge Button */}
              <a 
                href="https://play.google.com/store/apps" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="lf-playstore-badge-btn"
                title="Download LocalFixr from Google Play Store"
              >
                <GooglePlayIcon />
                <div className="lf-playstore-badge-text">
                  <span className="lf-playstore-badge-sub">GET IT ON</span>
                  <span className="lf-playstore-badge-main">Google Play</span>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Home;
