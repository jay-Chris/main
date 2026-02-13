import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Dashboard.css';
import { apiCall } from '../lib/api';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboard = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const data = await apiCall('/dashboard');
        setUser(data.user);
        setStats(data.stats);
        // Update localStorage auth with username if available
        try {
          const auth = JSON.parse(localStorage.getItem('auth')) || {};
          if (data.user?.username && auth) {
            auth.username = data.user.username;
            localStorage.setItem('auth', JSON.stringify(auth));
          }
        } catch {}
      } catch (err) {
        // If unauthorized, force logout
        if (err && err.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('auth');
          navigate('/login');
          return;
        }
        setError(err.message || 'Failed to fetch dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('email');
    navigate('/login');
  };

  if (loading) {
    return <div className="dashboard-container"><p>Loading...</p></div>;
  }

  if (error) {
    return <div className="dashboard-container"><p className="error-message">{error}</p></div>;
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </div>

      <div className="user-info">
        <h2>Welcome, {user?.email}</h2>
      </div>

      <div className="intro-card" style={{marginBottom: '1.5rem', padding: '1rem', background: '#f7f9ff', borderRadius: 8}}>
        <h2 style={{margin: 0}}>👋 Hello, <strong>{user?.email}</strong></h2>
        <p style={{margin: '6px 0 0', color: '#555'}}>Here are your latest stats and recent activity.</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Activity Count</h3>
          <p className="stat-value">{stats?.activityCount}</p>
        </div>
        <div className="stat-card">
          <h3>Last Login</h3>
          <p className="stat-value">{stats?.lastLogin || 'Just now'}</p>
        </div>
        <div className="stat-card">
          <h3>Usage Summary</h3>
          <p className="stat-value">{stats?.usageSummary}</p>
        </div>
      </div>

      <div style={{marginTop: '2rem'}}>
        <h3 style={{marginBottom: '0.75rem'}}>Recent Activity</h3>
        {stats?.recentActivities && stats.recentActivities.length > 0 ? (
          <div className="stats-grid">
            {stats.recentActivities.map(act => (
              <div key={act.id} className="stat-card" style={{padding: '0.75rem'}}>
                <div style={{fontSize: '0.95rem', color: '#333'}}>{act.action}</div>
                <div style={{fontSize: '0.8rem', color: '#888', marginTop: '0.5rem'}}>{new Date(act.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="muted">No recent activity.</div>
        )}
      </div>
    </div>
  );
}
