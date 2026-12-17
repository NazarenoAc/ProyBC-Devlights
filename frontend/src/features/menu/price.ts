// "13.500,50" -> 1350050. Devuelve null si el formato no es válido.
export function parsePriceToMinor(input: string): number | null {
    const text = input.replace(/[$\s]/g, '');
    const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(text);
    if (!match) return null;

    const pesos = Number((match[1] ?? '').replace(/\./g, ''));
    const cents = Number((match[2] ?? '').padEnd(2, '0'));
    const minor = pesos * 100 + cents;
    return Number.isSafeInteger(minor) ? minor : null;
}

// 1350050 -> "13500,50", para precargar el formulario de edición.
export function minorToPriceInput(minor: number): string {
    return `${Math.floor(minor / 100)},${String(minor % 100).padStart(2, '0')}`;
}
