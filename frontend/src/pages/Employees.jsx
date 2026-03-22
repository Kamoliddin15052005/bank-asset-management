import { useState, useEffect } from 'react';
import { employeesAPI } from '../api';

const DEPARTMENTS = ['IT', 'Moliya', 'Buxgalteriya', 'HR', 'Marketing', 'Xavfsizlik', 'Boshqaruv', 'Mijozlar xizmati'];

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [msg, setMsg] = useState(null);
  const [form, setForm] = useState({
    full_name: '', employee_id: '', department: '',
    branch: '', email: '', phone: ''
  });

  const load = () => {
    setLoading(true);
    employeesAPI.list().then(r => setEmployees(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await employeesAPI.create(form);
      setMsg({ type: 'success', text: 'Xodim muvaffaqiyatli qo\'shildi!' });
      setShowAdd(false);
      setForm({ full_name: '', employee_id: '', department: '', branch: '', email: '', phone: '' });
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Xatolik yuz berdi!' });
    }
    setTimeout(() => setMsg(null), 3000);
  };

  const handleDelete = async (id) => {
    if (!confirm('Xodimni o\'chirishni tasdiqlaysizmi?')) return;
    try {
      await employeesAPI.delete(id);
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'O\'chirishda xatolik!' });
      setTimeout(() => setMsg(null), 3000);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">👥 Xodimlar</h1>
          <p className="page-subtitle">Bank xodimlari ro'yxati</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Xodim qo'shish</button>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {loading ? <div className="loading">⏳ Yuklanmoqda...</div> : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>F.I.O</th>
                <th>Xodim ID</th>
                <th>Bo'lim</th>
                <th>Filial</th>
                <th>Email</th>
                <th>Telefon</th>
                <th>Amallar</th>
              </tr>
            </thead>
            <tbody>
              {employees.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', color: '#718096', padding: 24 }}>Xodimlar topilmadi</td></tr>
              ) : employees.map(emp => (
                <tr key={emp.id}>
                  <td style={{ fontWeight: 600, color: '#718096' }}>#{emp.id}</td>
                  <td style={{ fontWeight: 600 }}>{emp.full_name}</td>
                  <td><code style={{ fontSize: 12, background: '#f7fafc', padding: '2px 6px', borderRadius: 4 }}>{emp.employee_id}</code></td>
                  <td><span className="cat-badge">{emp.department}</span></td>
                  <td>{emp.branch || '—'}</td>
                  <td style={{ fontSize: 13 }}>{emp.email || '—'}</td>
                  <td style={{ fontSize: 13 }}>{emp.phone || '—'}</td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(emp.id)}>🗑 O'chirish</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">👤 Yangi xodim qo'shish</h2>
            <form onSubmit={handleAdd}>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">To'liq ismi *</label>
                  <input className="form-input" required value={form.full_name}
                    onChange={e => setForm({...form, full_name: e.target.value})}
                    placeholder="Alisher Karimov" />
                </div>
                <div className="form-group">
                  <label className="form-label">Xodim ID *</label>
                  <input className="form-input" required value={form.employee_id}
                    onChange={e => setForm({...form, employee_id: e.target.value})}
                    placeholder="EMP-001" />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Bo'lim *</label>
                  <select className="form-select" required value={form.department}
                    onChange={e => setForm({...form, department: e.target.value})}>
                    <option value="">Tanlang...</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Filial</label>
                  <input className="form-input" value={form.branch}
                    onChange={e => setForm({...form, branch: e.target.value})}
                    placeholder="Toshkent filiali" />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email}
                    onChange={e => setForm({...form, email: e.target.value})}
                    placeholder="ali@bank.uz" />
                </div>
                <div className="form-group">
                  <label className="form-label">Telefon</label>
                  <input className="form-input" value={form.phone}
                    onChange={e => setForm({...form, phone: e.target.value})}
                    placeholder="+998901234567" />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Bekor qilish</button>
                <button type="submit" className="btn btn-primary">Saqlash</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
