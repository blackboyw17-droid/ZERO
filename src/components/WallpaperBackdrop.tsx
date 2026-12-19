import React, { useState } from 'react';
import type { LoginWallpaper } from '../core/loginWallpapers';

interface WallpaperVisualProps {
  wallpaper: LoginWallpaper;
  className?: string;
}

const ProceduralWallpaperSvg: React.FC<{ wallpaper: LoginWallpaper }> = ({ wallpaper }) => {
  const [c1, c2, c3] = wallpaper.palette || ['#0f172a', '#1e293b', '#38bdf8'];
  const seed = wallpaper.seed || 1;
  const motif = wallpaper.motif || 'alpine_dawn';
  const gid = `wp_${wallpaper.id}`;

  return (
    <svg
      viewBox="0 0 900 1600"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${gid}_bg`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={c1} />
          <stop offset="55%" stopColor={c2} />
          <stop offset="100%" stopColor={c1} />
        </linearGradient>
        <radialGradient id={`${gid}_glow`} cx={`${25 + (seed * 17) % 55}%`} cy={`${20 + (seed * 13) % 45}%`} r="62%">
          <stop offset="0%" stopColor={c3} stopOpacity="0.45" />
          <stop offset="55%" stopColor={c2} stopOpacity="0.16" />
          <stop offset="100%" stopColor={c1} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="900" height="1600" fill={`url(#${gid}_bg)`} />
      <rect width="900" height="1600" fill={`url(#${gid}_glow)`} />

      {/* NATURE MOTIFS */}
      {(motif === 'alpine_dawn' || motif === 'canyon_glow' || motif === 'desert_dunes') && (
        <g>
          <circle cx={220 + (seed * 37) % 460} cy={340 + (seed * 19) % 180} r={84} fill={c3} opacity="0.22" />
          <path
            d={`M0 1050 Q 220 ${880 - (seed % 40)} 460 990 T 900 940 L 900 1600 L 0 1600 Z`}
            fill={c2}
            opacity="0.72"
          />
          <path
            d={`M0 1210 Q 260 ${1060 + (seed % 50)} 540 1180 T 900 1130 L 900 1600 L 0 1600 Z`}
            fill={c1}
            opacity="0.88"
          />
          <path
            d={`M0 1370 Q 310 1280 620 1380 T 900 1350 L 900 1600 L 0 1600 Z`}
            fill="#020617"
            opacity="0.55"
          />
        </g>
      )}

      {(motif === 'forest_mist' || motif === 'aurora_sky' || motif === 'ocean_horizon') && (
        <g>
          {Array.from({ length: 9 }).map((_, idx) => (
            <path
              key={idx}
              d={`M0 ${420 + idx * 120} C 260 ${350 + ((seed + idx) % 60)}, 620 ${470 - ((seed + idx) % 50)}, 900 ${390 + idx * 115}`}
              fill="none"
              stroke={c3}
              strokeOpacity={0.12 + (idx % 3) * 0.06}
              strokeWidth={motif === 'aurora_sky' ? 28 : 2}
            />
          ))}
          <rect x="0" y="1080" width="900" height="520" fill={c1} opacity="0.6" />
          {motif === 'forest_mist' &&
            Array.from({ length: 14 }).map((_, idx) => {
              const x = idx * 68 + ((seed * 7) % 24);
              const h = 240 + ((seed * (idx + 3)) % 190);
              return (
                <polygon
                  key={idx}
                  points={`${x},1600 ${x + 36},${1600 - h} ${x + 72},1600`}
                  fill="#020617"
                  opacity="0.45"
                />
              );
            })}
        </g>
      )}

      {/* TECHNOLOGY MOTIFS */}
      {(motif === 'circuit_grid' || motif === 'server_matrix') && (
        <g stroke={c3} strokeOpacity="0.28" fill="none">
          {Array.from({ length: 12 }).map((_, idx) => (
            <React.Fragment key={idx}>
              <path
                d={`M ${idx * 80} 0 V ${380 + ((seed * (idx + 2)) % 620)} L ${idx * 80 + 48} ${440 + ((seed * (idx + 2)) % 620)} V 1600`}
                strokeWidth="1.5"
              />
              <circle
                cx={idx * 80 + 48}
                cy={440 + ((seed * (idx + 2)) % 620)}
                r="5"
                fill={c3}
                opacity="0.55"
              />
            </React.Fragment>
          ))}
        </g>
      )}

      {(motif === 'neural_mesh' || motif === 'orbital_rings') && (
        <g stroke={c3} fill="none">
          {Array.from({ length: 6 }).map((_, idx) => (
            <circle
              key={idx}
              cx={450 + ((seed * 11) % 90) - 45}
              cy={760}
              r={110 + idx * 95}
              strokeOpacity={0.28 - idx * 0.035}
              strokeWidth={idx % 2 === 0 ? '1.5' : '0.8'}
              strokeDasharray={idx % 2 === 1 ? '10 14' : undefined}
            />
          ))}
          {Array.from({ length: 14 }).map((_, idx) => {
            const x1 = ((idx * 137 + seed * 31) % 820) + 40;
            const y1 = ((idx * 241 + seed * 17) % 1360) + 120;
            const x2 = (((idx + 3) * 173 + seed * 19) % 820) + 40;
            const y2 = (((idx + 3) * 193 + seed * 29) % 1360) + 120;
            return (
              <React.Fragment key={idx}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} strokeOpacity="0.18" strokeWidth="1" />
                <circle cx={x1} cy={y1} r="4.5" fill={c3} opacity="0.6" />
              </React.Fragment>
            );
          })}
        </g>
      )}

      {(motif === 'prism_optics' || motif === 'data_waves') && (
        <g>
          {Array.from({ length: 7 }).map((_, idx) => (
            <polygon
              key={idx}
              points={`${idx * 120},1600 ${260 + idx * 80},0 ${480 + idx * 85},0 ${210 + idx * 120},1600`}
              fill={c3}
              opacity={0.05 + (idx % 3) * 0.03}
            />
          ))}
        </g>
      )}

      {/* OFFICE & DESK MOTIFS */}
      {(motif === 'architect_desk' || motif === 'lamp_glow' || motif === 'minimal_shelf') && (
        <g>
          {/* Architectural ambient lamp cone & clean desk silhouette */}
          <polygon points="450,240 120,1220 780,1220" fill={c3} opacity="0.14" />
          <rect x="60" y="1140" width="780" height="24" rx="8" fill={c3} opacity="0.28" />
          <rect x="90" y="1164" width="720" height="436" fill="#020617" opacity="0.48" />
          {/* Minimalist laptop / open notebook geometry */}
          <rect x="260" y="960" width="380" height="175" rx="14" fill={c1} stroke={c3} strokeOpacity="0.35" strokeWidth="2" />
          <rect x="285" y="982" width="330" height="132" rx="6" fill={c3} opacity="0.12" />
          {/* Desk shelf lines */}
          <line x1="120" y1="360" x2="780" y2="360" stroke={c3} strokeOpacity="0.18" strokeWidth="2" />
          <line x1="120" y1="540" x2="780" y2="540" stroke={c3} strokeOpacity="0.12" strokeWidth="2" />
        </g>
      )}

      {(motif === 'study_window' || motif === 'loft_glass' || motif === 'blueprint_draft') && (
        <g>
          {/* Tall window mullions / architectural blueprint grid */}
          {Array.from({ length: 8 }).map((_, idx) => (
            <line
              key={`v_${idx}`}
              x1={idx * 128}
              y1="0"
              x2={idx * 128}
              y2="1600"
              stroke={c3}
              strokeOpacity={motif === 'blueprint_draft' ? 0.14 : 0.2}
              strokeWidth={motif === 'blueprint_draft' ? 1 : 3}
            />
          ))}
          {Array.from({ length: 12 }).map((_, idx) => (
            <line
              key={`h_${idx}`}
              x1="0"
              y1={idx * 140}
              x2="900"
              y2={idx * 140}
              stroke={c3}
              strokeOpacity={motif === 'blueprint_draft' ? 0.12 : 0.18}
              strokeWidth={motif === 'blueprint_draft' ? 1 : 3}
            />
          ))}
          {/* Angled window sunlight beam */}
          <polygon points="80,0 520,0 900,1400 320,1600" fill={c3} opacity="0.11" />
        </g>
      )}
    </svg>
  );
};

export const WallpaperVisual: React.FC<WallpaperVisualProps> = ({ wallpaper, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (wallpaper.kind === 'image' && wallpaper.src && !imgFailed) {
    return (
      <img
        src={wallpaper.src}
        alt={wallpaper.labelEn}
        loading="eager"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`w-full h-full ${className}`}>
      <ProceduralWallpaperSvg wallpaper={wallpaper} />
    </div>
  );
};

interface WallpaperBackdropProps {
  activeWallpaper: LoginWallpaper;
  previousWallpaper: LoginWallpaper | null;
}

export const WallpaperBackdrop: React.FC<WallpaperBackdropProps> = ({
  activeWallpaper,
  previousWallpaper,
}) => {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden bg-slate-950" aria-hidden="true">
      {previousWallpaper && previousWallpaper.id !== activeWallpaper.id && (
        <div key={`prev_${previousWallpaper.id}`} className="absolute inset-0">
          <WallpaperVisual wallpaper={previousWallpaper} />
        </div>
      )}
      <div
        key={`active_${activeWallpaper.id}`}
        className="absolute inset-0 transition-opacity duration-1000 ease-out opacity-100"
      >
        <WallpaperVisual wallpaper={activeWallpaper} />
      </div>
    </div>
  );
};
