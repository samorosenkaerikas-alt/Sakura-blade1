import {
  HUB_RADIUS,
  MinimapData,
  WORLD_RADIUS,
  WORLD_REGIONS,
  WORLD_STATIONS,
} from '../game/types';

interface MinimapProps {
  data: MinimapData;
}

export function Minimap({ data }: MinimapProps) {
  const region = WORLD_REGIONS[data.regionId];
  const hubPct = (HUB_RADIUS / WORLD_RADIUS) * 46;
  const px = 50 + data.playerX * 46;
  const py = 50 + data.playerZ * 46;
  const arrowDeg = (-data.playerYaw * 180) / Math.PI + 180;

  return (
    <div className="pointer-events-none flex flex-col items-end gap-1.5">
      <div className="relative w-[108px] h-[108px] sm:w-[138px] sm:h-[138px] rounded-full bg-[#131522]/90 border-2 border-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.6)] overflow-hidden">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <clipPath id="minimap-clip">
              <circle cx="50" cy="50" r="47" />
            </clipPath>
          </defs>

          <g clipPath="url(#minimap-clip)">
            {/* Biome diagonal sectors matching getRegionAt(x, z) */}
            <polygon points="50,50 0,0 100,0" fill="#183f36" />
            <polygon points="50,50 100,0 100,100" fill="#4f3616" />
            <polygon points="50,50 100,100 0,100" fill="#4e1d15" />
            <polygon points="50,50 0,100 0,0" fill="#19344f" />

            {/* Subtle biome border diagonals */}
            <line x1="0" y1="0" x2="100" y2="100" stroke="rgba(255,255,255,0.14)" strokeWidth="0.7" />
            <line x1="100" y1="0" x2="0" y2="100" stroke="rgba(255,255,255,0.14)" strokeWidth="0.7" />

            {/* Cardinal cobblestone roads */}
            <line x1="50" y1="4" x2="50" y2="96" stroke="rgba(241,235,224,0.34)" strokeWidth="3.2" />
            <line x1="4" y1="50" x2="96" y2="50" stroke="rgba(241,235,224,0.34)" strokeWidth="3.2" />

            {/* Central safe hub (Sakuros Kaimelis) */}
            <circle
              cx="50"
              cy="50"
              r={hubPct}
              fill="#3d243b"
              stroke="#f472b6"
              strokeWidth="1.2"
              strokeOpacity="0.85"
            />

            {/* 4 Boss sanctuary rings */}
            <circle cx="50" cy={50 - (58 / WORLD_RADIUS) * 46} r="4.8" fill="none" stroke="#34d399" strokeWidth="0.9" strokeOpacity="0.75" />
            <circle cx={50 + (58 / WORLD_RADIUS) * 46} cy="50" r="4.8" fill="none" stroke="#fbbf24" strokeWidth="0.9" strokeOpacity="0.75" />
            <circle cx={50 - (58 / WORLD_RADIUS) * 46} cy="50" r="4.8" fill="none" stroke="#38bdf8" strokeWidth="0.9" strokeOpacity="0.75" />
            <circle cx="50" cy={50 + (58 / WORLD_RADIUS) * 46} r="4.8" fill="none" stroke="#f97316" strokeWidth="0.9" strokeOpacity="0.75" />

            {/* Village station markers */}
            {WORLD_STATIONS.map((st) => {
              const sx = 50 + (st.x / WORLD_RADIUS) * 46;
              const sy = 50 + (st.z / WORLD_RADIUS) * 46;
              const color = st.id === 'shop' ? '#fbbf24' : st.id === 'upgrades' ? '#c084fc' : '#f472b6';
              if (st.id === 'tower') {
                return (
                  <polygon
                    key={st.id}
                    points={`${sx},${sy - 2.6} ${sx + 2.4},${sy} ${sx},${sy + 2.6} ${sx - 2.4},${sy}`}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth="0.5"
                  />
                );
              }
              return (
                <circle
                  key={st.id}
                  cx={sx}
                  cy={sy}
                  r="1.9"
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth="0.5"
                />
              );
            })}

            {/* Unopened chests, enemies & biome bosses */}
            {data.blips.map((b, idx) => {
              const bx = 50 + b.x * 46;
              const by = 50 + b.z * 46;
              if (b.kind === 'chest') {
                return (
                  <rect
                    key={idx}
                    x={bx - 1.6}
                    y={by - 1.6}
                    width="3.2"
                    height="3.2"
                    rx="0.5"
                    fill="#fde047"
                    stroke="#451a03"
                    strokeWidth="0.5"
                  />
                );
              }
              if (b.kind === 'boss') {
                return (
                  <polygon
                    key={idx}
                    points={`${bx},${by - 3.6} ${bx + 3.2},${by} ${bx},${by + 3.6} ${bx - 3.2},${by}`}
                    fill="#fbbf24"
                    stroke="#991b1b"
                    strokeWidth="0.9"
                  />
                );
              }
              return (
                <circle
                  key={idx}
                  cx={bx}
                  cy={by}
                  r="1.65"
                  fill="#fb7185"
                  stroke="#4c0519"
                  strokeWidth="0.45"
                />
              );
            })}

            {/* Hero directional pointer */}
            <g transform={`translate(${px}, ${py}) rotate(${arrowDeg})`}>
              <polygon
                points="0,-4.4 3.1,3.2 0,1.6 -3.1,3.2"
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth="0.9"
              />
            </g>
          </g>

          {/* Outer ring & Lithuanian compass marks */}
          <circle cx="50" cy="50" r="47" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
          <text x="50" y="9.5" textAnchor="middle" fill="#a7f3d0" fontSize="6.5" fontWeight="700">Š</text>
          <text x="91" y="52.2" textAnchor="middle" fill="#fde68a" fontSize="6.5" fontWeight="700">R</text>
          <text x="50" y="94.5" textAnchor="middle" fill="#fdba74" fontSize="6.5" fontWeight="700">P</text>
          <text x="9" y="52.2" textAnchor="middle" fill="#bae6fd" fontSize="6.5" fontWeight="700">V</text>
        </svg>
      </div>

      <div className="rounded-lg bg-[#131522]/86 border border-white/15 px-2.5 py-1 text-right shadow-md max-w-[164px]">
        <p
          className="text-[11px] font-bold leading-tight truncate"
          style={{ color: region.mapColor }}
        >
          {region.name}
        </p>
        <p className="text-[10px] text-white/75 leading-tight truncate">
          {region.subtitle}
        </p>
      </div>
    </div>
  );
}
