import { PublicTable } from '@/features/tables/public/public-table';

// The page only assembles components: the menu, the action bar and the PIN panel are added
// by their owners inside features/.
export default async function PublicTablePage({ params }: { params: Promise<{ qrToken: string }> }) {
  const { qrToken } = await params;
  return <PublicTable qrToken={qrToken} />;
}
