import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import MapView from './pages/MapView';
import ProfilesPage from './pages/ProfilesPage';
import ProfileDetail from './pages/ProfileDetail';
import ReachoutForm from './pages/ReachoutForm';
import SaleForm from './pages/SaleForm';
import ReportsPage from './pages/ReportsPage';

// Protected route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner w-8 h-8"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      
      <Route path="/" element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<Dashboard />} />
        <Route path="map" element={<MapView />} />
        <Route path="profiles" element={<ProfilesPage />} />
        <Route path="profiles/:id" element={<ProfileDetail />} />
        <Route path="log-reachout" element={<ReachoutForm />} />
        <Route path="log-reachout/:profileId" element={<ReachoutForm />} />
        <Route path="log-sale" element={<SaleForm />} />
        <Route path="log-sale/:profileId" element={<SaleForm />} />
        <Route path="reports" element={<ReportsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
