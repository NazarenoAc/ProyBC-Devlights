// Partes iguales en centavos enteros: los primeros `extra` pagan 1 centavo más y la suma da exacta.
export function splitBill(totalMinor: number, people: number) {
    return { base: Math.floor(totalMinor / people), extra: totalMinor % people };
}
