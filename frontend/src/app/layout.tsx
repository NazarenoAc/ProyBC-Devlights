import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import { QueryProvider } from '@/providers/query-provider';

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
    title: 'gastroOS',
    description: 'Gestión de mesas y atención gastronómica mediante QR',
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="es-AR" className={cn("font-sans", geist.variable)}>
        <body> <QueryProvider>{children}</QueryProvider></body>
        </html>
    );
}