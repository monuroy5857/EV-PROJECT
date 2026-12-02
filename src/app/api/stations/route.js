import { NextResponse } from 'next/server';
import { INITIAL_STATIONS } from '@/data/stations';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('q') || '').trim().toLowerCase();
  const charger = searchParams.get('charger') || 'ALL';
  const onlyAvailable = searchParams.get('available') === 'true';

  const filtered = INITIAL_STATIONS.filter((station) => {
    const matchesQuery =
      !query ||
      station.name.toLowerCase().includes(query) ||
      station.district.toLowerCase().includes(query) ||
      station.address.toLowerCase().includes(query);

    const matchesCharger =
      charger === 'ALL' ||
      station.chargers.some((c) => c.type === charger && (!onlyAvailable || c.available > 0));

    const matchesAvailability = !onlyAvailable || station.availableSpots > 0;

    return matchesQuery && matchesCharger && matchesAvailability;
  });

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    count: filtered.length,
    stations: filtered,
  });
}
