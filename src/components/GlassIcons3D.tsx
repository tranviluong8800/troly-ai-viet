import React from "react";
import { motion } from "motion/react";

interface IconProps {
  size?: number;
  className?: string;
  glass3DEffects?: boolean;
  active?: boolean;
}

export const GlassMic3DIcon: React.FC<IconProps> = ({ size = 28, className = "", glass3DEffects = true }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="mic3dCapsule" x1="18" y1="6" x2="46" y2="42" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="45%" stopColor="#818CF8" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
      <linearGradient id="mic3dHighlight" x1="23" y1="9" x2="31" y2="29" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.1" />
      </linearGradient>
      <linearGradient id="mic3dCradle" x1="14" y1="26" x2="50" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F8FAFC" />
        <stop offset="50%" stopColor="#93C5FD" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
    </defs>
    {glass3DEffects && (
      <ellipse cx="32" cy="57" rx="16" ry="3.8" fill="rgba(56,189,248,0.42)" />
    )}
    <rect
      x="21.5"
      y="7"
      width="21"
      height="31"
      rx="10.5"
      fill="url(#mic3dCapsule)"
      stroke="rgba(255,255,255,0.88)"
      strokeWidth="1.6"
    />
    <rect x="24.5" y="10" width="5.5" height="17" rx="2.75" fill="url(#mic3dHighlight)" />
    <path d="M25 22H39M25 27H39" stroke="rgba(255,255,255,0.65)" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M14.5 28C14.5 37.665 22.335 45.5 32 45.5C41.665 45.5 49.5 37.665 49.5 28"
      stroke="url(#mic3dCradle)"
      strokeWidth="4.4"
      strokeLinecap="round"
    />
    <path
      d="M32 45.5V54.5M22.5 54.5H41.5"
      stroke="url(#mic3dCradle)"
      strokeWidth="4.4"
      strokeLinecap="round"
    />
  </svg>
);

export const GlassMicOff3DIcon: React.FC<IconProps> = ({ size = 28, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="micOffCapsule" x1="20" y1="8" x2="44" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDA4AF" />
        <stop offset="55%" stopColor="#F43F5E" />
        <stop offset="100%" stopColor="#9F1239" />
      </linearGradient>
    </defs>
    <rect x="22" y="8" width="20" height="29" rx="10" fill="url(#micOffCapsule)" stroke="rgba(255,255,255,0.82)" strokeWidth="1.6" />
    <path d="M16 28C16 36.8 23.2 44 32 44C40.8 44 48 36.8 48 28" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
    <path d="M32 44V53M23 53H41" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
    <path d="M13 13L51 51" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
  </svg>
);

export const GlassPower3D: React.FC<IconProps> = ({ size = 22, className = "", active = true }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="pwrOn" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#6EE7B7" />
        <stop offset="55%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#06B6D4" />
      </linearGradient>
      <linearGradient id="pwrOff" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDA4AF" />
        <stop offset="100%" stopColor="#E11D48" />
      </linearGradient>
    </defs>
    <circle
      cx="32"
      cy="32"
      r="24"
      fill={active ? "url(#pwrOn)" : "url(#pwrOff)"}
      stroke="rgba(255,255,255,0.85)"
      strokeWidth="2.2"
    />
    <ellipse cx="26" cy="18" rx="11" ry="5" fill="rgba(255,255,255,0.35)" />
    <path
      d="M22.5 22.5C17.8 26.8 17.2 34.2 21.4 39.4C25.9 44.8 34.1 45.4 39.5 40.8C44.9 36.3 45.5 28.2 41 22.8"
      stroke="#FFFFFF"
      strokeWidth="4.5"
      strokeLinecap="round"
    />
    <path d="M32 16V30" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
  </svg>
);

export const GlassGear3D: React.FC<IconProps> = ({ size = 28, className = "", glass3DEffects = true }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="gear3dGrad" x1="10" y1="8" x2="54" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="50%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#C084FC" />
      </linearGradient>
      <radialGradient id="gear3dCore" cx="45%" cy="35%" r="60%">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="55%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#EA580C" />
      </radialGradient>
    </defs>
    {glass3DEffects && <circle cx="32" cy="35" r="21" fill="rgba(56,189,248,0.28)" />}
    <path
      d="M27.4 8.6C28.1 6.8 30.9 6.8 31.6 8.6L33.1 12.4C34.8 12.7 36.4 13.4 37.9 14.3L41.5 12.5C43.2 11.7 45.1 13.4 44.5 15.2L43.2 19.1C44.3 20.4 45.2 21.9 45.8 23.6L49.8 24.4C51.6 24.8 52 27.5 50.4 28.5L47 30.7C47.1 32.4 47 34.1 46.6 35.8L49.4 38.7C50.7 40 49.6 42.5 47.7 42.4L43.7 42.2C42.6 43.6 41.3 44.8 39.8 45.8L40.3 49.8C40.5 51.7 38 52.8 36.5 51.5L33.5 48.8C31.8 49.2 30.1 49.2 28.4 48.9L25.4 51.7C24 53 21.5 51.9 21.7 50L22.1 46C20.6 45 19.3 43.8 18.2 42.4L14.2 42.7C12.3 42.8 11.2 40.3 12.5 39L15.2 36.1C14.8 34.4 14.7 32.7 14.8 31L11.4 28.9C9.8 27.9 10.2 25.2 12 24.8L16 23.9C16.6 22.3 17.5 20.8 18.6 19.4L17.2 15.6C16.6 13.8 18.5 12 20.2 12.8L23.9 14.5C25.4 13.6 27 12.9 28.7 12.5L27.4 8.6Z"
      fill="url(#gear3dGrad)"
      stroke="rgba(255,255,255,0.88)"
      strokeWidth="1.6"
    />
    <circle cx="31" cy="30.5" r="10.2" fill="url(#gear3dCore)" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
    <circle cx="28" cy="27.2" r="3" fill="rgba(255,255,255,0.88)" />
  </svg>
);

export const GlassBell3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="bell3dGrad" x1="16" y1="8" x2="48" y2="50" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#F97316" />
      </linearGradient>
      <linearGradient id="bell3dClap" x1="26" y1="47" x2="38" y2="55" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="100%" stopColor="#E11D48" />
      </linearGradient>
    </defs>
    <circle cx="48" cy="16" r="6" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2" />
    <path
      d="M32 10C23.1634 10 16 17.1634 16 26V36.5L11.8 43.2C11.1 44.3 11.9 45.8 13.2 45.8H50.8C52.1 45.8 52.9 44.3 52.2 43.2L48 36.5V26C48 17.1634 40.8366 10 32 10Z"
      fill="url(#bell3dGrad)"
      stroke="rgba(255,255,255,0.88)"
      strokeWidth="1.8"
    />
    <path d="M24 22C24 18.2 27.2 15.4 31 15" stroke="rgba(255,255,255,0.9)" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M25.5 47.5C26.8 51.5 29.2 54 32 54C34.8 54 37.2 51.5 38.5 47.5" fill="url(#bell3dClap)" stroke="rgba(255,255,255,0.7)" strokeWidth="1.2" />
  </svg>
);

export const GlassVolume3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="vol3dGrad" x1="10" y1="14" x2="36" y2="50" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="50%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
    </defs>
    <path
      d="M14 25H22L34 14V50L22 39H14C11.8 39 10 37.2 10 35V29C10 26.8 11.8 25 14 25Z"
      fill="url(#vol3dGrad)"
      stroke="rgba(255,255,255,0.88)"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <rect x="14" y="27.5" width="4" height="9" rx="2" fill="rgba(255,255,255,0.45)" />
    <path d="M40 24.5C42.8 26.8 44.2 29.3 44.2 32C44.2 34.7 42.8 37.2 40 39.5" stroke="#10B981" strokeWidth="3.6" strokeLinecap="round" />
    <path d="M46 19C50.2 22.4 52.5 27 52.5 32C52.5 37 50.2 41.6 46 45" stroke="#F59E0B" strokeWidth="3.6" strokeLinecap="round" />
    <path d="M52 14C56.8 18.8 59.5 25.1 59.5 32C59.5 38.9 56.8 45.2 52 50" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

export const GlassVoice3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="voice3dOrb" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="22" fill="url(#voice3dOrb)" stroke="rgba(255,255,255,0.85)" strokeWidth="1.8" />
    <rect x="17" y="26" width="5" height="12" rx="2.5" fill="#FFFFFF" />
    <rect x="25" y="18" width="5.5" height="28" rx="2.75" fill="#FEF08A" />
    <rect x="33.5" y="22" width="5.5" height="20" rx="2.75" fill="#6EE7B7" />
    <rect x="42" y="27" width="5" height="10" rx="2.5" fill="#FFFFFF" />
  </svg>
);

export const GlassPackage3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="pkg3dTop" x1="14" y1="10" x2="50" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE68A" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
      <linearGradient id="pkg3dLeft" x1="12" y1="20" x2="32" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="100%" stopColor="#4F46E5" />
      </linearGradient>
      <linearGradient id="pkg3dRight" x1="32" y1="20" x2="52" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#A78BFA" />
        <stop offset="100%" stopColor="#7C3AED" />
      </linearGradient>
    </defs>
    <path d="M32 30V54L12 44V20L32 30Z" fill="url(#pkg3dLeft)" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />
    <path d="M32 30V54L52 44V20L32 30Z" fill="url(#pkg3dRight)" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />
    <path d="M32 10L52 20L32 30L12 20L32 10Z" fill="url(#pkg3dTop)" stroke="rgba(255,255,255,0.88)" strokeWidth="1.4" />
  </svg>
);

export const GlassPalette3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="pal3dGrad" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="50%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
    </defs>
    <path
      d="M32 10C19.8 10 10 19.5 10 31.2C10 42.9 19.8 52.5 31.8 52.5C35.2 52.5 37.2 50 37.2 47.4C37.2 45.8 36.4 44.5 36.4 43C36.4 40.6 38.4 39 41.2 39H45.2C50.4 39 54 35.1 54 30.2C54 19 44.2 10 32 10Z"
      fill="url(#pal3dGrad)"
      stroke="rgba(255,255,255,0.9)"
      strokeWidth="1.8"
    />
    <ellipse cx="28" cy="15" rx="9" ry="2.8" fill="rgba(255,255,255,0.38)" />
    <circle cx="21" cy="28" r="4" fill="#FB7185" stroke="#FFFFFF" strokeWidth="1.2" />
    <circle cx="29" cy="19.5" r="4" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1.2" />
    <circle cx="40.5" cy="22" r="4" fill="#34D399" stroke="#FFFFFF" strokeWidth="1.2" />
    <circle cx="23.5" cy="39" r="4" fill="#67E8F9" stroke="#FFFFFF" strokeWidth="1.2" />
  </svg>
);

export const GlassBrain3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="brain3dOuter" x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="48%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
      <radialGradient id="brain3dCore" cx="40%" cy="35%" r="60%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="50%" stopColor="#67E8F9" />
        <stop offset="100%" stopColor="#3B82F6" />
      </radialGradient>
    </defs>
    <rect x="13" y="13" width="38" height="38" rx="14" fill="url(#brain3dOuter)" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
    <ellipse cx="26" cy="20" rx="10" ry="4" fill="rgba(255,255,255,0.38)" />
    <circle cx="32" cy="32" r="10.5" fill="url(#brain3dCore)" stroke="#FFFFFF" strokeWidth="2" />
    <path d="M32 6V13M32 51V58M6 32H13M51 32H58" stroke="#67E8F9" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="49" cy="15" r="4" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1.4" />
  </svg>
);

export const GlassHistory3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="hist3dBg" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="55%" stopColor="#06B6D4" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="22" fill="url(#hist3dBg)" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
    <ellipse cx="26" cy="19" rx="10" ry="4.5" fill="rgba(255,255,255,0.35)" />
    <circle cx="32" cy="32" r="15" fill="rgba(255,255,255,0.16)" />
    <path d="M32 20V33L42 38" stroke="#FEF08A" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="32" cy="33" r="2.8" fill="#FFFFFF" />
  </svg>
);

export const GlassHome3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="home3dRoof" x1="12" y1="10" x2="52" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
      <linearGradient id="home3dWall" x1="16" y1="26" x2="48" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
    </defs>
    <path d="M16 28L32 16L48 28V50C48 52.2 46.2 54 44 54H20C17.8 54 16 52.2 16 50V28Z" fill="url(#home3dWall)" stroke="rgba(255,255,255,0.88)" strokeWidth="1.8" />
    <path d="M10 30L32 11L54 30" stroke="url(#home3dRoof)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="26" y="36" width="12" height="18" rx="4" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="1.5" />
  </svg>
);

export const GlassCar3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="car3dBody" x1="14" y1="16" x2="50" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#4338CA" />
      </linearGradient>
    </defs>
    <path
      d="M14 34L19 19.5C20 17 22.4 15.5 25 15.5H39C41.6 15.5 44 17 45 19.5L50 34V46C50 47.7 48.7 49 47 49H43.5C41.8 49 40.5 47.7 40.5 46V43.5H23.5V46C23.5 47.7 22.2 49 20.5 49H17C15.3 49 14 47.7 14 46V34Z"
      fill="url(#car3dBody)"
      stroke="rgba(255,255,255,0.9)"
      strokeWidth="1.8"
    />
    <path d="M21 29L24 20.5H40L43 29H21Z" fill="#BAE6FD" />
    <circle cx="21" cy="36.5" r="3.4" fill="#FDE047" />
    <circle cx="43" cy="36.5" r="3.4" fill="#FDE047" />
  </svg>
);

export const GlassLock3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="lock3dBody" x1="14" y1="26" x2="50" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="55%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
    </defs>
    <path d="M22 27V21C22 15.5 26.5 11 32 11C37.5 11 42 15.5 42 21V27" stroke="#BAE6FD" strokeWidth="4.2" strokeLinecap="round" />
    <rect x="15" y="27" width="34" height="25" rx="8" fill="url(#lock3dBody)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
    <circle cx="32" cy="38" r="3.8" fill="#FFFFFF" />
    <path d="M32 41V46" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const GlassBackground3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="bg3dCard1" x1="16" y1="10" x2="52" y2="44" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#6366F1" />
      </linearGradient>
      <linearGradient id="bg3dCard2" x1="10" y1="20" x2="46" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
    </defs>
    <rect x="20" y="10" width="32" height="32" rx="10" fill="url(#bg3dCard1)" stroke="rgba(255,255,255,0.8)" strokeWidth="1.6" />
    <rect x="12" y="20" width="34" height="34" rx="11" fill="url(#bg3dCard2)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
    <path d="M25 31L36 37L25 43V31Z" fill="#FFFFFF" />
  </svg>
);

export const GlassMusic3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="mus3dBg" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F472B6" />
        <stop offset="100%" stopColor="#7C3AED" />
      </linearGradient>
    </defs>
    <rect x="12" y="12" width="40" height="40" rx="14" fill="url(#mus3dBg)" stroke="rgba(255,255,255,0.88)" strokeWidth="1.8" />
    <path d="M27 39V22L43 19V36" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="23" cy="40" r="4.5" fill="#FEF08A" />
    <circle cx="39" cy="37" r="4.5" fill="#FEF08A" />
  </svg>
);

export const GlassFlashlight3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="flash3dBg" x1="20" y1="14" x2="44" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#F97316" />
      </linearGradient>
    </defs>
    <path d="M22 14H42L38 26V50C38 51.7 36.7 53 35 53H29C27.3 53 26 51.7 26 50V26L22 14Z" fill="url(#flash3dBg)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
    <circle cx="32" cy="34" r="3.4" fill="#FFFFFF" />
  </svg>
);

export const GlassCode3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="code3dBg" x1="10" y1="12" x2="54" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#4338CA" />
      </linearGradient>
    </defs>
    <rect x="9" y="13" width="46" height="38" rx="12" fill="url(#code3dBg)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
    <ellipse cx="26" cy="19" rx="12" ry="3.2" fill="rgba(255,255,255,0.3)" />
    <path d="M24.5 26L17.5 32L24.5 38" stroke="#67E8F9" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M39.5 26L46.5 32L39.5 38" stroke="#6EE7B7" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M34 23L30 41" stroke="#FEF08A" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

export const GlassShield3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="shd3dBg" x1="14" y1="10" x2="50" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="55%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
    </defs>
    <path
      d="M32 10L50 17V31C50 42.5 42.3 51.4 32 54.5C21.7 51.4 14 42.5 14 31V17L32 10Z"
      fill="url(#shd3dBg)"
      stroke="rgba(255,255,255,0.9)"
      strokeWidth="1.8"
    />
    <path d="M24.5 32L30 37.5L40.5 25.5" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const GlassShoppingBag3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="bag3dGrad" x1="14" y1="18" x2="50" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="55%" stopColor="#F97316" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
    </defs>
    <path
      d="M23 22V18C23 13 27 9 32 9C37 9 41 13 41 18V22"
      stroke="#FEF08A"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M15 22H49L52 50C52.2 52.2 50.5 54 48.3 54H15.7C13.5 54 11.8 52.2 12 50L15 22Z"
      fill="url(#bag3dGrad)"
      stroke="rgba(255,255,255,0.9)"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="24" cy="30" r="2.6" fill="#FFFFFF" />
    <circle cx="40" cy="30" r="2.6" fill="#FFFFFF" />
  </svg>
);

export const GlassGlobe3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="glb3dBg" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="60%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#34D399" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="21" fill="url(#glb3dBg)" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
    <ellipse cx="32" cy="32" rx="10" ry="21" stroke="rgba(255,255,255,0.82)" strokeWidth="2" />
    <path d="M12 26H52M12 38H52" stroke="rgba(255,255,255,0.82)" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const NOTE_PALETTES = [
  { id: "n0", start: "#22D3EE", mid: "#3B82F6", end: "#8B5CF6", type: "double" as const },
  { id: "n1", start: "#F472B6", mid: "#EC4899", end: "#F59E0B", type: "single" as const },
  { id: "n2", start: "#34D399", mid: "#06B6D4", end: "#6366F1", type: "double" as const },
  { id: "n3", start: "#FDE047", mid: "#FB923C", end: "#EC4899", type: "single" as const },
  { id: "n4", start: "#A78BFA", mid: "#EC4899", end: "#38BDF8", type: "double" as const },
  { id: "n5", start: "#67E8F9", mid: "#10B981", end: "#FBBF24", type: "single" as const },
];

const MusicNote3DSprite: React.FC<{ variant: number; size?: number }> = ({ variant, size = 28 }) => {
  const palette = NOTE_PALETTES[variant % NOTE_PALETTES.length];
  const gradId = `note3d-${palette.id}-${variant}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className="drop-shadow-[0_4px_10px_rgba(37,99,235,0.45)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.start} />
          <stop offset="52%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.end} />
        </linearGradient>
      </defs>
      {palette.type === "double" ? (
        <>
          <path
            d="M18 33V13L38 9V29"
            stroke={`url(#${gradId})`}
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M18 17.5L38 13.5" stroke="rgba(255,255,255,0.75)" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="14" cy="34.5" rx="6.5" ry="5" transform="rotate(-18 14 34.5)" fill={`url(#${gradId})`} stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" />
          <ellipse cx="34" cy="30.5" rx="6.5" ry="5" transform="rotate(-18 34 30.5)" fill={`url(#${gradId})`} stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" />
          <circle cx="12.5" cy="32.8" r="1.7" fill="#FFFFFF" opacity="0.85" />
          <circle cx="32.5" cy="28.8" r="1.7" fill="#FFFFFF" opacity="0.85" />
        </>
      ) : (
        <>
          <path
            d="M24 34V10C28 11 33 14.5 36 19"
            stroke={`url(#${gradId})`}
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx="18.5" cy="35" rx="7.2" ry="5.5" transform="rotate(-18 18.5 35)" fill={`url(#${gradId})`} stroke="rgba(255,255,255,0.9)" strokeWidth="1.6" />
          <circle cx="16.8" cy="33" r="1.9" fill="#FFFFFF" opacity="0.88" />
        </>
      )}
    </svg>
  );
};

interface HeroMic3DProps {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  isBatteryPaused: boolean;
  pausedReason?: string;
  voiceLevel: number; // 0..1
  glass3DEffects: boolean;
  soundwaveAnimations: boolean;
  isLightTheme?: boolean;
  onClick: () => void;
}

const triggerLightHaptic = () => {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(15);
    } catch {
      // Ignore if vibration is blocked or unsupported
    }
  }
};

export const HeroMic3D: React.FC<HeroMic3DProps> = ({
  isListening,
  isSpeaking,
  isProcessing,
  isBatteryPaused,
  pausedReason,
  voiceLevel,
  glass3DEffects,
  soundwaveAnimations,
  isLightTheme = false,
  onClick,
}) => {
  const isActive = isListening || isSpeaking;
  const isCommanding = isActive || isProcessing;
  const dynamicScale = isActive ? 1 + Math.min(0.22, voiceLevel * 0.24) : 1;
  const barCount = 24;

  const handlePress = () => {
    triggerLightHaptic();
    onClick();
  };

  return (
    <div className="relative flex flex-col items-center justify-center select-none py-4 overflow-visible">
      {/* Orbiting Colorful 3D Musical Notes flying left-to-right when commanding / active */}
      {soundwaveAnimations && isCommanding && (
        <div
          className="absolute inset-x-0 top-2 h-48 pointer-events-none flex items-center justify-center overflow-visible z-20"
          aria-hidden="true"
        >
          {NOTE_PALETTES.map((_, idx) => {
            const upperLane = idx % 2 === 0;
            const startY = upperLane ? -42 - (idx % 3) * 14 : 42 + (idx % 2) * 16;
            const midY = upperLane ? -92 - (idx % 2) * 16 : -62 - (idx % 3) * 12;
            const endY = upperLane ? -28 : 34;

            return (
              <motion.div
                key={`orbit-note-${idx}`}
                initial={{ x: -136, y: startY, scale: 0.45, opacity: 0, rotate: -18 }}
                animate={{
                  x: [-136, -68, 0, 68, 136],
                  y: [startY, midY - 12, midY, midY + 10, endY],
                  scale: [0.5, 0.95, 1.18, 0.92, 0.48],
                  opacity: [0, 0.95, 1, 0.92, 0],
                  rotate: [-16, -4, 8, 16, 22],
                }}
                transition={{
                  duration: 2.35,
                  repeat: Infinity,
                  delay: idx * 0.38,
                  ease: "easeInOut",
                }}
                className="absolute"
              >
                <MusicNote3DSprite variant={idx} size={idx % 2 === 0 ? 28 : 24} />
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Concentric ripple rings when listening or speaking */}
      {soundwaveAnimations && isActive && (
        <>
          <motion.div
            animate={{
              scale: [1, 1.38 + voiceLevel * 0.25, 1.55],
              opacity: [0.45, 0.18, 0],
            }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
            className={`absolute w-44 h-44 rounded-full border pointer-events-none ${
              isLightTheme
                ? "border-indigo-400/55 bg-violet-500/18"
                : "border-cyan-300/50 bg-violet-400/18"
            }`}
          />
          <motion.div
            animate={{
              scale: [1, 1.24 + voiceLevel * 0.18, 1.4],
              opacity: [0.55, 0.24, 0],
            }}
            transition={{ duration: 1.3, repeat: Infinity, ease: "easeOut", delay: 0.35 }}
            className={`absolute w-40 h-40 rounded-full border pointer-events-none ${
              isLightTheme
                ? "border-fuchsia-400/50 bg-cyan-500/16"
                : "border-pink-300/45 bg-cyan-500/18"
            }`}
          />
        </>
      )}

      {/* Pulsing Radial Gradient Thinking Aura & Staggered 3D Ripple Waves when Processing */}
      {isProcessing && !isActive && (
        <>
          <motion.div
            animate={{
              scale: [0.94, 1.36, 0.94],
              opacity: [0.15, 0.85, 0.15],
            }}
            transition={{
              duration: 2.0,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute w-44 h-44 sm:w-52 sm:h-52 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,0.45)_0%,rgba(139,92,246,0.45)_38%,rgba(236,72,153,0.28)_68%,transparent_100%)] blur-md pointer-events-none"
          />

          {soundwaveAnimations &&
            [0, 0.6, 1.2].map((delaySec, idx) => (
              <motion.div
                key={`proc-ripple-${idx}`}
                animate={{
                  scale: [0.95, 1.38, 1.76],
                  opacity: [0, 0.65, 0],
                }}
                transition={{
                  duration: 2.1,
                  repeat: Infinity,
                  ease: [0.16, 1, 0.3, 1],
                  delay: delaySec,
                }}
                className="absolute w-40 h-40 sm:w-44 sm:h-44 rounded-full border border-cyan-200/55 bg-[radial-gradient(circle,transparent_44%,rgba(196,181,253,0.42)_72%,rgba(56,189,248,0.28)_88%,transparent_100%)] shadow-[0_0_24px_rgba(167,139,250,0.35)] pointer-events-none"
              />
            ))}

          {soundwaveAnimations && (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
                className="absolute w-[10.5rem] h-[10.5rem] sm:w-[12.25rem] sm:h-[12.25rem] rounded-full border-2 border-t-cyan-200/90 border-r-pink-300/75 border-b-blue-400/45 border-l-transparent pointer-events-none shadow-[0_0_18px_rgba(103,232,249,0.45)]"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
                className="absolute w-[11.25rem] h-[11.25rem] sm:w-[13rem] sm:h-[13rem] rounded-full border border-b-white/65 border-l-violet-300/55 border-t-transparent border-r-transparent pointer-events-none"
              />
            </>
          )}
        </>
      )}

      {/* Main 3D Colorful Prismatic Glass Sphere & Mic Button (gently vibrates when active) */}
      <motion.button
        type="button"
        onClick={handlePress}
        aria-label={
          isListening
            ? "Dừng nghe lệnh"
            : isProcessing
              ? "Trợ lý đang xử lý dữ liệu"
              : "Nhấn để nói với trợ lý AI"
        }
        animate={{
          scale: isActive ? dynamicScale : isProcessing ? [1, 1.045, 1] : 1,
          y: isActive ? [0, -7 - voiceLevel * 6, 0] : isProcessing ? [0, -5, 0] : [0, -3, 0],
          x: isActive ? [-1.8, 1.8, -1.3, 1.3, -0.7, 0.7, 0] : 0,
          rotate: isActive ? [-1.2, 1.2, -0.8, 0.8, -0.4, 0.4, 0] : 0,
        }}
        transition={{
          scale: isProcessing
            ? { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
            : { type: "spring", stiffness: 280, damping: 18 },
          y: {
            duration: isActive ? 0.85 : isProcessing ? 1.5 : 3.2,
            repeat: Infinity,
            ease: "easeInOut",
          },
          x: isActive
            ? { duration: 0.34, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.2 },
          rotate: isActive
            ? { duration: 0.34, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.2 },
        }}
        whileTap={{ scale: 0.94 }}
        className={`relative z-10 w-36 h-36 sm:w-44 sm:h-44 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cyan-200/70 transition-shadow duration-200 ${
          glass3DEffects
            ? isLightTheme
              ? "bg-gradient-to-br from-cyan-400/75 via-violet-500/80 to-fuchsia-500/75 backdrop-blur-2xl border-2 border-white shadow-[0_18px_46px_rgba(79,70,229,0.34),0_0_26px_rgba(56,189,248,0.28),inset_0_3px_12px_rgba(255,255,255,0.85)]"
              : "bg-gradient-to-br from-cyan-400/35 via-violet-500/40 to-fuchsia-500/40 backdrop-blur-2xl border border-white/60 shadow-[0_20px_60px_rgba(37,99,235,0.58),0_0_32px_rgba(56,189,248,0.28),inset_0_3px_12px_rgba(255,255,255,0.75)]"
            : "bg-gradient-to-br from-cyan-500 via-violet-600 to-fuchsia-600 border border-white/45 shadow-xl"
        }`}
      >
        {/* Top specular highlight on 3D glass sphere */}
        {glass3DEffects && (
          <div className="absolute top-3 left-6 right-6 h-12 rounded-full bg-gradient-to-b from-white/65 to-transparent pointer-events-none blur-[1px]" />
        )}

        {/* Inner colorful glass core */}
        <div
          className={`relative overflow-hidden w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center border transition-all duration-200 ${
            isListening
              ? "bg-gradient-to-br from-cyan-300/45 via-blue-400/38 to-violet-500/45 border-white/85 shadow-[inset_0_0_26px_rgba(103,232,249,0.55)]"
              : isSpeaking
                ? "bg-gradient-to-br from-emerald-300/40 via-cyan-400/38 to-blue-500/45 border-white/80 shadow-[inset_0_0_26px_rgba(110,231,183,0.55)]"
                : isProcessing
                  ? "bg-gradient-to-tr from-violet-500/45 via-fuchsia-400/40 to-cyan-400/45 border-white/80 shadow-[inset_0_0_28px_rgba(196,181,253,0.6)]"
                  : isLightTheme
                    ? "bg-gradient-to-br from-white/35 via-indigo-400/35 to-fuchsia-400/35 border-white/65 shadow-[inset_0_2px_14px_rgba(255,255,255,0.45)]"
                    : "bg-gradient-to-br from-white/25 via-indigo-400/20 to-fuchsia-400/20 border-white/45 shadow-[inset_0_2px_14px_rgba(255,255,255,0.35)]"
          }`}
        >
          {isProcessing && (
            <motion.div
              animate={{ opacity: [0.15, 0.85, 0.15], scale: [0.9, 1.12, 0.9] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.55)_0%,rgba(103,232,249,0.4)_55%,transparent_100%)] pointer-events-none"
            />
          )}
          {isProcessing && soundwaveAnimations && (
            <motion.div
              animate={{ x: ["-120%", "140%"] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-[-20deg] pointer-events-none"
            />
          )}
          <GlassMic3DIcon size={78} glass3DEffects={glass3DEffects} />
        </div>

        {/* Battery saver dim overlay */}
        {isBatteryPaused && (
          <div className="absolute inset-0 rounded-full bg-slate-950/65 flex items-center justify-center backdrop-blur-sm">
            <span className="text-xs font-medium text-white/90 px-3 text-center">
              {pausedReason || "Tạm tắt mic (Úp máy)"}
            </span>
          </div>
        )}
      </motion.button>

      {/* Undulating Music / Voice Soundwave Bar Strip */}
      {soundwaveAnimations && (
        <div className="mt-6 h-11 flex items-center justify-center gap-1.5 px-4" aria-hidden="true">
          {Array.from({ length: barCount }).map((_, idx) => {
            const centerFactor = 1 - Math.abs(idx - (barCount - 1) / 2) / (barCount / 2);
            const activeHeight = isActive
              ? Math.max(10, Math.round((14 + voiceLevel * 30) * (0.4 + centerFactor * 0.75)))
              : 6;
            const processingPeakScale = 1.6 + centerFactor * 2.4;

            return (
              <motion.span
                key={idx}
                animate={
                  isActive
                    ? {
                        scaleY: [
                          Math.max(1, (activeHeight * 0.45) / 6),
                          activeHeight / 6,
                          Math.max(1.2, (activeHeight * 0.6) / 6),
                        ],
                        opacity: [0.65, 1, 0.75],
                      }
                    : isProcessing
                      ? {
                          scaleY: [1, processingPeakScale, 1.35, 1],
                          opacity: [0.45, 0.98, 0.65, 0.45],
                        }
                      : {
                          scaleY: 1,
                          opacity: isLightTheme ? 0.58 : 0.42,
                        }
                }
                transition={{
                  duration: isActive ? 0.36 + (idx % 5) * 0.08 : isProcessing ? 1.15 : 0.4,
                  repeat: isActive || isProcessing ? Infinity : 0,
                  ease: "easeInOut",
                  delay: isProcessing ? idx * 0.055 : idx * 0.03,
                }}
                className={`w-1.5 h-2 rounded-full origin-center ${
                  isLightTheme
                    ? "bg-gradient-to-t from-indigo-500 via-violet-500 to-cyan-500 shadow-[0_0_8px_rgba(79,70,229,0.38)]"
                    : "bg-gradient-to-t from-cyan-300 via-white to-pink-300 shadow-[0_0_8px_rgba(103,232,249,0.55)]"
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
