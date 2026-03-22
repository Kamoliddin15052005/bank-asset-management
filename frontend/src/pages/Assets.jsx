import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { assetsAPI, aiAPI } from '../api';

const CATEGORIES = ['IT', 'OFFICE', 'SECURITY', 'FURNITURE', 'OTHER'];
const STATUSES = ['REGISTERED', 'ASSIGNED', 'IN_REPAIR', 'LOST', 'WRITTEN_OFF'];

const STATUS_UZ = {
  REGISTERED: "Ro'yxatda",
  ASSIGNED: "Tayinlangan",
  IN_REPAIR: "Ta'mirlashda",
  LOST: "Yo'qolgan",
  WRITTEN_OFF: "Hisobdan chiqarilgan",
};

const ALLOWED_TRANSITIONS = {
  REGISTERED: ['ASSIGNED', 'WRITTEN_OFF'],
  ASSIGNED: ['IN_REPAIR', 'LOST', 'REGISTERED', 'WRITTEN_OFF'],
  IN_REPAIR: ['ASSIGNED', 'REGISTERED', 'WRITTEN_OFF'],
  LOST: ['WRITTEN_OFF'],
  WRITTEN_OFF: [],
};

export default function Assets() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showStatus, setShowStatus] = useState(null);
  const [msg, setMsg] = useState(null);

  const [form, setForm] = useState({
    name: '', asset_type: '', category: 'IT',
    serial_number: '', description: ''
  });
  const [statusForm, setStatusForm] = useState({ status: '', reason: '', changed_by: 'admin' });
  const [aiLoading, setAiLoading] = useState(false);

  const load = () => {
    setLoading(true);
    assetsAPI.list({ search, status: filterStatus, category: filterCat })
      .then(r => setAssets(r.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [search, filterStatus, filterCat]);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await assetsAPI.create(form);
      setMsg({ type: 'success', text: 'Aktiv muvaffaqiyatli qo\'shildi!' });
      setShowAdd(false);
      setForm({ name: '', asset_type: '', category: 'IT', serial_number: '', description: '' });
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Xatolik!' });
    }
    setTimeout(() => setMsg(null), 3000);
  };

  const handleStatusChange = async (e) => {
    e.preventDefault();
    try {
      await assetsAPI.changeStatus(showStatus.id, statusForm);
      setMsg({ type: 'success', text: 'Status o\'zgartirildi!' });
      setShowStatus(null);
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Xatolik!' });
    }
    setTimeout(() => setMsg(null), 3000);
  };

  const handleDelete = async (id) => {
    if (!confirm('Aktivni o\'chirishni tasdiqlaysizmi?')) return;
    await assetsAPI.delete(id);
    load();
  };

  const handleAiCategory = async () => {
    setAiLoading(true);
    try {
      const res = await aiAPI.recommendCategory({
        name: form.name,
        asset_type: form.asset_type,
        description: form.description
      });
      setForm(f => ({ ...f, category: res.data.category }));
    } catch {}
    setAiLoading(false);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">💻 Aktivlar</h1>
          <p className="page-subtitle">Barcha bank aktivlari ro'yxati</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Aktiv qo'shish</button>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {/* Filters */}
      <div className="search-bar">
        <input
          className="form-input"
          placeholder="🔍 Nomi yoki seriya raqami bo'yicha qidirish..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="form-select" style={{ width: 160 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">Barcha statuslar</option>
          {STATUSES.map(s => <option key={s} value={s}>{STATUS_UZ[s]}</option>)}
        </select>
        <select className="form-select" style={{ width: 140 }} value={filterCat} onChange={e => setFilterCat(e.target.value)}>
          <option value="">Barcha kategoriyalar</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Table */}
      {loading ? <div className="loading">⏳ Yuklanmoqda...</div> : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Nomi</th>
                <th>Turi</th>
                <th>Kategoriya</th>
                <th>Seriya raqami</th>
                <th>Status</th>
                <th>Qo'shilgan sana</th>
                <th>Amallar</th>
              </tr>
            </thead>
            <tbody>
              {assets.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', color: '#718096', padding: 24 }}>Aktivlar topilmadi</td></tr>
              ) : assets.map(asset => (
                <tr key={asset.id}>
                  <td style={{ fontWeight: 600, color: '#718096' }}>#{asset.id}</td>
                  <td><Link to={`/assets/${asset.id}`} style={{ color: 'var(--primary)', fontWeight: 600 }}>{asset.name}</Link></td>
                  <td>{asset.asset_type}</td>
                  <td><span className="cat-badge">{asset.category}</span></td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{asset.serial_number}</td>
                  <td><span className={`badge badge-${asset.status}`}>{STATUS_UZ[asset.status]}</span></td>
                  <td style={{ fontSize: 12, color: '#718096' }}>{new Date(asset.created_at).toLocaleDateString('uz')}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <Link to={`/assets/${asset.id}`} className="btn btn-outline btn-sm">👁 Ko'rish</Link>
                      {ALLOWED_TRANSITIONS[asset.status]?.length > 0 && (
                        <button className="btn btn-accent btn-sm" onClick={() => {
                          setShowStatus(asset);
                          setStatusForm({ status: '', reason: '', changed_by: 'admin' });
                        }}>🔄 Status</button>
                      )}
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(asset.id)}>🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Asset Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">➕ Yangi aktiv qo'shish</h2>
            <form onSubmit={handleAdd}>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Nomi *</label>
                  <input className="form-input" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Laptop Dell XPS" />
                </div>
                <div className="form-group">
                  <label className="form-label">Turi *</label>
                  <input className="form-input" required value={form.asset_type} onChange={e => setForm({...form, asset_type: e.target.value})} placeholder="Laptop" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Seriya raqami *</label>
                <input className="form-input" required value={form.serial_number} onChange={e => setForm({...form, serial_number: e.target.value})} placeholder="SN-2024-001" />
              </div>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  Kategoriya
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleAiCategory} disabled={aiLoading}>
                    {aiLoading ? '⏳' : '🤖 AI tavsiya'}
                  </button>
                </label>
                <select className="form-select" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Tavsif</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Aktiv haqida qisqacha ma'lumot..." />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Bekor qilish</button>
                <button type="submit" className="btn btn-primary">Saqlash</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Change Modal */}
      {showStatus && (
        <div className="modal-overlay" onClick={() => setShowStatus(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">🔄 Status o'zgartirish: {showStatus.name}</h2>
            <div className="alert alert-info" style={{ marginBottom: 16 }}>
              Hozirgi status: <strong>{STATUS_UZ[showStatus.status]}</strong>
            </div>
            <form onSubmit={handleStatusChange}>
              <div className="form-group">
                <label className="form-label">Yangi status *</label>
                <select className="form-select" required value={statusForm.status}
                  onChange={e => setStatusForm({...statusForm, status: e.target.value})}>
                  <option value="">Tanlang...</option>
                  {ALLOWED_TRANSITIONS[showStatus.status]?.map(s => (
                    <option key={s} value={s}>{STATUS_UZ[s]}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Sabab</label>
                <textarea className="form-textarea" value={statusForm.reason}
                  onChange={e => setStatusForm({...statusForm, reason: e.target.value})}
                  placeholder="Status o'zgartirish sababi..." />
              </div>
              <div className="form-group">
                <label className="form-label">Kim tomonidan</label>
                <input className="form-input" value={statusForm.changed_by}
                  onChange={e => setStatusForm({...statusForm, changed_by: e.target.value})} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowStatus(null)}>Bekor qilish</button>
                <button type="submit" className="btn btn-primary">O'zgartirish</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
