'use client';

import { useEffect, useState } from 'react';

// The current time, refreshed every interval. For counters like "waiting for 2 min".
export function useNow(intervalMs = 1000): number {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), intervalMs);
        return () => clearInterval(timer);
    }, [intervalMs]);
    return now;
}
