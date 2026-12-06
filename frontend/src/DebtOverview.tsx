import { useEffect, useMemo, useState } from 'react';
import { CreditCard, Minus, Plus, X } from 'lucide-react';
import { api, uzMoney } from './api';

type Debt = {
  id: string;
  amount: number;
  paidAmount: number;
  balance: number;
  description: string;
  debtDate: string;
  customer: { id: string; name: string; phone: string };
  transactions: {
    id: string;
    type: string;
    amount: number;
    balanceAfter: number;
    description?: string | null;
    createdAt: string;
    payment?: { method: string } | null;
  }[];
};

type CustomerGroup = {
  id: string;
  name: string;
  phone: string;
  debts: Debt[];
  totalDebt: number;
  totalPaid: number;
  balance: number;
};

const paymentMethods: Record<string, string> = { CASH: 'Naqd', CARD: 'Karta', OTHER: 'Boshqa' };
const transactionLabels: Record<string, string> = {
  DEBT: 'Qarz qo‘shildi',
  PAYMENT: 'To‘lov',
  DEBT_REDUCTION: 'Qarzdan ayirildi'
};

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="modalback"><div className="modal"><div className="cardhead"><h3 className="cardtitle">{title}</h3><button type="button" className="iconbtn" onClick={onClose}><X size={18} /></button></div>{children}</div></div>;
}

export default function DebtOverview() {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentForm, setPaymentForm] = useState<any>({ amount: '', method: 'CASH', note: '' });
  const [reductionDebt, setReductionDebt] = useState<Debt | null>(null);
  const [reductionForm, setReductionForm] = useState({ amount: '', reason: '' });
  const [reductionError, setReductionError] = useState('');
  const [reductionSaving, setReductionSaving] = useState(false);
  const [newDebtOpen, setNewDebtOpen] = useState(false);
  const [newDebtSaving, setNewDebtSaving] = useState(false);
  const [newDebtError, setNewDebtError] = useState('');
  const [debtForm, setDebtForm] = useState<any>({
    customerMode: 'existing', customerId: '', amount: '', debtDate: new Date().toISOString().slice(0, 10), dueDate: '', description: ''
  });

  const loadDebts = async () => {
    setError('');
    try {
      setDebts(await api('/debts'));
    } catch (loadError: any) {
      setError(loadError.message || 'Qarzlarni yuklab bo‘lmadi');
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      setCustomers(await api('/customers'));
    } catch (loadError: any) {
      setError(loadError.message || 'Mijozlarni yuklab bo‘lmadi');
    }
  };

  useEffect(() => {
    void loadDebts();
    void loadCustomers();
  }, []);

  const groups = useMemo(() => {
    const grouped = new Map<string, CustomerGroup>();
    for (const debt of debts) {
      const current = grouped.get(debt.customer.id) || {
        id: debt.customer.id,
        name: debt.customer.name,
        phone: debt.customer.phone,
        debts: [],
        totalDebt: 0,
        totalPaid: 0,
        balance: 0
      };
      current.debts.push(debt);
      current.totalDebt += debt.amount;
      current.totalPaid += debt.paidAmount;
      current.balance += debt.balance;
      grouped.set(debt.customer.id, current);
    }
    return [...grouped.values()].sort((a, b) => b.balance - a.balance);
  }, [debts]);

  const selected = groups.find((group) => group.id === selectedId);
  const history = selected?.debts.flatMap((debt) => debt.transactions.map((transaction) => ({
    ...transaction,
    debtDescription: debt.description
  }))).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) || [];

  const submitPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    setPaymentSaving(true);
    setPaymentError('');
    try {
      await api(`/customers/${selected.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({ ...paymentForm, amount: Number(paymentForm.amount) })
      });
      setPaymentOpen(false);
      setPaymentForm({ amount: '', method: 'CASH', note: '' });
      await loadDebts();
    } catch (saveError: any) {
      setPaymentError(saveError.message || 'To‘lovni saqlab bo‘lmadi');
    } finally {
      setPaymentSaving(false);
    }
  };

  const submitDebt = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNewDebtSaving(true);
    setNewDebtError('');
    try {
      let customerId = debtForm.customerId;
      if (debtForm.customerMode === 'new') {
        if (!debtForm.name?.trim() || !debtForm.phone?.trim()) throw new Error('Mijoz ismi va telefon raqamini kiriting');
        const customer = await api('/customers', {
          method: 'POST',
          body: JSON.stringify({ name: debtForm.name.trim(), phone: debtForm.phone.trim() })
        });
        customerId = customer.id;
      }
      if (!customerId) throw new Error('Mijozni tanlang');
      await api('/debts', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          amount: Number(debtForm.amount),
          description: debtForm.description.trim() || 'Qarz',
          debtDate: debtForm.debtDate,
          dueDate: debtForm.dueDate || undefined
        })
      });
      setNewDebtOpen(false);
      setDebtForm({ customerMode: 'existing', customerId: '', amount: '', debtDate: new Date().toISOString().slice(0, 10), dueDate: '', description: '' });
      await Promise.all([loadDebts(), loadCustomers()]);
    } catch (saveError: any) {
      setNewDebtError(saveError.message || 'Qarzni saqlab bo‘lmadi');
    } finally {
      setNewDebtSaving(false);
    }
  };

  const submitReduction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reductionDebt) return;
    setReductionSaving(true);
    setReductionError('');
    try {
      await api(`/debts/${reductionDebt.id}/reduce`, {
        method: 'POST',
        body: JSON.stringify({ amount: Number(reductionForm.amount), reason: reductionForm.reason })
      });
      setReductionDebt(null);
      setReductionForm({ amount: '', reason: '' });
      await loadDebts();
    } catch (saveError: any) {
      setReductionError(saveError.message || 'Qarzdan ayirib bo‘lmadi');
    } finally {
      setReductionSaving(false);
    }
  };

  return <>
    <div className="cardhead">
      <div><h2 className="title" style={{ fontSize: 21 }}>Qarzlar</h2><div className="muted">Mijoz bo‘yicha jami qarz va to‘lovlar tarixi</div></div>
      <button className="primary" onClick={() => { setNewDebtError(''); setNewDebtOpen(true); }}><Plus size={17} />Yangi qarz</button>
    </div>
    {error && <div className="badge red" style={{ display: 'block', padding: 10, marginBottom: 12 }}>{error}</div>}
    <div className="card">
      <div className="tablewrap"><table className="table">
        <thead><tr><th>Mijoz</th><th>Telefon</th><th>Jami qarz</th><th>To‘langan</th><th>Qoldiq</th><th>Amal</th></tr></thead>
        <tbody>{groups.map((group) => <tr key={group.id}>
          <td><button type="button" className="secondary" onClick={() => { setSelectedId(group.id); setPaymentOpen(false); }}>{group.name}</button></td>
          <td>{group.phone}</td>
          <td>{uzMoney(group.totalDebt)}</td>
          <td>{uzMoney(group.totalPaid)}</td>
          <td><strong style={{ color: group.balance > 0 ? '#b56a10' : '#07966d' }}>{uzMoney(group.balance)}</strong></td>
          <td><button type="button" className="secondary" disabled={group.balance <= 0} onClick={() => { setSelectedId(group.id); setPaymentOpen(true); setPaymentError(''); }}><CreditCard size={15} />To‘lov</button></td>
        </tr>)}</tbody>
      </table>{!loading && !groups.length && <div className="empty">Qarzlar hali yo‘q</div>}{loading && <div className="empty">Yuklanmoqda...</div>}</div>
    </div>

    {selected && <Modal title={`${selected.name} · qarz tarixi`} onClose={() => { setSelectedId(''); setPaymentOpen(false); setReductionDebt(null); }}>
      <div className="grid3" style={{ marginBottom: 14 }}>
        <div><div className="muted">Jami qarz</div><strong>{uzMoney(selected.totalDebt)}</strong></div>
        <div><div className="muted">To‘langan</div><strong>{uzMoney(selected.totalPaid)}</strong></div>
        <div><div className="muted">Qoldiq</div><strong>{uzMoney(selected.balance)}</strong></div>
      </div>
      <div className="cardhead"><h3 className="cardtitle">Amallar tarixi</h3><button type="button" className="primary" disabled={selected.balance <= 0} onClick={() => { setPaymentOpen(!paymentOpen); setPaymentError(''); }}><CreditCard size={15} />To‘lov qabul qilish</button></div>
      {paymentOpen && <form onSubmit={submitPayment} className="formgrid" style={{ marginBottom: 16 }}>
        {paymentError && <div className="badge red full" style={{ display: 'block', padding: 10 }}>{paymentError}</div>}
        <label><span className="formlabel">To‘lov summasi UZS</span><input className="field" type="number" min="0.01" max={selected.balance} step="0.01" required value={paymentForm.amount} onChange={(event) => setPaymentForm({ ...paymentForm, amount: event.target.value })} /></label>
        <label><span className="formlabel">To‘lov usuli</span><select className="field" value={paymentForm.method} onChange={(event) => setPaymentForm({ ...paymentForm, method: event.target.value })}><option value="CASH">Naqd</option><option value="CARD">Karta</option><option value="OTHER">Boshqa</option></select></label>
        <label className="full"><span className="formlabel">Izoh</span><input className="field" maxLength={500} value={paymentForm.note} onChange={(event) => setPaymentForm({ ...paymentForm, note: event.target.value })} placeholder="Ixtiyoriy" /></label>
        <div className="full" style={{ display: 'flex', justifyContent: 'flex-end' }}><button className="primary" disabled={paymentSaving}>{paymentSaving ? 'Saqlanmoqda...' : 'To‘lovni saqlash'}</button></div>
      </form>}
      <div className="tablewrap"><table className="table">
        <thead><tr><th>Sana</th><th>Harakat</th><th>Qarz / izoh</th><th>Summa</th><th>Qolgan qarz</th></tr></thead>
        <tbody>{history.map((item) => <tr key={item.id}>
          <td>{new Intl.DateTimeFormat('uz-UZ', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.createdAt))}</td>
          <td>{transactionLabels[item.type] || item.type}{item.payment?.method ? ` · ${paymentMethods[item.payment.method] || item.payment.method}` : ''}</td>
          <td>{item.description || item.debtDescription}</td>
          <td>{uzMoney(item.amount)}</td>
          <td>{uzMoney(item.balanceAfter)}</td>
        </tr>)}</tbody>
      </table>{!history.length && <div className="empty">Tarix yozuvlari yo‘q</div>}</div>
      <div className="cardhead" style={{ marginTop: 16 }}><h3 className="cardtitle">Qarz yozuvlari</h3></div>
      {reductionDebt && <form onSubmit={submitReduction} className="formgrid" style={{ marginBottom: 16 }}>
        {reductionError && <div className="badge red full" style={{ display: 'block', padding: 10 }}>{reductionError}</div>}
        <div className="full"><strong>{reductionDebt.description}</strong><div className="muted">Qoldiq: {uzMoney(reductionDebt.balance)}</div></div>
        <label><span className="formlabel">Qarzdan ayiriladigan summa</span><input className="field" type="number" min="0.01" max={reductionDebt.balance} step="0.01" required value={reductionForm.amount} onChange={(event) => setReductionForm({ ...reductionForm, amount: event.target.value })} /></label>
        <label><span className="formlabel">Sababi</span><input className="field" minLength={2} maxLength={500} required value={reductionForm.reason} onChange={(event) => setReductionForm({ ...reductionForm, reason: event.target.value })} /></label>
        <div className="full" style={{ display: 'flex', justifyContent: 'flex-end' }}><button className="primary" disabled={reductionSaving}>{reductionSaving ? 'Saqlanmoqda...' : 'Qarzdan ayirish'}</button></div>
      </form>}
      <div className="tablewrap"><table className="table">
        <thead><tr><th>Sana</th><th>Tavsif</th><th>Jami</th><th>To‘langan</th><th>Qoldiq</th><th></th></tr></thead>
        <tbody>{selected.debts.map((debt) => <tr key={debt.id}>
          <td>{new Intl.DateTimeFormat('uz-UZ', { dateStyle: 'short' }).format(new Date(debt.debtDate))}</td>
          <td>{debt.description}</td>
          <td>{uzMoney(debt.amount)}</td>
          <td>{uzMoney(debt.paidAmount)}</td>
          <td>{uzMoney(debt.balance)}</td>
          <td><button type="button" className="secondary" disabled={debt.balance <= 0} onClick={() => { setReductionDebt(debt); setReductionForm({ amount: '', reason: '' }); setReductionError(''); }}><Minus size={15} />Ayirish</button></td>
        </tr>)}</tbody>
      </table></div>
    </Modal>}

    {newDebtOpen && <Modal title="Yangi qarz" onClose={() => { if (!newDebtSaving) setNewDebtOpen(false); }}>
      <form onSubmit={submitDebt} className="formgrid">
        {newDebtError && <div className="badge red full" style={{ display: 'block', padding: 10 }}>{newDebtError}</div>}
        <div className="full" style={{ display: 'flex', gap: 8 }}><button type="button" className={debtForm.customerMode === 'new' ? 'primary' : 'secondary'} onClick={() => setDebtForm({ ...debtForm, customerMode: 'new', customerId: '' })}>Yangi mijoz</button><button type="button" className={debtForm.customerMode === 'existing' ? 'primary' : 'secondary'} onClick={() => setDebtForm({ ...debtForm, customerMode: 'existing' })}>Mavjud mijoz</button></div>
        {debtForm.customerMode === 'new' ? <><label><span className="formlabel">Mijoz ismi</span><input className="field" required value={debtForm.name || ''} onChange={(event) => setDebtForm({ ...debtForm, name: event.target.value })} /></label><label><span className="formlabel">Telefon raqami</span><input className="field" type="tel" required value={debtForm.phone || ''} onChange={(event) => setDebtForm({ ...debtForm, phone: event.target.value })} /></label></> : <label className="full"><span className="formlabel">Mijozni tanlang</span><select className="field" required value={debtForm.customerId} onChange={(event) => setDebtForm({ ...debtForm, customerId: event.target.value })}><option value="">Tanlang...</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} — {customer.phone}</option>)}</select></label>}
        <label><span className="formlabel">Qarz summasi UZS</span><input className="field" type="number" min="0.01" step="0.01" required value={debtForm.amount} onChange={(event) => setDebtForm({ ...debtForm, amount: event.target.value })} /></label>
        <label><span className="formlabel">Qarz sanasi</span><input className="field" type="date" required value={debtForm.debtDate} onChange={(event) => setDebtForm({ ...debtForm, debtDate: event.target.value })} /></label>
        <label><span className="formlabel">Qaytarish muddati</span><input className="field" type="date" value={debtForm.dueDate} onChange={(event) => setDebtForm({ ...debtForm, dueDate: event.target.value })} /></label>
        <label className="full"><span className="formlabel">Nima uchun qarz</span><input className="field" value={debtForm.description} onChange={(event) => setDebtForm({ ...debtForm, description: event.target.value })} placeholder="Masalan: mahsulot yoki xizmat" /></label>
        <div className="full" style={{ display: 'flex', justifyContent: 'flex-end' }}><button className="primary" disabled={newDebtSaving}>{newDebtSaving ? 'Saqlanmoqda...' : 'Qarzni saqlash'}</button></div>
      </form>
    </Modal>}
  </>;
}