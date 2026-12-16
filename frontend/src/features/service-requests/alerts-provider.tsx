'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useOpenRequests } from './use-service-requests';

type AlertsValue = {
    soundEnabled: boolean;
    toggleSound: () => void;
    pendingCount: number;
};

const AlertsContext = createContext<AlertsValue>({ soundEnabled: false, toggleSound: () => undefined, pendingCount: 0 });

export function useAlerts(): AlertsValue {
    return useContext(AlertsContext);
}

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

// Two short beeps. Generated with the browser, so no audio file is needed.
function playBeeps(context: AudioContext) {
    if (context.state !== 'running') void context.resume();
    const start = context.currentTime;
    for (const offset of [0, 0.25]) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = 880;
        gain.gain.setValueAtTime(0.0001, start + offset);
        gain.gain.exponentialRampToValueAtTime(0.3, start + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.2);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start + offset);
        oscillator.stop(start + offset + 0.22);
    }
}

// Lives in the cashier's layout, so the alert works from any screen of the panel.
// The sound starts off in every load: browsers only allow it after an explicit gesture.
export function AlertsProvider({ children }: { children: ReactNode }) {
    const requests = useOpenRequests();
    const [soundEnabled, setSoundEnabled] = useState(false);
    const audioContext = useRef<AudioContext | null>(null);
    // Ids already announced. null until the first load, so opening the panel does not beep for
    // what was already waiting (the list and the counter show it).
    const announced = useRef<Set<string> | null>(null);

    const toggleSound = useCallback(() => {
        if (soundEnabled) {
            setSoundEnabled(false);
            return;
        }
        const AudioContextClass = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
        if (!AudioContextClass) return;
        // Created inside the click: this is the gesture the browser demands.
        audioContext.current ??= new AudioContextClass();
        playBeeps(audioContext.current);
        setSoundEnabled(true);
    }, [soundEnabled]);

    const pendingIds = useMemo(
        () => (requests.data?.items ?? []).filter((request) => request.status === 'PENDING').map((request) => request.id),
        [requests.data],
    );

    useEffect(() => {
        if (!requests.data) return;
        if (announced.current === null) {
            announced.current = new Set(pendingIds);
            return;
        }
        const seen = announced.current;
        const fresh = pendingIds.filter((id) => !seen.has(id));
        for (const id of fresh) seen.add(id);
        // One sound per new request, even if it arrives by event, by polling or after a reconnection.
        if (fresh.length > 0 && soundEnabled && audioContext.current) playBeeps(audioContext.current);
    }, [requests.data, pendingIds, soundEnabled]);

    const value = useMemo(
        () => ({ soundEnabled, toggleSound, pendingCount: pendingIds.length }),
        [soundEnabled, toggleSound, pendingIds.length],
    );
    return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>;
}
