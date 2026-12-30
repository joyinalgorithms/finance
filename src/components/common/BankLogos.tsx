import React, { useEffect, useState } from 'react';
import { getBankLogoImageUrl } from '../../data/bankAssets';

interface BankLogoProps {
  id?: string;
  name?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const BankLogo: React.FC<BankLogoProps> = ({ id = '', name = '', className = '', size = 'md' }) => {
  const key = `${id} ${name}`.toLowerCase().replace(/[^a-z0-9]/g, '');
  const logoImageUrl = getBankLogoImageUrl(id, name);
  const [logoImageFailed, setLogoImageFailed] = useState(false);

  const dimensions = {
    sm: 'w-6 h-6',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
  }[size];

  useEffect(() => {
    setLogoImageFailed(false);
  }, [logoImageUrl]);

  if (logoImageUrl && !logoImageFailed) {
    return (
      <img
        src={logoImageUrl}
        alt={`${name || id} logo`}
        className={`${dimensions} shrink-0 rounded-xl bg-white object-contain p-0.5 shadow-xs ${className}`}
        onError={() => setLogoImageFailed(true)}
      />
    );
  }

  // 1. GCash Logo (Official Blue background with white G curved coin symbol)
  if (key.includes('gcash')) {
    return (
      <div className={`${dimensions} shrink-0 rounded-xl bg-[#007DFE] flex items-center justify-center p-1.5 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
          {/* Official GCash 'G' ribbon loop */}
          <path
            d="M50 12C29.01 12 12 29.01 12 50C12 70.99 29.01 88 50 88C67.5 88 82.2 76.1 86.6 60H68.8C65.2 68.9 56.4 75 50 75C36.19 75 25 63.81 25 50C25 36.19 36.19 25 50 25C58.8 25 66.4 30.7 69.2 38.8H87.1C83.2 23.3 68.2 12 50 12Z"
            fill="white"
          />
          <circle cx="50" cy="50" r="11" fill="white" />
        </svg>
      </div>
    );
  }

  // 2. Maya Logo (Official Neon-Green loop 'm' on black/dark background)
  if (key.includes('maya')) {
    return (
      <div className={`${dimensions} shrink-0 rounded-xl bg-black flex items-center justify-center p-1 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
          {/* Maya neon-green continuous glyph */}
          <path
            d="M22 68V42C22 34 28 28 36 28C42 28 47 31 50 36C53 31 58 28 64 28C72 28 78 34 78 42V68H66V43C66 39 63 37 59 37C55 37 52 39 52 43V68H40V43C40 39 37 37 33 37C29 37 26 39 26 43V68H22Z"
            fill="#00D632"
          />
          <circle cx="78" cy="24" r="6" fill="#00D632" />
        </svg>
      </div>
    );
  }

  // 3. MariBank Logo (Shopee / Sea orange icon with stylized white M wave)
  if (key.includes('maribank')) {
    return (
      <div className={`${dimensions} shrink-0 rounded-xl bg-[#FF5722] flex items-center justify-center p-1.5 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
          {/* MariBank white smooth digital wave M */}
          <path
            d="M18 72V32L36 54L50 38L64 54L82 32V72H69V50L56 64L50 58L44 64L31 50V72H18Z"
            fill="white"
          />
        </svg>
      </div>
    );
  }

  // 4. BDO Logo (Classic Navy Blue with bold BDO & Yellow underline)
  if (key.includes('bdo')) {
    return (
      <div className={`${dimensions} shrink-0 rounded-xl bg-[#003399] flex flex-col items-center justify-center p-1.5 shadow-xs ${className}`}>
        <div className="font-black text-white text-[11px] tracking-tight leading-none">
          BDO
        </div>
        <div className="w-4/5 h-[2px] bg-[#FFCC00] mt-0.5 rounded-full" />
      </div>
    );
  }

  // 5. Landbank Logo (Official Forest Green seal with golden wheat wreath)
  if (key.includes('landbank')) {
    return (
      <div className={`${dimensions} shrink-0 rounded-xl bg-[#1B5E20] flex items-center justify-center p-1 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
          <circle cx="50" cy="50" r="42" stroke="#FFD54F" strokeWidth="4" />
          <circle cx="50" cy="50" r="32" fill="#2E7D32" />
          {/* Stylized golden wheat sheaf */}
          <path d="M50 24L55 36H45L50 24Z" fill="#FFD54F" />
          <path d="M50 38L57 52H43L50 38Z" fill="#FFD54F" />
          <path d="M50 54L60 70H40L50 54Z" fill="#FFD54F" />
          <rect x="48" y="68" width="4" height="12" fill="#FFD54F" />
        </svg>
      </div>
    );
  }

  // 6. Metrobank Logo (Royal Blue diamond M)
  if (key.includes('metrobank')) {
    return (
      <div className={`${dimensions} shrink-0 rounded-xl bg-[#0D47A1] flex items-center justify-center p-1.5 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
          {/* Diamond faceted M */}
          <path d="M50 15L78 50L50 85L22 50L50 15Z" fill="#1976D2" opacity="0.4" />
          <path d="M26 65V35L42 55L50 45L58 55L74 35V65H64V48L54 60L50 55L46 60L36 48V65H26Z" fill="white" />
        </svg>
      </div>
    );
  }

  // 7. BPI Logo (Red shield with Bank of the Philippine Islands heraldic crest)
  if (key.includes('bpi')) {
    return (
      <div className={`${dimensions} shrink-0 rounded-xl bg-[#B71C1C] flex items-center justify-center p-1.5 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
          {/* Shield */}
          <path d="M50 15L80 25V55C80 72 50 88 50 88C50 88 20 72 20 55V25L50 15Z" fill="#D32F2F" />
          {/* Letters BPI */}
          <text x="50" y="58" textAnchor="middle" fill="white" fontSize="24" fontWeight="900" fontFamily="sans-serif">
            BPI
          </text>
        </svg>
      </div>
    );
  }

  // 8. GoTyme Bank Logo (Vibrant gradient green multi-ribbon diamond)
  if (key.includes('gotyme')) {
    return (
      <div className={`${dimensions} shrink-0 rounded-xl bg-[#00C853] flex items-center justify-center p-1.5 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
          {/* GoTyme overlapping loop ribbons */}
          <path d="M25 50L50 25L75 50L50 75L25 50Z" fill="#00E676" />
          <circle cx="50" cy="50" r="12" fill="white" />
          <path d="M50 38V50H62" stroke="#00C853" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  // 9. UnionBank Logo (Orange arch / sun burst)
  if (key.includes('unionbank')) {
    return (
      <div className={`${dimensions} shrink-0 rounded-xl bg-[#F57C00] flex items-center justify-center p-1.5 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
          <circle cx="50" cy="50" r="30" stroke="white" strokeWidth="8" strokeDasharray="140" strokeDashoffset="30" />
          <path d="M50 20V50H75" stroke="white" strokeWidth="6" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  // 10. Cash on Hand (Crisp Green/Mint Bank Note)
  if (key.includes('cash')) {
    return (
      <div className={`${dimensions} shrink-0 rounded-xl bg-emerald-600 flex items-center justify-center p-1.5 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
          <rect x="15" y="28" width="70" height="44" rx="4" stroke="white" strokeWidth="6" fill="#059669" />
          <circle cx="50" cy="50" r="14" stroke="white" strokeWidth="5" />
          <text x="50" y="56" textAnchor="middle" fill="white" fontSize="18" fontWeight="bold">₱</text>
        </svg>
      </div>
    );
  }

  // Default fallback bank crest
  return (
    <div className={`${dimensions} shrink-0 rounded-xl bg-zinc-800 text-white flex items-center justify-center font-bold text-xs uppercase shadow-xs ${className}`}>
      {name ? name.substring(0, 2) : 'BK'}
    </div>
  );
};
