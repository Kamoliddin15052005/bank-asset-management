import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { assetsAPI, aiAPI } from '../api';

const STATUS_UZ = {
  REGISTERED: "Ro'yxatda", ASSIGNED: "Tayinlangan",
  IN_REPAIR: "Ta'mirlashda", LOST: "Yo'qolgan", WRITTEN_OFF: "Hisobdan chiqarilgan",
};

export default function AssetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(null);
  const [history, setHistory] = useState([]);
  const [qr, setQr] = useState(null);
  const [riskData, setRiskData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      assetsAPI.get(id),
      assetsAPI.getHistory(id),
      assetsAPI.getQR(id)
    ]).then(([a, h, q]) => {
      setAsset(a.data);
      setHistory(h.data);
      setQr(q.data);
    }).finally(() => setLoading(false));
  }, [id]);

  const analyzeRisk = async () => {
    const historySummary = history.slice(0, 5)
      .map(h => `${h.action}: ${h.old_status} → ${h.new_status}`)
      .join(', ');
    const res = await aiAPI.riskAnalysis({
      asset_name: asset.name,
      status: asset.status,
      history_summary: historySummary
    });
    setRiskData(res.data);
  };

  if (loading) return <div className="loading">⏳ Yuklanmoqda...</div>;
  if (!asset) return <div className="alert alert-error">Aktiv topilmadi</div>;

  const riskColor = { LOW: 'green', MEDIUM: 'yellow', HIGH: 'red' };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{asset.name}</h1>
          <p className="page-subtitle">Aktiv ID: #{asset.id} | Seriya: {asset.serial_number}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => navigate('/assets')} className="btn btn-outline">← Orqaga</button>
          <button onClick={analyzeRisk} className="btn btn-accent">🤖 AI Risk tahlili</button>
        </div>
      </div>

      {riskData && (
        <div className={`alert alert-${riskColor[riskData.risk_level] === 'green' ? 'success' : riskColor[riskData.risk_level] === 'red' ? 'error' : 'info'}`}>
          <strong>🤖 AI Risk darajasi: {riskData.risk_level}</strong> — {riskData.recommendation}
        </div>
      )}

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Asset Info */}
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>📋 Aktiv ma'lumotlari</h3>
          <table style={{ width: '100%' }}>
            <tbody>
              {[
                ['Nomi', asset.name],
                ['Turi', asset.asset_type],
                ['Kategoriya', <span className="cat-badge">{asset.category}</span>],
                ['Seriya raqami', <code style={{ fontSize: 12 }}>{asset.serial_number}</code>],
                ['Status', <span className={`badge badge-${asset.status}`}>{STATUS_UZ[asset.status]}</span>],
                ['Tavsif', asset.description || '—'],
                ["Qo'shilgan", new Date(asset.created_at).toLocaleString('uz')],
              ].map(([label, value]) => (
                <tr key={label}>
                  <td style={{ fontWeight: 600, color: '#718096', fontSize: 13, paddingBottom: 10, width: 130 }}>{label}</td>
                  <td style={{ fontSize: 13 }}>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* QR Code */}
        <div className="card" style={{ textAlign: 'center' }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>📱 QR Kod</h3>
          {qr?.qr_base64 ? (
            <>
              <img
                src={`data:image/png;base64,${qr.qr_base64}`}
                alt="QR Code"
                style={{ width: 200, height: 200, margin: '0 auto', display: 'block', border: '1px solid #e2e8f0', borderRadius: 8 }}
              />
              <p style={{ fontSize: 12, color: '#718096', marginTop: 12 }}>
                Skaner qiling — aktiv ma'lumotlarini ko'rish uchun
              </p>
              <a
                href={`data:image/png;base64,${qr.qr_base64}`}
                download={`asset-${asset.serial_number}-qr.png`}
                className="btn btn-outline btn-sm"
                style={{ marginTop: 8 }}
              >⬇ Yuklab olish</a>
            </>
          ) : <p style={{ color: '#718096' }}>QR kod mavjud emas</p>}
        </div>
      </div>

      {/* History */}
      <div className="card">
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>📋 Aktiv tarixi</h3>
        {history.length === 0 ? (
          <p style={{ color: '#718096', textAlign: 'center', padding: 20 }}>Tarix yo'q</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Harakat</th>
                  <th>Eski status</th>
                  <th>Yangi status</th>
                  <th>Kim tomonidan</th>
                  <th>Sabab</th>
                  <th>Sana</th>
                </tr>
              </thead>
              <tbody>
                {history.map(h => (
                  <tr key={h.id}>
                    <td><strong>{h.action}</strong></td>
                    <td>{h.old_status ? <span className={`badge badge-${h.old_status}`}>{STATUS_UZ[h.old_status] || h.old_status}</span> : '—'}</td>
                    <td>{h.new_status ? <span className={`badge badge-${h.new_status}`}>{STATUS_UZ[h.new_status] || h.new_status}</span> : '—'}</td>
                    <td>{h.changed_by}</td>
                    <td style={{ fontSize: 12, color: '#718096' }}>{h.reason || h.details || '—'}</td>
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
