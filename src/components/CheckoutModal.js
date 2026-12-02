'use client';

import { useState } from 'react';
import { CHARGER_TYPES } from '@/data/stations';
import {
  CheckCircleIcon,
  CloseIcon,
  CreditCardIcon,
  TicketIcon,
  WalletIcon,
} from './Icons';

export function MiniQrSvg({ code }) {
  // Deterministic 7x7 pattern derived from reservation code
  const cells = [];
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 7; col++) {
      const isCorner =
        (row < 2 && col < 2) || (row < 2 && col > 4) || (row > 4 && col < 2);
      const charCode = code.charCodeAt((row * 7 + col) % code.length) || 65;
      const filled = isCorner || (charCode + row * 3 + col * 5) % 2 === 0;
      if (filled) {
        cells.push(<rect key={`${row}-${col}`} x={col * 4 + 2} y={row * 4 + 2} width="3.4" height="3.4" rx="0.5" fill="#0f172a" />);
      }
    }
  }
  return (
    <svg width="64" height="64" viewBox="0 0 32 32" aria-label={`QR Gate Code ${code}`}>
      <rect width="32" height="32" fill="#ffffff" rx="3" />
      {cells}
    </svg>
  );
}

export default function CheckoutModal({
  draft,
  walletBalance,
  onClose,
  onConfirmReservation,
  onGoToPasses,
}) {
  const [vehiclePlate, setVehiclePlate] = useState('EV-9042-CA');
  const [vehicleModel, setVehicleModel] = useState('Tesla Model 3 / Long Range');
  const [arrivalTime, setArrivalTime] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 15);
    return now.toTimeString().slice(0, 5);
  });
  const [paymentMethod, setPaymentMethod] = useState('wallet');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8841');
  const [upiOrWalletId, setUpiOrWalletId] = useState('alex.driver@voltwallet');
  const [fleetCode, setFleetCode] = useState('CORP-EV-2026');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(null);

  if (!draft) return null;

  const { station, bay, durationMinutes, includeCharging, chargerType, targetKwh, pricing } = draft;
  const walletInsufficient = paymentMethod === 'wallet' && walletBalance < pricing.total;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!vehiclePlate.trim()) {
      setError('Please enter your vehicle license plate for automated gate entry.');
      return;
    }
    if (walletInsufficient) {
      setError('VoltWallet balance is lower than the total. Choose Card / UPI or top up in Wallet.');
      return;
    }

    setIsProcessing(true);

    const paymentLabel =
      paymentMethod === 'wallet'
        ? `VoltWallet ($${pricing.total.toFixed(2)})`
        : paymentMethod === 'card'
        ? `Visa •••• ${cardNumber.slice(-4) || '8841'}`
        : `UPI / Fleet (${fleetCode || upiOrWalletId})`;

    const today = new Date().toISOString().split('T')[0];
    const startIso = new Date(`${today}T${arrivalTime}:00`).toISOString();

    try {
      const saved = await onConfirmReservation({
        stationId: station.id,
        stationName: station.name,
        district: station.district,
        address: station.address,
        bayLabel: bay.label,
        vehiclePlate: vehiclePlate.trim().toUpperCase(),
        vehicleModel,
        startTime: startIso,
        durationMinutes,
        includeCharging,
        chargerType,
        targetKwh,
        paymentMethod: paymentLabel,
        paidWithWallet: paymentMethod === 'wallet',
        pricing,
      });
      setConfirmed(saved);
    } catch (err) {
      setError(err.message || 'Payment failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Reservation Checkout">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
              {confirmed ? 'Reservation & Payment Confirmed' : 'Reserve Bay & Digital Checkout'}
            </h2>
            <p className="panel-subtitle" style={{ marginTop: 3 }}>
              {station.name} · Bay {bay.label} ({bay.level})
            </p>
          </div>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Close checkout">
            <CloseIcon size={16} />
          </button>
        </div>

        {confirmed ? (
          <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderRadius: 12,
                background: 'var(--accent-emerald-soft)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#6ee7b7',
              }}
            >
              <CheckCircleIcon size={24} />
              <div>
                <div style={{ fontWeight: 700 }}>Digital Gate Pass Issued</div>
                <div style={{ fontSize: '0.82rem' }}>
                  Booking {confirmed.id} · Receipt {confirmed.transactionId}
                </div>
              </div>
            </div>

            <div className="qr-box">
              <MiniQrSvg code={confirmed.id} />
              <div style={{ fontSize: '0.84rem' }}>
                <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                  {confirmed.stationName}
                </div>
                <div>
                  Bay <strong>{confirmed.bayLabel}</strong> · Plate{' '}
                  <strong>{confirmed.vehiclePlate}</strong>
                </div>
                <div style={{ color: '#475569', fontSize: '0.78rem', marginTop: 3 }}>
                  Scan at entry barrier or drive through LPR camera lane
                </div>
              </div>
            </div>

            <div className="calc-card">
              <div className="price-lines" style={{ borderTop: 'none', marginTop: 0, paddingTop: 0 }}>
                <div className="price-line">
                  <span>Payment Method</span>
                  <span>{confirmed.paymentMethod}</span>
                </div>
                <div className="price-line">
                  <span>Duration</span>
                  <span>{Math.round((confirmed.durationMinutes / 60) * 10) / 10} hrs</span>
                </div>
                {confirmed.includeCharging && confirmed.chargerType && (
                  <div className="price-line">
                    <span>EV Energy Plan</span>
                    <span>
                      {confirmed.targetKwh} kWh ({CHARGER_TYPES[confirmed.chargerType].shortLabel})
                    </span>
                  </div>
                )}
                <div className="price-line total">
                  <span>Total Paid</span>
                  <span style={{ color: '#6ee7b7' }}>${confirmed.pricing.total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Back to Map
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onClose();
                  onGoToPasses();
                }}
              >
                <TicketIcon size={15} />
                View Active Passes
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="plate-input">License Plate (LPR Gate Entry)</label>
                <input
                  id="plate-input"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                  placeholder="e.g. EV-9042-CA"
                />
              </div>

              <div className="field">
                <label htmlFor="arrival-input">Arrival Time</label>
                <input
                  id="arrival-input"
                  type="time"
                  value={arrivalTime}
                  onChange={(e) => setArrivalTime(e.target.value)}
                />
              </div>

              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="model-select">Vehicle / EV Profile</label>
                <select
                  id="model-select"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                >
                  <option>Tesla Model 3 / Long Range</option>
                  <option>Hyundai Ioniq 5 (800V Fast)</option>
                  <option>Kia EV6 GT-Line</option>
                  <option>Rivian R1S Dual-Motor</option>
                  <option>Nissan Leaf (CHAdeMO)</option>
                  <option>Standard Hybrid / Sedan</option>
                </select>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Select Digital Payment Method
              </div>
              <div className="payment-methods">
                <button
                  type="button"
                  className={`pay-option ${paymentMethod === 'wallet' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('wallet')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.84rem' }}>
                    <WalletIcon size={15} />
                    VoltWallet
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                    Bal: ${walletBalance.toFixed(2)}
                  </div>
                </button>

                <button
                  type="button"
                  className={`pay-option ${paymentMethod === 'card' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('card')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.84rem' }}>
                    <CreditCardIcon size={15} />
                    Card / Pay
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                    Visa, MC, Apple Pay
                  </div>
                </button>

                <button
                  type="button"
                  className={`pay-option ${paymentMethod === 'upi' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('upi')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.84rem' }}>
                    <TicketIcon size={15} />
                    UPI / Fleet
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                    Instant Direct Pay
                  </div>
                </button>
              </div>
            </div>

            {paymentMethod === 'card' && (
              <div className="form-grid" style={{ marginTop: 12 }}>
                <div className="field" style={{ gridColumn: '1 / -1' }}>
                  <label htmlFor="card-input">Card Number</label>
                  <input
                    id="card-input"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'upi' && (
              <div className="form-grid" style={{ marginTop: 12 }}>
                <div className="field">
                  <label htmlFor="upi-input">UPI ID / Instant Handle</label>
                  <input
                    id="upi-input"
                    value={upiOrWalletId}
                    onChange={(e) => setUpiOrWalletId(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="fleet-input">Corporate Fleet Code (Optional)</label>
                  <input
                    id="fleet-input"
                    value={fleetCode}
                    onChange={(e) => setFleetCode(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="calc-card" style={{ marginTop: 16 }}>
              <div className="price-lines" style={{ borderTop: 'none', marginTop: 0, paddingTop: 0 }}>
                <div className="price-line">
                  <span>Parking Subtotal</span>
                  <span>${pricing.parkingCost.toFixed(2)}</span>
                </div>
                {includeCharging && chargerType && (
                  <div className="price-line">
                    <span>
                      EV Charge ({targetKwh} kWh · {CHARGER_TYPES[chargerType].shortLabel})
                    </span>
                    <span>${pricing.chargingCost.toFixed(2)}</span>
                  </div>
                )}
                <div className="price-line">
                  <span>Reservation Fee + Tax</span>
                  <span>${(pricing.reservationFee + pricing.tax).toFixed(2)}</span>
                </div>
                <div className="price-line total">
                  <span>Amount Due Now</span>
                  <span style={{ color: '#6ee7b7' }}>${pricing.total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {error && (
              <div
                style={{
                  marginTop: 12,
                  padding: '9px 12px',
                  borderRadius: 9,
                  background: 'var(--accent-red-soft)',
                  border: '1px solid rgba(239,68,68,0.4)',
                  color: '#fca5a5',
                  fontSize: '0.82rem',
                }}
              >
                {error}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={isProcessing}>
                {isProcessing ? 'Authorizing Payment...' : `Pay $${pricing.total.toFixed(2)} & Reserve`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
