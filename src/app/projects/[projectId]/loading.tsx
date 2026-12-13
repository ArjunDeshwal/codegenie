import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" className="flex h-dvh bg-background">
      <span className="sr-only">Opening workspace…</span>
      <div className="flex w-full flex-col gap-6 border-r p-4 md:w-1/3">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="ml-auto h-16 w-3/4" />
        <Skeleton className="h-28 w-5/6" />
        <Skeleton className="mt-auto h-28 w-full" />
      </div>
      <div className="hidden flex-1 flex-col gap-4 p-4 md:flex">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="flex-1" />
      </div>
    </div>
  );
}
