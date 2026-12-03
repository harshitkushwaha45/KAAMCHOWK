import { Building2, CheckCircle2, FileSpreadsheet, HardHat, IndianRupee, MapPin, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import { api, getErrorMessage } from '../services/api';
import { buildTelLink } from '../utils/contactLinks';

export function ProjectsPage({ openFormInitially = false }) {
  const [projects, setProjects] = useState([]);
  const [contractors, setContractors] = useState([]);
  const [showForm, setShowForm] = useState(openFormInitially);
  const [form, setForm] = useState({
    contactName: '',
    contactPhone: '',
    projectType: 'house_construction',
    description: '',
    city: BRAND_CONFIG.defaultCity,
    locality: '',
    estimatedBudget: '',
    timeline: '',
    photosText: '',
  });
  const [quoteTarget, setQuoteTarget] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    contractorName: '',
    contractorPhone: '',
    estimatedAmount: '',
    labourEstimate: '',
    materialEstimate: '',
    timelineNote: '',
    message: '',
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadData = () => {
    Promise.all([
      api.get('/projects'),
      api.get('/businesses', { params: { businessType: 'contractor' } }),
    ])
      .then(([pRes, bRes]) => {
        setProjects(pRes.data.projects || []);
        setContractors(bRes.data.businesses || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmitProject = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const photos = form.photosText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.post('/projects', {
        ...form,
        estimatedBudget: form.estimatedBudget ? Number(form.estimatedBudget) : null,
        photos,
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
      await api.post(`/projects/${quoteTarget}/quotations`, {
        ...quoteForm,
        estimatedAmount: Number(quoteForm.estimatedAmount),
        labourEstimate: quoteForm.labourEstimate ? Number(quoteForm.labourEstimate) : null,
        materialEstimate: quoteForm.materialEstimate ? Number(quoteForm.materialEstimate) : null,
      });
      setQuoteTarget(null);
      loadData();
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header & Separation Notice */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            <HardHat className="h-3.5 w-3.5" /> Construction Project Expansion Module
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-brand-navy">
            Construction & Renovation Project Quotations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Dedicated workflow separate from everyday plumber/electrician calls — post project specs and receive itemised labour & material quotations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to="/rfq" className="btn-secondary py-2.5 text-xs">
            <FileSpreadsheet className="h-4 w-4 text-violet-700" />
            Switch to Manufacturing RFQ
          </Link>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="btn-primary py-2.5 text-xs"
          >
            {showForm ? 'Close Project Form' : '+ Post Construction Project'}
          </button>
        </div>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}
      {err && <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">{err}</div>}

      {/* New Construction Project Form */}
      {showForm && (
        <form onSubmit={handleSubmitProject} className="card-surface space-y-4 p-6">
          <h2 className="text-lg font-bold text-brand-navy">Post a Construction / Renovation Requirement</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <input required placeholder="Your Name" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="input-field" />
            <input required placeholder="Mobile Number" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="input-field" />
            <select value={form.projectType} onChange={(e) => setForm({ ...form, projectType: e.target.value })} className="input-field">
              <option value="house_construction">House Construction</option>
              <option value="renovation">Home Renovation</option>
              <option value="painting">Full Building Painting</option>
              <option value="flooring">Tile / Marble / Flooring</option>
              <option value="interior_design">Interior Design</option>
              <option value="civil_work">Civil Work / Extension</option>
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" />
            <input placeholder="Locality" value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} className="input-field" />
            <input type="number" placeholder="Est. Budget ₹ (Optional)" value={form.estimatedBudget} onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })} className="input-field" />
            <input placeholder="Timeline (e.g. 3 months)" value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })} className="input-field" />
          </div>
          <textarea required rows={3} placeholder="Project scope, plot size / sq ft area, material preferences..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
          <input placeholder="Reference photo / drawing URLs (comma-separated, optional)" value={form.photosText} onChange={(e) => setForm({ ...form, photosText: e.target.value })} className="input-field" />
          <button type="submit" className="btn-primary">Publish Construction Project</button>
        </form>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Open Construction Projects */}
        <div className="space-y-4 lg:col-span-8">
          <h2 className="text-lg font-bold text-brand-navy">Recent Project Requirements ({projects.length})</h2>
          {projects.length === 0 ? (
            <div className="card-surface p-8 text-center text-sm text-slate-500">
              No construction project requests posted yet. Post one above to invite contractor quotations.
            </div>
          ) : (
            projects.map((p) => (
              <div key={p._id} className="card-surface space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase text-amber-800">
                    {p.projectType.replace('_', ' ')}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    Status: {p.status} • {p.quotations?.length || 0} quotes
                  </span>
                </div>
                <p className="text-sm text-slate-800">{p.description}</p>
                <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-brand-saffron" /> {p.locality ? `${p.locality}, ` : ''}{p.city}</span>
                  {p.estimatedBudget && <span className="inline-flex items-center gap-1"><IndianRupee className="h-3.5 w-3.5 text-emerald-600" /> Est. Budget: ₹{p.estimatedBudget.toLocaleString('en-IN')}</span>}
                  {p.timeline && <span>Timeline: {p.timeline}</span>}
                </div>

                {p.quotations?.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <div className="text-xs font-bold text-slate-600">Contractor Quotations:</div>
                    {p.quotations.map((q) => (
                      <div key={q._id} className="rounded-xl bg-slate-50 p-3 text-xs">
                        <div className="flex justify-between font-bold text-brand-navy">
                          <span>{q.contractorName}</span>
                          <span>Total Quote: ₹{q.estimatedAmount.toLocaleString('en-IN')}</span>
                        </div>
                        {(q.labourEstimate || q.materialEstimate) && (
                          <div className="mt-1 text-slate-600">
                            Labour: {q.labourEstimate ? `₹${q.labourEstimate}` : 'Included'} • Material: {q.materialEstimate ? `₹${q.materialEstimate}` : 'Separate'}
                          </div>
                        )}
                        {q.message && <p className="mt-1 text-slate-600">{q.message}</p>}
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setQuoteTarget(quoteTarget === p._id ? null : p._id)}
                  className="btn-secondary py-1.5 text-xs"
                >
                  Contractor: Submit Quotation
                </button>

                {quoteTarget === p._id && (
                  <form onSubmit={handleSubmitQuote} className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input required placeholder="Contractor / Firm Name" value={quoteForm.contractorName} onChange={(e) => setQuoteForm({ ...quoteForm, contractorName: e.target.value })} className="input-field text-xs" />
                      <input required placeholder="Contractor Phone" value={quoteForm.contractorPhone} onChange={(e) => setQuoteForm({ ...quoteForm, contractorPhone: e.target.value })} className="input-field text-xs" />
                      <input required type="number" placeholder="Total Estimate (₹)" value={quoteForm.estimatedAmount} onChange={(e) => setQuoteForm({ ...quoteForm, estimatedAmount: e.target.value })} className="input-field text-xs" />
                      <input type="number" placeholder="Labour Estimate (₹ optional)" value={quoteForm.labourEstimate} onChange={(e) => setQuoteForm({ ...quoteForm, labourEstimate: e.target.value })} className="input-field text-xs" />
                      <input type="number" placeholder="Material Estimate (₹ optional)" value={quoteForm.materialEstimate} onChange={(e) => setQuoteForm({ ...quoteForm, materialEstimate: e.target.value })} className="input-field text-xs" />
                      <input placeholder="Timeline Note" value={quoteForm.timelineNote} onChange={(e) => setQuoteForm({ ...quoteForm, timelineNote: e.target.value })} className="input-field text-xs" />
                    </div>
                    <textarea rows={2} placeholder="Scope notes & inspection details" value={quoteForm.message} onChange={(e) => setQuoteForm({ ...quoteForm, message: e.target.value })} className="input-field text-xs" />
                    <button type="submit" className="btn-primary py-2 text-xs">Send Quotation</button>
                  </form>
                )}
              </div>
            ))
          )}
        </div>

        {/* Registered Contractors Directory */}
        <div className="space-y-4 lg:col-span-4">
          <h2 className="text-lg font-bold text-brand-navy">Local Contractors</h2>
          {contractors.map((b) => (
            <div key={b._id} className="card-surface space-y-2 p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-bold text-brand-navy text-sm">
                  <Building2 className="h-4 w-4 text-amber-700" /> {b.businessName}
                </span>
              </div>
              <p className="text-xs text-slate-600">{b.description}</p>
              <div className="text-xs text-slate-500">{b.locality}, {b.city}</div>
              {b.phone && (
                <a href={buildTelLink(b.phone)} className="btn-call w-full justify-center py-2 text-xs">
                  <Phone className="h-3.5 w-3.5" /> Call Contractor
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
