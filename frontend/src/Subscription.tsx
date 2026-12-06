import { useEffect, useState } from 'react';
import { Check, Clock3, Crown } from 'lucide-react';
import { api, uzMoney } from './api';

type Period = 'MONTHLY' | 'QUARTERLY' | 'YEARLY';
type Plan = 'STANDARD' | 'PREMIUM';

const periods: { id: Period; label: string; offer: string }[] = [
  { id: 'MONTHLY', label: 'Oylik', offer: '' },
  { id: 'QUARTERLY', label: '3 oylik', offer: '10% chegirma' },
  { id: 'YEARLY', label: 'Yillik', offer: '2 oy bepul' }
];

const plans: { id: Plan; name: string; description: string; features: string[]; prices: Record<Period, number> }[] = [
  {
    id: 'STANDARD',
    name: 'Pro',
    description: 'Faol ishlayotgan do‘konlar uchun',
    features: ['Kengaytirilgan hisobotlar', 'CSV eksport'],
    prices: { MONTHLY: 49_000, QUARTERLY: 139_000, YEARLY: 569_000 }
  },
  {
    id: 'PREMIUM',
    name: 'Premium',
    description: 'Biznesini kengaytirayotganlar uchun',
    features: ['Pro tarifidagi barcha imkoniyatlar', 'SMART AI moliyaviy tahlilchisi'],
    prices: { MONTHLY: 179_000, QUARTERLY: 534_000, YEARLY: 1_980_000 }
  }
];

const planNames: Record<string, string> = { STARTER: 'Boshlang‘ich', STANDARD: 'Pro', PREMIUM: 'Premium' };
const periodNames: Record<Period, string> = { MONTHLY: 'Oylik', QUARTERLY: '3 oylik', YEARLY: 'Yillik' };

export default function Subscription() {
  const [period, setPeriod] = useState<Period>('MONTHLY');
  const [current, setCurrent] = useState<any>(null);
  const [pendingRequest, setPendingRequest] = useState<any>(null);
  const [invoiceId, setInvoiceId] = useState('');
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState<Plan | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setError('');
    try {
      const data = await api('/subscription');
      setCurrent(data.current);
      setPendingRequest(data.pendingRequest);
      setInvoiceId(data.pendingRequest?.clickInvoiceId || '');
    } catch (loadError: any) {
      setError(loadError.message || 'Obuna ma’lumotlarini yuklab bo‘lmadi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if (!pendingRequest?.id) return;
    let active = true;
    const interval = window.setInterval(async () => {
      try {
        const data = await api('/subscription');
        if (!active) return;
        setCurrent(data.current);
        setPendingRequest(data.pendingRequest);
        setInvoiceId(data.pendingRequest?.clickInvoiceId || '');
        if (!data.pendingRequest && data.current) setNotice('To‘lov tasdiqlandi. Tarifingiz faollashdi.');
      } catch {
        if (active) setError('To‘lov holatini tekshirib bo‘lmadi');
      }
    }, 5000);
    return () => { active = false; window.clearInterval(interval); };
  }, [pendingRequest?.id]);

  const requestPlan = (plan: Plan) => {
    const periodName = periodNames[period];
    const planName = planNames[plan];
    const telegramText = `Salom, men SMART DAFTARda ${planName} tarifini (${periodName}) sotib olmoqchiman. Tarifimni faollashtirishda yordam bering.`;
    setError('');
    setNotice('Telegram ochilyapti — xabarni yuborib, to‘lovni tasdiqlashingiz mumkin.');
    window.open(`https://t.me/Samandar_Avv?text=${encodeURIComponent(telegramText)}`, '_blank', 'noopener,noreferrer');
  };

  const endsAt = current?.endsAt ? new Intl.DateTimeFormat('uz-UZ', { dateStyle: 'long' }).format(new Date(current.endsAt)) : null;

  return <>
    <div className="cardhead">
      <div><h2 className="title" style={{ fontSize: 21 }}>Obuna tariflari</h2><div className="muted">Biznesingizga mos tarif va muddatni tanlang</div></div>
    </div>
    {error && <div className="badge red" style={{ display: 'block', padding: 10, marginBottom: 12 }}>{error}</div>}
    {notice && <div className="badge green" style={{ display: 'block', padding: 10, marginBottom: 12 }}>{notice}</div>}

    {!loading && <div className="card" style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div className="staticon"><Crown size={20} /></div>
        <div><div className="muted">Joriy tarif</div><strong>{planNames[current?.plan || 'STARTER'] || current?.plan || 'Boshlang‘ich'}</strong></div>
        {endsAt && <div className="muted">Amal qilish muddati: {endsAt}</div>}
        {pendingRequest && <span className="badge amber"><Clock3 size={14} />Click to‘lovi kutilmoqda{invoiceId ? ` · №${invoiceId}` : ''}</span>}
      </div>
    </div>}

    <div className="cardhead" style={{ justifyContent: 'center', marginBottom: 16 }}>
      <div className="searchbar" role="group" aria-label="Obuna muddati" style={{ gap: 6 }}>
        {periods.map((option) => <button key={option.id} type="button" className={period === option.id ? 'primary' : 'secondary'} onClick={() => setPeriod(option.id)}>
          {option.label}{option.offer ? ` · ${option.offer}` : ''}
        </button>)}
      </div>
    </div>

    <div className="grid3" style={{ alignItems: 'stretch' }}>
      {plans.map((plan) => <section key={plan.id} className="card" style={{ border: plan.id === 'PREMIUM' ? '2px solid #10b981' : undefined, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div><div className="muted">{plan.description}</div><h3 className="title" style={{ fontSize: 22, marginTop: 4 }}>{plan.name}</h3></div>
        <div><strong style={{ fontSize: 26 }}>{uzMoney(plan.prices[period])}</strong><span className="muted"> / {periodNames[period].toLowerCase()}</span></div>
        <div style={{ display: 'grid', gap: 10 }}>{plan.features.map((feature) => <div key={feature} style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Check size={16} color="#07966d" /><span>{feature}</span></div>)}</div>
        <button className={plan.id === 'PREMIUM' ? 'primary' : 'secondary'} onClick={() => requestPlan(plan.id)} style={{ marginTop: 'auto' }}>
          {`${plan.name} tarifini tanlash va Telegramga yozish`}
        </button>
      </section>)}
    </div>
  </>;
}