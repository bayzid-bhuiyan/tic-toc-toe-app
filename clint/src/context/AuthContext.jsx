import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api'; // Ensure this path is correct

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. Check for logged-in user on app start
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          // Verify token and get fresh user data
          const res = await api.get('/auth/profile');
          setUser(res.data.user);
        } catch (error) {
          console.error("Session expired:", error);
          localStorage.removeItem('token');
        }
      }
      setLoading(false);
    };
    loadUser();
  }, []);

  // 2. Login as Guest (With Persistence Check)
  const loginAsGuest = async () => {
    try {
      let res;
      // A. Check if we have a saved guest account from before
      const savedGuestToken = localStorage.getItem('saved_guest_token');

      if (savedGuestToken) {
        try {
          // B. Try to recover the old account
          console.log("Found existing guest account, recovering...");
          // We temporarily set the token to verify the old account
          localStorage.setItem('token', savedGuestToken);
          res = await api.get('/auth/profile');
          
          // If successful, we are good to go!
          setUser(res.data.user);
          return { success: true };
        } catch (err) {
          // If old token is invalid (e.g. server wiped), proceed to create new one
          console.log("Old guest token invalid, creating new one.");
        }
      }

      // C. Create NEW Guest (if no saved token or recovery failed)
      res = await api.post('/auth/guest');
      
      const { token, user } = res.data;
      
      // Save Token as Active Session AND Backup
      localStorage.setItem('token', token);
      localStorage.setItem('saved_guest_token', token); // <--- Key for persistence
      
      setUser(user);
      return { success: true };

    } catch (error) {
      console.error("Guest login failed:", error);
      return { success: false, message: error.response?.data?.message || 'Login failed' };
    }
  };

  // 3. Login with Google (Future implementation)
  const loginWithGoogle = async (googleData) => {
    // ... google logic ...
  };

  // 4. Logout (Keeps Guest Backup)
  const logout = () => {
    // We only remove the 'token' (Active Session)
    // We DO NOT remove 'saved_guest_token' so they can log back in later
    localStorage.removeItem('token');
    setUser(null);
  };

  // 5. Refresh Profile (Sync coins/skins)
  const refreshProfile = async () => {
    try {
      const res = await api.get('/auth/profile');
      setUser(res.data.user);
    } catch (err) {
      console.error("Failed to refresh profile");
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      loginAsGuest, 
      loginWithGoogle, 
      logout,
      refreshProfile,
      api // Exposing axios instance for usage in components
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;