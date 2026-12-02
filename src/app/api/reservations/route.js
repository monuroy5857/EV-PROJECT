import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const globalStore = globalThis;
if (!globalStore.__voltParkReservations) {
  globalStore.__voltParkReservations = [];
}

export async function GET() {
  return NextResponse.json({
    reservations: globalStore.__voltParkReservations,
  });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      stationId,
      stationName,
      district,
      address,
      bayLabel,
      vehiclePlate,
      vehicleModel,
      startTime,
      durationMinutes,
      includeCharging,
      chargerType,
      targetKwh,
      paymentMethod,
      pricing,
    } = body;

    if (!stationId || !bayLabel || !vehiclePlate || !pricing) {
      return NextResponse.json(
        { error: 'Missing required reservation details.' },
        { status: 400 }
      );
    }

    const now = new Date();
    const reservation = {
      id: `VP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      transactionId: `TXN-${Date.now().toString().slice(-7)}`,
      stationId,
      stationName,
      district,
      address,
      bayLabel,
      vehiclePlate: vehiclePlate.toUpperCase(),
      vehicleModel: vehicleModel || 'Electric Vehicle',
      startTime: startTime || now.toISOString(),
      durationMinutes: Number(durationMinutes) || 120,
      includeCharging: Boolean(includeCharging),
      chargerType: includeCharging ? chargerType : null,
      targetKwh: includeCharging ? Number(targetKwh) || 25 : 0,
      paymentMethod: paymentMethod || 'Digital Wallet',
      pricing,
      status: 'Active',
      createdAt: now.toISOString(),
    };

    globalStore.__voltParkReservations.unshift(reservation);

    return NextResponse.json({ reservation }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to process reservation request.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { id, action, extraMinutes, extraCost, currentReservation } = body;

    if (!id || !action) {
      return NextResponse.json(
        { error: 'Missing reservation id or action.' },
        { status: 400 }
      );
    }

    const list = globalStore.__voltParkReservations;
    let target = list.find((item) => item.id === id);

    // On Vercel serverless cold starts, hydrate from the client snapshot if not in memory
    if (!target) {
      target = currentReservation
        ? { ...currentReservation }
        : {
            id,
            durationMinutes: 120,
            pricing: { parkingCost: 0, total: 0 },
            status: 'Active',
          };
      list.unshift(target);
    }

    if (action === 'cancel') {
      target.status = 'Cancelled';
    } else if (action === 'extend' && extraMinutes) {
      const addedCost = Number(extraCost) || 0;
      target.durationMinutes += Number(extraMinutes);
      target.pricing = {
        ...target.pricing,
        parkingCost: Number(((target.pricing?.parkingCost || 0) + addedCost).toFixed(2)),
        total: Number(((target.pricing?.total || 0) + addedCost).toFixed(2)),
      };
    }

    return NextResponse.json({ reservation: target });
  } catch {
    return NextResponse.json({ error: 'Failed to update reservation.' }, { status: 500 });
  }
}
