import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Committee Election 2027',
  description: 'Official voting portal for Committee Election 2027',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        {children}
      </body>
    </html>
  );
}
