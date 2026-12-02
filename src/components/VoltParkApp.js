'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CHARGER_TYPES,
  CITY_ORIGINS,
  computeRouteStats,
  getStationChargerSummary,
} from '@/data/stations';
import CityMap from './CityMap';
import StationDetails from './StationDetails';
import NavigationModal from './NavigationModal';
import CheckoutModal from './CheckoutModal';
import ReservationsView from './ReservationsView';
import {
  BoltIcon,
  CarIcon,
  MapPinIcon,
  NavigationIcon,
  SearchIcon,
  TicketIcon,
  WalletIcon,
} from './Icons';

const STORAGE_RES_KEY = 'voltpark_reservations_v1';
const STORAGE_WALLET_KEY = 'voltpark_wallet_v1';

export default function VoltParkApp({ initialStations }) {
  const [stations, setStations] = useState(initialStations);
  const [activeTab, setActiveTab] = useState('explore');
  const [liveFeed, setLiveFeed] = useState(true);

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [chargerFilter, setChargerFilter] = useState('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState('nearest');
  const [origin, setOrigin] = useState(CITY_ORIGINS[0]);

  // Selection & configurator state
  const [selectedStationId, setSelectedStationId] = useState(initialStations[0]?.id || null);
  const [selectedBayId, setSelectedBayId] = useState(
    initialStations[0]?.bays.find((b) => b.status === 'available')?.id || null
  );
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [includeCharging, setIncludeCharging] = useState(true);
  const [selectedChargerType, setSelectedChargerType] = useState('CCS2');
  const [targetKwh, setTargetKwh] = useState(35);
  const [isPeakHour, setIsPeakHour] = useState(false);

  // Modals & passes
  const [navStation, setNavStation] = useState(null);
  const [checkoutDraft, setCheckoutDraft] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [walletBalance, setWalletBalance] = useState(125.0);

  // Hydrate reservations & wallet from localStorage on mount
  useEffect(() => {
    try {
      const savedRes = localStorage.getItem(STORAGE_RES_KEY);
      if (savedRes) setReservations(JSON.parse(savedRes));
      const savedWallet = localStorage.getItem(STORAGE_WALLET_KEY);
      if (savedWallet !== null) setWalletBalance(Number(savedWallet));
    } catch {
      // Ignore storage read issues in restricted environments
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RES_KEY, JSON.stringify(reservations));
    } catch {
      // Ignore storage write issues
    }
  }, [reservations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WALLET_KEY, String(walletBalance));
    } catch {
      // Ignore storage write issues
    }
  }, [walletBalance]);

  // Simulated city-wide telemetry pulse
  useEffect(() => {
    if (!liveFeed) return undefined;
    const timer = setInterval(() => {
      setStations((prev) =>
        prev.map((station, idx) => {
          if (station.totalSpots === 0 || idx % 3 !== 0) return station;
          const delta = Math.random() > 0.5 ? 1 : -1;
          const nextSpots = Math.max(0, Math.min(station.totalSpots, station.availableSpots + delta));
          return { ...station, availableSpots: nextSpots };
        })
      );
    }, 12000);
    return () => clearInterval(timer);
  }, [liveFeed]);

  const filteredStations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = stations.filter((station) => {
      const matchesQuery =
        !q ||
        station.name.toLowerCase().includes(q) ||
        station.district.toLowerCase().includes(q) ||
        station.address.toLowerCase().includes(q);

      const matchesCharger =
        chargerFilter === 'ALL' ||
        station.chargers.some((c) => c.type === chargerFilter && (!onlyAvailable || c.available > 0));

      const matchesAvailable = !onlyAvailable || station.availableSpots > 0;

      return matchesQuery && matchesCharger && matchesAvailable;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'spots') return b.availableSpots - a.availableSpots;
      if (sortBy === 'price') return a.hourlyRate - b.hourlyRate;
      if (sortBy === 'power') {
        return getStationChargerSummary(b).maxPowerKw - getStationChargerSummary(a).maxPowerKw;
      }
      return computeRouteStats(origin, a).distanceKm - computeRouteStats(origin, b).distanceKm;
    });
  }, [stations, searchQuery, chargerFilter, onlyAvailable, sortBy, origin]);

  const selectedStation = useMemo(() => {
    return (
      stations.find((s) => s.id === selectedStationId) ||
      filteredStations[0] ||
      stations[0] ||
      null
    );
  }, [stations, filteredStations, selectedStationId]);

  const selectedBay = useMemo(() => {
    if (!selectedStation) return null;
    return (
      selectedStation.bays.find((b) => b.id === selectedBayId && b.status === 'available') ||
      selectedStation.bays.find((b) => b.status === 'available') ||
      null
    );
  }, [selectedStation, selectedBayId]);

  function handleSelectStation(station) {
    setSelectedStationId(station.id);
    const firstOpenBay = station.bays.find((b) => b.status === 'available');
    setSelectedBayId(firstOpenBay ? firstOpenBay.id : null);
    if (station.chargers.length > 0) {
      setSelectedChargerType(station.chargers[0].type);
    }
  }

  async function handleConfirmReservation(payload) {
    let createdReservation;
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        createdReservation = data.reservation;
      }
    } catch {
      // Fallback handled cleanly below if API is offline
    }

    if (!createdReservation) {
      createdReservation = {
        ...payload,
        id: `VP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        transactionId: `TXN-${Date.now().toString().slice(-7)}`,
        status: 'Active',
        createdAt: new Date().toISOString(),
      };
    }

    setReservations((prev) => [createdReservation, ...prev]);

    if (payload.paidWithWallet) {
      setWalletBalance((bal) => Math.max(0, Number((bal - payload.pricing.total).toFixed(2))));
    }

    // Mark bay occupied & decrement station count
    setStations((prev) =>
      prev.map((st) => {
        if (st.id !== payload.stationId) return st;
        return {
          ...st,
          availableSpots: Math.max(0, st.availableSpots - 1),
          chargers: st.chargers.map((c) =>
            payload.includeCharging && c.type === payload.chargerType
              ? { ...c, available: Math.max(0, c.available - 1) }
              : c
          ),
          bays: st.bays.map((b) =>
            b.label === payload.bayLabel ? { ...b, status: 'occupied' } : b
          ),
        };
      })
    );

    return createdReservation;
  }

  async function handleExtendReservation(id) {
    const target = reservations.find((r) => r.id === id);
    if (!target) return;
    const station = stations.find((s) => s.id === target.stationId);
    const extraCost = station ? station.hourlyRate : 4.0;

    try {
      await fetch('/api/reservations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          action: 'extend',
          extraMinutes: 60,
          extraCost,
          currentReservation: target,
        }),
      });
    } catch {
      // Proceed with local state update
    }

    setReservations((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              durationMinutes: r.durationMinutes + 60,
              pricing: {
                ...r.pricing,
                parkingCost: Number((r.pricing.parkingCost + extraCost).toFixed(2)),
                total: Number((r.pricing.total + extraCost).toFixed(2)),
              },
            }
          : r
      )
    );
  }

  async function handleCancelReservation(id) {
    const target = reservations.find((r) => r.id === id);
    if (!target || target.status === 'Cancelled') return;

    try {
      await fetch('/api/reservations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          action: 'cancel',
          currentReservation: target,
        }),
      });
    } catch {
      // Proceed with local state update
    }

    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'Cancelled' } : r))
    );

    // Refund to VoltWallet
    setWalletBalance((bal) => Number((bal + target.pricing.total).toFixed(2)));

    // Restore bay and charger availability
    setStations((prev) =>
      prev.map((st) => {
        if (st.id !== target.stationId) return st;
        return {
          ...st,
          availableSpots: Math.min(st.totalSpots, st.availableSpots + 1),
          chargers: st.chargers.map((c) =>
            target.includeCharging && c.type === target.chargerType
              ? { ...c, available: Math.min(c.total, c.available + 1) }
              : c
          ),
          bays: st.bays.map((b) =>
            b.label === target.bayLabel ? { ...b, status: 'available' } : b
          ),
        };
      })
    );
  }

  // City-wide KPI calculations
  const cityMetrics = useMemo(() => {
    const totalOpenSpots = stations.reduce((sum, s) => sum + s.availableSpots, 0);
    const totalSpots = stations.reduce((sum, s) => sum + s.totalSpots, 0);
    const openChargers = stations.reduce(
      (sum, s) => sum + getStationChargerSummary(s).availableChargers,
      0
    );
    const totalChargers = stations.reduce(
      (sum, s) => sum + getStationChargerSummary(s).totalChargers,
      0
    );
    const avgHourly =
      stations.reduce((sum, s) => sum + s.hourlyRate, 0) / Math.max(1, stations.length);
    const activePasses = reservations.filter((r) => r.status === 'Active').length;

    return {
      totalOpenSpots,
      totalSpots,
      openChargers,
      totalChargers,
      avgHourly,
      activePasses,
    };
  }, [stations, reservations]);

  return (
    <div className="app-shell">
      {/* Top Navigation */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <BoltIcon size={20} />
          </div>
          <div>
            <div className="brand-title">VoltPark City</div>
            <div className="brand-sub">Smart Parking &amp; EV Charging Grid</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary sections">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'explore' ? 'active' : ''}`}
            onClick={() => setActiveTab('explore')}
          >
            <MapPinIcon size={15} />
            City Map &amp; Hubs
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'passes' ? 'active' : ''}`}
            onClick={() => setActiveTab('passes')}
          >
            <TicketIcon size={15} />
            My Passes &amp; Wallet
            {cityMetrics.activePasses > 0 && (
              <span className="badge-count">{cityMetrics.activePasses}</span>
            )}
          </button>
        </nav>

        <div className="topbar-meta">
          <button
            type="button"
            className={`live-pill ${liveFeed ? '' : 'paused'}`}
            onClick={() => setLiveFeed((v) => !v)}
            title="Toggle live city-wide occupancy stream"
          >
            <span className="pulse-dot" />
            {liveFeed ? 'Live Grid Feed' : 'Feed Paused'}
          </button>
          <button
            type="button"
            className="wallet-pill"
            onClick={() => setActiveTab('passes')}
            title="Open VoltWallet & Passes"
          >
            <WalletIcon size={15} />
            <span>${walletBalance.toFixed(2)}</span>
          </button>
        </div>
      </header>

      <main className="main-wrap">
        {/* KPI Strip */}
        <section className="kpi-grid" aria-label="City-Wide Overview Metrics">
          <div className="kpi-card">
            <div>
              <div className="kpi-label">City Open Parking</div>
              <div className="kpi-value">{cityMetrics.totalOpenSpots}</div>
              <div className="kpi-sub">of {cityMetrics.totalSpots} total smart bays</div>
            </div>
            <div className="kpi-icon" style={{ background: 'var(--accent-emerald-soft)', color: '#6ee7b7' }}>
              <CarIcon size={20} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">Available EV Chargers</div>
              <div className="kpi-value">{cityMetrics.openChargers}</div>
              <div className="kpi-sub">of {cityMetrics.totalChargers} AC &amp; DC fast ports</div>
            </div>
            <div className="kpi-icon" style={{ background: 'var(--accent-cyan-soft)', color: '#67e8f9' }}>
              <BoltIcon size={20} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">Avg Parking Tariff</div>
              <div className="kpi-value">${cityMetrics.avgHourly.toFixed(2)}/hr</div>
              <div className="kpi-sub">EV from $0.24 to $0.46 / kWh</div>
            </div>
            <div className="kpi-icon" style={{ background: 'var(--accent-blue-soft)', color: '#93c5fd' }}>
              <WalletIcon size={20} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">Active Gate Passes</div>
              <div className="kpi-value">{cityMetrics.activePasses}</div>
              <div className="kpi-sub">Instant QR &amp; LPR digital entry</div>
            </div>
            <div className="kpi-icon" style={{ background: 'var(--accent-amber-soft)', color: '#fcd34d' }}>
              <TicketIcon size={20} />
            </div>
          </div>
        </section>

        {activeTab === 'explore' ? (
          <>
            {/* Search & Filters */}
            <section className="filter-bar" aria-label="Search and Filters">
              <div className="search-box">
                <span className="search-icon">
                  <SearchIcon size={16} />
                </span>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search district, hub name, or street..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="filter-group">
                {['ALL', 'CCS2', 'NACS', 'TYPE2', 'CHADEMO'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    className={`chip-btn ${chargerFilter === type ? 'active' : ''}`}
                    onClick={() => setChargerFilter(type)}
                  >
                    {type === 'ALL' ? 'All Chargers' : CHARGER_TYPES[type].shortLabel}
                  </button>
                ))}
              </div>

              <div className="filter-group">
                <button
                  type="button"
                  className={`chip-btn ${onlyAvailable ? 'active' : ''}`}
                  onClick={() => setOnlyAvailable((v) => !v)}
                >
                  Open Spots Only
                </button>

                <select
                  className="filter-select"
                  value={origin.id}
                  onChange={(e) => {
                    const next = CITY_ORIGINS.find((o) => o.id === e.target.value);
                    if (next) setOrigin(next);
                  }}
                  aria-label="Origin location for distance and navigation"
                >
                  {CITY_ORIGINS.map((o) => (
                    <option key={o.id} value={o.id}>
                      From: {o.name}
                    </option>
                  ))}
                </select>

                <select
                  className="filter-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort stations"
                >
                  <option value="nearest">Sort: Nearest</option>
                  <option value="spots">Sort: Most Open Spots</option>
                  <option value="price">Sort: Lowest Rate</option>
                  <option value="power">Sort: Fastest kW</option>
                </select>
              </div>
            </section>

            {/* Map + Hub Directory Split */}
            <section className="workspace-grid">
              <CityMap
                stations={filteredStations}
                selectedStation={selectedStation}
                onSelectStation={handleSelectStation}
                origin={origin}
                showRoute={Boolean(selectedStation)}
                onOpenNavigation={(st) => setNavStation(st)}
              />

              <div className="panel">
                <div className="panel-header">
                  <div>
                    <div className="panel-title">City Hubs ({filteredStations.length})</div>
                    <div className="panel-subtitle">
                      Real-time bay availability, pricing &amp; connector power
                    </div>
                  </div>
                </div>

                <div className="station-list">
                  {filteredStations.length === 0 ? (
                    <div className="empty-state" style={{ padding: 28 }}>
                      No hubs match your filters. Try clearing the search or charger filter.
                    </div>
                  ) : (
                    filteredStations.map((station) => {
                      const isSelected = selectedStation?.id === station.id;
                      const { availableChargers, totalChargers, maxPowerKw } =
                        getStationChargerSummary(station);
                      const route = computeRouteStats(origin, station);
                      const statusClass =
                        station.availableSpots === 0
                          ? 'full'
                          : station.availableSpots <= 18
                          ? 'limited'
                          : 'open';

                      return (
                        <article
                          key={station.id}
                          className={`station-card ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleSelectStation(station)}
                        >
                          <div className="station-row">
                            <div>
                              <div className="station-name">{station.name}</div>
                              <div className="station-addr">
                                {station.district} · {station.address}
                              </div>
                            </div>
                            <span className={`status-badge ${statusClass}`}>
                              {station.availableSpots === 0
                                ? 'Full'
                                : `${station.availableSpots} open`}
                            </span>
                          </div>

                          <div className="station-metrics">
                            <span>${station.hourlyRate.toFixed(2)}/hr</span>
                            <span>Daily max ${station.dailyMax}</span>
                            <span>
                              {availableChargers}/{totalChargers} EV free (up to {maxPowerKw}kW)
                            </span>
                            <span>
                              {route.distanceKm} km · {route.etaMinutes}m drive
                            </span>
                          </div>

                          <div className="charger-pills">
                            {station.chargers.map((c) => (
                              <span
                                key={c.type}
                                className={`charger-pill ${c.available === 0 ? 'none' : ''}`}
                              >
                                {CHARGER_TYPES[c.type].id}: {c.available}/{c.total}
                              </span>
                            ))}
                          </div>

                          <div className="card-actions">
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectStation(station);
                                setNavStation(station);
                              }}
                            >
                              <NavigationIcon size={13} />
                              Navigate
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectStation(station);
                              }}
                            >
                              Select &amp; Calculate
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            </section>

            {/* Selected Hub Inspector: Bay Grid, Duration & Pricing Calculator */}
            <StationDetails
              station={selectedStation}
              origin={origin}
              selectedBay={selectedBay}
              onSelectBay={(bay) => setSelectedBayId(bay.id)}
              durationMinutes={durationMinutes}
              onChangeDuration={setDurationMinutes}
              includeCharging={includeCharging}
              onToggleCharging={setIncludeCharging}
              selectedChargerType={selectedChargerType}
              onChangeChargerType={setSelectedChargerType}
              targetKwh={targetKwh}
              onChangeTargetKwh={setTargetKwh}
              isPeakHour={isPeakHour}
              onTogglePeakHour={setIsPeakHour}
              onOpenNavigation={(st) => setNavStation(st)}
              onOpenCheckout={(draft) => setCheckoutDraft(draft)}
            />
          </>
        ) : (
          <ReservationsView
            reservations={reservations}
            stations={stations}
            walletBalance={walletBalance}
            onTopUpWallet={(amt) => setWalletBalance((b) => Number((b + amt).toFixed(2)))}
            onExtendReservation={handleExtendReservation}
            onCancelReservation={handleCancelReservation}
            onNavigateToStation={(st) => setNavStation(st)}
            onBackToMap={() => setActiveTab('explore')}
          />
        )}
      </main>

      {navStation && (
        <NavigationModal
          station={navStation}
          origin={origin}
          onChangeOrigin={setOrigin}
          onClose={() => setNavStation(null)}
        />
      )}

      {checkoutDraft && (
        <CheckoutModal
          draft={checkoutDraft}
          walletBalance={walletBalance}
          onClose={() => setCheckoutDraft(null)}
          onConfirmReservation={handleConfirmReservation}
          onGoToPasses={() => setActiveTab('passes')}
        />
      )}
    </div>
  );
}
