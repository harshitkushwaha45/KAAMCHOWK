import { BRAND_CONFIG } from '../config/brand';

/**
 * KaamChowk Brand Logo:
 * Combines a local discovery location pin with community/work connection nodes.
 * Works cleanly across Navbar, Mobile headers, Favicon, and Future Apps.
 */
export function BrandLogo({ size = 'md', showTagline = false, darkBg = false }) {
  const dims =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        className={`${dims} shrink-0`}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          width="64"
          height="64"
          rx="16"
          fill={darkBg ? '#EA580C' : BRAND_CONFIG.colors.navy}
        />
        <path
          d="M32 10C22.059 10 14 18.059 14 28C14 40.5 32 54 32 54C32 54 50 40.5 50 28C50 18.059 41.941 10 32 10Z"
          fill={darkBg ? '#FFFFFF' : BRAND_CONFIG.colors.primary}
        />
        <circle
          cx="32"
          cy="27"
          r="5.5"
          fill={darkBg ? BRAND_CONFIG.colors.primary : '#FFFFFF'}
        />
        <circle
          cx="22.5"
          cy="30.5"
          r="2.8"
          fill={darkBg ? '#0F172A' : '#FED7AA'}
        />
        <circle
          cx="41.5"
          cy="30.5"
          r="2.8"
          fill={darkBg ? '#0F172A' : '#FED7AA'}
        />
        <path
          d="M25.5 29.5L27.8 28M36.2 28L38.5 29.5"
          stroke={darkBg ? '#0F172A' : '#FFFFFF'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`${textSize} font-extrabold tracking-tight ${
            darkBg ? 'text-white' : 'text-brand-navy'
          }`}
        >
          KAAM<span className="text-brand-saffron">CHOWK</span>
        </span>
        {showTagline && (
          <span
            className={`mt-0.5 text-[11px] font-medium ${
              darkBg ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            {BRAND_CONFIG.primaryTagline}
          </span>
        )}
      </div>
    </div>
  );
}
