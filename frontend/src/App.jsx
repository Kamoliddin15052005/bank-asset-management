import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Assets from './pages/Assets';
import AssetDetail from './pages/AssetDetail';
import Employees from './pages/Employees';
import Assignments from './pages/Assignments';
import History from './pages/History';
import './App.css';

const NAV_ITEMS = [
  { to: '/', label: '📊 Dashboard', end: true },
  { to: '/assets', label: '💻 Aktivlar' },
  { to: '/employees', label: '👥 Xodimlar' },
  { to: '/assignments', label: '🔗 Tayinlashlar' },
  { to: '/history', label: '📋 Tarix' },
];

export default function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <aside className="sidebar">
          <div className="sidebar-header">
            <div className="logo">🏦</div>
            <div>
              <h2>BankAsset</h2>
              <p>Smart Office Platform</p>
            </div>
          </div>
          <nav>
            {NAV_ITEMS.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer">
            <p>Bank Asset Management</p>
            <p>v1.0.0</p>
          </div>
        </aside>
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/assets" element={<Assets />} />
            <Route path="/assets/:id" element={<AssetDetail />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="/assignments" element={<Assignments />} />
            <Route path="/history" element={<History />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
