import type { CSSProperties } from "react";

interface RocketConfig {
  id: number;
  x: number;
  y: number;
  scale: number;
  floatDuration: string;
  floatDelay: string;
  vibrateDuration: string;
  vibrateDelay: string;
}

const ROCKETS: RocketConfig[] = [
  { id: 1, x: 75, y: 125, scale: 0.78, floatDuration: "3.1s", floatDelay: "-0.4s", vibrateDuration: "0.21s", vibrateDelay: "0s" },
  { id: 2, x: 185, y: 55, scale: 1.0, floatDuration: "2.8s", floatDelay: "-1.5s", vibrateDuration: "0.18s", vibrateDelay: "-0.08s" },
  { id: 3, x: 295, y: 135, scale: 0.84, floatDuration: "3.3s", floatDelay: "-0.9s", vibrateDuration: "0.23s", vibrateDelay: "-0.04s" },
  { id: 4, x: 390, y: 80, scale: 0.72, floatDuration: "2.6s", floatDelay: "-2.1s", vibrateDuration: "0.19s", vibrateDelay: "-0.12s" },
];

export default function HeroRockets() {
  return (
    <div className="w-full max-w-lg mx-auto select-none">
      <svg viewBox="0 0 460 360" className="w-full h-auto overflow-visible" role="img" aria-label="Four rockets launching upward">
        <defs>
          <radialGradient id="sunGlow" cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="65%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#eab308" />
          </radialGradient>

          <linearGradient id="hullBody" x1="15%" y1="10%" x2="85%" y2="85%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#e8eef5" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>

          <linearGradient id="blueAccent" x1="10%" y1="10%" x2="90%" y2="90%">
            <stop offset="0%" stopColor="#58aff2" />
            <stop offset="55%" stopColor="#297ec4" />
            <stop offset="100%" stopColor="#1b5b96" />
          </linearGradient>

          <radialGradient id="windowRim" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#5c6675" />
            <stop offset="100%" stopColor="#1e242d" />
          </radialGradient>

          <radialGradient id="windowGlass" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>

          <linearGradient id="nozzleOrange" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#dc4c11" />
          </linearGradient>

          <linearGradient id="flameGrad" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="35%" stopColor="#fb923c" />
            <stop offset="80%" stopColor="#ef4444" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="trailStream" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="60%" stopColor="#bae6fd" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft template sun */}
        <g transform="translate(348, 88)" opacity="0.88">
          <path d="M0,-62 C11,-62 17,-54 27,-50 C37,-46 46,-46 52,-37 C58,-28 54,-18 58,-8 C62,2 62,12 56,21 C50,30 40,34 34,43 C28,52 20,58 10,60 C0,62 -10,58 -20,55 C-30,52 -41,50 -47,41 C-53,32 -51,21 -56,12 C-61,3 -62,-8 -57,-18 C-52,-28 -42,-33 -35,-41 C-28,-49 -20,-62 0,-62 Z" fill="#f59e0b" opacity="0.28" />
          <circle cx="0" cy="0" r="46" fill="url(#sunGlow)" />
        </g>

        {ROCKETS.map((rocket) => {
          const floatStyle = {
            "--float-duration": rocket.floatDuration,
            "--float-delay": rocket.floatDelay,
          } as CSSProperties;

          const vibrateStyle = {
            "--vibrate-duration": rocket.vibrateDuration,
            "--vibrate-delay": rocket.vibrateDelay,
          } as CSSProperties;

          return (
            <g key={rocket.id} transform={`translate(${rocket.x}, ${rocket.y}) scale(${rocket.scale})`}>
              <g className="animate-rocket-float" style={floatStyle}>
                {/* Vibrating exhaust flame + vapor trail */}
                <g className="animate-trail-vibrate" style={vibrateStyle}>
                  <path d="M-12,110 C-15,134 -6,158 0,174 C6,158 15,134 12,110 Z" fill="url(#flameGrad)" />
                  <path d="M-6,110 C-7,126 -3,142 0,152 C3,142 7,126 6,110 Z" fill="#fef08a" opacity="0.9" />
                  <rect x="-15" y="138" width="5" height="62" rx="2.5" fill="url(#trailStream)" />
                  <rect x="-2.5" y="150" width="5" height="72" rx="2.5" fill="url(#trailStream)" />
                  <rect x="10" y="136" width="5" height="58" rx="2.5" fill="url(#trailStream)" />
                </g>

                {/* Orange exhaust bell */}
                <path d="M-16,96 L16,96 C19,106 16,113 0,113 C-16,113 -19,106 -16,96 Z" fill="url(#nozzleOrange)" />

                {/* Left & Right swept curved fins */}
                <path d="M-24,52 C-42,64 -47,90 -37,108 C-28,96 -20,88 -14,88 Z" fill="url(#blueAccent)" />
                <path d="M24,52 C42,64 47,90 37,108 C28,96 20,88 14,88 Z" fill="url(#blueAccent)" />

                {/* White rounded rocket hull */}
                <path d="M0,0 C22,0 32,34 30,66 C28,84 22,97 14,100 L-14,100 C-22,97 -28,84 -30,66 C-32,34 -22,0 0,0 Z" fill="url(#hullBody)" />

                {/* Blue nose cap */}
                <path d="M0,0 C14,0 22,13 26,28 C10,33 -10,33 -26,28 C-22,13 -14,0 0,0 Z" fill="url(#blueAccent)" />

                {/* Center front fin */}
                <path d="M0,66 C4,66 6,84 5,108 C2,113 -2,113 -5,108 C-6,84 -4,66 0,66 Z" fill="url(#blueAccent)" />

                {/* Circular porthole */}
                <circle cx="0" cy="52" r="14" fill="url(#windowRim)" />
                <circle cx="0" cy="52" r="9.5" fill="url(#windowGlass)" />
                <path d="M-5,48 A6,6 0 0,1 3,45" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
