/**
 * Formatea un monto en centavos como pesos argentinos.
 * Ejemplo: 1350000 -> "$13.500,00". Usa solo enteros, sin float.
 */
export function formatARS(minor: number): string {
    if (!Number.isSafeInteger(minor)) {
        throw new Error('formatARS espera un entero en centavos');
    }

    const sign = minor < 0 ? '-' : '';
    const abs = Math.abs(minor);
    const pesos = Math.floor(abs / 100);
    const cents = String(abs % 100).padStart(2, '0');
    const pesosWithDots = String(pesos).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return `${sign}$${pesosWithDots},${cents}`;
}

export function formatDate(date: string | Date, timeZone: string): string {
    const value = typeof date === 'string' ? new Date(date) : date;
    if (Number.isNaN(value.getTime())) return '';

    return new Intl.DateTimeFormat('es-AR', {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone,
        hour12: false,
    }).format(value);
}