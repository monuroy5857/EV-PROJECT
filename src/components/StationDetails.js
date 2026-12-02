'use client';

import {
  CHARGER_TYPES,
  DURATION_PRESETS,
  calculateCost,
  computeRouteStats,
  getStationChargerSummary,
} from '@/data/stations';
import { BoltIcon, CarIcon, ClockIcon, CreditCardIcon, NavigationIcon } from './Icons';

function formatDuration(minutes) {
  if (minutes < 60) return `${minutes} mins`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hrs} hr${hrs > 1 ? 's' : ''}` : `${hrs}h ${mins}m`;
}

export default function StationDetails({
  station,
  origin,
  selectedBay,
  onSelectBay,
  durationMinutes,
  onChangeDuration,
  includeCharging,
  onToggleCharging,
  selectedChargerType,
  onChangeChargerType,
  targetKwh,
  onChangeTargetKwh,
  isPeakHour,
  onTogglePeakHour,
  onOpenNavigation,
  onOpenCheckout,
}) {
  if (!station) return null;

  const { totalChargers, availableChargers } = getStationChargerSummary(station);
  const routeStats = computeRouteStats(origin, station);
  const activeChargerType =
    selectedChargerType && station.chargers.some((c) => c.type === selectedChargerType)
      ? selectedChargerType
      : station.chargers[0]?.type || null;

  const pricing = calculateCost({
    station,
    durationMinutes,
    includeCharging,
    chargerType: activeChargerType,
    targetKwh,
    isPeakHour,
  });

  const isStationFull = station.availableSpots === 0;

  return (
    <section className="detail-panel" aria-label="Selected Station Details">
      <div className="station-row" style={{ flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '1.22rem', fontWeight: 700 }}>{station.name}</h2>
            <span
              className={`status-badge ${
                isStationFull ? 'full' : station.availableSpots <= 18 ? 'limited' : 'open'
              }`}
            >
              {isStationFull
                ? 'Currently Full'
                : `${station.availableSpots} / ${station.totalSpots} Spots Open`}
            </span>
          </div>
          <p className="station-addr" style={{ marginTop: 4 }}>
            {station.address} · {station.district} · Rating {station.rating} ({station.reviews} reviews)
          </p>
          <div className="amenity-row">
            <span className="amenity-tag">Hours: {station.operatingHours}</span>
            <span className="amenity-tag">Clearance: {station.clearance}</span>
            {station.amenities.map((amenity) => (
              <span key={amenity} className="amenity-tag">
                {amenity}
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onOpenNavigation(station)}
          >
            <NavigationIcon size={15} />
            Navigate ({routeStats.distanceKm} km · {routeStats.etaMinutes} min)
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isStationFull || !selectedBay}
            onClick={() =>
              onOpenCheckout({
                station,
                bay: selectedBay,
                durationMinutes,
                includeCharging,
                chargerType: activeChargerType,
                targetKwh,
                pricing,
              })
            }
          >
            <CreditCardIcon size={15} />
            {isStationFull ? 'Hub Full' : `Reserve ${selectedBay ? selectedBay.label : 'Bay'} · $${pricing.total.toFixed(2)}`}
          </button>
        </div>
      </div>

      <div className="detail-grid">
        {/* Left: EV Charger Breakdown + Interactive Bay Map */}
        <div className="calc-card">
          <div className="station-row" style={{ marginBottom: 12 }}>
            <div>
              <h3 style={{ fontSize: '0.96rem', fontWeight: 700 }}>
                EV Chargers &amp; Live Bay Selector
              </h3>
              <p className="panel-subtitle">
                {availableChargers} of {totalChargers} EV connectors ready · Select a parking or EV bay
              </p>
            </div>
          </div>

          <div className="charger-pills" style={{ marginBottom: 14 }}>
            {station.chargers.map((charger) => {
              const info = CHARGER_TYPES[charger.type];
              return (
                <div
                  key={charger.type}
                  className={`charger-pill ${charger.available === 0 ? 'none' : ''}`}
                  style={{ padding: '6px 10px' }}
                >
                  <strong style={{ color: '#6ee7b7' }}>{info.shortLabel}</strong> ·{' '}
                  {charger.available}/{charger.total} free · ${info.ratePerKwh.toFixed(2)}/kWh
                </div>
              );
            })}
          </div>

          <div className="bay-grid">
            {station.bays.map((bay) => {
              const isSelected = selectedBay?.id === bay.id;
              const isAvailable = bay.status === 'available';
              return (
                <button
                  key={bay.id}
                  type="button"
                  disabled={!isAvailable}
                  onClick={() => {
                    onSelectBay(bay);
                    if (bay.isEv && bay.chargerType) {
                      onToggleCharging(true);
                      onChangeChargerType(bay.chargerType);
                    }
                  }}
                  className={`bay-btn ${isAvailable ? 'available' : 'occupied'} ${
                    isSelected ? 'selected' : ''
                  }`}
                >
                  <div className="bay-code" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    {bay.isEv ? <BoltIcon size={12} /> : <CarIcon size={12} />}
                    {bay.label}
                  </div>
                  <div className="bay-type">
                    {!isAvailable
                      ? 'Occupied'
                      : bay.isEv
                      ? CHARGER_TYPES[bay.chargerType].id
                      : bay.level}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Parking Duration & EV Charging Cost Calculator */}
        <div className="calc-card">
          <div className="station-row">
            <div>
              <h3 style={{ fontSize: '0.96rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ClockIcon size={16} />
                Parking Duration &amp; Pricing Calculator
              </h3>
              <p className="panel-subtitle">
                Base rate ${station.hourlyRate.toFixed(2)}/hr · Daily cap ${station.dailyMax.toFixed(2)}
              </p>
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={isPeakHour}
                onChange={(e) => onTogglePeakHour(e.target.checked)}
              />
              Peak Hour ({Math.round((station.peakMultiplier - 1) * 100)}% surge)
            </label>
          </div>

          <div style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
              <span>Parking Duration</span>
              <strong style={{ color: '#67e8f9' }}>{formatDuration(durationMinutes)}</strong>
            </div>

            <div className="preset-row">
              {DURATION_PRESETS.map((preset) => (
                <button
                  key={preset.minutes}
                  type="button"
                  className={`preset-btn ${durationMinutes === preset.minutes ? 'active' : ''}`}
                  onClick={() => onChangeDuration(preset.minutes)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <input
              type="range"
              className="range-input"
              min="30"
              max="1440"
              step="30"
              value={durationMinutes}
              onChange={(e) => onChangeDuration(Number(e.target.value))}
              aria-label="Parking duration in minutes"
            />
          </div>

          <div
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 10,
              background: 'var(--bg-app)',
              border: '1px solid var(--border)',
            }}
          >
            <div className="station-row" style={{ alignItems: 'center' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeCharging}
                  onChange={(e) => onToggleCharging(e.target.checked)}
                />
                Add EV Charging Session
              </label>
              {includeCharging && (
                <span style={{ fontSize: '0.76rem', color: '#6ee7b7' }}>
                  Est. {pricing.estimatedChargeMinutes} min charge
                </span>
              )}
            </div>

            {includeCharging && activeChargerType && (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {station.chargers.map((c) => (
                    <button
                      key={c.type}
                      type="button"
                      className={`preset-btn ${activeChargerType === c.type ? 'active' : ''}`}
                      onClick={() => onChangeChargerType(c.type)}
                    >
                      {CHARGER_TYPES[c.type].shortLabel} (${CHARGER_TYPES[c.type].ratePerKwh.toFixed(2)}/kWh)
                    </button>
                  ))}
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <span>Target Energy Delivery</span>
                    <strong style={{ color: '#6ee7b7' }}>{targetKwh} kWh (~+{Math.round(targetKwh * 5.8)} km range)</strong>
                  </div>
                  <input
                    type="range"
                    className="range-input"
                    min="10"
                    max="90"
                    step="5"
                    value={targetKwh}
                    onChange={(e) => onChangeTargetKwh(Number(e.target.value))}
                    aria-label="Target kWh energy"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="price-lines">
            <div className="price-line">
              <span>Parking ({formatDuration(durationMinutes)})</span>
              <span>${pricing.parkingCost.toFixed(2)}</span>
            </div>
            {includeCharging && activeChargerType && (
              <div className="price-line">
                <span>
                  EV Energy ({targetKwh} kWh · {CHARGER_TYPES[activeChargerType].id})
                </span>
                <span>${pricing.chargingCost.toFixed(2)}</span>
              </div>
            )}
            <div className="price-line">
              <span>Instant Gate Reservation Fee</span>
              <span>${pricing.reservationFee.toFixed(2)}</span>
            </div>
            <div className="price-line">
              <span>City Mobility Tax (8%)</span>
              <span>${pricing.tax.toFixed(2)}</span>
            </div>
            <div className="price-line total">
              <span>Total Estimated Cost</span>
              <span style={{ color: '#6ee7b7' }}>${pricing.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
