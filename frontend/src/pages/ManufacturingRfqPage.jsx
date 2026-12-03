import { CheckCircle2, Factory, FileSpreadsheet, HardHat, MapPin, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import { api, getErrorMessage } from '../services/api';
import { buildTelLink } from '../utils/contactLinks';

export function ManufacturingRfqPage({ openFormInitially = false }) {
  const [rfqs, setRfqs] = useState([]);
  const [manufacturers, setManufacturers] = useState([]);
  const [showForm, setShowForm] = useState(openFormInitially);
  const [form, setForm] = useState({
    buyerName: '',
    companyName: '',
    contactPhone: '',
    productDescription: '',
    quantity: 100,
    dimensions: '',
    material: '',
    deliveryLocation: '',
    deliveryCity: BRAND_CONFIG.defaultCity,
    requiredDeliveryDate: '',
    budgetOptional: '',
    engineeringDrawingsText: '',
  });
  const [quoteTarget, setQuoteTarget] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    manufacturerName: '',
    manufacturerPhone: '',
    unitPrice: '',
    totalPrice: '',
    leadTimeDays: '',
    notes: '',
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadData = () => {
    Promise.all([
      api.get('/rfqs'),
      api.get('/businesses', { params: { businessType: 'manufacturer' } }),
    ])
      .then(([rRes, bRes]) => {
        setRfqs(rRes.data.rfqs || []);
        setManufacturers(bRes.data.businesses || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmitRfq = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const engineeringDrawings = form.engineeringDrawingsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.post('/rfqs', {
        ...form,
        quantity: Number(form.quantity),
        budgetOptional: form.budgetOptional ? Number(form.budgetOptional) : null,
        requiredDeliveryDate: form.requiredDeliveryDate || null,
        engineeringDrawings,
      });
      setMsg(res.data.message);
      setShowForm(false);
      loadData();
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  };

  const handleSubmitQuote = async (e) => {
    e.preventDefault();
    if (!quoteTarget) return;
    try {
      await api.post(`/rfqs/${quoteTarget}/quotations`, {
        ...quoteForm,
        unitPrice: Number(quoteForm.unitPrice),
        totalPrice: Number(quoteForm.totalPrice),
        leadTimeDays: quoteForm.leadTimeDays ? Number(quoteForm.leadTimeDays) : null,
      });
      setQuoteTarget(null);
      loadData();
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800">
            <Factory className="h-3.5 w-3.5" /> Manufacturing & Fabrication RFQ Module
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-brand-navy">
            Request for Quotation (Bulk & Custom Manufacturing)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Built separately from household services — request quotes for customised metal gates, steel fabrication, furniture batches & industrial parts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to="/projects" className="btn-secondary py-2.5 text-xs">
            <HardHat className="h-4 w-4 text-amber-700" /> Construction Projects
          </Link>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="btn-primary bg-violet-700 py-2.5 text-xs hover:bg-violet-800"
          >
            {showForm ? 'Close RFQ Form' : '+ Create Manufacturing RFQ'}
          </button>
        </div>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}
      {err && <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">{err}</div>}

      {showForm && (
        <form onSubmit={handleSubmitRfq} className="card-surface space-y-4 p-6">
          <h2 className="text-lg font-bold text-brand-navy">Submit Request for Quotation (RFQ)</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <input required placeholder="Buyer Name" value={form.buyerName} onChange={(e) => setForm({ ...form, buyerName: e.target.value })} className="input-field" />
            <input placeholder="Business / Company Name (Optional)" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="input-field" />
            <input required placeholder="Contact Mobile" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="input-field" />
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <input required type="number" min={1} placeholder="Quantity (e.g. 100)" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="input-field" />
            <input placeholder="Dimensions (e.g. 7ft x 4ft)" value={form.dimensions} onChange={(e) => setForm({ ...form, dimensions: e.target.value })} className="input-field" />
            <input placeholder="Material (e.g. MS Steel 16 gauge)" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} className="input-field" />
            <input type="date" value={form.requiredDeliveryDate} onChange={(e) => setForm({ ...form, requiredDeliveryDate: e.target.value })} className="input-field" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <input required placeholder="Delivery Address / Industrial Area" value={form.deliveryLocation} onChange={(e) => setForm({ ...form, deliveryLocation: e.target.value })} className="input-field sm:col-span-2" />
            <input placeholder="Delivery City" value={form.deliveryCity} onChange={(e) => setForm({ ...form, deliveryCity: e.target.value })} className="input-field" />
          </div>
          <textarea required rows={3} placeholder="Detailed product specification (e.g. 100 customised metal gates with rust-proof primer)..." value={form.productDescription} onChange={(e) => setForm({ ...form, productDescription: e.target.value })} className="input-field" />
          <input placeholder="Engineering drawing / photo links (comma-separated, optional)" value={form.engineeringDrawingsText} onChange={(e) => setForm({ ...form, engineeringDrawingsText: e.target.value })} className="input-field" />
          <button type="submit" className="btn-primary bg-violet-700 hover:bg-violet-800">
            <FileSpreadsheet className="h-4 w-4" /> Submit RFQ
          </button>
        </form>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <h2 className="text-lg font-bold text-brand-navy">Open Manufacturing RFQs ({rfqs.length})</h2>
          {rfqs.length === 0 ? (
            <div className="card-surface p-8 text-center text-sm text-slate-500">
              No RFQs posted yet. Submit a bulk manufacturing or fabrication requirement above.
            </div>
          ) : (
            rfqs.map((r) => (
              <div key={r._id} className="card-surface space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800">
                    Qty: {r.quantity} {r.material ? `• ${r.material}` : ''}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    Status: {r.status} • {r.quotations?.length || 0} quotes
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-800">{r.productDescription}</p>
                <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                  {r.dimensions && <span>Dimensions: {r.dimensions}</span>}
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-violet-700" /> {r.deliveryLocation}</span>
                </div>

                {r.quotations?.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <div className="text-xs font-bold text-slate-600">Manufacturer Quotes:</div>
                    {r.quotations.map((q) => (
                      <div key={q._id} className="rounded-xl bg-slate-50 p-3 text-xs">
                        <div className="flex justify-between font-bold text-brand-navy">
                          <span>{q.manufacturerName}</span>
                          <span>₹{q.unitPrice}/unit • Total ₹{q.totalPrice.toLocaleString('en-IN')}</span>
                        </div>
                        {q.leadTimeDays && <div className="text-slate-600">Lead Time: {q.leadTimeDays} days</div>}
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setQuoteTarget(quoteTarget === r._id ? null : r._id)}
                  className="btn-secondary py-1.5 text-xs"
                >
                  Manufacturer: Submit RFQ Quote
                </button>

                {quoteTarget === r._id && (
                  <form onSubmit={handleSubmitQuote} className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input required placeholder="Workshop / Manufacturer Name" value={quoteForm.manufacturerName} onChange={(e) => setQuoteForm({ ...quoteForm, manufacturerName: e.target.value })} className="input-field text-xs" />
                      <input required placeholder="Phone" value={quoteForm.manufacturerPhone} onChange={(e) => setQuoteForm({ ...quoteForm, manufacturerPhone: e.target.value })} className="input-field text-xs" />
                      <input required type="number" placeholder="Unit Price (₹)" value={quoteForm.unitPrice} onChange={(e) => setQuoteForm({ ...quoteForm, unitPrice: e.target.value })} className="input-field text-xs" />
                      <input required type="number" placeholder="Total Price (₹)" value={quoteForm.totalPrice} onChange={(e) => setQuoteForm({ ...quoteForm, totalPrice: e.target.value })} className="input-field text-xs" />
                      <input type="number" placeholder="Lead Time (Days)" value={quoteForm.leadTimeDays} onChange={(e) => setQuoteForm({ ...quoteForm, leadTimeDays: e.target.value })} className="input-field text-xs" />
                    </div>
                    <textarea rows={2} placeholder="Manufacturing notes & GST/delivery terms" value={quoteForm.notes} onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })} className="input-field text-xs" />
                    <button type="submit" className="btn-primary bg-violet-700 py-2 text-xs hover:bg-violet-800">Send RFQ Quote</button>
                  </form>
                )}
              </div>
            ))
          )}
        </div>

        <div className="space-y-4 lg:col-span-4">
          <h2 className="text-lg font-bold text-brand-navy">Fabricators & Manufacturers</h2>
          {manufacturers.map((b) => (
            <div key={b._id} className="card-surface space-y-2 p-4">
              <div className="font-bold text-brand-navy text-sm">{b.businessName}</div>
              <p className="text-xs text-slate-600">{b.description}</p>
              <div className="flex flex-wrap gap-1">
                {(b.capabilities || []).map((cap) => (
                  <span key={cap} className="rounded bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-800">
                    {cap}
                  </span>
                ))}
              </div>
              {b.phone && (
                <a href={buildTelLink(b.phone)} className="btn-call w-full justify-center py-2 text-xs">
                  <Phone className="h-3.5 w-3.5" /> Call Workshop
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
