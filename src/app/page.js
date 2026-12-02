import { INITIAL_STATIONS } from '@/data/stations';
import VoltParkApp from '@/components/VoltParkApp';

export default function HomePage() {
  return <VoltParkApp initialStations={INITIAL_STATIONS} />;
}
