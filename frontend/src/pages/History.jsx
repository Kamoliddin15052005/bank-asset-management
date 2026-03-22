import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { analyticsAPI } from '../api';

const STATUS_UZ = {
  REGISTERED: "Ro'yxatda", ASSIGNED: "Tayinlangan",
  IN_REPAIR: "Ta'mirlashda", LOST: "Yo'qolgan", WRITTEN_OFF: "Hisobdan chiqarilgan",
};

const ACTION_ICONS = {
  CREATED: '➕', ASSIGNED: '🔗', RETURNED: '↩',
  STATUS_CHANGED: '🔄', UPDATED: '✏️',
};

export default function History() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const LIMIT = 20;

  const load = () => {
    setLoading(true);
    analyticsAPI.history({ skip: page * LIMIT, limit: LIMIT })
      .then(r => setHistory(r.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [page]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">📋 Audit Tarixi</h1>
          <p className="page-subtitle">Barcha amallar to'liq tarixi</p>
        </div>
      </div>

      {loading ? <div className="loading">⏳ Yuklanmoqda...</div> : (
        <>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Harakat</th>
                  <th>Aktiv</th>
                  <th>Eski status</th>
                  <th>Yangi status</th>
                  <th>Kim tomonidan</th>
                  <th>Sabab / Tafsilot</th>
                  <th>Sana</th>
                </tr>
              </thead>
              <tbody>
                {history.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', color: '#718096', padding: 24 }}>Tarix yo'q</td></tr>
                ) : history.map(h => (
                  <tr key={h.id}>
                    <td style={{ fontWeight: 600, color: '#718096' }}>#{h.id}</td>
                    <td>
                      <span style={{ fontWeight: 600 }}>
                        {ACTION_ICONS[h.action] || '•'} {h.action}
                      </span>
                    </td>
                    <td>
                      <Link to={`/assets/${h.asset_id}`} style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        #{h.asset_id}
                      </Link>
                    </td>
                    <td>
                      {h.old_status
                        ? <span className={`badge badge-${h.old_status}`}>{STATUS_UZ[h.old_status] || h.old_status}</span>
                        : '—'}
                    </td>
                    <td>
                      {h.new_status
                        ? <span className={`badge badge-${h.new_status}`}>{STATUS_UZ[h.new_status] || h.new_status}</span>
                        : '—'}
                    </td>
                    <td style={{ fontWeight: 500 }}>{h.changed_by}</td>
                    <td style={{ fontSize: 12, color: '#718096', maxWidth: 200 }}>
                      {h.reason || h.details || '—'}
                    </td>
                    <td style={{ fontSize: 12, color: '#718096', whiteSpace: 'nowrap' }}>
                      {new Date(h.created_at).toLocaleString('uz')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'center' }}>
            <button className="btn btn-outline btn-sm" onClick={() => setPage(p => Math.max(0, p-1))} disabled={page === 0}>
              ← Oldingi
            </button>
            <span style={{ padding: '5px 12px', fontSize: 13, color: '#718096' }}>Sahifa {page + 1}</span>
            <button className="btn btn-outline btn-sm" onClick={() => setPage(p => p+1)} disabled={history.length < LIMIT}>
              Keyingi →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
