'use client';

import { getStationChargerSummary, computeRouteStats } from '@/data/stations';
import { BoltIcon, NavigationIcon } from './Icons';

export default function CityMap({
  stations,
  selectedStation,
  onSelectStation,
  origin,
  showRoute,
  onOpenNavigation,
}) {
  const routeStats = selectedStation ? computeRouteStats(origin, selectedStation) : null;

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <div className="panel-title">City-Wide Live Availability Map</div>
          <div className="panel-subtitle">
            Click any hub marker to inspect EV chargers, bays, pricing &amp; route
          </div>
        </div>
        {selectedStation && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onOpenNavigation(selectedStation)}
          >
            <NavigationIcon size={14} />
            Route ({routeStats.distanceKm} km · {routeStats.etaMinutes}m)
          </button>
        )}
      </div>

      <div className="map-canvas">
        <svg
          className="map-svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Water / Bayfront along east and southeast */}
          <path
            d="M 86 0 C 82 28, 92 48, 88 76 C 85 90, 91 100, 91 100 L 100 100 L 100 0 Z"
            fill="rgba(6, 182, 212, 0.14)"
          />
          <path
            d="M 86 0 C 82 28, 92 48, 88 76 C 85 90, 91 100, 91 100"
            fill="none"
            stroke="rgba(56, 189, 248, 0.35)"
            strokeWidth="0.4"
          />

          {/* City Grid Streets */}
          {[15, 30, 45, 60, 75].map((pos) => (
            <g key={pos}>
              <line
                x1="0"
                y1={pos}
                x2="87"
                y2={pos}
                stroke="rgba(148, 163, 184, 0.08)"
                strokeWidth="0.35"
              />
              <line
                x1={pos}
                y1="0"
                x2={pos}
                y2="100"
                stroke="rgba(148, 163, 184, 0.08)"
                strokeWidth="0.35"
              />
            </g>
          ))}

          {/* Major Arterial Expressways */}
          <path
            d="M 6 52 Q 46 47 86 43"
            fill="none"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="0.9"
          />
          <path
            d="M 32 4 Q 44 48 56 96"
            fill="none"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="0.9"
          />
          <path
            d="M 16 80 Q 48 64 78 24"
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="0.7"
            strokeDasharray="1.5 1.5"
          />

          {/* Greenbelt Parks */}
          <rect
            x="11"
            y="58"
            width="14"
            height="14"
            rx="3"
            fill="rgba(16, 185, 129, 0.08)"
            stroke="rgba(16, 185, 129, 0.22)"
            strokeWidth="0.3"
          />
          <rect
            x="19"
            y="16"
            width="12"
            height="11"
            rx="2.5"
            fill="rgba(16, 185, 129, 0.07)"
            stroke="rgba(16, 185, 129, 0.2)"
            strokeWidth="0.3"
          />

          {/* District Labels */}
          <text x="20" y="13" fill="rgba(148,163,184,0.45)" fontSize="2.4" fontWeight="600">
            UNIVERSITY
          </text>
          <text x="64" y="25" fill="rgba(148,163,184,0.45)" fontSize="2.4" fontWeight="600">
            TECH QUARTER
          </text>
          <text x="45" y="42" fill="rgba(148,163,184,0.45)" fontSize="2.4" fontWeight="600">
            DOWNTOWN
          </text>
          <text x="12" y="77" fill="rgba(148,163,184,0.45)" fontSize="2.4" fontWeight="600">
            WESTSIDE
          </text>
          <text x="64" y="90" fill="rgba(148,163,184,0.45)" fontSize="2.4" fontWeight="600">
            AIRPORT CORRIDOR
          </text>

          {/* Active Route Path from Origin to Selected Hub */}
          {selectedStation && showRoute && (
            <g>
              <path
                d={`M ${origin.x} ${origin.y} Q ${(origin.x + selectedStation.mapPos.x) / 2} ${
                  Math.min(origin.y, selectedStation.mapPos.y) - 6
                } ${selectedStation.mapPos.x} ${selectedStation.mapPos.y}`}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="0.95"
                strokeDasharray="1.8 1.2"
              />
            </g>
          )}
        </svg>

        {/* Origin Marker */}
        <div
          className="origin-marker"
          style={{ left: `${origin.x}%`, top: `${origin.y}%` }}
          title={origin.name}
        />
        <div
          className="origin-label"
          style={{ left: `${origin.x}%`, top: `${origin.y}%` }}
        >
          {origin.name.split('(')[0].trim()}
        </div>

        {/* Station Pins */}
        {stations.map((station) => {
          const { availableChargers } = getStationChargerSummary(station);
          const statusClass =
            station.availableSpots === 0
              ? 'status-full'
              : station.availableSpots <= 18
              ? 'status-limited'
              : 'status-open';
          const isSelected = selectedStation?.id === station.id;

          return (
            <button
              key={station.id}
              type="button"
              className={`map-pin ${statusClass} ${isSelected ? 'selected' : ''}`}
              style={{
                left: `${station.mapPos.x}%`,
                top: `${station.mapPos.y}%`,
              }}
              onClick={() => onSelectStation(station)}
              title={`${station.name} — ${station.availableSpots} spots, ${availableChargers} EV chargers`}
            >
              <BoltIcon size={11} />
              <span>
                {station.availableSpots > 0 ? `${station.availableSpots} open` : 'Full'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="map-legend">
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#34d399' }} />
          Open Availability (19+)
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#fbbf24' }} />
          Limited Spots (1–18)
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#f87171' }} />
          Full
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#38bdf8' }} />
          Origin &amp; Active Route
        </span>
      </div>
    </div>
  );
}
