import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    const token = localStorage.getItem('chugr_token');
    
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      const { valid } = await api.verifySession();
      setIsAuthenticated(valid);
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('chugr_token');
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }

  async function login(password) {
    try {
      const { token } = await api.login(password);
      localStorage.setItem('chugr_token', token);
      setIsAuthenticated(true);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async function logout() {
    try {
      await api.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('chugr_token');
      setIsAuthenticated(false);
    }
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
