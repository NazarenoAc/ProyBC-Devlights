import { Skeleton } from '@/components/ui/skeleton';

type LoadingSkeletonProps = {
    rows?: number;
};

export function LoadingSkeleton({ rows = 3 }: LoadingSkeletonProps) {
    return (
        <div className="space-y-3" role="status" aria-label="Cargando">
            {Array.from({ length: rows }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full" />
            ))}
        </div>
    );
}