import { Info } from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { useLanguage } from '../context/LanguageContext';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function Layout({ children }) {
  const { isHindi } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col bg-brand-canvas text-slate-900">
      {BRAND_CONFIG.showDemoBanner && (
        <div className="bg-brand-navy px-4 py-1.5 text-center text-xs font-medium text-slate-200">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-brand-saffron" />
            {isHindi
              ? 'KaamChowk MVP सक्रिय है • नमूना सूची पर "डेमो सूची" टैग स्पष्ट दिखाया गया है।'
              : 'KaamChowk Marketplace MVP • Sample seed listings are clearly labelled "Demo Listing" — real registrations go through admin review.'}
          </span>
        </div>
      )}
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
