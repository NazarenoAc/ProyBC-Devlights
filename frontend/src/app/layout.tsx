import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
    title: 'gastroOS',
    description: 'Gestión de mesas y atención gastronómica mediante QR',
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="es-AR">
        <body>{children}</body>
        </html>
    );
}