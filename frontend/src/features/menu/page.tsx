'use client';

import { RequireRole } from '@/features/auth/require-role';
import { CategoriesSection } from '@/features/menu/categories-section';
import { ProductsSection } from '@/features/menu/products-section';

export default function MenuPage() {
    return (
        <RequireRole roles={['ADMIN']}>
            <div className="space-y-8">
                <h2 className="text-2xl font-bold">Carta</h2>
                <CategoriesSection />
                <ProductsSection />
            </div>
        </RequireRole>
    );
}
