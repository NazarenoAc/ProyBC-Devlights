import { AlertTriangle } from 'lucide-react';

import { Button } from '@/components/ui/button';

type ErrorMessageProps = {
    message?: string;
    onRetry?: () => void;
};

export function ErrorMessage({
    message = 'Ocurrió un error. Probá de nuevo en un momento.',
    onRetry,
}: ErrorMessageProps) {
    return (
        <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 rounded-lg border border-status-call/40 bg-status-call/5 p-8 text-center">
            <AlertTriangle className="size-8 text-status-call" aria-hidden="true" />
            <p className="text-sm">{message}</p>
            {onRetry ? (
                <Button variant="outline" onClick={onRetry}>
                    Reintentar
                </Button>
            ) : null}
        </div>
    );
}