import { useQuery } from "@tanstack/react-query";
import { FileExplorer } from "@/components/file-explorer";
import { useTRPC } from "@/trpc/client";

export function SourceFiles({ fragmentId }: { fragmentId: string }) {
  const trpc = useTRPC();
  const files = useQuery(trpc.previews.files.queryOptions({ fragmentId }, {
    staleTime: Infinity, gcTime: 30 * 60_000,
  }));
  if (files.isError) return <button className="p-4 text-sm" onClick={() => files.refetch()}>Retry loading source</button>;
  if (!files.data) return <p className="p-4 text-sm text-muted-foreground">Opening saved files…</p>;
  return <FileExplorer key={fragmentId} files={files.data} />;
}
