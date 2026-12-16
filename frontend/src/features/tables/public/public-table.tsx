'use client';

import { useQuery } from '@tanstack/react-query';
import { QrCode, UtensilsCrossed } from 'lucide-react';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { CustomerActionBar } from '@/features/service-requests/customer/customer-action-bar';
import { ApiError, api } from '@/lib/api-client';

export type PublicTableData = {
  table: {
    number: number;
    name: string | null;
  };
  establishment: {
    name: string;
    logoUrl: string | null;
    brandColor: string | null;
  };
};

export function PublicTable({ qrToken }: { qrToken: string }) {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['public-table', qrToken],
    queryFn: () => api.get<PublicTableData>(`/public/tables/${encodeURIComponent(qrToken)}`),
  });

  if (isPending) {
    return (
      <main className="mx-auto max-w-md p-4">
        <LoadingSkeleton rows={4} />
      </main>
    );
  }

  // An unknown QR, a disabled table and an archived table share the same generic message.
  if (isError) {
    return (
      <main className="mx-auto max-w-md p-4">
        {error instanceof ApiError && error.status === 404 ? (
          <EmptyState
            icon={QrCode}
            title="Este QR no está disponible"
            description="Pedile al personal del local que te ayude o escaneá el código de nuevo."
          />
        ) : (
          <ErrorMessage
            message="No pudimos cargar la mesa. Revisá tu conexión e intentá de nuevo."
            onRetry={() => void refetch()}
          />
        )}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-brand-50/40 pb-28">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-md items-center gap-3 p-4">
          {data.establishment.logoUrl ? (
            <img
              src={data.establishment.logoUrl}
              alt={data.establishment.name}
              className="size-10 rounded-md object-cover"
            />
          ) : (
            <div className="flex size-10 items-center justify-center rounded-md bg-brand-100 text-brand-700">
              <UtensilsCrossed className="size-5" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm text-muted-foreground">{data.establishment.name}</p>
            <h1 className="text-lg font-semibold">
              Mesa {data.table.number}
              {data.table.name ? ` · ${data.table.name}` : ''}
            </h1>
          </div>
        </div>
        {data.establishment.brandColor ? (
          <div className="h-1" style={{ backgroundColor: data.establishment.brandColor }} aria-hidden="true" />
        ) : null}
      </header>

      {/* Aquí agrega Valen la carta (features/menu). Valen también pasa a la barra sus botones de cuenta. */}
      <CustomerActionBar qrToken={qrToken} />
    </main>
  );
}
