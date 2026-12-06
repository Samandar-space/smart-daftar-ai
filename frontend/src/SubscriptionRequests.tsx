import { useEffect, useState } from 'react';
import { api, uzMoney } from './api';

const planNames: Record<string, string> = { STANDARD: 'Pro', PREMIUM: 'Premium' };
const periodNames: Record<string, string> = { MONTHLY: 'Oylik', QUARTERLY: '3 oylik', YEARLY: 'Yillik' };

export default function SubscriptionRequests() {
  const [requests, setRequests] = useState<any[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setRequests(await api('/admin/subscription-requests'));
      setError('');
    } catch (loadError: any) {
      setError(loadError.message || 'Obuna so‘rovlarini yuklab bo‘lmadi');
    }
  };

  useEffect(() => { void load(); }, []);

  return <div className="card" style={{ marginTop: 16 }}>
    <div className="cardhead"><div><h3 className="cardtitle">Obuna to‘lovlari</h3><div className="muted">Click to‘lovi tasdiqlangach, tarif avtomatik faollashadi</div></div></div>
    {error && <div className="badge red" style={{ display: 'block', padding: 10, marginBottom: 12 }}>{error}</div>}
    <div className="tablewrap"><table className="table">
      <thead><tr><th>Do‘kon</th><th>Egasi</th><th>Tarif</th><th>Muddat</th><th>Summa</th><th>Click invoice</th><th>Sana</th></tr></thead>
      <tbody>{requests.filter((request) => request.status === 'PENDING').map((request) => <tr key={request.id}>
        <td>{request.shop.name}</td>
        <td>{request.shop.owner.name}<div className="muted">{request.shop.owner.phone}</div></td>
        <td>{planNames[request.plan] || request.plan}</td>
        <td>{periodNames[request.period] || request.period}</td>
        <td>{uzMoney(request.amount)}</td>
        <td>{request.clickInvoiceId || 'Yuborilmoqda'}</td>
        <td>{new Intl.DateTimeFormat('uz-UZ', { dateStyle: 'short' }).format(new Date(request.createdAt))}</td>
      </tr>)}</tbody>
    </table>{!requests.some((request) => request.status === 'PENDING') && <div className="empty">Kutilayotgan obuna so‘rovi yo‘q</div>}</div>
  </div>;
}