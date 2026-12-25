import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { 
  Search as SearchIcon, MapPin, User, ArrowRight, ArrowLeft, Star, 
  Heart, Check, ShieldCheck, ChevronDown, Zap, Wrench, Hammer, 
  Paintbrush, Scissors, Snowflake, Home, Ban, CheckSquare, Grid, Sparkles,
  Navigation, Loader2, X, Car
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config';
import { isProviderSaved, toggleSaveProvider } from '../utils/savedProviders';
import { getCurrentLocationName } from '../utils/geolocation';
import NotificationCenter from '../components/NotificationCenter';
import UserMenuPill from '../components/UserMenuPill';
import './Search.css';

// 9 Categories matching Image 3 with custom icons & editorial imagery
const browseCategories = [
  {
    id: 'cat-all',
    catId: 'all',
    name: 'All Services',
    icon: <Grid size={18} />,
    isAll: true,
    keywords: ['all', 'services']
  },
  {
    id: 'cat-5',
    catId: 'cat-5',
    name: 'Electrician',
    icon: <Zap size={18} />,
    subtitle: 'Wiring, Switches, Fan, etc.',
    image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=600',
    keywords: ['electrician', 'electric', 'wiring', 'switches', 'fan', 'light', 'circuit', 'fuse', 'socket', 'inverter', 'voltage', 'repair']
  },
  {
    id: 'cat-6',
    catId: 'cat-6',
    name: 'Plumber',
    icon: <Wrench size={18} />,
    subtitle: 'Leak Repair, Pipe Fitting, etc.',
    image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=600',
    keywords: ['plumber', 'plumbing', 'leak', 'pipe', 'fitting', 'tap', 'drain', 'water', 'faucet', 'toilet', 'bathroom', 'sink', 'tank']
  },
  {
    id: 'cat-2',
    catId: 'cat-2',
    name: 'Carpenter',
    icon: <Hammer size={18} />,
    subtitle: 'Furniture, Doors, Woodwork, etc.',
    image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&q=80&w=600',
    keywords: ['carpenter', 'carpentry', 'furniture', 'door', 'wood', 'woodwork', 'window', 'lock', 'bed', 'sofa', 'cabinet', 'wardrobe', 'table']
  },
  {
    id: 'cat-3',
    catId: 'cat-3',
    name: 'Painter',
    icon: <Paintbrush size={18} />,
    subtitle: 'Interior & Exterior Painting',
    image: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&q=80&w=600',
    keywords: ['painter', 'painting', 'paint', 'wall', 'interior', 'exterior', 'waterproofing', 'whitewash', 'color', 'texture', 'stencil']
  },
  {
    id: 'cat-1',
    catId: 'cat-1',
    name: 'Tailor',
    icon: <Scissors size={18} />,
    subtitle: 'Stitching, Alterations, etc.',
    image: 'https://images.unsplash.com/photo-1528458908811-9359266e3e72?auto=format&fit=crop&q=80&w=600',
    keywords: ['tailor', 'stitching', 'alteration', 'suit', 'dress', 'pant', 'shirt', 'clothes', 'sewing', 'cloth', 'zipper', 'fitting']
  },
  {
    id: 'cat-7',
    catId: 'cat-7',
    name: 'AC Repair',
    icon: <Snowflake size={18} />,
    subtitle: 'Installation, Repair, Service',
    image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&q=80&w=600',
    keywords: ['ac', 'air conditioner', 'repair', 'cooling', 'installation', 'gas', 'hvac', 'servicing', 'cooler', 'filter', 'leak']
  },
  {
    id: 'cat-8',
    catId: 'cat-8',
    name: 'House Cleaning',
    icon: <Home size={18} />,
    subtitle: 'Deep Cleaning, Sanitization, etc.',
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&q=80&w=600',
    keywords: ['cleaning', 'house', 'home', 'deep cleaning', 'sanitization', 'floor', 'kitchen', 'washroom', 'maid', 'dusting', 'mop']
  },
  {
    id: 'cat-9',
    catId: 'cat-9',
    name: 'Pest Control',
    icon: <Ban size={18} />,
    subtitle: 'Termite, Cockroach, Bedbugs',
    image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&q=80&w=600',
    keywords: ['pest', 'termite', 'cockroach', 'bedbugs', 'insects', 'mosquito', 'rodent', 'rat', 'control', 'spray', 'fumigation']
  },
  {
    id: 'cat-11',
    catId: 'cat-11',
    name: 'Car / Bike Mechanic',
    icon: <Car size={18} />,
    subtitle: 'Bike, Car, Puncture, Breakdown',
    image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&q=80&w=600',
    keywords: ['mechanic', 'car', 'bike', 'motorcycle', 'scooter', 'puncture', 'tyre', 'engine', 'oil change', 'battery', 'brake', 'breakdown', 'servicing', 'vehicle']
  },
  {
    id: 'cat-10',
    catId: 'cat-10',
    name: 'Other',
    icon: <CheckSquare size={18} />,
    subtitle: 'Appliance, Gardening, Moving',
    image: 'https://images.unsplash.com/photo-1505798577917-a65157d3320a?auto=format&fit=crop&q=80&w=600',
    keywords: ['other', 'appliance', 'gardening', 'moving', 'handyman', 'general', 'refrigerator', 'washing machine']
  }
];

const Search = () => {
  const { user, userLocation, saveLocation } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlCategory = searchParams.get('category');
  const urlQuery = searchParams.get('q');

  const [activeCategory, setActiveCategory] = useState(urlCategory || 'all');
  const [searchQuery, setSearchQuery] = useState(urlQuery || '');
  const [sortBy, setSortBy] = useState('recommended');

  const [providers, setProviders] = useState([]);
  const [filteredProviders, setFilteredProviders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Helper to extract saved profile address city
  const profileCity = (
    user?.addressDetails?.city || 
    user?.city || 
    (Array.isArray(user?.addresses) && user.addresses.find(a => a.isDefault)?.city) ||
    (Array.isArray(user?.addresses) && user.addresses[0]?.city) || 
    ''
  ).trim();

  // Location selector state: default to global userLocation if already chosen, or empty
  const [selectedCity, setSelectedCity] = useState(() => {
    return userLocation?.name || '';
  });

  useEffect(() => {
    if (userLocation?.name && !selectedCity) {
      setSelectedCity(userLocation.name);
    }
  }, [userLocation?.name]);

  const [isLocating, setIsLocating] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [manualCityInput, setManualCityInput] = useState('');
  const locationRef = useRef(null);

  // Close location popup on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (locationRef.current && !locationRef.current.contains(e.target)) {
        setIsLocationOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDetectLocation = async () => {
    setIsLocating(true);
    try {
      const loc = await getCurrentLocationName();
      setSelectedCity(loc.name);
      saveLocation(loc);
      toast.success(`Location set to ${loc.name}!`);
      setIsLocationOpen(false);
    } catch (err) {
      toast.error(err.message || 'Could not detect location');
    } finally {
      setIsLocating(false);
    }
  };

  const handleSelectCity = (cityName) => {
    setSelectedCity(cityName || '');
    if (cityName) {
      saveLocation({ name: cityName, lat: null, lng: null });
      toast.success(`Location set to ${cityName}!`);
    } else {
      toast.success('Showing providers from all locations');
    }
    setIsLocationOpen(false);
  };

  const handleManualCitySubmit = (e) => {
    e.preventDefault();
    if (!manualCityInput.trim()) return;
    const newCity = manualCityInput.trim();
    setSelectedCity(newCity);
    saveLocation({ name: newCity, lat: null, lng: null });
    toast.success(`Location set to ${newCity}!`);
    setManualCityInput('');
    setIsLocationOpen(false);
  };

  // Sync category & search from URL if changed externally
  useEffect(() => {
    const cat = searchParams.get('category');
    setActiveCategory(cat || 'all');
    const q = searchParams.get('q');
    if (q !== null && q !== undefined) {
      setSearchQuery(q);
    }
  }, [searchParams]);

  // Saved providers tracking
  const [savedMap, setSavedMap] = useState({});

  const syncSaved = (list = providers) => {
    const map = {};
    list.forEach(p => {
      map[p._id] = isProviderSaved(p._id, user?.email);
    });
    setSavedMap(map);
  };

  useEffect(() => {
    syncSaved();
    window.addEventListener('saved_providers_changed', () => syncSaved());
    return () => window.removeEventListener('saved_providers_changed', () => syncSaved());
  }, [user?.email, providers]);

  useEffect(() => {
    if (user?.role === 'provider') {
      navigate('/provider-dashboard', { replace: true });
      return;
    }

    const fetchProviders = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/providers`);
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : [];
          setProviders(list);
          syncSaved(list);
        } else {
          setProviders([]);
        }
      } catch (err) {
        console.error(err);
        setProviders([]);
      } finally {
        setLoading(false);
      }
    };
    fetchProviders();
  }, [user, navigate]);

  useEffect(() => {
    let result = [...providers];

    // Filter by City (if selectedCity is set and not empty)
    if (selectedCity && selectedCity.trim()) {
      const cityFilter = selectedCity.trim().toLowerCase();
      result = result.filter(p => {
        const pCity = (p.city || '').toLowerCase();
        const pDetailsLoc = (p.providerDetails?.location || '').toLowerCase();
        const pAddrCity = (p.addressDetails?.city || '').toLowerCase();

        return (
          pCity.includes(cityFilter) ||
          cityFilter.includes(pCity && pCity.length > 2 ? pCity : '---') ||
          pDetailsLoc.includes(cityFilter) ||
          cityFilter.includes(pDetailsLoc && pDetailsLoc.length > 2 ? pDetailsLoc : '---') ||
          pAddrCity.includes(cityFilter) ||
          cityFilter.includes(pAddrCity && pAddrCity.length > 2 ? pAddrCity : '---')
        );
      });
    }

    // Filter by Category
    if (activeCategory && activeCategory !== 'all') {
      const activeObj = browseCategories.find(c => c.catId === activeCategory);
      const activeNameLower = activeObj?.name?.toLowerCase();
      const activeCatLower = activeCategory.toLowerCase();

      result = result.filter(p => {
        const cat = (p.providerDetails?.category || '').toLowerCase();
        const catName = (p.providerDetails?.categoryName || '').toLowerCase();

        if (cat === activeCatLower || catName === activeCatLower) return true;
        if (activeNameLower && (cat === activeNameLower || catName === activeNameLower)) return true;

        if (activeCategory === 'cat-11' || activeNameLower?.includes('mechanic')) {
          return cat === 'cat-11' || 
                 cat.includes('mechanic') || 
                 catName.includes('mechanic');
        }
        return false;
      });
    }

    // Filter by search query across all views
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(p => 
        (p.name || '').toLowerCase().includes(q) ||
        (p.providerDetails?.categoryName || '').toLowerCase().includes(q) ||
        (p.providerDetails?.description || '').toLowerCase().includes(q) ||
        (p.providerDetails?.location || p.city || '').toLowerCase().includes(q) ||
        (p.providerDetails?.servicesOffered || []).some(s => (s.name || '').toLowerCase().includes(q))
      );
    }

    // Sort
    if (sortBy === 'rating') {
      result.sort((a, b) => (b.providerDetails?.rating || 0) - (a.providerDetails?.rating || 0));
    } else if (sortBy === 'price_low') {
      result.sort((a, b) => (a.providerDetails?.hourlyRate || 0) - (b.providerDetails?.hourlyRate || 0));
    } else if (sortBy === 'experience') {
      result.sort((a, b) => (b.providerDetails?.experienceYears || 0) - (a.providerDetails?.experienceYears || 0));
    }

    setFilteredProviders(result);
  }, [activeCategory, searchQuery, sortBy, providers, selectedCity]);

  const handleCategoryClick = (catId) => {
    setActiveCategory(catId);
    if (catId === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', catId);
    }
    setSearchParams(searchParams);
  };

  const handleToggleSave = (e, provider) => {
    e.stopPropagation();
    toggleSaveProvider(provider, user?.email || 'guest');
    syncSaved();
  };

  const currentCategoryObj = browseCategories.find(c => c.catId === activeCategory);

  // Check if user's profile city has any verified providers available for current view/category
  const hasProvidersInProfileCity = Boolean(
    profileCity && providers.some(p => {
      const pCity = (p.city || '').toLowerCase();
      const pDetailsLoc = (p.providerDetails?.location || '').toLowerCase();
      const pAddrCity = (p.addressDetails?.city || '').toLowerCase();
      const c = profileCity.toLowerCase();
      const matchesCity = pCity.includes(c) || pDetailsLoc.includes(c) || pAddrCity.includes(c);
      if (!matchesCity) return false;

      if (activeCategory && activeCategory !== 'all') {
        const activeObj = browseCategories.find(cat => cat.catId === activeCategory);
        const activeNameLower = activeObj?.name?.toLowerCase();
        const activeCatLower = activeCategory.toLowerCase();
        const cat = (p.providerDetails?.category || '').toLowerCase();
        const catName = (p.providerDetails?.categoryName || '').toLowerCase();

        if (cat === activeCatLower || catName === activeCatLower) return true;
        if (activeNameLower && (cat === activeNameLower || catName === activeNameLower)) return true;
        if (activeCategory === 'cat-11' || activeNameLower?.includes('mechanic')) {
          return cat === 'cat-11' || cat.includes('mechanic') || catName.includes('mechanic');
        }
        return false;
      }
      return true;
    })
  );

  return (
    <div className="lp-browse-container fade-in">
      {/* ═══ Left Category Sidebar (Top Bar on Mobile) ═══ */}
      <aside className="lp-browse-sidebar">
        <div className="lp-browse-brand-row">
          <button 
            type="button"
            className="lp-browse-brand"
            onClick={() => { setActiveCategory('all'); setSearchQuery(''); navigate('/search'); }}
          >
            <img src="/logo.png" alt="Localfixr" className="lp-browse-logo-img" />
            <span>LocalFixr</span>
          </button>

          {/* User Account & Notification displayed at the top parallely to LocalFixr logo */}
          <div className="lp-browse-top-actions">
            <NotificationCenter />
            <UserMenuPill />
          </div>
        </div>

        <nav className="lp-browse-nav">
          {browseCategories.map(cat => {
            const isActive = activeCategory === cat.catId;
            return (
              <button
                key={cat.id}
                className={`lp-cat-item ${isActive ? 'active' : ''}`}
                onClick={() => handleCategoryClick(cat.catId)}
              >
                <span className="lp-cat-icon">{cat.icon}</span>
                <span className="lp-cat-name">{cat.name}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* ═══ Main Browsing Area ═══ */}
      <main className="lp-browse-main">
        {/* Top Search Bar & Location Selector */}
        <div className="lp-browse-topbar">
          <div className="lp-topbar-left">
            <div className="lp-search-box">
              <SearchIcon size={17} className="lp-search-ico" />
              <input 
                type="text" 
                placeholder="Search for a service (e.g. Electrician, Plumber)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="lp-search-field"
              />
              {searchQuery && (
                <button 
                  type="button" 
                  onClick={() => setSearchQuery('')}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '2px', color: '#999', display: 'flex', alignItems: 'center' }}
                  title="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Live Location Selector Indicator & Dropdown */}
            <div className="lp-loc-dropdown-container" ref={locationRef}>
              <button 
                type="button"
                className={`lp-location-indicator ${isLocationOpen ? 'active' : ''}`} 
                onClick={() => setIsLocationOpen(!isLocationOpen)}
                title={selectedCity ? `Location: ${selectedCity}` : 'Select Location'}
                aria-label="Location selector"
              >
                {isLocating ? (
                  <Loader2 size={16} className="animate-spin" color="#111111" />
                ) : (
                  <MapPin size={16} color="#111111" />
                )}
                <span className="lp-location-text">
                  {selectedCity || 'Location'}
                </span>
              </button>

              {isLocationOpen && (
                <div className="lp-location-popover fade-in">
                  <div className="lp-loc-popover-header">
                    <div className="lp-loc-popover-title">
                      <MapPin size={16} color="#111111" />
                      <span>Choose Location</span>
                    </div>
                    <button 
                      type="button" 
                      className="lp-loc-close-btn"
                      onClick={() => setIsLocationOpen(false)}
                      title="Close"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <button 
                    type="button" 
                    className="lp-loc-live-btn"
                    onClick={handleDetectLocation}
                    disabled={isLocating}
                  >
                    {isLocating ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Detecting GPS Location...</span>
                      </>
                    ) : (
                      <>
                        <Navigation size={16} />
                        <span>Use Live GPS Location</span>
                      </>
                    )}
                  </button>

                  <div className="lp-loc-or-divider">
                    <span>OR ENTER CITY</span>
                  </div>

                  <form onSubmit={handleManualCitySubmit} className="lp-loc-form">
                    <input 
                      type="text" 
                      placeholder="Type city or area..." 
                      value={manualCityInput}
                      onChange={(e) => setManualCityInput(e.target.value)}
                      className="lp-loc-input"
                    />
                    <button type="submit" className="lp-loc-submit-btn">
                      Set
                    </button>
                  </form>

                  <div className="lp-loc-popular-label">Popular Cities</div>
                  <div className="lp-loc-chips">
                    {profileCity && hasProvidersInProfileCity && (
                      <button 
                        type="button" 
                        className={`lp-loc-chip ${selectedCity?.toLowerCase() === profileCity.toLowerCase() ? 'active' : ''}`}
                        onClick={() => handleSelectCity(profileCity)}
                      >
                        📍 {profileCity} (Saved)
                      </button>
                    )}
                    {['Sonipat', 'Delhi', 'Chandigarh', 'Mohali', 'Panchkula', 'Mumbai', 'Bangalore']
                      .filter(c => c.toLowerCase() !== profileCity?.toLowerCase())
                      .map(city => (
                        <button 
                          key={city}
                          type="button" 
                          className={`lp-loc-chip ${selectedCity?.toLowerCase() === city.toLowerCase() ? 'active' : ''}`}
                          onClick={() => handleSelectCity(city)}
                        >
                          {city}
                        </button>
                      ))}
                    <button 
                      type="button" 
                      className={`lp-loc-chip ${!selectedCity ? 'active' : ''}`}
                      onClick={() => handleSelectCity('')}
                    >
                      All Locations
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Desktop Right Actions: Notifications & User Menu */}
          <div className="lp-search-desktop-actions">
            <NotificationCenter />
            <UserMenuPill />
          </div>
        </div>

        {/* ─── Header & Title Row ─── */}
        <div className="lp-browse-header">
          <div>
            <h1 className="lp-browse-title">
              {activeCategory === 'all' ? 'All Services' : currentCategoryObj?.name || 'Service Providers'}
            </h1>
            <p className="lp-browse-sub">
              {activeCategory === 'all' 
                ? (searchQuery.trim() 
                    ? `Showing service providers matching "${searchQuery}"${selectedCity ? ` in ${selectedCity}` : ''}` 
                    : (selectedCity ? `Browse verified professionals in ${selectedCity}.` : 'Browse all available verified professionals across all services.'))
                : (searchQuery.trim() 
                    ? `Showing ${currentCategoryObj?.name || ''} providers matching "${searchQuery}"${selectedCity ? ` in ${selectedCity}` : ''}` 
                    : `Showing available verified ${currentCategoryObj?.name || 'service'} professionals${selectedCity ? ` in ${selectedCity}` : ''}.`)}
            </p>
          </div>
        </div>

        {/* ─── Unified Provider Results Grid ─── */}
        <div className="lp-provider-results-wrap">
          {activeCategory !== 'all' && (
            <button 
              className="lp-back-to-all" 
              onClick={() => { 
                setActiveCategory('all'); 
                setSearchQuery(''); 
                searchParams.delete('category'); 
                setSearchParams(searchParams); 
              }}
            >
              <ArrowLeft size={16} />
              <span>Back to All Services</span>
            </button>
          )}

          {filteredProviders.length === 0 ? (
            <div className="lp-empty-state-card">
              <SearchIcon size={24} className="lp-empty-state-ico" />
              <h3 className="lp-empty-state-title">
                No service providers found {selectedCity ? `in ${selectedCity}` : ''} {searchQuery ? `for "${searchQuery}"` : ''}
              </h3>
              <p className="lp-empty-state-desc">
                {selectedCity 
                  ? `There are currently no verified professionals in ${selectedCity}${activeCategory !== 'all' ? ` for ${currentCategoryObj?.name || 'this category'}` : ''}. Try choosing another city or view all.`
                  : 'Try adjusting your search keyword or clearing filters.'}
              </p>
            </div>
          ) : (
            <div className="lp-providers-list-grid">
              {filteredProviders.map(p => {
                const details = p.providerDetails || {};
                const isSaved = savedMap[p._id] || false;
                const catTitle = details.categoryName || ({
                  'cat-1': 'Tailor',
                  'cat-2': 'Carpenter',
                  'cat-3': 'Painter',
                  'cat-4': 'Cobbler',
                  'cat-5': 'Electrician',
                  'cat-6': 'Plumber',
                  'cat-7': 'AC Repair',
                  'cat-8': 'House Cleaning',
                  'cat-9': 'Pest Control',
                  'cat-10': 'Other',
                  'cat-11': 'Car / Bike Mechanic',
                  'cat-mechanic': 'Car / Bike Mechanic'
                }[details.category]) || 'Service Specialist';

                return (
                  <div 
                    key={p._id} 
                    className="lp-provider-item-card"
                    onClick={() => navigate(`/provider/${p._id}`)}
                  >
                    <div className="lp-prov-top">
                      <img 
                        src={details.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200&h=200'} 
                        alt={p.name} 
                        className="lp-prov-avatar" 
                      />
                      <div className="lp-prov-main-meta">
                        <div className="lp-prov-name-row">
                          <h3 className="lp-prov-name">{p.name}</h3>
                          <div className="lp-prov-check">
                            <Check size={11} strokeWidth={3} />
                          </div>
                        </div>

                        <div className="lp-prov-category">{catTitle}</div>

                        <div className="lp-prov-rating-line">
                          <Star size={14} fill="#f59e0b" color="#f59e0b" />
                          <strong>{details.rating ? Number(details.rating).toFixed(1) : 'New'}</strong>
                          {details.reviewsCount ? <span style={{ color: '#777' }}>({details.reviewsCount})</span> : null}
                          <span className="lp-prov-dot">•</span>
                          <MapPin size={13} />
                          <span>{details.distance || details.location || p.city || 'Local'}</span>
                        </div>
                      </div>

                      {/* Save Heart Button */}
                      <button 
                        className={`lp-prov-heart-btn ${isSaved ? 'active' : ''}`} 
                        onClick={(e) => handleToggleSave(e, p)}
                        title={isSaved ? 'Saved' : 'Save Provider for Future'}
                      >
                        <Heart size={18} fill={isSaved ? '#ef4444' : 'none'} color={isSaved ? '#ef4444' : '#666'} />
                      </button>
                    </div>

                    <p className="lp-prov-desc">
                      {details.description || `Verified ${catTitle} ready for appointments.`}
                    </p>

                    <div className="lp-prov-footer">
                      <div className="lp-prov-rate">
                        {details.hourlyRate ? <>₹{details.hourlyRate}<span>/hr</span></> : <span>Flexible Rate</span>}
                      </div>
                      <button 
                        className="lp-prov-view-btn"
                        onClick={(e) => { e.stopPropagation(); navigate(`/provider/${p._id}`); }}
                      >
                        View Profile
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Search;
