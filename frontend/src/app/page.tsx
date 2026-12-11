import { EmptyState } from '@/components/common/empty-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { formatARS } from '@/lib/format';

export default function HomePage() {
    return (
        <main className="space-y-6 p-8">
            <h1 className="text-3xl font-bold text-brand-700">gastroOS</h1>
            <p>
                {formatARS(1350000)} · {formatARS(5)} · {formatARS(0)} · {formatARS(4850000)}
            </p>
            <EmptyState title="Todavía no hay mesas" description="Creá la primera desde el panel." />
            <LoadingSkeleton />
        </main>
    );
}