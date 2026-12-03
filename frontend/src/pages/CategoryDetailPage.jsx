import { ArrowLeft, ArrowRight, CheckCircle2, FileSpreadsheet, HardHat, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SearchWidget } from '../components/SearchWidget';
import { BRAND_CONFIG } from '../config/brand';
import { useLanguage } from '../context/LanguageContext';
import { useCatalogData } from '../hooks/useCatalogData';
import { api } from '../services/api';
import { CATEGORY_GROUP_META, getCategoryIcon } from '../utils/iconMap';

export function CategoryDetailPage() {
  const { slug } = useParams();
  const { isHindi } = useLanguage();
  const { categories, cities } = useCatalogData();
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/categories/${slug}`)
      .then((res) => setCategory(res.data.category))
      .catch(() => setCategory(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-14">
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!category) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-brand-navy">Category Not Found</h1>
        <Link to="/categories" className="btn-primary mt-5">
          Back to All Categories
        </Link>
      </div>
    );
  }

  const Icon = getCategoryIcon(category.iconName);
  const groupMeta = CATEGORY_GROUP_META[category.group];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/categories"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand-navy"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All Service Categories
      </Link>

      <div className="card-surface mt-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-saffron">
              <Icon className="h-7 w-7" />
            </div>
            <div>
              <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-bold ${groupMeta?.badge}`}>
                {isHindi ? groupMeta?.labelHi : groupMeta?.label}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-brand-navy sm:text-3xl">
                {isHindi && category.nameHi ? `${category.name} (${category.nameHi})` : category.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                {isHindi && category.descriptionHi ? category.descriptionHi : category.description}
              </p>
            </div>
          </div>

          <Link
            to={`/search?category=${category.slug}&city=${BRAND_CONFIG.defaultCity}`}
            className="btn-primary"
          >
            <Search className="h-4 w-4" />
            Find Nearby {category.name}
          </Link>
        </div>

        {/* Subcategories */}
        {category.subcategories?.length > 0 && (
          <div className="mt-7 border-t border-slate-100 pt-6">
            <h2 className="text-sm font-bold text-brand-navy">Common Work & Subcategories</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {category.subcategories.map((sub) => (
                <Link
                  key={sub.slug}
                  to={`/search?category=${category.slug}&city=${BRAND_CONFIG.defaultCity}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-saffron hover:text-brand-saffron"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  {sub.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Dedicated Workflow Separation for Construction & Manufacturing */}
        {category.workflowType === 'construction_quote' && (
          <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-amber-800">
                  <HardHat className="h-4 w-4" /> Construction Project Workflow
                </div>
                <p className="mt-1 text-sm text-amber-950">
                  Planning home construction, renovation, or civil work? Post your project details to receive separate labour & material quotations from local contractors.
                </p>
              </div>
              <Link to="/projects/new" className="btn-primary bg-amber-600 hover:bg-amber-700">
                Post Project Request <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}

        {category.workflowType === 'manufacturing_rfq' && (
          <div className="mt-7 rounded-2xl border border-violet-200 bg-violet-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-violet-800">
                  <FileSpreadsheet className="h-4 w-4" /> Manufacturing & Fabrication RFQ Workflow
                </div>
                <p className="mt-1 text-sm text-violet-950">
                  Need bulk gates, railings, custom sheet metal or OEM fabrication? Submit an RFQ with dimensions, material & quantity.
                </p>
              </div>
              <Link to="/rfq/new" className="btn-primary bg-violet-700 hover:bg-violet-800">
                Submit Bulk RFQ <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Direct Location Search Launcher */}
      <div className="mt-8">
        <h2 className="mb-3 text-lg font-bold text-brand-navy">
          Search Nearby {category.name} Professionals
        </h2>
        <SearchWidget
          categories={categories}
          cities={cities}
          initialCategory={category.slug}
          initialCity={BRAND_CONFIG.defaultCity}
          compact
        />
      </div>
    </div>
  );
}
