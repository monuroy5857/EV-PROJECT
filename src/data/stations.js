export const CHARGER_TYPES = {
  CCS2: {
    id: 'CCS2',
    label: 'CCS2 DC Fast',
    shortLabel: 'CCS2 150kW',
    powerKw: 150,
    ratePerKwh: 0.42,
    description: '150 kW Ultra-Fast DC',
  },
  NACS: {
    id: 'NACS',
    label: 'NACS Supercharge',
    shortLabel: 'NACS 250kW',
    powerKw: 250,
    ratePerKwh: 0.46,
    description: '250 kW High-Speed DC',
  },
  TYPE2: {
    id: 'TYPE2',
    label: 'Type 2 AC',
    shortLabel: 'Type 2 22kW',
    powerKw: 22,
    ratePerKwh: 0.24,
    description: '22 kW Level 2 AC',
  },
  CHADEMO: {
    id: 'CHADEMO',
    label: 'CHAdeMO DC',
    shortLabel: 'CHAdeMO 50kW',
    powerKw: 50,
    ratePerKwh: 0.36,
    description: '50 kW Rapid DC',
  },
};

export const CITY_ORIGINS = [
  { id: 'current', name: 'My Location (Civic Square)', x: 47, y: 54 },
  { id: 'north', name: 'Northgate Station', x: 34, y: 17 },
  { id: 'west', name: 'Westbrook Avenue', x: 14, y: 49 },
  { id: 'east', name: 'East Harbor Tunnel', x: 84, y: 44 },
];

export const DURATION_PRESETS = [
  { label: '30m', minutes: 30 },
  { label: '1h', minutes: 60 },
  { label: '2h', minutes: 120 },
  { label: '4h', minutes: 240 },
  { label: '8h', minutes: 480 },
  { label: '24h', minutes: 1440 },
];

function buildBays(prefix, totalParking, availableParking, chargers) {
  const bays = [];
  const evSlots = [];
  chargers.forEach((charger) => {
    for (let i = 0; i < charger.total; i++) {
      evSlots.push({
        chargerType: charger.type,
        available: i < charger.available,
      });
    }
  });

  const bayCount = Math.min(16, totalParking);
  const ratio = availableParking / Math.max(1, totalParking);
  const targetOpen = Math.round(bayCount * ratio);

  for (let i = 1; i <= bayCount; i++) {
    const num = String(i).padStart(2, '0');
    const evSlot = evSlots[i - 1] || null;
    const isAvailable = evSlot ? evSlot.available : i <= targetOpen;
    bays.push({
      id: `${prefix}-${num}`,
      label: `${prefix}-${num}`,
      level: i <= 8 ? 'Level P1' : 'Level P2',
      isEv: Boolean(evSlot),
      chargerType: evSlot ? evSlot.chargerType : null,
      status: isAvailable ? 'available' : 'occupied',
    });
  }
  return bays;
}

export const INITIAL_STATIONS = [
  {
    id: 'hub-downtown',
    name: 'Metro Central Smart Garage',
    district: 'Downtown Core',
    address: '210 Market Street, Downtown',
    coords: { lat: 37.7897, lng: -122.4014 },
    mapPos: { x: 52, y: 48 },
    hourlyRate: 4.5,
    dailyMax: 28,
    peakMultiplier: 1.15,
    totalSpots: 180,
    availableSpots: 46,
    operatingHours: '24/7 Automated Access',
    clearance: '2.2m (7\'2")',
    rating: 4.8,
    reviews: 412,
    amenities: ['Covered', '24/7 CCTV', 'EV Fast Hub', 'Elevator', 'Restrooms'],
    chargers: [
      { type: 'CCS2', total: 6, available: 4 },
      { type: 'NACS', total: 4, available: 2 },
      { type: 'TYPE2', total: 8, available: 5 },
    ],
    routeHints: [
      'Head east on Market Ave toward 3rd Street',
      'Turn left into Metro Central Underground Ramp',
      'Follow green LED ceiling beacons to Level P1 EV Zone',
    ],
  },
  {
    id: 'hub-tech',
    name: 'Innovation District Charge Plaza',
    district: 'Tech Quarter',
    address: '880 Turing Boulevard, Tech Quarter',
    coords: { lat: 37.7793, lng: -122.3921 },
    mapPos: { x: 70, y: 34 },
    hourlyRate: 3.8,
    dailyMax: 24,
    peakMultiplier: 1.1,
    totalSpots: 140,
    availableSpots: 62,
    operatingHours: '24/7 Open',
    clearance: '2.4m (7\'10")',
    rating: 4.9,
    reviews: 329,
    amenities: ['Solar Canopy', 'Ultra-Fast 250kW', 'Cafe', 'Wi-Fi', '24/7 CCTV'],
    chargers: [
      { type: 'NACS', total: 8, available: 5 },
      { type: 'CCS2', total: 8, available: 6 },
      { type: 'TYPE2', total: 6, available: 4 },
    ],
    routeHints: [
      'Take Civic Express Lane northeast toward Tech Quarter',
      'Exit at Turing Boulevard East',
      'Enter Plaza Gate B via license plate recognition lane',
    ],
  },
  {
    id: 'hub-midtown',
    name: 'Midtown Galleria Deck',
    district: 'Midtown',
    address: '450 Lexington Ave, Midtown',
    coords: { lat: 37.7851, lng: -122.4182 },
    mapPos: { x: 38, y: 38 },
    hourlyRate: 5.0,
    dailyMax: 32,
    peakMultiplier: 1.2,
    totalSpots: 220,
    availableSpots: 14,
    operatingHours: '05:00 - 01:00',
    clearance: '2.1m (6\'10")',
    rating: 4.5,
    reviews: 518,
    amenities: ['Covered', 'Shopping Access', 'Valet', 'Wheelchair Access'],
    chargers: [
      { type: 'CCS2', total: 4, available: 1 },
      { type: 'TYPE2', total: 10, available: 3 },
      { type: 'CHADEMO', total: 2, available: 1 },
    ],
    routeHints: [
      'Proceed north on Civic Square Blvd for 1.1 km',
      'Turn left onto Lexington Ave',
      'Deck entrance is immediately past the Galleria Atrium',
    ],
  },
  {
    id: 'hub-waterfront',
    name: 'Harborfront Pier Parking & EV',
    district: 'Waterfront',
    address: '15 Embarcadero Pier, Bayfront',
    coords: { lat: 37.7955, lng: -122.3937 },
    mapPos: { x: 80, y: 63 },
    hourlyRate: 4.0,
    dailyMax: 25,
    peakMultiplier: 1.0,
    totalSpots: 160,
    availableSpots: 54,
    operatingHours: '24/7 Open',
    clearance: 'Open-Air + Covered P1',
    rating: 4.7,
    reviews: 274,
    amenities: ['Scenic Pier', '24/7 CCTV', 'Restrooms', 'Bike Lockers'],
    chargers: [
      { type: 'TYPE2', total: 12, available: 9 },
      { type: 'CCS2', total: 4, available: 3 },
      { type: 'CHADEMO', total: 2, available: 2 },
    ],
    routeHints: [
      'Drive east toward Bayfront Parkway',
      'Merge right onto Embarcadero Pier Access Road',
      'EV stalls are located along Pier North Row',
    ],
  },
  {
    id: 'hub-airport',
    name: 'AeroLink Express Terminal Hub',
    district: 'Airport Corridor',
    address: '1 Terminal Loop Road, Southgate',
    coords: { lat: 37.7618, lng: -122.3885 },
    mapPos: { x: 74, y: 82 },
    hourlyRate: 5.5,
    dailyMax: 34,
    peakMultiplier: 1.0,
    totalSpots: 360,
    availableSpots: 118,
    operatingHours: '24/7 Shuttle & Access',
    clearance: '2.5m (8\'2")',
    rating: 4.8,
    reviews: 840,
    amenities: ['Long-Term Ready', 'Covered', 'Shuttle 5m', '24/7 Security', 'Tire Air'],
    chargers: [
      { type: 'NACS', total: 10, available: 7 },
      { type: 'CCS2', total: 10, available: 8 },
      { type: 'TYPE2', total: 14, available: 10 },
    ],
    routeHints: [
      'Take Southgate Expressway south for 4.2 km',
      'Take Exit 9 toward Terminal Loop / EV Express',
      'Scan reservation QR at Express Gate 2',
    ],
  },
  {
    id: 'hub-university',
    name: 'University Quarter Eco Lot',
    district: 'University District',
    address: '305 Scholar Way, North Campus',
    coords: { lat: 37.8012, lng: -122.4294 },
    mapPos: { x: 25, y: 24 },
    hourlyRate: 2.5,
    dailyMax: 16,
    peakMultiplier: 1.0,
    totalSpots: 120,
    availableSpots: 39,
    operatingHours: '24/7 Open',
    clearance: '2.3m (7\'6")',
    rating: 4.6,
    reviews: 195,
    amenities: ['Budget Friendly', 'Solar Canopy', 'Bike Lockers', 'Wheelchair Access'],
    chargers: [
      { type: 'TYPE2', total: 10, available: 6 },
      { type: 'CHADEMO', total: 4, available: 2 },
    ],
    routeHints: [
      'Follow Northgate Parkway northwest',
      'Turn right onto Scholar Way at the Campus Arch',
      'Eco Lot entrance is 150m on the left',
    ],
  },
  {
    id: 'hub-financial',
    name: 'Exchange Tower Underground',
    district: 'Financial District',
    address: '50 Montgomery Plaza, Financial Center',
    coords: { lat: 37.7911, lng: -122.4038 },
    mapPos: { x: 60, y: 42 },
    hourlyRate: 6.0,
    dailyMax: 38,
    peakMultiplier: 1.25,
    totalSpots: 190,
    availableSpots: 0,
    operatingHours: '06:00 - 23:30',
    clearance: '2.0m (6\'6")',
    rating: 4.4,
    reviews: 310,
    amenities: ['Valet', 'Covered', '24/7 CCTV', 'Car Wash'],
    chargers: [
      { type: 'CCS2', total: 4, available: 0 },
      { type: 'NACS', total: 4, available: 0 },
    ],
    routeHints: [
      'Head toward Montgomery Plaza via Pine Street',
      'Ramp entrance on right before Exchange Concourse',
    ],
  },
  {
    id: 'hub-greenbelt',
    name: 'Westside Greenbelt Park & Ride',
    district: 'Westside',
    address: '920 Sunset Parkway, Westside',
    coords: { lat: 37.7734, lng: -122.4481 },
    mapPos: { x: 20, y: 67 },
    hourlyRate: 2.0,
    dailyMax: 12,
    peakMultiplier: 1.0,
    totalSpots: 210,
    availableSpots: 94,
    operatingHours: '24/7 Open',
    clearance: 'Open-Air (Unlimited)',
    rating: 4.7,
    reviews: 230,
    amenities: ['Metro Link', 'Budget Friendly', 'Solar Canopy', 'Restrooms', 'Tire Air'],
    chargers: [
      { type: 'CCS2', total: 6, available: 5 },
      { type: 'TYPE2', total: 12, available: 10 },
      { type: 'CHADEMO', total: 2, available: 2 },
    ],
    routeHints: [
      'Head west on Sunset Parkway past Civic Park',
      'Turn south into Greenbelt Transit Plaza',
      'Direct rail transfer is adjacent to Row A',
    ],
  },
  {
    id: 'hub-medical',
    name: 'City General Medical Pavilion',
    district: 'Civic & Health',
    address: '612 Mercy Avenue, Midtown South',
    coords: { lat: 37.7772, lng: -122.4119 },
    mapPos: { x: 43, y: 72 },
    hourlyRate: 3.2,
    dailyMax: 20,
    peakMultiplier: 1.0,
    totalSpots: 150,
    availableSpots: 28,
    operatingHours: '24/7 Open',
    clearance: '2.2m (7\'2")',
    rating: 4.6,
    reviews: 405,
    amenities: ['Wheelchair Access', 'Elevator', 'Covered', '24/7 CCTV'],
    chargers: [
      { type: 'TYPE2', total: 8, available: 4 },
      { type: 'CCS2', total: 2, available: 1 },
    ],
    routeHints: [
      'Travel south on Civic Square Blvd to Mercy Ave',
      'Turn right at the Pavilion Emergency Bypass',
      'Visitor Garage & EV bays are straight ahead',
    ],
  },
  {
    id: 'hub-stadium',
    name: 'Arena & Convention SuperHub',
    district: 'South District',
    address: '777 Champions Way, South District',
    coords: { lat: 37.7685, lng: -122.3982 },
    mapPos: { x: 58, y: 66 },
    hourlyRate: 4.2,
    dailyMax: 26,
    peakMultiplier: 1.15,
    totalSpots: 280,
    availableSpots: 73,
    operatingHours: '24/7 Event & Daily',
    clearance: '2.4m (7\'10")',
    rating: 4.7,
    reviews: 612,
    amenities: ['Ultra-Fast 250kW', 'Covered', '24/7 CCTV', 'Cafe', 'Wide Bays'],
    chargers: [
      { type: 'NACS', total: 8, available: 6 },
      { type: 'CCS2', total: 6, available: 4 },
      { type: 'TYPE2', total: 8, available: 6 },
    ],
    routeHints: [
      'Head southeast on Market Street toward Champions Way',
      'Use Dedicated EV & Pre-Booked Lane 1',
      'Proceed to North Concourse P1 Charging Row',
    ],
  },
].map((station, idx) => ({
  ...station,
  bays: buildBays(
    ['M', 'I', 'G', 'H', 'A', 'U', 'E', 'W', 'C', 'S'][idx] + '1',
    station.totalSpots,
    station.availableSpots,
    station.chargers
  ),
}));

export function getStationChargerSummary(station) {
  const totalChargers = station.chargers.reduce((sum, c) => sum + c.total, 0);
  const availableChargers = station.chargers.reduce((sum, c) => sum + c.available, 0);
  const maxPowerKw = Math.max(...station.chargers.map((c) => CHARGER_TYPES[c.type].powerKw));
  return { totalChargers, availableChargers, maxPowerKw };
}

export function calculateCost({
  station,
  durationMinutes,
  includeCharging,
  chargerType,
  targetKwh,
  isPeakHour = false,
}) {
  const hours = durationMinutes / 60;
  const multiplier = isPeakHour ? station.peakMultiplier : 1;
  const rawParking = hours * station.hourlyRate * multiplier;
  const fullDays = Math.floor(durationMinutes / 1440);
  const remHours = (durationMinutes % 1440) / 60;
  const cappedParking =
    durationMinutes >= 1440
      ? fullDays * station.dailyMax + Math.min(station.dailyMax, remHours * station.hourlyRate * multiplier)
      : Math.min(station.dailyMax, rawParking);

  const chargerInfo = chargerType ? CHARGER_TYPES[chargerType] : null;
  const chargingCost =
    includeCharging && chargerInfo ? targetKwh * chargerInfo.ratePerKwh : 0;

  const reservationFee = 1.25;
  const subtotal = cappedParking + chargingCost + reservationFee;
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  return {
    parkingCost: Number(cappedParking.toFixed(2)),
    chargingCost: Number(chargingCost.toFixed(2)),
    reservationFee: Number(reservationFee.toFixed(2)),
    tax: Number(tax.toFixed(2)),
    total: Number(total.toFixed(2)),
    estimatedChargeMinutes:
      includeCharging && chargerInfo
        ? Math.max(10, Math.round((targetKwh / (chargerInfo.powerKw * 0.72)) * 60))
        : 0,
  };
}

export function computeRouteStats(origin, station) {
  const dx = station.mapPos.x - origin.x;
  const dy = station.mapPos.y - origin.y;
  const mapDist = Math.hypot(dx, dy);
  const distanceKm = Math.max(0.6, Number((mapDist * 0.16).toFixed(1)));
  const etaMinutes = Math.max(3, Math.round(distanceKm * 2.4 + 2));
  const traffic = etaMinutes > 14 ? 'Moderate Traffic' : 'Clear Roads';
  return { distanceKm, etaMinutes, traffic };
}
