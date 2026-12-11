import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';

type EmptyStateProps = {
    title: string;
    description?: string;
    icon?: LucideIcon;
    action?: ReactNode;
};

export function EmptyState({ title, description, icon: Icon = Inbox, action }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-10 text-center">
            <Icon className="size-10 text-muted-foreground" aria-hidden="true" />
            <h3 className="text-lg font-semibold">{title}</h3>
            {description ? <p className="max-w-sm text-sm text-muted-foreground">{description}</p> : null}
            {action}
        </div>
    );
}