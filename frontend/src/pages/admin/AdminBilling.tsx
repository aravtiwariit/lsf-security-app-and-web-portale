import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

interface Client { _id: string; buildingName: string; gstNumber?: string; mobileNumber?: string; workers: any; }
interface Service { type: string; workers: number; rate: number; days: number; }

export default function AdminBilling() {
  const [tab, setTab] = useState<'client' | 'temp'>('client');
  const [clients, setClients] = useState<Client[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(false);

  // Client bill form
  const [services, setServices] = useState<Service[]>([{ type: 'Watchman', workers: 1, rate: 0, days: 30 }]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [taxType, setTaxType] = useState('SGST');
  const [taxRate, setTaxRate] = useState('18');
  const [billNumber, setBillNumber] = useState(`LVSF-${Date.now()}`);

  // Temp bill form
  const [tempClient, setTempClient] = useState('');
  const [tempDate, setTempDate] = useState(new Date().toISOString().split('T')[0]);
  const [tempServices, setTempServices] = useState<Service[]>([{ type: 'Watchman', workers: 1, rate: 0, days: 1 }]);

  useEffect(() => {
    api.get('/clients').then(res => setClients(res.data)).catch(() => {});
  }, []);

  const filteredClients = clients.filter(c => c.buildingName.toLowerCase().includes(clientSearch.toLowerCase()));

  const selectClient = (c: Client) => {
    setSelectedClient(c);
    setClientSearch(c.buildingName);
    // Auto-fill services from client
    const auto: Service[] = [];
    if (c.workers?.watchman?.count > 0) auto.push({ type: 'Watchman', workers: c.workers.watchman.count, rate: c.workers.watchman.rate, days: 30 });
    if (c.workers?.bouncer?.count > 0) auto.push({ type: 'Bouncer', workers: c.workers.bouncer.count, rate: c.workers.bouncer.rate, days: 30 });
    if (c.workers?.sweeper?.count > 0) auto.push({ type: 'Sweeper', workers: c.workers.sweeper.count, rate: c.workers.sweeper.rate, days: 30 });
    if (auto.length > 0) setServices(auto);
  };

  const addService = (arr: Service[], setArr: React.Dispatch<React.SetStateAction<Service[]>>) => {
    setArr(prev => [...prev, { type: 'Watchman', workers: 1, rate: 0, days: 30 }]);
  };

  const updateService = (arr: Service[], setArr: React.Dispatch<React.SetStateAction<Service[]>>, idx: number, field: keyof Service, value: any) => {
    setArr(prev => prev.map((s, i) => i === idx ? { ...s, [field]: value } : s));
  };

  const removeService = (arr: Service[], setArr: React.Dispatch<React.SetStateAction<Service[]>>, idx: number) => {
    setArr(prev => prev.filter((_, i) => i !== idx));
  };

  const calcSubtotal = (svcs: Service[]) => svcs.reduce((sum, s) => sum + (s.workers * s.rate * s.days), 0);
  const calcTotal = (svcs: Service[]) => {
    const sub = calcSubtotal(svcs);
    return sub + (sub * Number(taxRate) / 100);
  };

  const generateBill = async () => {
    if (tab === 'client' && !selectedClient) return toast.error('Please select a client');
    if (tab === 'client' && (!fromDate || !toDate)) return toast.error('Please enter date range');
    setLoading(true);
    try {
      const endpoint = tab === 'client' ? '/billing/generate' : '/billing/temporary';
      const body = tab === 'client'
        ? { clientId: selectedClient!._id, fromDate, toDate, services, taxType, taxRate: Number(taxRate), billNumber }
        : { clientName: tempClient, date: tempDate, services: tempServices, taxType, taxRate: Number(taxRate) };

      const res = await api.post(endpoint, body, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url;
      a.download = `bill_${Date.now()}.pdf`; a.click();
      URL.revokeObjectURL(url);
      toast.success('Bill downloaded!');
      setBillNumber(`LVSF-${Date.now()}`);
    } catch { toast.error('Failed to generate bill'); }
    finally { setLoading(false); }
  };

  const ServiceTable = ({ svcs, setSvcs }: { svcs: Service[]; setSvcs: React.Dispatch<React.SetStateAction<Service[]>> }) => (
    <>
      <div className="table-container" style={{ marginBottom: 12 }}>
        <table>
          <thead><tr><th>Service Type</th><th>Workers</th><th>Rate/Worker (₹)</th><th>Days</th><th>Amount</th><th></th></tr></thead>
          <tbody>
            {svcs.map((s, i) => (
              <tr key={i}>
                <td><select value={s.type} onChange={e => updateService(svcs, setSvcs, i, 'type', e.target.value)} style={{ padding: '6px 8px' }}>
                  <option>Watchman</option><option>Bouncer</option><option>Sweeper</option>
                </select></td>
                <td><input type="number" min="1" value={s.workers} onChange={e => updateService(svcs, setSvcs, i, 'workers', Number(e.target.value))} style={{ padding: '6px 8px', width: 70 }} /></td>
                <td><input type="number" min="0" value={s.rate} onChange={e => updateService(svcs, setSvcs, i, 'rate', Number(e.target.value))} style={{ padding: '6px 8px', width: 100 }} /></td>
                <td><input type="number" min="1" value={s.days} onChange={e => updateService(svcs, setSvcs, i, 'days', Number(e.target.value))} style={{ padding: '6px 8px', width: 70 }} /></td>
                <td style={{ fontWeight: 600, color: 'var(--success)' }}>₹{(s.workers * s.rate * s.days).toLocaleString('en-IN')}</td>
                <td><button onClick={() => removeService(svcs, setSvcs, i)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 16 }}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="btn btn-secondary btn-sm" onClick={() => addService(svcs, setSvcs)}>+ Add Service</button>

      {/* Totals */}
      <div style={{ marginTop: 16, padding: 16, background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
          <span>Subtotal</span><span>₹{calcSubtotal(svcs).toLocaleString('en-IN')}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
          <span>{taxType} ({taxRate}%)</span><span>₹{(calcSubtotal(svcs) * Number(taxRate) / 100).toLocaleString('en-IN')}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-heading)', fontSize: 18, fontWeight: 700, color: 'var(--primary)', paddingTop: 8, borderTop: '1px solid var(--border-light)' }}>
          <span>TOTAL</span><span>₹{calcTotal(svcs).toLocaleString('en-IN')}</span>
        </div>
      </div>
    </>
  );

  return (
    <div className="fade-in">
      <h2 className="section-title" style={{ marginBottom: 20 }}>🧾 <span>Billing</span></h2>

      {/* Tab Toggle */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button className={`btn ${tab === 'client' ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => setTab('client')}>📋 Client Bill</button>
        <button className={`btn ${tab === 'temp' ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => setTab('temp')}>⚡ Temporary Bill</button>
      </div>

      <div className="card">
        {tab === 'client' ? (
          <>
            <div className="input-group">
              <label>Bill Number</label>
              <input value={billNumber} onChange={e => setBillNumber(e.target.value)} />
            </div>
            <div className="input-group" style={{ position: 'relative' }}>
              <label>Search Client</label>
              <input type="text" placeholder="Type to search client..." value={clientSearch} onChange={e => { setClientSearch(e.target.value); setSelectedClient(null); }} />
              {clientSearch && !selectedClient && filteredClients.length > 0 && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', maxHeight: 200, overflowY: 'auto' }}>
                  {filteredClients.slice(0, 8).map(c => (
                    <div key={c._id} onClick={() => selectClient(c)} style={{ padding: '10px 14px', cursor: 'pointer', fontSize: 13, borderBottom: '1px solid var(--border-light)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-input)')}
                      onMouseLeave={e => (e.currentTarget.style.background = '')}>
                      {c.buildingName} {c.gstNumber && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>· GST: {c.gstNumber}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="input-group"><label>From Date</label><input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} /></div>
              <div className="input-group"><label>To Date</label><input type="date" value={toDate} onChange={e => setToDate(e.target.value)} /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div className="input-group"><label>Tax Type</label>
                <select value={taxType} onChange={e => setTaxType(e.target.value)}><option>SGST</option><option>IGST</option><option>CGST</option></select>
              </div>
              <div className="input-group"><label>Tax Rate (%)</label><input type="number" min="0" max="100" value={taxRate} onChange={e => setTaxRate(e.target.value)} /></div>
            </div>
            <ServiceTable svcs={services} setSvcs={setServices} />
          </>
        ) : (
          <>
            <div className="input-group"><label>Client / Event Name</label><input value={tempClient} onChange={e => setTempClient(e.target.value)} placeholder="e.g. Sharma Wedding" /></div>
            <div className="input-group"><label>Date</label><input type="date" value={tempDate} onChange={e => setTempDate(e.target.value)} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div className="input-group"><label>Tax Type</label>
                <select value={taxType} onChange={e => setTaxType(e.target.value)}><option>SGST</option><option>IGST</option><option>CGST</option></select>
              </div>
              <div className="input-group"><label>Tax Rate (%)</label><input type="number" min="0" max="100" value={taxRate} onChange={e => setTaxRate(e.target.value)} /></div>
            </div>
            <ServiceTable svcs={tempServices} setSvcs={setTempServices} />
          </>
        )}

        <button className="btn btn-primary btn-full" style={{ marginTop: 20 }} onClick={generateBill} disabled={loading}>
          {loading ? '⏳ Generating...' : '📄 Generate & Download PDF Bill'}
        </button>
      </div>
    </div>
  );
}
