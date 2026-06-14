import './globals.css';

export const metadata = {
  title: 'FoodMate – Group Dining AI',
  description: 'AI-powered restaurant recommendations for groups in Singapore',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-amber-50 min-h-screen font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
