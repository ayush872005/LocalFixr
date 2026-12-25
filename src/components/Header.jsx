import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, LogOut, ChevronDown, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import MobileSideDrawer from './MobileSideDrawer';
import './Header.css';

const Header = () => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  const profileRef = useRef(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setIsProfileOpen(false);
    setIsMobileMenuOpen(false);
    navigate('/');
  };

  const getDashboardLink = () => {
    if (!user) return '/auth/login';
    if (user.role === 'admin') return '/admin-dashboard';
    if (user.role === 'provider') return '/provider-dashboard';
    return '/customer-dashboard';
  };

  const getHomeLink = () => {
    if (user?.role === 'provider') return '/provider-dashboard';
    if (user?.role === 'admin') return '/admin-dashboard';
    return '/';
  };

  // When logged in, top navigation header is completely hidden
  if (user) {
    return null;
  }

  return (
    <header className="header">
      <div className="header-content">
        {/* Brand Group */}
        <div className="provider-brand-group">
          <Link to={getHomeLink()} className="logo">
            <img src="/logo.png" alt="Localfixr" className="logo-img" />
            <span className="logo-text">Localfixr</span>
          </Link>
          {user?.role === 'provider' && (
            <div className="provider-header-badge">
              💼 Provider Workstation
            </div>
          )}
        </div>

        {/* Center Navigation Links (Desktop) */}
        <nav className="desktop-center-nav">
          <Link to="/" className="nav-link">Home</Link>
          <Link to="/search" className="nav-link">Services</Link>
          <Link to="/how-it-works" className="nav-link">How It Works</Link>
          <Link to="/about" className="nav-link">About</Link>
          <Link to="/support" className="nav-link">Support</Link>
        </nav>

        {/* Right Navigation / Actions */}
        <nav className="desktop-nav">
          <button 
            type="button"
            className="theme-toggle-btn" 
            onClick={toggleTheme} 
            aria-label="Toggle theme" 
            title="Toggle Dark/Light Mode"
          >
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>

          {user ? (
            <div className="profile-dropdown-container" ref={profileRef}>
              <button 
                type="button"
                className="profile-trigger-btn"
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                aria-label="User profile menu"
              >
                <div className="profile-avatar">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name || 'User'} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <span>{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>
                <span className="profile-trigger-name">{user.name?.split(' ')[0] || 'Account'}</span>
                <ChevronDown size={14} className={`dropdown-chevron ${isProfileOpen ? 'open' : ''}`} />
              </button>

              {isProfileOpen && (
                <div className="profile-dropdown-menu">
                  <div className="profile-dropdown-header">
                    <p className="profile-user-name">{user.name || 'User'}</p>
                    <p className="profile-user-email">{user.email || ''}</p>
                    <span className="profile-role-badge">{user.role || 'customer'}</span>
                  </div>
                  <div className="profile-dropdown-divider"></div>
                  <Link 
                    to={getDashboardLink()} 
                    className="profile-dropdown-item"
                    onClick={() => setIsProfileOpen(false)}
                  >
                    <LayoutDashboard size={16} />
                    <span>Dashboard</span>
                  </Link>
                  <button 
                    type="button" 
                    className="profile-dropdown-item logout-item"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-header-buttons">
              <Link to="/auth/login" className="nav-link nav-login-link">Login</Link>
              <Link to="/auth/signup" className="get-started-btn-lime">
                Get Started
              </Link>
            </div>
          )}
        </nav>
        
        <button 
          type="button"
          className="mobile-menu-btn" 
          onClick={() => setIsMobileMenuOpen(true)} 
          aria-label="Open menu"
        >
          <Menu size={24} strokeWidth={2.2} />
        </button>
      </div>

      {/* Right Slide-Over Navigation Drawer */}
      <MobileSideDrawer isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />
    </header>
  );
};

export default Header;
