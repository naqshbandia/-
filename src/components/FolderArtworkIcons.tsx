import React, { useId } from 'react';

interface IconProps {
  className?: string;
}

/**
 * HD 3D PC / File Manager Golden Folder Icon with Studio Recording Microphone Emblem
 * Used for Bayanat Audio Library & all individual Bayan archive folders.
 */
export const PcFolderIcon: React.FC<
  IconProps & { variant?: 'primary' | 'archive' }
> = ({ className = 'w-14 h-14', variant = 'primary' }) => {
  const uid = useId().replace(/:/g, '');
  const backId = `kdf-fback-${uid}`;
  const frontId = `kdf-ffront-${uid}`;
  const sheenId = `kdf-fsheen-${uid}`;
  const sheetId = `kdf-fsheet-${uid}`;
  const badgeId = `kdf-fbadge-${uid}`;
  const micBodyId = `kdf-fmic-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} drop-shadow-[0_5px_9px_rgba(0,0,0,0.24)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={backId} x1="8" y1="8" x2="54" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={variant === 'archive' ? '#fbbf24' : '#fcd34d'} />
          <stop offset="55%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id={frontId} x1="6" y1="18" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="22%" stopColor="#fde047" />
          <stop offset="62%" stopColor="#facc15" />
          <stop offset="90%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={sheenId} x1="10" y1="20" x2="46" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        <linearGradient id={sheetId} x1="16" y1="11" x2="46" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ecfdf5" />
        </linearGradient>
        <radialGradient id={badgeId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="65%" stopColor="#047857" />
          <stop offset="100%" stopColor="#022c22" />
        </radialGradient>
        <linearGradient id={micBodyId} x1="41" y1="33" x2="50" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>

      {/* Soft grounded ambient shadow */}
      <ellipse cx="31.5" cy="57.2" rx="24.5" ry="3.6" fill="rgba(0,0,0,0.18)" />

      {/* Folder Back Shell + Classic Windows Tab */}
      <path
        d="M5.5 14.5C5.5 11.4624 7.96243 9 11 9H23.6C25.25 9 26.8 9.78 27.78 11.1L30.2 14.35C30.82 15.18 31.8 15.66 32.84 15.66H52.5C55.5376 15.66 58 18.1224 58 21.16V48.2C58 51.2376 55.5376 53.7 52.5 53.7H11C7.96243 53.7 5.5 51.2376 5.5 48.2V14.5Z"
        fill={`url(#${backId})`}
        stroke="#78350f"
        strokeWidth="1.2"
      />
      {/* Back Tab Highlight Edge */}
      <path
        d="M9 11.2H23.2C24.3 11.2 25.3 11.7 25.95 12.6L28.8 16.4C29.4 17.2 30.3 17.6 31.3 17.6H53.5"
        stroke="#fef3c7"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Secondary Cream Sheet Behind Main Sheet (Extra HD Depth) */}
      <rect
        x="15.5"
        y="12.5"
        width="34"
        height="17"
        rx="2.6"
        fill="#fefce8"
        stroke="#fde68a"
        strokeWidth="0.9"
        transform="rotate(-1.5 32 21)"
      />

      {/* Primary Peeking White Document Sheet */}
      <rect
        x="13"
        y="14.5"
        width="36"
        height="18"
        rx="2.8"
        fill={`url(#${sheetId})`}
        stroke="#a7f3d0"
        strokeWidth="1"
      />
      <rect x="17.5" y="18" width="18" height="2.1" rx="1.05" fill="#059669" opacity="0.75" />
      <rect x="17.5" y="21.8" width="12.5" height="1.8" rx="0.9" fill="#10b981" opacity="0.45" />

      {/* Front Glossy 3D Golden PC Folder Flap */}
      <path
        d="M3.8 25.2C3.8 22.3 6.15 19.95 9.05 19.95H23.2C24.65 19.95 26.02 20.62 26.9 21.78L28.75 24.15H54.45C57.35 24.15 59.7 26.5 59.7 29.4L57.7 48.9C57.38 51.9 54.86 54.2 51.84 54.2H11.66C8.64 54.2 6.12 51.9 5.8 48.9L3.8 25.2Z"
        fill={`url(#${frontId})`}
        stroke="#92400e"
        strokeWidth="1.25"
      />

      {/* Specular Glass Sheen on Upper-Left Flap */}
      <path
        d="M6.2 24.8C6.2 22.9 7.75 21.35 9.65 21.35H22.8C23.85 21.35 24.82 21.84 25.45 22.68L27.45 25.3H54.1C55.9 25.3 57.35 26.75 57.35 28.55L57 32.2C44 29.8 23 32.5 7 38.5L6.2 24.8Z"
        fill={`url(#${sheenId})`}
      />

      {/* Crisp Top Rim Catchlight */}
      <path
        d="M7.6 22.8H22.9C24 22.8 25 23.3 25.65 24.15L27.4 26.4H54.6"
        stroke="#ffffff"
        strokeWidth="1.45"
        strokeLinecap="round"
        opacity="0.88"
      />

      {/* Bottom Bevel Shadow Groove */}
      <path
        d="M8.5 51.6H54.8"
        stroke="#78350f"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.35"
      />

      {/* Subtle Embossed Folder Lines on Left Side */}
      <rect x="11.5" y="34.5" width="16" height="2.4" rx="1.2" fill="#92400e" opacity="0.24" />
      <rect x="11.5" y="39.5" width="11.5" height="2.1" rx="1.05" fill="#92400e" opacity="0.18" />

      {/* HD Recording Microphone Medallion Badge (Bottom-Right) */}
      <circle
        cx="46.5"
        cy="42.5"
        r="12.5"
        fill={`url(#${badgeId})`}
        stroke="#fef08a"
        strokeWidth="2"
      />
      {/* Subtle Inner Gold Halo Ring */}
      <circle
        cx="46.5"
        cy="42.5"
        r="10.4"
        stroke="#34d399"
        strokeWidth="0.8"
        opacity="0.65"
      />

      {/* Sound Waves Flanking the Mic */}
      <path
        d="M38.2 38.2C37.2 39.6 37.2 41.6 38.2 43"
        stroke="#fde047"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M54.8 38.2C55.8 39.6 55.8 41.6 54.8 43"
        stroke="#fde047"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* HD Studio Condenser Recording Microphone */}
      {/* Mic Capsule Head */}
      <rect
        x="43"
        y="33.4"
        width="7"
        height="11.2"
        rx="3.5"
        fill={`url(#${micBodyId})`}
        stroke="#0f172a"
        strokeWidth="0.7"
      />
      {/* Acoustic Grille Slots on Capsule */}
      <line x1="44.4" y1="36.2" x2="48.6" y2="36.2" stroke="#475569" strokeWidth="1" strokeLinecap="round" />
      <line x1="44.4" y1="38.2" x2="48.6" y2="38.2" stroke="#475569" strokeWidth="1" strokeLinecap="round" />
      {/* Gold Collar Ring */}
      <rect x="42.9" y="39.8" width="7.2" height="1.6" rx="0.6" fill="#facc15" />
      {/* Recording Red Indicator Dot */}
      <circle cx="49.7" cy="34.6" r="1.5" fill="#ef4444" stroke="#ffffff" strokeWidth="0.6" />

      {/* Mic U-Bracket Yoke */}
      <path
        d="M40.8 40.5V41.8C40.8 44.95 43.35 47.4 46.5 47.4C49.65 47.4 52.2 44.95 52.2 41.8V40.5"
        stroke="#fde047"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Mic Stem & Heavy Base */}
      <line x1="46.5" y1="47.4" x2="46.5" y2="50.7" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
      <line x1="42.8" y1="50.9" x2="50.2" y2="50.9" stroke="#fef08a" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Stacked Colorful Islamic Library Books Icon (for Books Library PDF)
 */
export const ColorfulBooksLibraryIcon: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => {
  const uid = useId().replace(/:/g, '');
  const gGreen = `kdf-bg-${uid}`;
  const gRed = `kdf-br-${uid}`;
  const gBlue = `kdf-bb-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} drop-shadow-[0_4px_8px_rgba(0,0,0,0.22)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gBlue} x1="8" y1="36" x2="54" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id={gRed} x1="12" y1="22" x2="54" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f43f5e" />
          <stop offset="100%" stopColor="#be123c" />
        </linearGradient>
        <linearGradient id={gGreen} x1="10" y1="10" x2="48" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#065f46" />
        </linearGradient>
      </defs>

      <ellipse cx="32" cy="57" rx="23" ry="3.5" fill="rgba(0,0,0,0.16)" />

      {/* Bottom Sapphire Blue Book */}
      <rect x="8" y="39" width="46" height="13" rx="3" fill={`url(#${gBlue})`} stroke="#1e3a8a" strokeWidth="1.2" />
      <rect x="13" y="41.5" width="38" height="8" rx="1.5" fill="#fef9c3" />
      <line x1="17" y1="44.2" x2="46" y2="44.2" stroke="#cbd5e1" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="17" y1="47" x2="41" y2="47" stroke="#cbd5e1" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="8" y="39" width="7" height="13" rx="2" fill="#1e40af" />
      <rect x="9.5" y="42" width="4" height="2" rx="1" fill="#fde047" />
      <rect x="9.5" y="47" width="4" height="2" rx="1" fill="#fde047" />

      {/* Middle Ruby Crimson Book (slightly offset) */}
      <rect x="12" y="25.5" width="44" height="13" rx="3" fill={`url(#${gRed})`} stroke="#9f1239" strokeWidth="1.2" />
      <rect x="15" y="28" width="35" height="8" rx="1.5" fill="#fffbeb" />
      <line x1="19" y1="30.8" x2="45" y2="30.8" stroke="#e2e8f0" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="19" y1="33.4" x2="39" y2="33.4" stroke="#e2e8f0" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="49" y="25.5" width="7" height="13" rx="2" fill="#9f1239" />
      <rect x="50.5" y="28.5" width="4" height="2" rx="1" fill="#fde047" />
      <rect x="50.5" y="33.5" width="4" height="2" rx="1" fill="#fde047" />

      {/* Top Emerald Islamic Hardcover Book (tilted slightly for 3D library charm) */}
      <g transform="rotate(-4 30 18)">
        <rect x="9" y="11" width="43" height="14" rx="3.2" fill={`url(#${gGreen})`} stroke="#064e3b" strokeWidth="1.2" />
        <rect x="9" y="11" width="8.5" height="14" rx="2" fill="#064e3b" />
        <rect x="11" y="13.8" width="4.5" height="2" rx="1" fill="#facc15" />
        <rect x="11" y="20" width="4.5" height="2" rx="1" fill="#facc15" />
        {/* Cream pages */}
        <rect x="17.5" y="13.5" width="32" height="9" rx="1.5" fill="#fffdf5" />
        <line x1="21" y1="16.5" x2="45" y2="16.5" stroke="#d1fae5" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="21" y1="19.5" x2="40" y2="19.5" stroke="#d1fae5" strokeWidth="1.5" strokeLinecap="round" />
        {/* Red silk ribbon bookmark hanging down */}
        <path d="M27 23.5V31.5L29.5 29.3L32 31.5V23.5H27Z" fill="#ef4444" stroke="#991b1b" strokeWidth="0.7" />
      </g>

      {/* Gold sparkle accent */}
      <path d="M53 10L54.4 13.4L57.8 14.8L54.4 16.2L53 19.6L51.6 16.2L48.2 14.8L51.6 13.4L53 10Z" fill="#facc15" />
    </svg>
  );
};

/**
 * Vivid Announcement / Ishteharat Poster + Megaphone Icon
 */
export const ColorfulIshteharatIcon: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => {
  const uid = useId().replace(/:/g, '');
  const posterId = `kdf-ip-${uid}`;
  const hornId = `kdf-ih-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} drop-shadow-[0_4px_8px_rgba(0,0,0,0.22)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={posterId} x1="8" y1="8" x2="42" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="100%" stopColor="#fef3c7" />
        </linearGradient>
        <linearGradient id={hornId} x1="30" y1="24" x2="58" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="50%" stopColor="#e11d48" />
          <stop offset="100%" stopColor="#be123c" />
        </linearGradient>
      </defs>

      <ellipse cx="31" cy="57" rx="22" ry="3.3" fill="rgba(0,0,0,0.16)" />

      {/* Poster Board */}
      <rect
        x="8"
        y="9"
        width="36"
        height="44"
        rx="5"
        fill={`url(#${posterId})`}
        stroke="#d97706"
        strokeWidth="1.6"
      />
      {/* Top Emerald-Gold Header Strip on Poster */}
      <rect x="8" y="9" width="36" height="11" rx="4.5" fill="#065f46" />
      <rect x="13" y="13" width="18" height="3" rx="1.5" fill="#fde047" />
      {/* Mini colorful graphic block */}
      <rect x="13" y="23.5" width="26" height="11" rx="2.5" fill="#a7f3d0" stroke="#10b981" strokeWidth="1" />
      <circle cx="19" cy="29" r="3" fill="#f59e0b" />
      <path d="M23 32L28 26.5L32 30.5L35 28L38 32H23Z" fill="#059669" />
      {/* Urdu lines */}
      <rect x="13" y="38" width="22" height="2.6" rx="1.3" fill="#065f46" opacity="0.8" />
      <rect x="13" y="43.5" width="16" height="2.6" rx="1.3" fill="#b45309" opacity="0.65" />

      {/* Gold Pin at Top */}
      <circle cx="26" cy="9.5" r="3" fill="#ef4444" stroke="#fef08a" strokeWidth="1.3" />

      {/* Colorful Megaphone / Announcement Speaker Overlapping */}
      <g transform="rotate(-12 46 39)">
        <rect x="38" y="42" width="5" height="9.5" rx="2" fill="#f59e0b" stroke="#92400e" strokeWidth="1" />
        <path
          d="M32 35.5L51 27.5V48.5L32 40.5V35.5Z"
          fill={`url(#${hornId})`}
          stroke="#ffe4e6"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <ellipse cx="51" cy="38" rx="3" ry="10.5" fill="#fda4af" stroke="#be123c" strokeWidth="1.2" />
        <rect x="28.5" y="34" width="6" height="8" rx="2.5" fill="#facc15" stroke="#92400e" strokeWidth="1" />
      </g>

      {/* Sound burst rays */}
      <path d="M55 24L59 21" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M57 32H61.5" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M55 40L59.5 43" stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Large Vibrant Auto Namaz Silent (DND) Icon
 * Features an emerald mosque/crescent glow dome background + glowing golden bell + bold coral-red mute slash!
 */
export const ColorfulAutoSilentIcon: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => {
  const uid = useId().replace(/:/g, '');
  const shieldBg = `kdf-asbg-${uid}`;
  const bellGrad = `kdf-asbell-${uid}`;
  const slashGrad = `kdf-asslash-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} drop-shadow-[0_4px_10px_rgba(0,0,0,0.25)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={shieldBg} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="55%" stopColor="#047857" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
        <linearGradient id={bellGrad} x1="22" y1="16" x2="44" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id={slashGrad} x1="14" y1="14" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#dc2626" />
        </linearGradient>
      </defs>

      <ellipse cx="32" cy="58" rx="22" ry="3.2" fill="rgba(0,0,0,0.16)" />

      {/* Vibrant Emerald Rounded Tile with Gold Rim */}
      <rect
        x="8"
        y="7"
        width="48"
        height="48"
        rx="15"
        fill={`url(#${shieldBg})`}
        stroke="#facc15"
        strokeWidth="2.2"
      />

      {/* Glowing Crescent top-left */}
      <path
        d="M19.5 14C17.2 14.5 15.8 16.9 16.5 19.2C17.1 21.1 19 22.2 21 21.8C19.6 21.3 18.6 19.9 18.6 18.3C18.6 16.5 19.8 15 21.4 14.4C20.8 14 20.1 13.9 19.5 14Z"
        fill="#6ee7b7"
      />

      {/* Golden Mosque Bell Silhouette */}
      <path
        d="M32 15C33.4 15 34.5 16.1 34.5 17.5V18.3C40.4 19.4 44.5 24.4 44.5 30.8V37.6L47.8 41.2C48.5 42 47.9 43.3 46.8 43.3H17.2C16.1 43.3 15.5 42 16.2 41.2L19.5 37.6V30.8C19.5 24.4 23.6 19.4 29.5 18.3V17.5C29.5 16.1 30.6 15 32 15Z"
        fill={`url(#${bellGrad})`}
        stroke="#78350f"
        strokeWidth="1.2"
      />
      {/* Bell clapper */}
      <path d="M28 43.5C28.4 46 30.1 47.6 32 47.6C33.9 47.6 35.6 46 36 43.5H28Z" fill="#fde047" />

      {/* Bold Coral-Red Mute Slash Badge */}
      <line x1="15" y1="47" x2="49" y2="15" stroke="#ffffff" strokeWidth="6.4" strokeLinecap="round" />
      <line x1="15" y1="47" x2="49" y2="15" stroke={`url(#${slashGrad})`} strokeWidth="4.2" strokeLinecap="round" />

      {/* Bright green active status dot */}
      <circle cx="49" cy="46" r="6" fill="#00ff99" stroke="#064e3b" strokeWidth="2" />
    </svg>
  );
};

/**
 * Colorful WhatsApp Groups 3D Icon
 */
export const ColorfulWhatsAppIcon: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `kdf-wa-${uid}`;
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} drop-shadow-[0_4px_8px_rgba(0,0,0,0.2)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="10" y1="8" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="50%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="57" rx="20" ry="3.2" fill="rgba(0,0,0,0.16)" />
      <path
        d="M32 8C18.7 8 8 18.2 8 30.8C8 35.6 9.6 40.1 12.3 43.8L9.5 54.5L20.8 51.3C24.2 52.8 28 53.6 32 53.6C45.3 53.6 56 43.4 56 30.8C56 18.2 45.3 8 32 8Z"
        fill={`url(#${gradId})`}
        stroke="#ffffff"
        strokeWidth="2.4"
      />
      {/* Crisp white handset */}
      <path
        d="M25.2 21.8C24.6 20.5 23.9 20.5 23.2 20.5H21.5C20.9 20.5 19.9 20.7 19.1 21.6C18.3 22.5 16 24.6 16 29C16 33.4 19.2 37.6 19.7 38.2C20.2 38.8 26 47.9 35.1 51.4C42.6 54.3 44.1 53.7 45.7 53.5C47.3 53.3 50.8 51.4 51.5 49.4C52.2 47.4 52.2 45.7 52 45.3C51.8 44.9 51.2 44.7 50.3 44.2C49.4 43.7 45 41.6 44.2 41.3C43.4 41 42.8 40.9 42.2 41.8C41.6 42.7 39.9 44.7 39.4 45.3C38.9 45.9 38.4 46 37.5 45.5C36.6 45 33.7 44.1 30.3 41.1C27.6 38.7 25.8 35.8 25.3 34.9C24.8 34 25.2 33.5 25.7 33C26.1 32.6 26.6 31.9 27.1 31.4C27.5 30.9 27.7 30.5 28 29.9C28.3 29.3 28.1 28.8 27.9 28.3C27.7 27.8 26 23.6 25.2 21.8Z"
        fill="#ffffff"
        transform="translate(1 0) scale(0.92)"
      />
      {/* Golden community star badge */}
      <circle cx="49" cy="15" r="6.5" fill="#facc15" stroke="#ffffff" strokeWidth="1.6" />
      <path d="M49 11.4L50 13.8L52.6 14.1L50.7 15.8L51.2 18.4L49 17.1L46.8 18.4L47.3 15.8L45.4 14.1L48 13.8L49 11.4Z" fill="#065f46" />
    </svg>
  );
};

/**
 * Colorful Donation / Sadaqah Jariyah Heart & Gold Coin Icon
 */
export const ColorfulDonationIcon: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => {
  const uid = useId().replace(/:/g, '');
  const heartId = `kdf-dh-${uid}`;
  const coinId = `kdf-dc-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} drop-shadow-[0_4px_8px_rgba(0,0,0,0.2)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={heartId} x1="12" y1="18" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#be123c" />
        </linearGradient>
        <linearGradient id={coinId} x1="22" y1="6" x2="42" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="57" rx="20" ry="3.2" fill="rgba(0,0,0,0.16)" />

      {/* Glowing Gold Coin Floating Above */}
      <circle cx="32" cy="16" r="9.5" fill={`url(#${coinId})`} stroke="#b45309" strokeWidth="1.4" />
      <circle cx="32" cy="16" r="6.5" stroke="#fffbeb" strokeWidth="1.2" strokeDasharray="2 2" />
      <path d="M33.3 12.6C31.5 12.6 30.1 14.1 30.1 16C30.1 17.9 31.5 19.4 33.3 19.4C32.2 18.8 31.6 17.5 31.6 16C31.6 14.5 32.2 13.2 33.3 12.6Z" fill="#78350f" />

      {/* Warm Emerald Cradle / Hand Accent */}
      <path
        d="M11 43C11 40 14 38 17 39.5L26 44H38L47 39.5C50 38 53 40 53 43C53 48.5 44.5 54 32 54C19.5 54 11 48.5 11 43Z"
        fill="#059669"
        stroke="#064e3b"
        strokeWidth="1.3"
      />

      {/* Ruby Heart */}
      <path
        d="M32 48.5C32 48.5 16 39 16 28.8C16 24.4 19.4 21 23.6 21C26.5 21 29.1 22.5 32 25.5C34.9 22.5 37.5 21 40.4 21C44.6 21 48 24.4 48 28.8C48 39 32 48.5 32 48.5Z"
        fill={`url(#${heartId})`}
        stroke="#ffe4e6"
        strokeWidth="1.6"
      />
      <path d="M21 26.5C21.5 24.8 23 23.8 24.8 24" stroke="#ffe4e6" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Colorful Pak Mobile Safety Shield Icon (Blocks Adult Ads & Harmful Sites)
 */
export const ColorfulSafeMobileIcon: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => {
  const uid = useId().replace(/:/g, '');
  const shieldId = `kdf-sm-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} drop-shadow-[0_4px_8px_rgba(0,0,0,0.22)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={shieldId} x1="12" y1="7" x2="52" y2="57" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="50%" stopColor="#059669" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="58" rx="18" ry="3" fill="rgba(0,0,0,0.16)" />

      {/* Outer Gold & Emerald Shield */}
      <path
        d="M32 6L53 14.5V30.5C53 43.2 44 52.8 32 57.5C20 52.8 11 43.2 11 30.5V14.5L32 6Z"
        fill={`url(#${shieldId})`}
        stroke="#facc15"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M32 11.5L47.5 18V30.2C47.5 40.1 40.8 47.6 32 51.5C23.2 47.6 16.5 40.1 16.5 30.2V18L32 11.5Z"
        fill="#064e3b"
        opacity="0.35"
      />
      {/* Bright White/Gold Checkmark inside Shield */}
      <path
        d="M23.5 31.8L29.5 37.8L41.5 24.8"
        stroke="#fef08a"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Small gold lock sparkle */}
      <circle cx="48" cy="14" r="5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
    </svg>
  );
};

/**
 * Mosque Dome Artwork (for تعارف خانقاہ button)
 */
export const ColorfulKhanqahIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => {
  const uid = useId().replace(/:/g, '');
  const domeId = `kdf-kh-${uid}`;
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={domeId} x1="16" y1="14" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
      </defs>
      {/* Left & Right Minarets */}
      <rect x="9" y="25" width="7" height="31" rx="2" fill="#34d399" stroke="#facc15" strokeWidth="1.2" />
      <path d="M9 25L12.5 18L16 25H9Z" fill="#facc15" />
      <rect x="48" y="25" width="7" height="31" rx="2" fill="#34d399" stroke="#facc15" strokeWidth="1.2" />
      <path d="M48 25L51.5 18L55 25H48Z" fill="#facc15" />

      {/* Central Golden Mosque Dome */}
      <path
        d="M32 10C32 10 19 20 19 32H45C45 20 32 10 32 10Z"
        fill={`url(#${domeId})`}
        stroke="#fef9c3"
        strokeWidth="1.4"
      />
      <rect x="31" y="5" width="2" height="6" fill="#fef08a" />
      <circle cx="32" cy="5.5" r="2.2" fill="#fde047" />
      {/* Base Hall */}
      <rect x="16" y="32" width="32" height="24" rx="3" fill="#ecfdf5" stroke="#10b981" strokeWidth="1.4" />
      {/* Arch Door */}
      <path d="M26 56V42C26 38.7 28.7 36 32 36C35.3 36 38 38.7 38 42V56H26Z" fill="#065f46" stroke="#facc15" strokeWidth="1.3" />
    </svg>
  );
};

/**
 * Open Illuminated Book / Rehal Artwork (for تعارف شیخ button)
 */
export const ColorfulSheikhBookIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Rehal stand legs */}
      <path d="M18 48L29 38H35L46 48" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Book Cover */}
      <path d="M8 21C8 19 9.8 17.5 11.8 17.8L32 21L52.2 17.8C54.2 17.5 56 19 56 21V41C56 42.8 54.4 44.2 52.6 44L32 41.2L11.4 44C9.6 44.2 8 42.8 8 41V21Z" fill="#10b981" stroke="#fde047" strokeWidth="1.8" />
      {/* Pages */}
      <path d="M11.5 21L31.5 23.8V39.5L11.5 41V21Z" fill="#fffbeb" />
      <path d="M52.5 21L32.5 23.8V39.5L52.5 41V21Z" fill="#fef3c7" />
      <line x1="16" y1="26.5" x2="27" y2="27.8" stroke="#059669" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="16" y1="31.5" x2="27" y2="32.5" stroke="#059669" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="37" y1="27.8" x2="48" y2="26.5" stroke="#b45309" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="37" y1="32.5" x2="48" y2="31.5" stroke="#b45309" strokeWidth="1.6" strokeLinecap="round" />
      {/* Gold star */}
      <circle cx="32" cy="13" r="4" fill="#fde047" />
    </svg>
  );
};

/**
 * Footer Icons: Terms Document, Privacy Shield-Lock, Contact Handset
 */
export const ColorfulTermsIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <rect x="13" y="8" width="36" height="46" rx="5" fill="#fffbeb" stroke="#facc15" strokeWidth="2" />
    <rect x="20" y="16" width="22" height="3.2" rx="1.6" fill="#059669" />
    <rect x="20" y="24" width="22" height="2.8" rx="1.4" fill="#94a3b8" />
    <rect x="20" y="31" width="16" height="2.8" rx="1.4" fill="#94a3b8" />
    <circle cx="44" cy="44" r="10" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
    <path d="M40 44.2L43 47.2L48.5 41.2" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ColorfulPrivacyIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <path
      d="M32 7L51 14.5V30C51 42 42.8 51.2 32 56C21.2 51.2 13 42 13 30V14.5L32 7Z"
      fill="#0ea5e9"
      stroke="#fde047"
      strokeWidth="2.2"
    />
    <rect x="23.5" y="29" width="17" height="14" rx="3" fill="#facc15" stroke="#78350f" strokeWidth="1.2" />
    <path d="M26.5 29V24.5C26.5 21.5 29 19 32 19C35 19 37.5 21.5 37.5 24.5V29" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="32" cy="36" r="2" fill="#064e3b" />
  </svg>
);

export const ColorfulContactIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="23" fill="#22c55e" stroke="#fde047" strokeWidth="2.2" />
    <path
      d="M24 20.5L27.5 26L25 28.8C26.7 32.3 29.7 35.3 33.2 37L36 34.5L41.5 38L39.5 42C38.5 43.2 36.8 43.7 35.1 43.2C26.8 40.7 21.3 35.2 18.8 26.9C18.3 25.2 18.8 23.5 20 22.5L24 20.5Z"
      fill="#ffffff"
      transform="translate(2 1)"
    />
    <path d="M40 17C43.5 17.8 46.2 20.5 47 24" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M39 22C41 22.5 42.5 24 43 26" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);
