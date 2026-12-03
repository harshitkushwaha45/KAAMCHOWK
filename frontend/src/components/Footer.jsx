import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import { useLanguage } from '../context/LanguageContext';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { isHindi } = useLanguage();

  return (
    <footer className="border-t border-slate-200 bg-brand-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo size="md" showTagline darkBg />
            <p className="text-sm leading-relaxed text-slate-400">
              {isHindi
                ? 'भारत के टियर-2 और टियर-3 शहरों के लिए भरोसेमंद स्थानीय सेवा प्लेटफॉर्म। सीधे कॉल या व्हाट्सएप से जुड़ें।'
                : 'Hyperlocal digital marketplace built for India’s Tier-2 & Tier-3 cities. Discover nearby skilled professionals and connect directly.'}
            </p>
            <div className="flex flex-col gap-1.5 text-xs text-slate-400">
              <span className="inline-flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-brand-saffron" />
                {BRAND_CONFIG.supportPhone}
              </span>
              <span className="inline-flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-brand-saffron" />
                {BRAND_CONFIG.supportEmail}
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white">Marketplace</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/search" className="hover:text-white">Find Nearby Workers</Link></li>
              <li><Link to="/categories" className="hover:text-white">All Service Categories</Link></li>
              <li><Link to="/projects" className="hover:text-white">Construction Projects</Link></li>
              <li><Link to="/rfq" className="hover:text-white">Manufacturing & Fabrication RFQ</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white">For Workers & Partners</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/worker/register" className="hover:text-white">Register as a Worker (Free)</Link></li>
              <li><Link to="/worker/manage" className="hover:text-white">Worker Self-Update Portal</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white">How KaamChowk Works</Link></li>
              <li><Link to="/contact" className="hover:text-white">Field Representative Partnerships</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white">Company & Trust</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/about" className="hover:text-white">About KaamChowk</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact & Support</Link></li>
              <li><Link to="/privacy" className="hover:text-white">Privacy & Consent Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white">Terms & Conditions</Link></li>
            </ul>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
              <MapPin className="h-3.5 w-3.5 text-brand-saffron" />
              Indore • Jaipur • Lucknow • Nagpur • Varanasi
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} {BRAND_CONFIG.name}. {BRAND_CONFIG.primaryTagline}</p>
          <p>Customers use technology to discover workers. Workers receive direct calls without tech barriers.</p>
        </div>
      </div>
    </footer>
  );
}
