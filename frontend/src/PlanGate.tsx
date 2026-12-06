import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';

const planLevel: Record<string, number> = { STARTER: 0, STANDARD: 1, PREMIUM: 2 };
const planNames: Record<string, string> = { STANDARD: 'Pro', PREMIUM: 'Premium' };

export default function PlanGate({ requiredPlan, children }: { requiredPlan: 'STANDARD' | 'PREMIUM'; children: React.ReactNode }) {
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api('/subscription').then((data: any) => {
      if (active) setCurrentPlan(data.effectivePlan || 'STARTER');
    }).catch(() => {
      if (active) setCurrentPlan('STARTER');
    });
    return () => { active = false; };
  }, []);

  if (currentPlan === null) return <div className="card empty">Tarif tekshirilmoqda...</div>;
  if (planLevel[currentPlan] >= planLevel[requiredPlan]) return <>{children}</>;

  return <div className="card" style={{ maxWidth: 620 }}>
    <h2 className="title" style={{ fontSize: 21 }}>Bu imkoniyat {planNames[requiredPlan]} tarifida</h2>
    <p className="muted">Davom etish uchun obuna tarifini yangilang.</p>
    <Link className="primary" to="/subscription" style={{ display: 'inline-flex', width: 'fit-content', textDecoration: 'none' }}>Tariflarni ko‘rish</Link>
  </div>;
}