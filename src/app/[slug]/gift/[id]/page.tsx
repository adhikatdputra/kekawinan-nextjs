import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import GiftDetailView from "@/components/pages/gift-detail/view/gift-detail-view";
import { canViewSlug, fetchUndanganBySlug } from "@/lib/fetch-undangan";
import PrivateUndangan from "@/components/card/private-undangan";

type Props = {
  params: Promise<{
    slug: string;
    id: string;
  }>;
  searchParams: Promise<{ id?: string }>;
};

export default async function UndanganPage({ params, searchParams }: Props) {
  const [route, query] = await Promise.all([params, searchParams]);
  const { slug, id } = route;
  if (!(await canViewSlug(slug, query.id))) return <PrivateUndangan />;

  const queryClient = new QueryClient();

  await queryClient.prefetchQuery({
    queryKey: ["undangan-user-page", slug],
    queryFn: () => fetchUndanganBySlug(slug),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <GiftDetailView id={id} slug={slug} tamuId={query.id} />
    </HydrationBoundary>
  );
}
