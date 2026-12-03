import { Globe, Menu, Shield, User, Wrench, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { BrandLogo } from './BrandLogo';

export function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const { customer, worker, admin } = useAuth();
  const [open, setOpen] = useState(false);

  const navClass = ({ isActive }) =>
    `text-sm font-medium transition ${
      isActive ? 'text-brand-saffron font-semibold' : 'text-slate-700 hover:text-brand-navy'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0" onClick={() => setOpen(false)}>
          <BrandLogo size="md" showTagline />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex">
          <NavLink to="/search" className={navClass}>
            {t('nav.findWorkers')}
          </NavLink>
          <NavLink to="/categories" className={navClass}>
            {t('nav.categories')}
          </NavLink>
          <NavLink to="/projects" className={navClass}>
            {t('nav.projectsRfq')}
          </NavLink>
          <NavLink to="/how-it-works" className={navClass}>
            {t('nav.howItWorks')}
          </NavLink>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            title="Switch Language / भाषा बदलें"
          >
            <Globe className="h-3.5 w-3.5 text-brand-saffron" />
            {lang === 'en' ? 'हिन्दी' : 'English'}
          </button>

          {customer ? (
            <Link
              to="/customer/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <User className="h-3.5 w-3.5 text-brand-navy" />
              {customer.name || t('nav.dashboard')}
            </Link>
          ) : (
            <Link
              to="/login"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t('nav.customerLogin')}
            </Link>
          )}

          {worker ? (
            <Link
              to="/worker/manage"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
            >
              <Wrench className="h-3.5 w-3.5" />
              {t('nav.workerPortal')}
            </Link>
          ) : (
            <Link
              to="/worker/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-saffron px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-saffronHover"
            >
              <Wrench className="h-3.5 w-3.5" />
              {t('nav.registerWorker')}
            </Link>
          )}

          <Link
            to={admin ? '/admin/dashboard' : '/admin/login'}
            className="inline-flex items-center gap-1 rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-navy"
            title={t('nav.admin')}
          >
            <Shield className="h-4 w-4" />
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <Globe className="h-3.5 w-3.5 text-brand-saffron" />
            {lang === 'en' ? 'हिन्दी' : 'EN'}
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg border border-slate-200 p-2 text-slate-700"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3">
            <Link to="/search" onClick={() => setOpen(false)} className="rounded-lg px-2 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
              {t('nav.findWorkers')}
            </Link>
            <Link to="/categories" onClick={() => setOpen(false)} className="rounded-lg px-2 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
              {t('nav.categories')}
            </Link>
            <Link to="/projects" onClick={() => setOpen(false)} className="rounded-lg px-2 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
              {t('nav.projectsRfq')}
            </Link>
            <Link to="/how-it-works" onClick={() => setOpen(false)} className="rounded-lg px-2 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
              {t('nav.howItWorks')}
            </Link>
            <hr className="border-slate-100" />
            <Link
              to="/worker/register"
              onClick={() => setOpen(false)}
              className="btn-primary w-full justify-center"
            >
              {t('nav.registerWorker')}
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <Link
                to={customer ? '/customer/dashboard' : '/login'}
                onClick={() => setOpen(false)}
                className="btn-secondary justify-center py-2 text-xs"
              >
                {customer ? t('nav.dashboard') : t('nav.customerLogin')}
              </Link>
              <Link
                to="/worker/manage"
                onClick={() => setOpen(false)}
                className="btn-secondary justify-center py-2 text-xs"
              >
                {t('nav.workerPortal')}
              </Link>
            </div>
            <Link
              to={admin ? '/admin/dashboard' : '/admin/login'}
              onClick={() => setOpen(false)}
              className="pt-1 text-center text-xs font-medium text-slate-500"
            >
              {t('nav.admin')}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
