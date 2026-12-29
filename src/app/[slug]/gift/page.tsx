import { Suspense } from "react";
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { GiftView } from "@/components/pages/gift/view";
import { canViewSlug, fetchUndanganBySlug } from "@/lib/fetch-undangan";
import PrivateUndangan from "@/components/card/private-undangan";
import Loading from "@/components/layouts/loading";

type Props = {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{ id?: string }>;
};

export default async function UndanganPage({ params, searchParams }: Props) {
  const [{ slug }, { id: tamuId }] = await Promise.all([params, searchParams]);
  if (!(await canViewSlug(slug, tamuId))) return <PrivateUndangan />;

  const queryClient = new QueryClient();

  await queryClient.prefetchQuery({
    queryKey: ["undangan-user-page", slug],
    queryFn: () => fetchUndanganBySlug(slug),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<Loading />}>
        <GiftView slug={slug} />
      </Suspense>
    </HydrationBoundary>
  );
}
