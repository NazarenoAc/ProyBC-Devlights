import { redirect } from 'next/navigation';

// La raíz no tiene contenido propio: el panel decide si hay sesión o manda al login.
export default function HomePage() {
    redirect('/dashboard');
}
