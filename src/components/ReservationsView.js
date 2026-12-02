'use client';

import { useState } from 'react';
import { CHARGER_TYPES } from '@/data/stations';
import { MiniQrSvg } from './CheckoutModal';
import { ClockIcon, NavigationIcon, TicketIcon, WalletIcon } from './Icons';

export default function ReservationsView({
  reservations,
  stations,
  walletBalance,
  onTopUpWallet,
  onExtendReservation,
  onCancelReservation,
  onNavigateToStation,
  onBackToMap,
}) {
  const [receiptId, setReceiptId] = useState(null);

  const activeCount = reservations.filter((r) => r.status === 'Active').length;
  const totalSpent = reservations
    .filter((r) => r.status !== 'Cancelled')
    .reduce((sum, r) => sum + (r.pricing?.total || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Digital Wallet & Summary Strip */}
      <div className="panel" style={{ padding: 18 }}>
        <div className="station-row" style={{ flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
          <div>
            <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <WalletIcon size={14} />
              VoltWallet Digital Balance
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#6ee7b7' }}>
              ${walletBalance.toFixed(2)}
            </div>
            <div className="panel-subtitle">
              {activeCount} active pass{activeCount === 1 ? '' : 'es'} · Lifetime mobility spend ${totalSpent.toFixed(2)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginRight: 4 }}>
              Instant Top-Up:
            </span>
            {[25, 50, 100].map((amount) => (
              <button
                key={amount}
                type="button"
                className="btn btn-secondary"
                onClick={() => onTopUpWallet(amount)}
              >
                +${amount}
              </button>
            ))}
          </div>
        </div>
      </div>

      {reservations.length === 0 ? (
        <div className="empty-state">
          <TicketIcon size={32} />
          <h3 style={{ marginTop: 10, color: 'var(--text-primary)' }}>No Parking or EV Passes Yet</h3>
          <p style={{ marginTop: 6, fontSize: '0.88rem' }}>
            Explore the live city map, pick an open bay, calculate your duration &amp; EV charge, and reserve in seconds.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 16 }}
            onClick={onBackToMap}
          >
            Explore City Hubs
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {reservations.map((res) => {
            const station = stations.find((s) => s.id === res.stationId);
            const isCancelled = res.status === 'Cancelled';
            const showReceipt = receiptId === res.id;

            return (
              <article key={res.id} className="res-card">
                <div className="station-row">
                  <div>
                    <div style={{ fontSize: '1.02rem', fontWeight: 700 }}>{res.stationName}</div>
                    <div className="station-addr">{res.address}</div>
                  </div>
                  <span className={`status-badge ${isCancelled ? 'full' : 'open'}`}>
                    {res.status}
                  </span>
                </div>

                {!isCancelled && (
                  <div className="qr-box">
                    <MiniQrSvg code={res.id} />
                    <div style={{ fontSize: '0.8rem' }}>
                      <div style={{ fontWeight: 800 }}>Pass ID: {res.id}</div>
                      <div>
                        Bay <strong>{res.bayLabel}</strong> · Plate <strong>{res.vehiclePlate}</strong>
                      </div>
                      <div style={{ color: '#475569', fontSize: '0.74rem', marginTop: 2 }}>
                        {res.vehicleModel}
                      </div>
                    </div>
                  </div>
                )}

                <div className="station-metrics" style={{ marginTop: 2 }}>
                  <span>
                    <ClockIcon size={13} />{' '}
                    {Math.round((res.durationMinutes / 60) * 10) / 10} hrs reserved
                  </span>
                  {res.includeCharging && res.chargerType && (
                    <span style={{ color: '#6ee7b7' }}>
                      {res.targetKwh} kWh · {CHARGER_TYPES[res.chargerType].shortLabel}
                    </span>
                  )}
                  <span>Paid: ${res.pricing.total.toFixed(2)}</span>
                </div>

                {showReceipt && (
                  <div className="calc-card" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>
                      Digital Receipt · {res.transactionId}
                    </div>
                    <div className="price-lines" style={{ marginTop: 0, paddingTop: 6, fontSize: '0.78rem' }}>
                      <div className="price-line">
                        <span>Method</span>
                        <span>{res.paymentMethod}</span>
                      </div>
                      <div className="price-line">
                        <span>Parking</span>
                        <span>${res.pricing.parkingCost.toFixed(2)}</span>
                      </div>
                      <div className="price-line">
                        <span>EV Charging</span>
                        <span>${res.pricing.chargingCost.toFixed(2)}</span>
                      </div>
                      <div className="price-line">
                        <span>Fee + Tax</span>
                        <span>${(res.pricing.reservationFee + res.pricing.tax).toFixed(2)}</span>
                      </div>
                      <div className="price-line total" style={{ fontSize: '0.9rem' }}>
                        <span>Total</span>
                        <span>${res.pricing.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto' }}>
                  {station && !isCancelled && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => onNavigateToStation(station)}
                    >
                      <NavigationIcon size={14} />
                      Navigate
                    </button>
                  )}
                  {!isCancelled && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => onExtendReservation(res.id)}
                    >
                      +1h Extend
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setReceiptId(showReceipt ? null : res.id)}
                  >
                    {showReceipt ? 'Hide Receipt' : 'Receipt'}
                  </button>
                  {!isCancelled && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => onCancelReservation(res.id)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
