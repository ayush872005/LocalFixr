import { createContext, useContext, useState, useEffect } from 'react';
import { API_URL } from '../config';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

const parseJsonResponse = async (res, defaultErrorMsg = 'Server error') => {
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || defaultErrorMsg);
      throw new Error(data.message || defaultErrorMsg);
    }
    return data;
  } else {
    const err = `Server returned non-JSON response (${res.status}). Please set VITE_API_URL to your live Render backend URL in Vercel.`;
    toast.error(err);
    throw new Error(err);
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    try {
      if (typeof window === 'undefined') return null;
      return localStorage.getItem('token') || sessionStorage.getItem('token') || null;
    } catch {
      return null;
    }
  });

  const [user, setUser] = useState(() => {
    try {
      if (typeof window === 'undefined') return null;
      const cached = localStorage.getItem('localfixr_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(!user && !!token);
  
  // Custom Global Location State (Default to null. Can be stored as { lng, lat, name })
  const [userLocation, setUserLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('userLocation');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const persistUser = (userObj) => {
    setUser(userObj);
    try {
      if (userObj) {
        localStorage.setItem('localfixr_user', JSON.stringify(userObj));
      } else {
        localStorage.removeItem('localfixr_user');
      }
    } catch (e) {
      console.error('Failed to persist user in localStorage:', e);
    }
  };

  const persistSession = (tokenVal, userObj) => {
    setToken(tokenVal);
    persistUser(userObj);
    try {
      if (tokenVal) {
        localStorage.setItem('token', tokenVal);
        sessionStorage.setItem('token', tokenVal);
      } else {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
      }
    } catch (e) {
      console.error('Failed to persist token in storage:', e);
    }
  };

  // Fetch and refresh user in background if token exists
  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`${API_URL}/auth/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const contentType = res.headers.get('content-type');
        if (res.ok && contentType && contentType.includes('application/json')) {
          const data = await res.json();
          persistUser(data);
        } else if (res.status === 401 || res.status === 403) {
          // Token is strictly invalidated/expired by the backend
          logout();
        }
      } catch (err) {
        console.error('Auth verification network error (offline/slow connection):', err);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, [token]);

  const login = async (email, password, role) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role })
    });
    
    const data = await parseJsonResponse(res, 'Login failed');
    persistSession(data.token, data.user);
    toast.success('Welcome back!');
    return data;
  };

  const register = async (userData) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    
    const data = await parseJsonResponse(res, 'Registration failed');
    persistSession(data.token, data.user);
    toast.success('Account created successfully!');
    return data;
  };

  const googleLogin = async (credential, role = 'customer', action = 'login', extraData = {}) => {
    const res = await fetch(`${API_URL}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential, role, action, ...extraData })
    });
    
    const data = await parseJsonResponse(res, action === 'login' ? 'Google login failed' : 'Google registration failed');
    persistSession(data.token, data.user);
    toast.success(action === 'login' ? 'Welcome back!' : 'Account registered with Google successfully!');
    return data;
  };

  const updateProfile = async (profileData) => {
    const res = await fetch(`${API_URL}/auth/me`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify(profileData)
    });
    
    const updatedUser = await parseJsonResponse(res, 'Failed to update profile');
    persistUser(updatedUser);
    return updatedUser;
  };

  const addAddress = async (addressData) => {
    const res = await fetch(`${API_URL}/auth/addresses`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify(addressData)
    });
    
    const updatedUser = await parseJsonResponse(res, 'Failed to add address');
    persistUser(updatedUser);
    toast.success('New address added successfully!');
    return updatedUser;
  };

  const updateAddress = async (addressId, addressData) => {
    const res = await fetch(`${API_URL}/auth/addresses/${addressId}`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify(addressData)
    });
    
    const updatedUser = await parseJsonResponse(res, 'Failed to update address');
    persistUser(updatedUser);
    toast.success('Address updated successfully!');
    return updatedUser;
  };

  const deleteAddress = async (addressId) => {
    const res = await fetch(`${API_URL}/auth/addresses/${addressId}`, {
      method: 'DELETE',
      headers: { 
        'Authorization': `Bearer ${token}` 
      }
    });
    
    const updatedUser = await parseJsonResponse(res, 'Failed to delete address');
    persistUser(updatedUser);
    toast.success('Address removed');
    return updatedUser;
  };

  const logout = () => {
    persistSession(null, null);
  };

  const saveLocation = (locationObj) => {
    setUserLocation(locationObj);
    localStorage.setItem('userLocation', JSON.stringify(locationObj));
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading, 
      login, 
      register, 
      googleLogin, 
      logout, 
      updateProfile, 
      addAddress, 
      updateAddress, 
      deleteAddress, 
      userLocation, 
      saveLocation 
    }}>
      {children}
    </AuthContext.Provider>
  );
};
