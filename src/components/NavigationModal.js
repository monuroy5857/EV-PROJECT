'use client';

import { CITY_ORIGINS, computeRouteStats } from '@/data/stations';
import { CloseIcon, NavigationIcon } from './Icons';

export default function NavigationModal({ station, origin, onChangeOrigin, onClose }) {
  if (!station) return null;

  const stats = computeRouteStats(origin, station);
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${station.coords.lat},${station.coords.lng}`;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Turn-by-Turn Navigation">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <NavigationIcon size={18} />
              Route Guidance to {station.name}
            </h2>
            <p className="panel-subtitle" style={{ marginTop: 3 }}>
              {station.address} · {station.district}
            </p>
          </div>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Close navigation">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="form-grid" style={{ marginTop: 14 }}>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="nav-origin-select">Starting Point</label>
            <select
              id="nav-origin-select"
              value={origin.id}
              onChange={(e) => {
                const next = CITY_ORIGINS.find((o) => o.id === e.target.value);
                if (next) onChangeOrigin(next);
              }}
            >
              {CITY_ORIGINS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            marginTop: 14,
          }}
        >
          <div className="calc-card" style={{ padding: 12 }}>
            <div className="kpi-label">Distance</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{stats.distanceKm} km</div>
          </div>
          <div className="calc-card" style={{ padding: 12 }}>
            <div className="kpi-label">Est. Drive Time</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#67e8f9' }}>
              {stats.etaMinutes} mins
            </div>
          </div>
          <div className="calc-card" style={{ padding: 12 }}>
            <div className="kpi-label">Road Status</div>
            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#6ee7b7', marginTop: 3 }}>
              {stats.traffic}
            </div>
          </div>
        </div>

        <div className="route-steps">
          <div className="route-step">
            <span className="step-num">1</span>
            <div>
              <strong>Depart {origin.name}</strong>
              <div className="panel-subtitle">
                GPS lock active · {station.availableSpots} spots currently open at destination
              </div>
            </div>
          </div>
          {station.routeHints.map((hint, idx) => (
            <div key={hint} className="route-step">
              <span className="step-num">{idx + 2}</span>
              <div>{hint}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            Open External GPS Maps
          </a>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done &amp; Return to Hub
          </button>
        </div>
      </div>
    </div>
  );
}
