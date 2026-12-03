import { ArrowRight, FileSpreadsheet, HardHat, PhoneCall, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useCatalogData } from '../hooks/useCatalogData';
import { CATEGORY_GROUP_META, getCategoryIcon } from '../utils/iconMap';

export function CategoriesPage() {
  const { isHindi } = useLanguage();
  const { categories, loading } = useCatalogData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');

  const activeGroup = searchParams.get('group') || 'all';

  const filtered = useMemo(() => {
    return categories.filter((c) => {
      if (activeGroup !== 'all' && c.group !== activeGroup) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          (c.nameHi || '').toLowerCase().includes(q) ||
          (c.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [categories, activeGroup, query]);

  const workflowBadge = (wf) => {
    if (wf === 'construction_quote') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
          <HardHat className="h-3 w-3" /> Project Quote
        </span>
      );
    }
    if (wf === 'manufacturing_rfq') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
          <FileSpreadsheet className="h-3 w-3" /> RFQ Workflow
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
        <PhoneCall className="h-3 w-3" /> Direct Contact
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-navy">
            {isHindi ? 'सभी सेवा श्रेणियां' : 'All Service Categories'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isHindi
              ? 'घरेलू सेवाओं से लेकर निर्माण और औद्योगिक निर्माण तक — 6 प्रमुख वर्ग।'
              : 'Household services, construction specialists, vehicle/appliance repairs, fabrication & industrial services.'}
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter services (e.g. Plumber, Welder)..."
            className="input-field pl-9"
          />
        </div>
      </div>

      {/* Group Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSearchParams({})}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            activeGroup === 'all'
              ? 'bg-brand-navy text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          All ({categories.length})
        </button>
        {Object.entries(CATEGORY_GROUP_META).map(([key, meta]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSearchParams({ group: key })}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              activeGroup === key
                ? 'bg-brand-saffron text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isHindi ? meta.labelHi : meta.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cat) => {
            const Icon = getCategoryIcon(cat.iconName);
            const gMeta = CATEGORY_GROUP_META[cat.group];
            return (
              <Link
                key={cat.slug}
                to={`/categories/${cat.slug}`}
                className="card-surface group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-brand-saffron/60 hover:shadow-elevated"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-brand-saffron group-hover:bg-brand-saffron group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    {workflowBadge(cat.workflowType)}
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-brand-navy group-hover:text-brand-saffron">
                    {isHindi && cat.nameHi ? cat.nameHi : cat.name}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {isHindi && cat.descriptionHi ? cat.descriptionHi : cat.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-slate-500">{gMeta?.label}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-brand-saffron">
                    {cat.workerCount > 0 ? `${cat.workerCount} workers` : 'Explore'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
