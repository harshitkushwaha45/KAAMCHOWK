import { Award, CheckCircle2, PhoneCall, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function VerificationBadges({ verification = {}, compact = false }) {
  const { isHindi } = useLanguage();

  const badges = [
    verification.phoneVerified && {
      key: 'phone',
      label: isHindi ? 'फोन सत्यापित' : 'Phone Verified',
      icon: PhoneCall,
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    verification.identityChecked && {
      key: 'id',
      label: isHindi ? 'पहचान जांची गई' : 'ID Checked',
      icon: ShieldCheck,
      cls: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    verification.skillDocChecked && {
      key: 'skill',
      label: isHindi ? 'कौशल प्रमाण जांचा' : 'Skill Doc Checked',
      icon: Award,
      cls: 'bg-violet-50 text-violet-700 border-violet-200',
    },
    verification.adminApproved &&
      !verification.identityChecked &&
      !verification.skillDocChecked && {
        key: 'admin',
        label: isHindi ? 'लिस्टिंग स्वीकृत' : 'Admin Approved',
        icon: CheckCircle2,
        cls: 'bg-slate-100 text-slate-700 border-slate-200',
      },
  ].filter(Boolean);

  if (badges.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map((b) => {
        const Icon = b.icon;
        return (
          <span
            key={b.key}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
              compact ? 'text-[11px]' : 'text-xs'
            } ${b.cls}`}
          >
            <Icon className="h-3 w-3 shrink-0" />
            {b.label}
          </span>
        );
      })}
    </div>
  );
}
