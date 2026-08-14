import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import StatusCard from './components/StatusCard';
import NutritionForm from './components/NutritionForm';
import AuthPanel from './components/AuthPanel';
import InventoryDashboard from './components/InventoryDashboard';
import CheckerDashboard from './components/CheckerDashboard';
import WorkerDashboard from './components/WorkerDashboard';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { db, getPendingLocalData, markSynced } from './services/db';

const getApiBase = () => {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim();
  if (configuredUrl) {
    return `${configuredUrl.replace(/\/$/, '')}/api`;
  }
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
    return 'http://localhost:5000/api';
  }

  return `http://${host}:5000/api`;
};
export const API_BASE = getApiBase();

const App = () => {
  const isOnline = useNetworkStatus();
  const [records, setRecords] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [syncMessage, setSyncMessage] = useState('');
  const [authMessage, setAuthMessage] = useState('Authenticating…');
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem('angan-token') || sessionStorage.getItem('angan-token')));
  const [distributionMessage, setDistributionMessage] = useState('');
  const [isDistributionSubmitted, setIsDistributionSubmitted] = useState(false);
  const [activeView, setActiveView] = useState('childrecord');
  const [distributionForm, setDistributionForm] = useState({
    child_name: '',
    kit_id: '',
    allocated_to_child_id: '',
    item_name: 'Fortified Rice',
    quantity_given_kg: '',
    center_code: '',
  });

  const loadData = async () => {
    const localRecords = await db.childRecords.toArray();
    setRecords(localRecords);
    const pendingData = await getPendingLocalData();
    if (pendingData.childRecords.length || pendingData.inventoryAudits.length) {
      setSyncMessage('Pending local changes ready to sync');
    }
  };

  const normalizePendingPayload = (pendingData) => {
    const childRecords = (pendingData?.childRecords || []).map((item) => {
      const { id, createdAt, isSynced, ...rest } = item || {};
      return rest;
    });

    const inventoryAudits = (pendingData?.inventoryAudits || []).map((item) => {
      const { id, createdAt, isSynced, ...rest } = item || {};
      return rest;
    });

    return { childRecords, inventoryAudits };
  };

  const ensureAuth = async () => {
    const storedToken = localStorage.getItem('angan-token') || sessionStorage.getItem('angan-token');
    const storedUser = localStorage.getItem('angan-user') || sessionStorage.getItem('angan-user');
    const storedPortal = localStorage.getItem('angan-portal') || sessionStorage.getItem('angan-portal');

    if (storedToken) {
      if (storedUser) {
        try {
          const user = JSON.parse(storedUser);
          setCurrentUser(user);
          if (user.role === 'admin_officer') {
            setActiveView(storedPortal === 'checker' ? 'checker' : 'inventory');
          } else {
            setActiveView('worker');
          }
        } catch {
          setCurrentUser(null);
        }
      }
      setIsAuthenticated(true);
      setAuthMessage('Authenticated');
      return storedToken;
    }

    setIsAuthenticated(false);
    setAuthMessage('Please log in or sign up to continue.');
    return null;
  };

  const syncPendingData = async () => {
    if (!isOnline) return;
    const token = await ensureAuth();
    if (!token) return;

    const pendingData = await getPendingLocalData();
    if (!pendingData || (!pendingData.childRecords.length && !pendingData.inventoryAudits?.length)) return;

    try {
      const payload = normalizePendingPayload(pendingData);
      await axios.post(
        `${API_BASE}/sync`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await markSynced(pendingData.childRecords, pendingData.inventoryAudits);
      setSyncMessage('Sync completed successfully');
    } catch (error) {
      console.error('Sync failed:', error.response?.data || error.message);
      setSyncMessage(`Sync failed, will retry when online: ${error.response?.data?.message || error.message}`);
    }
  };

  useEffect(() => {
    loadData();
    const fetchAlerts = async () => {
      const token = await ensureAuth();
      try {
        const response = await axios.get(`${API_BASE}/audit/alerts`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        setAlerts(response.data);
      } catch (error) {
        setAlerts([]);
      }
    };
    fetchAlerts();
  }, []);

  useEffect(() => {
    if (isOnline) {
      syncPendingData();
    }
  }, [isOnline]);

  const handleSyncNow = async () => {
    try {
      const pendingData = await getPendingLocalData();
      if (!pendingData.childRecords.length && !pendingData.inventoryAudits.length) {
        setSyncMessage('No pending data to sync');
        return;
      }

      const payload = normalizePendingPayload(pendingData);
      await axios.post(
        `${API_BASE}/sync`,
        payload,
        {
          headers: { Authorization: `Bearer ${await ensureAuth()}` },
        }
      );
      await markSynced(pendingData.childRecords, pendingData.inventoryAudits);
      setSyncMessage('Sync completed successfully');
    } catch (error) {
      console.error('Sync failed:', error);
      setSyncMessage('Sync failed, will retry when online');
      alert('Sync failed. Please check your network connection and try again.');
    }
  };

  const handleAuthSuccess = (user, token, rememberMe = true, selectedPortal = 'worker') => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    setAuthMessage(`Authenticated as ${user.name}`);

    if (user.role === 'admin_officer') {
      setActiveView(selectedPortal === 'checker' ? 'checker' : 'inventory');
    } else {
      setActiveView('worker');
    }

    if (rememberMe) {
      localStorage.setItem('angan-token', token);
      localStorage.setItem('angan-user', JSON.stringify(user));
      localStorage.setItem('angan-portal', selectedPortal);
      sessionStorage.removeItem('angan-token');
      sessionStorage.removeItem('angan-user');
      sessionStorage.removeItem('angan-portal');
    } else {
      sessionStorage.setItem('angan-token', token);
      sessionStorage.setItem('angan-user', JSON.stringify(user));
      sessionStorage.setItem('angan-portal', selectedPortal);
      localStorage.removeItem('angan-token');
      localStorage.removeItem('angan-user');
      localStorage.removeItem('angan-portal');
    }
  };

  const handleDistributionChange = (event) => {
    const { name, value } = event.target;
    setDistributionForm((prev) => ({ ...prev, [name]: value }));
    if (isDistributionSubmitted) {
      setIsDistributionSubmitted(false);
      setDistributionMessage('');
    }
  };

  const handleDistributionSubmit = async (event) => {
    event.preventDefault();
    const token = await ensureAuth();
    if (!token) {
      setDistributionMessage('Please sign in first.');
      return;
    }

    try {
      const response = await axios.post(`${API_BASE}/audit/inventory/distribute`, {
        ...distributionForm,
        quantity_given_kg: Number(distributionForm.quantity_given_kg),
        center_code: distributionForm.center_code || currentUser?.center_code || '',
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDistributionMessage(response.data.message || 'Distribution submitted successfully.');
    } catch (error) {
      setIsDistributionSubmitted(false);
      setDistributionMessage(error.response?.data?.message || 'Error in distribution submission.');
      return{success: false, message: error.response?.data?.message || 'Error in kit distribution!' };
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('angan-token');
    localStorage.removeItem('angan-user');
    localStorage.removeItem('angan-portal');
    sessionStorage.removeItem('angan-token');
    sessionStorage.removeItem('angan-user');
    sessionStorage.removeItem('angan-portal');
    setCurrentUser(null);
    setIsAuthenticated(false);
    setAuthMessage('Please log in or sign up to continue.');
    setDistributionMessage('');
    setIsDistributionSubmitted(false);
  };

    if(!isAuthenticated){
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <AuthPanel 
          apiBase={API_BASE}
          onAuthSuccess={handleAuthSuccess}
          authMessage={authMessage}
        />
        </div>
      );
        
    }
  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-800">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <header className="rounded-3xl bg-teal-700 p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-teal-100">Offline-first public health portal</p>
              <h1 className="text-3xl font-semibold">Angan-Sync</h1>
            </div>
            <div className="flex items-center gap-2">
              <div className={`rounded-full px-3 py-1 text-sm font-semibold ${isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                {isOnline ? 'Online' : 'Offline'}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold text-white transition hover:bg-white/25"
              >
                Logout
              </button>
            </div>
          </div>
          <p className="mt-3 max-w-2xl text-sm text-teal-100">Track child nutrition and audit fortified food distribution even in low-connectivity rural environments.</p>
        </header>

        {activeView !== 'inventory' && (
          <section className={`grid gap-4 ${activeView === 'checker' ? 'md:grid-cols-1' : 'md:grid-cols-3'}`}>
            <StatusCard title="Children recorded" value={`${records ? records.filter(r =>
              r.centerCode === currentUser?.centerCode ||
              r.center_code === currentUser?.center_code||
              r.centerId === currentUser?.centerId
              ).length:0}`} tone="green" />
            {activeView !== 'checker' && (
              <StatusCard title="Potential leakage alerts" value={`${alerts.length}`} tone="yellow" />
            )}
            {activeView !== 'checker' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-sm font-medium text-slate-500">Sync status</p>
                <p className="mt-2 text-xl font-semibold text-slate-800">{syncMessage || 'Ready'}</p>
                <button onClick={handleSyncNow} className="mt-3 w-full rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white transition hover:bg-emerald-700">
                  Sync Now
                </button>
              </div>
            )}
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-sm text-slate-600">
          {authMessage}
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap gap-2">
            {activeView === 'worker' && (
              <button
                type="button"
                onClick={() => setActiveView('childrecord')}
                className={`rounded-full px-3 py-2 ${activeView === 'childrecord' ? 'bg-teal-600 text-white' : 'bg-slate-100'}`}
              >
                Child Recorded
              </button>
            )}

            {activeView === 'inventory' && (
              <button
                type="button"
                onClick={() => setActiveView('inventory')}
                className={`rounded-full px-3 py-2 ${activeView === 'inventory' ? 'bg-teal-600 text-white' : 'bg-slate-100'}`}
              >
                Inventory
              </button>
            )}

            {activeView === 'checker' && (
              <button
                type="button"
                onClick={() => setActiveView('checker')}
                className={`rounded-full px-3 py-2 ${activeView === 'checker' ? 'bg-teal-600 text-white' : 'bg-slate-100'}`}
              >
                Checker
              </button>
            )}
          </div>
        </section>

        {((currentUser?.role === 'inventory' || currentUser?.role === 'admin_officer' && activeView === 'inventory')) ? (
          <InventoryDashboard apiBase={API_BASE} token={localStorage.getItem('angan-token') || sessionStorage.getItem('angan-token')} currentUser={currentUser} />
        ) : (currentUser?.role === 'checker' || (currentUser?.role === 'admin_officer' && activeView === 'checker')) ? (
          <CheckerDashboard apiBase={API_BASE} token={localStorage.getItem('angan-token') || sessionStorage.getItem('angan-token')} currentUser={currentUser} />
        ) : (
          <WorkerDashboard
            onSaved={loadData}
            distributionForm={distributionForm}
            onDistributionChange={handleDistributionChange}
            onDistributionSubmit={handleDistributionSubmit}
            distributionMessage={distributionMessage}
            isDistributionSubmitted={isDistributionSubmitted}
            currentUser={currentUser}
          />
        )}
      </div>
    </div>
  );
};

export default App;
