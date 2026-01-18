import { createContext, useContext, useState, useCallback } from 'react';
import { api } from '../utils/api';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [profiles, setProfiles] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch profiles
  const fetchProfiles = useCallback(async (filters = {}) => {
    setIsLoading(true);
    try {
      const data = await api.getProfiles(filters);
      setProfiles(data);
      return data;
    } catch (error) {
      console.error('Error fetching profiles:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch colleges
  const fetchColleges = useCallback(async (filters = {}) => {
    setIsLoading(true);
    try {
      const data = await api.getColleges(filters);
      setColleges(data);
      return data;
    } catch (error) {
      console.error('Error fetching colleges:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch dashboard stats
  const fetchStats = useCallback(async () => {
    try {
      const data = await api.getDashboardStats();
      setStats(data);
      return data;
    } catch (error) {
      console.error('Error fetching stats:', error);
      throw error;
    }
  }, []);

  // Create profile
  const createProfile = useCallback(async (data) => {
    const profile = await api.createProfile(data);
    setProfiles(prev => [profile, ...prev]);
    return profile;
  }, []);

  // Update profile
  const updateProfile = useCallback(async (id, data) => {
    const profile = await api.updateProfile(id, data);
    setProfiles(prev => prev.map(p => p.id === id ? profile : p));
    return profile;
  }, []);

  // Delete profile
  const deleteProfile = useCallback(async (id) => {
    await api.deleteProfile(id);
    setProfiles(prev => prev.filter(p => p.id !== id));
  }, []);

  // Bulk create profiles (for importing from Google Places)
  const bulkCreateProfiles = useCallback(async (profilesData) => {
    const result = await api.bulkCreateProfiles(profilesData);
    setProfiles(prev => [...result.profiles, ...prev]);
    return result;
  }, []);

  // Refresh all data
  const refreshAll = useCallback(async () => {
    setIsLoading(true);
    try {
      await Promise.all([
        fetchProfiles(),
        fetchColleges(),
        fetchStats()
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [fetchProfiles, fetchColleges, fetchStats]);

  return (
    <DataContext.Provider value={{
      // Data
      profiles,
      colleges,
      stats,
      isLoading,
      
      // Actions
      fetchProfiles,
      fetchColleges,
      fetchStats,
      createProfile,
      updateProfile,
      deleteProfile,
      bulkCreateProfiles,
      refreshAll,
      
      // Direct setters for manual updates
      setProfiles,
      setColleges,
      setStats
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
