'use client';

import { useState } from 'react';

import { PinSheet } from './pin-sheet';
import { useCustomerSession } from './use-customer-session';

// For the private buttons of the table (call the waiter, see or ask for the bill).
// Wrap the action with requireSession: if this phone already entered, it runs right away;
// if not, the PIN panel opens and the action runs once the PIN is accepted.
// Render pinSheet once in the page.
//
//   const { requireSession, pinSheet } = useRequireCustomerSession(qrToken);
//   <Button onClick={() => requireSession(callWaiter)}>Llamar al mozo</Button>
//   {pinSheet}
export function useRequireCustomerSession(qrToken: string) {
    const session = useCustomerSession(qrToken);
    const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
    const authorized = session.data?.authorized === true;

    function requireSession(action: () => void) {
        if (authorized) action();
        else setPendingAction(() => action);
    }

    const pinSheet = (
        <PinSheet
            qrToken={qrToken}
            open={pendingAction !== null}
            onOpenChange={(open) => {
                if (!open) setPendingAction(null);
            }}
            onAuthorized={() => pendingAction?.()}
        />
    );

    return { authorized, requireSession, pinSheet };
}
