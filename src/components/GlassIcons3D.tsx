import React from "react";
import { motion } from "motion/react";

interface IconProps {
  size?: number;
  className?: string;
  glass3DEffects?: boolean;
}

export const GlassMic3DIcon: React.FC<IconProps> = ({ size = 28, className = "", glass3DEffects = true }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="micBodyGrad" x1="16" y1="8" x2="48" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
        <stop offset="45%" stopColor="#C4B5FD" stopOpacity="0.58" />
        <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.45" />
      </linearGradient>
      <linearGradient id="micInnerGlow" x1="32" y1="10" x2="32" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.25" />
      </linearGradient>
    </defs>
    {glass3DEffects && (
      <ellipse cx="32" cy="56" rx="16" ry="4" fill="rgba(37,99,235,0.45)" />
    )}
    <rect
      x="22"
      y="8"
      width="20"
      height="30"
      rx="10"
      fill="url(#micBodyGrad)"
      stroke="rgba(255,255,255,0.8)"
      strokeWidth="1.8"
    />
    <rect x="25.5" y="11.5" width="6" height="17" rx="3" fill="url(#micInnerGlow)" />
    <path
      d="M15 28C15 37.3888 22.6112 45 32 45C41.3888 45 49 37.3888 49 28"
      stroke="rgba(255,255,255,0.88)"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <path
      d="M32 45V54M23 54H41"
      stroke="rgba(255,255,255,0.9)"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
  </svg>
);

export const GlassGear3D: React.FC<IconProps> = ({ size = 28, className = "", glass3DEffects = true }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="gearGrad" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
        <stop offset="50%" stopColor="#DDD6FE" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.45" />
      </linearGradient>
      <radialGradient id="gearCore" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.35" />
      </radialGradient>
    </defs>
    {glass3DEffects && <circle cx="32" cy="34" r="22" fill="rgba(109,40,217,0.35)" />}
    <path
      d="M27.4 8.6C28.1 6.8 30.9 6.8 31.6 8.6L33.1 12.4C34.8 12.7 36.4 13.4 37.9 14.3L41.5 12.5C43.2 11.7 45.1 13.4 44.5 15.2L43.2 19.1C44.3 20.4 45.2 21.9 45.8 23.6L49.8 24.4C51.6 24.8 52 27.5 50.4 28.5L47 30.7C47.1 32.4 47 34.1 46.6 35.8L49.4 38.7C50.7 40 49.6 42.5 47.7 42.4L43.7 42.2C42.6 43.6 41.3 44.8 39.8 45.8L40.3 49.8C40.5 51.7 38 52.8 36.5 51.5L33.5 48.8C31.8 49.2 30.1 49.2 28.4 48.9L25.4 51.7C24 53 21.5 51.9 21.7 50L22.1 46C20.6 45 19.3 43.8 18.2 42.4L14.2 42.7C12.3 42.8 11.2 40.3 12.5 39L15.2 36.1C14.8 34.4 14.7 32.7 14.8 31L11.4 28.9C9.8 27.9 10.2 25.2 12 24.8L16 23.9C16.6 22.3 17.5 20.8 18.6 19.4L17.2 15.6C16.6 13.8 18.5 12 20.2 12.8L23.9 14.5C25.4 13.6 27 12.9 28.7 12.5L27.4 8.6Z"
      fill="url(#gearGrad)"
      stroke="rgba(255,255,255,0.85)"
      strokeWidth="1.6"
    />
    <circle cx="31" cy="30.5" r="10.5" fill="url(#gearCore)" stroke="rgba(255,255,255,0.88)" strokeWidth="1.8" />
    <circle cx="28" cy="27.5" r="3.2" fill="rgba(255,255,255,0.85)" />
  </svg>
);

export const GlassBell3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="bellGrad" x1="16" y1="10" x2="48" y2="50" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="55%" stopColor="#C4B5FD" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.48" />
      </linearGradient>
    </defs>
    <path
      d="M32 10C23.1634 10 16 17.1634 16 26V36.5L11.8 43.2C11.1 44.3 11.9 45.8 13.2 45.8H50.8C52.1 45.8 52.9 44.3 52.2 43.2L48 36.5V26C48 17.1634 40.8366 10 32 10Z"
      fill="url(#bellGrad)"
      stroke="rgba(255,255,255,0.85)"
      strokeWidth="1.8"
    />
    <path d="M25 22C25 18.5 27.8 15.8 31.2 15.5" stroke="rgba(255,255,255,0.9)" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M26 48C27.2 51.5 29.4 53.5 32 53.5C34.6 53.5 36.8 51.5 38 48" fill="rgba(255,255,255,0.75)" />
  </svg>
);

export const GlassVolume3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="volGrad" x1="12" y1="16" x2="44" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.94" />
        <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.45" />
      </linearGradient>
    </defs>
    <path
      d="M14 25H22L34 14V50L22 39H14C11.8 39 10 37.2 10 35V29C10 26.8 11.8 25 14 25Z"
      fill="url(#volGrad)"
      stroke="rgba(255,255,255,0.85)"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M41 24C43.8 26.5 45.2 29.2 45.2 32C45.2 34.8 43.8 37.5 41 40" stroke="rgba(255,255,255,0.9)" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M47 18C51.5 21.8 54 26.7 54 32C54 37.3 51.5 42.2 47 46" stroke="rgba(255,255,255,0.65)" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

export const GlassVoice3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="voiceWaveGrad" x1="10" y1="14" x2="54" y2="50" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.5" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="22" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.55)" strokeWidth="1.6" />
    <rect x="17" y="26" width="5" height="12" rx="2.5" fill="url(#voiceWaveGrad)" />
    <rect x="25" y="18" width="5.5" height="28" rx="2.75" fill="url(#voiceWaveGrad)" />
    <rect x="33.5" y="22" width="5.5" height="20" rx="2.75" fill="url(#voiceWaveGrad)" />
    <rect x="42" y="27" width="5" height="10" rx="2.5" fill="url(#voiceWaveGrad)" />
  </svg>
);

export const GlassPackage3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="pkgTop" x1="14" y1="12" x2="50" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0.65" />
      </linearGradient>
      <linearGradient id="pkgSide" x1="12" y1="24" x2="52" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#2563EB" stopOpacity="0.45" />
      </linearGradient>
    </defs>
    <path d="M32 10L52 20V44L32 54L12 44V20L32 10Z" fill="url(#pkgSide)" stroke="rgba(255,255,255,0.82)" strokeWidth="1.8" />
    <path d="M32 10L52 20L32 30L12 20L32 10Z" fill="url(#pkgTop)" />
    <path d="M32 30V54" stroke="rgba(255,255,255,0.78)" strokeWidth="1.8" />
  </svg>
);

export const GlassPalette3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="palGrad" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
        <stop offset="55%" stopColor="#A78BFA" stopOpacity="0.58" />
        <stop offset="100%" stopColor="#2563EB" stopOpacity="0.52" />
      </linearGradient>
    </defs>
    <path
      d="M32 10C19.8 10 10 19.5 10 31.2C10 42.9 19.8 52.5 31.8 52.5C35.2 52.5 37.2 50 37.2 47.4C37.2 45.8 36.4 44.5 36.4 43C36.4 40.6 38.4 39 41.2 39H45.2C50.4 39 54 35.1 54 30.2C54 19 44.2 10 32 10Z"
      fill="url(#palGrad)"
      stroke="rgba(255,255,255,0.85)"
      strokeWidth="1.8"
    />
    <circle cx="22" cy="28" r="3.5" fill="#FFFFFF" fillOpacity="0.92" />
    <circle cx="29" cy="20" r="3.5" fill="#C4B5FD" />
    <circle cx="40" cy="22" r="3.5" fill="#93C5FD" />
    <circle cx="23" cy="39" r="3.5" fill="#DDD6FE" />
  </svg>
);

export const GlassBrain3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="aiCore" x1="14" y1="12" x2="50" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.48" />
      </linearGradient>
    </defs>
    <rect x="14" y="14" width="36" height="36" rx="12" fill="url(#aiCore)" stroke="rgba(255,255,255,0.85)" strokeWidth="1.8" />
    <circle cx="32" cy="32" r="9" fill="rgba(255,255,255,0.32)" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
    <path d="M32 8V14M32 50V56M8 32H14M50 32H56" stroke="rgba(255,255,255,0.85)" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const GlassHistory3D: React.FC<IconProps> = ({ size = 26, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="21" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.85)" strokeWidth="2" />
    <circle cx="32" cy="32" r="15" fill="rgba(255,255,255,0.1)" />
    <path d="M32 20V33L41 38" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const GlassCar3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path
      d="M14 34L19 20C20 17.5 22.4 16 25 16H39C41.6 16 44 17.5 45 20L50 34V45C50 46.7 48.7 48 47 48H44C42.3 48 41 46.7 41 45V43H23V45C23 46.7 21.7 48 20 48H17C15.3 48 14 46.7 14 45V34Z"
      fill="rgba(255,255,255,0.28)"
      stroke="rgba(255,255,255,0.88)"
      strokeWidth="2"
    />
    <circle cx="21" cy="35" r="3" fill="#FFFFFF" />
    <circle cx="43" cy="35" r="3" fill="#FFFFFF" />
  </svg>
);

export const GlassLock3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path d="M22 27V21C22 15.5 26.5 11 32 11C37.5 11 42 15.5 42 21V27" stroke="rgba(255,255,255,0.88)" strokeWidth="3.5" strokeLinecap="round" />
    <rect x="15" y="27" width="34" height="25" rx="8" fill="rgba(255,255,255,0.28)" stroke="rgba(255,255,255,0.88)" strokeWidth="2" />
    <circle cx="32" cy="39" r="3.5" fill="#FFFFFF" />
  </svg>
);

export const GlassMusic3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <rect x="12" y="12" width="40" height="40" rx="14" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.8)" strokeWidth="1.8" />
    <path d="M27 39V22L43 19V36" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="23" cy="40" r="4.5" fill="#FFFFFF" />
    <circle cx="39" cy="37" r="4.5" fill="#FFFFFF" />
  </svg>
);

export const GlassFlashlight3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path d="M22 14H42L38 26V50C38 51.7 36.7 53 35 53H29C27.3 53 26 51.7 26 50V26L22 14Z" fill="rgba(255,255,255,0.26)" stroke="rgba(255,255,255,0.88)" strokeWidth="2" />
    <circle cx="32" cy="34" r="3" fill="#FFFFFF" />
  </svg>
);

export const GlassCode3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <rect x="10" y="14" width="44" height="36" rx="11" fill="rgba(255,255,255,0.2)" stroke="rgba(255,255,255,0.85)" strokeWidth="1.8" />
    <path d="M25 26L18 32L25 38M39 26L46 32L39 38M34 23L30 41" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const GlassShield3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path
      d="M32 10L50 17V31C50 42.5 42.3 51.4 32 54.5C21.7 51.4 14 42.5 14 31V17L32 10Z"
      fill="rgba(255,255,255,0.22)"
      stroke="rgba(255,255,255,0.88)"
      strokeWidth="2"
    />
    <path d="M25 32L30 37L40 26" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const GlassGlobe3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="globeGrad" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.94" />
        <stop offset="55%" stopColor="#93C5FD" stopOpacity="0.58" />
        <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.48" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="21" fill="url(#globeGrad)" stroke="rgba(255,255,255,0.88)" strokeWidth="1.9" />
    <ellipse cx="32" cy="32" rx="10" ry="21" stroke="rgba(255,255,255,0.82)" strokeWidth="1.7" />
    <path d="M12 32H52M16 20H48M16 44H48" stroke="rgba(255,255,255,0.8)" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const GlassShoppingBag3D: React.FC<IconProps> = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="bagGrad" x1="14" y1="18" x2="50" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.94" />
        <stop offset="55%" stopColor="#DDD6FE" stopOpacity="0.58" />
        <stop offset="100%" stopColor="#2563EB" stopOpacity="0.48" />
      </linearGradient>
    </defs>
    <path
      d="M16 22H48L51 52H13L16 22Z"
      fill="url(#bagGrad)"
      stroke="rgba(255,255,255,0.88)"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path
      d="M23 22V17C23 12.5817 26.5817 9 31 9H33C37.4183 9 41 12.5817 41 17V22"
      stroke="rgba(255,255,255,0.9)"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

interface HeroMic3DProps {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  isBatteryPaused: boolean;
  pausedReason?: string;
  voiceLevel: number; // 0..1
  glass3DEffects: boolean;
  soundwaveAnimations: boolean;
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
  onClick,
}) => {
  const isActive = isListening || isSpeaking;
  const dynamicScale = isActive ? 1 + Math.min(0.22, voiceLevel * 0.24) : 1;
  const barCount = 24;

  const handlePress = () => {
    triggerLightHaptic();
    onClick();
  };

  return (
    <div className="relative flex flex-col items-center justify-center select-none py-4">
      {/* Concentric ripple rings when listening or speaking */}
      {soundwaveAnimations && isActive && (
        <>
          <motion.div
            animate={{
              scale: [1, 1.38 + voiceLevel * 0.25, 1.55],
              opacity: [0.45, 0.18, 0],
            }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
            className="absolute w-44 h-44 rounded-full border border-white/40 bg-violet-400/15 pointer-events-none"
          />
          <motion.div
            animate={{
              scale: [1, 1.24 + voiceLevel * 0.18, 1.4],
              opacity: [0.55, 0.24, 0],
            }}
            transition={{ duration: 1.3, repeat: Infinity, ease: "easeOut", delay: 0.35 }}
            className="absolute w-40 h-40 rounded-full border border-blue-300/45 bg-blue-500/15 pointer-events-none"
          />
        </>
      )}

      {/* Pulsing Radial Gradient Thinking Aura & Staggered 3D Ripple Waves when Processing */}
      {isProcessing && !isActive && (
        <>
          {/* Breathing radial-gradient core glow that fades in and out */}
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
            className="absolute w-44 h-44 sm:w-52 sm:h-52 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.42)_0%,rgba(139,92,246,0.45)_38%,rgba(37,99,235,0.28)_68%,transparent_100%)] blur-md pointer-events-none"
          />

          {/* Staggered radial-gradient ripple rings fading in and out */}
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
                className="absolute w-40 h-40 sm:w-44 sm:h-44 rounded-full border border-white/45 bg-[radial-gradient(circle,transparent_44%,rgba(196,181,253,0.42)_72%,rgba(59,130,246,0.25)_88%,transparent_100%)] shadow-[0_0_24px_rgba(167,139,250,0.35)] pointer-events-none"
              />
            ))}

          {soundwaveAnimations && (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
                className="absolute w-[10.5rem] h-[10.5rem] sm:w-[12.25rem] sm:h-[12.25rem] rounded-full border-2 border-t-white/85 border-r-violet-300/65 border-b-blue-400/40 border-l-transparent pointer-events-none shadow-[0_0_18px_rgba(196,181,253,0.45)]"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
                className="absolute w-[11.25rem] h-[11.25rem] sm:w-[13rem] sm:h-[13rem] rounded-full border border-b-white/60 border-l-blue-300/45 border-t-transparent border-r-transparent pointer-events-none"
              />
            </>
          )}
        </>
      )}

      {/* Main 3D Glass Sphere & Mic Button */}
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
        }}
        whileTap={{ scale: 0.94 }}
        className={`relative z-10 w-36 h-36 sm:w-44 sm:h-44 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 transition-shadow duration-200 ${
          glass3DEffects
            ? "bg-gradient-to-br from-white/35 via-violet-400/30 to-blue-600/45 backdrop-blur-2xl border border-white/50 shadow-[0_20px_60px_rgba(37,99,235,0.55),inset_0_2px_10px_rgba(255,255,255,0.7)]"
            : "bg-gradient-to-br from-violet-600 to-blue-600 border border-white/40 shadow-xl"
        }`}
      >
        {/* Top specular highlight on 3D glass sphere */}
        {glass3DEffects && (
          <div className="absolute top-3 left-6 right-6 h-12 rounded-full bg-gradient-to-b from-white/55 to-transparent pointer-events-none blur-[1px]" />
        )}

        {/* Inner aura ring */}
        <div
          className={`relative overflow-hidden w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center border transition-all duration-200 ${
            isListening
              ? "bg-white/25 border-white/75 shadow-[inset_0_0_24px_rgba(255,255,255,0.45)]"
              : isSpeaking
                ? "bg-blue-400/25 border-white/65 shadow-[inset_0_0_24px_rgba(147,197,253,0.45)]"
                : isProcessing
                  ? "bg-gradient-to-tr from-violet-500/35 to-blue-400/35 border-white/75 shadow-[inset_0_0_28px_rgba(196,181,253,0.55)]"
                  : "bg-white/10 border-white/30"
          }`}
        >
          {isProcessing && (
            <motion.div
              animate={{ opacity: [0.15, 0.85, 0.15], scale: [0.9, 1.12, 0.9] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.55)_0%,rgba(167,139,250,0.38)_55%,transparent_100%)] pointer-events-none"
            />
          )}
          {isProcessing && soundwaveAnimations && (
            <motion.div
              animate={{ x: ["-120%", "140%"] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-[-20deg] pointer-events-none"
            />
          )}
          <GlassMic3DIcon size={76} glass3DEffects={glass3DEffects} />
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
                          opacity: 0.35,
                        }
                }
                transition={{
                  duration: isActive ? 0.36 + (idx % 5) * 0.08 : isProcessing ? 1.15 : 0.4,
                  repeat: isActive || isProcessing ? Infinity : 0,
                  ease: "easeInOut",
                  delay: isProcessing ? idx * 0.055 : idx * 0.03,
                }}
                className="w-1.5 h-2 rounded-full bg-gradient-to-t from-blue-300 via-white to-violet-200 shadow-[0_0_8px_rgba(255,255,255,0.45)] origin-center"
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
