import { useState, useEffect } from 'react';
import { analyticsAPI } from '../api';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Link } from 'react-router-dom';

const STATUS_COLORS = {
  REGISTERED: '#3182ce',
  ASSIGNED: '#38a169',
  IN_REPAIR: '#d69e2e',
  LOST: '#e53e3e',
  WRITTEN_OFF: '#718096',
};

const STATUS_UZ = {
  REGISTERED: "Ro'yxatda",
  ASSIGNED: "Tayinlangan",
  IN_REPAIR: "Ta'mirlashda",
  LOST: "Yo'qolgan",
  WRITTEN_OFF: "Hisobdan chiqarilgan",
};

const CAT_COLORS = ['#6b48ff', '#3182ce', '#38a169', '#d69e2e', '#e53e3e'];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsAPI.stats(),
      analyticsAPI.history({ limit: 5 })
    ]).then(([s, h]) => {
      setStats(s.data);
      setHistory(h.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">⏳ Yuklanmoqda...</div>;

  const statusData = Object.entries(stats?.by_status || {}).map(([name, value]) => ({
    name: STATUS_UZ[name] || name, value, color: STATUS_COLORS[name]
  }));

  const categoryData = Object.entries(stats?.by_category || {}).map(([name, value]) => ({ name, value }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">📊 Dashboard</h1>
          <p className="page-subtitle">Bank aktivlari umumiy ko'rinishi</p>
        </div>
        <Link to="/assets" className="btn btn-primary">+ Aktiv qo'shish</Link>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats?.total_assets || 0}</div>
          <div className="stat-label">Jami aktivlar</div>
        </div>
        <div className="stat-card green">
          <div className="stat-value">{stats?.by_status?.ASSIGNED || 0}</div>
          <div className="stat-label">Tayinlangan</div>
        </div>
        <div className="stat-card yellow">
          <div className="stat-value">{stats?.by_status?.IN_REPAIR || 0}</div>
          <div className="stat-label">Ta'mirlashda</div>
        </div>
        <div className="stat-card red">
          <div className="stat-value">{stats?.by_status?.LOST || 0}</div>
          <div className="stat-label">Yo'qolgan</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-value">{stats?.recent_actions || 0}</div>
          <div className="stat-label">Haftalik harakatlar</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Status bo'yicha taqsimot</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {statusData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Kategoriya bo'yicha</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={categoryData}>
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="value" fill="#1a3a6e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>🕐 So'nggi harakatlar</h3>
        {history.length === 0 ? (
          <p style={{ color: '#718096', textAlign: 'center', padding: 20 }}>Harakatlar yo'q</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Harakat</th>
                  <th>Aktiv ID</th>
                  <th>Eski status</th>
                  <th>Yangi status</th>
                  <th>Kim tomonidan</th>
                  <th>Sana</th>
                </tr>
              </thead>
              <tbody>
                {history.map(h => (
                  <tr key={h.id}>
                    <td><strong>{h.action}</strong></td>
                    <td>
                      <Link to={`/assets/${h.asset_id}`} style={{ color: 'var(--primary)' }}>
                        #{h.asset_id}
                      </Link>
                    </td>
                    <td>{h.old_status ? <span className={`badge badge-${h.old_status}`}>{STATUS_UZ[h.old_status] || h.old_status}</span> : '-'}</td>
                    <td>{h.new_status ? <span className={`badge badge-${h.new_status}`}>{STATUS_UZ[h.new_status] || h.new_status}</span> : '-'}</td>
                    <td>{h.changed_by}</td>
                    <td style={{ fontSize: 12, color: '#718096' }}>{new Date(h.created_at).toLocaleString('uz')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
