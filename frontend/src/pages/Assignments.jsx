import { useState, useEffect } from 'react';
import { assignmentsAPI, assetsAPI, employeesAPI } from '../api';

const STATUS_UZ = {
  REGISTERED: "Ro'yxatda", ASSIGNED: "Tayinlangan",
  IN_REPAIR: "Ta'mirlashda", LOST: "Yo'qolgan", WRITTEN_OFF: "Hisobdan chiqarilgan",
};

export default function Assignments() {
  const [assignments, setAssignments] = useState([]);
  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showReturn, setShowReturn] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [msg, setMsg] = useState(null);

  const [form, setForm] = useState({
    asset_id: '', employee_id: '', department: '', branch: '', notes: ''
  });
  const [returnForm, setReturnForm] = useState({ reason: '', changed_by: 'admin' });

  const load = () => {
    setLoading(true);
    Promise.all([
      assignmentsAPI.list(!showAll),
      assetsAPI.list({ status: 'REGISTERED' }),
      employeesAPI.list()
    ]).then(([a, as, e]) => {
      setAssignments(a.data);
      setAssets(as.data);
      setEmployees(e.data);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [showAll]);

  const handleAssign = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      payload.asset_id = parseInt(payload.asset_id);
      if (payload.employee_id) payload.employee_id = parseInt(payload.employee_id);
      else delete payload.employee_id;
      await assignmentsAPI.assign(payload);
      setMsg({ type: 'success', text: 'Aktiv muvaffaqiyatli tayinlandi!' });
      setShowAdd(false);
      setForm({ asset_id: '', employee_id: '', department: '', branch: '', notes: '' });
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Xatolik!' });
    }
    setTimeout(() => setMsg(null), 3000);
  };

  const handleReturn = async (e) => {
    e.preventDefault();
    try {
      await assignmentsAPI.returnAsset(showReturn.id, returnForm);
      setMsg({ type: 'success', text: 'Aktiv qaytarildi!' });
      setShowReturn(null);
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Xatolik!' });
    }
    setTimeout(() => setMsg(null), 3000);
  };

  // Available assets (REGISTERED status only for new assignments)
  const availableAssets = assets;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">🔗 Tayinlashlar</h1>
          <p className="page-subtitle">Aktivlarni xodimlarga tayinlash va qaytarish</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`btn ${showAll ? 'btn-accent' : 'btn-outline'}`}
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? '📋 Barchasi' : '✅ Faol tayinlashlar'}
          </button>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Tayinlash</button>
        </div>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {loading ? <div className="loading">⏳ Yuklanmoqda...</div> : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Aktiv</th>
                <th>Xodim</th>
                <th>Bo'lim</th>
                <th>Filial</th>
                <th>Tayinlangan sana</th>
                <th>Qaytarilgan sana</th>
                <th>Holat</th>
                <th>Amallar</th>
              </tr>
            </thead>
            <tbody>
              {assignments.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', color: '#718096', padding: 24 }}>Tayinlashlar topilmadi</td></tr>
              ) : assignments.map(a => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 600, color: '#718096' }}>#{a.id}</td>
                  <td>
                    {a.asset ? (
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{a.asset.name}</div>
                        <div style={{ fontSize: 11, color: '#718096' }}>{a.asset.serial_number}</div>
                      </div>
                    ) : `Aktiv #${a.asset_id}`}
                  </td>
                  <td>{a.employee ? a.employee.full_name : '—'}</td>
                  <td>{a.department || (a.employee?.department) || '—'}</td>
                  <td>{a.branch || '—'}</td>
                  <td style={{ fontSize: 12, color: '#718096' }}>{new Date(a.assigned_at).toLocaleString('uz')}</td>
                  <td style={{ fontSize: 12, color: '#718096' }}>
                    {a.returned_at ? new Date(a.returned_at).toLocaleString('uz') : '—'}
                  </td>
                  <td>
                    {a.is_active
                      ? <span className="badge badge-ASSIGNED">Faol</span>
                      : <span className="badge badge-WRITTEN_OFF">Qaytarilgan</span>}
                  </td>
                  <td>
                    {a.is_active && (
                      <button className="btn btn-outline btn-sm" onClick={() => {
                        setShowReturn(a);
                        setReturnForm({ reason: '', changed_by: 'admin' });
                      }}>↩ Qaytarish</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Assign Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">🔗 Aktiv tayinlash</h2>
            <form onSubmit={handleAssign}>
              <div className="form-group">
                <label className="form-label">Aktiv *</label>
                <select className="form-select" required value={form.asset_id}
                  onChange={e => setForm({...form, asset_id: e.target.value})}>
                  <option value="">Tanlang...</option>
                  {availableAssets.map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.serial_number})</option>
                  ))}
                </select>
                {availableAssets.length === 0 && (
                  <p style={{ fontSize: 12, color: '#e53e3e', marginTop: 4 }}>
                    ⚠ Tayinlash uchun mavjud aktivlar yo'q (REGISTERED statusidagi aktivlar kerak)
                  </p>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Xodim</label>
                <select className="form-select" value={form.employee_id}
                  onChange={e => setForm({...form, employee_id: e.target.value})}>
                  <option value="">Bo'lim/Filiaga tayinlash (xodim yo'q)</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.full_name} — {emp.department}</option>
                  ))}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Bo'lim</label>
                  <input className="form-input" value={form.department}
                    onChange={e => setForm({...form, department: e.target.value})}
                    placeholder="IT bo'limi" />
                </div>
                <div className="form-group">
                  <label className="form-label">Filial</label>
                  <input className="form-input" value={form.branch}
                    onChange={e => setForm({...form, branch: e.target.value})}
                    placeholder="Toshkent filiali" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Izoh</label>
                <textarea className="form-textarea" value={form.notes}
                  onChange={e => setForm({...form, notes: e.target.value})}
                  placeholder="Qo'shimcha izoh..." />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Bekor qilish</button>
                <button type="submit" className="btn btn-primary">Tayinlash</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {showReturn && (
        <div className="modal-overlay" onClick={() => setShowReturn(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">↩ Aktivni qaytarish</h2>
            <div className="alert alert-info">
              <strong>{showReturn.asset?.name || `Aktiv #${showReturn.asset_id}`}</strong> qaytarilmoqda
            </div>
            <form onSubmit={handleReturn}>
              <div className="form-group">
                <label className="form-label">Sabab</label>
                <textarea className="form-textarea" value={returnForm.reason}
                  onChange={e => setReturnForm({...returnForm, reason: e.target.value})}
                  placeholder="Qaytarish sababi..." />
              </div>
              <div className="form-group">
                <label className="form-label">Kim tomonidan</label>
                <input className="form-input" value={returnForm.changed_by}
                  onChange={e => setReturnForm({...returnForm, changed_by: e.target.value})} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowReturn(null)}>Bekor qilish</button>
                <button type="submit" className="btn btn-accent">↩ Qaytarish</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
