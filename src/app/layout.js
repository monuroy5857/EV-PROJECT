import './globals.css';

export const metadata = {
  title: 'VoltPark City — Smart Parking & EV Charging Platform',
  description:
    'City-wide live parking availability, EV charger finder, duration & tariff calculator, turn-by-turn navigation, instant bay reservations, and digital payments.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
