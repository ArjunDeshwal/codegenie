import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";

import { getQueryClient, trpc } from "@/trpc/server";
import { ProjectView } from "@/modules/projects/ui/views/project-view";
import Loading from "./loading";
import { Suspense } from "react";

interface ProjectPageProps {
  params: Promise<{ projectId: string }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { projectId } = await params;

  const queryClient = getQueryClient();
  await Promise.all([
    queryClient.prefetchQuery(trpc.projects.getOne.queryOptions({ id: projectId })),
    queryClient.prefetchInfiniteQuery(trpc.messages.getMany.infiniteQueryOptions(
      { projectId }, { getNextPageParam: (page) => page.nextCursor },
    )),
    queryClient.prefetchQuery(trpc.generations.getLatest.queryOptions({ projectId })),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ErrorBoundary fallback={<p>Error...</p>}>
        <Suspense fallback={<Loading />}>
          <ProjectView key={projectId} projectId={projectId} />
        </Suspense>
      </ErrorBoundary>
    </HydrationBoundary>
  );
}
