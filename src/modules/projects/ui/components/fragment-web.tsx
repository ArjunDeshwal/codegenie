import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import type { FragmentSummary } from "@/lib/workspace";
import { SourceFiles } from "./source-files";
import { DownloadIcon, ExternalLinkIcon, RefreshCcwIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

interface FragmentWebProps {
  data: FragmentSummary;
}

const trustedPreviewUrl = (value: string | null | undefined) => {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname.endsWith(".e2b.dev") || url.hostname.endsWith(".e2b.app"));
  } catch { return false; }
};

const FragmentWeb = ({ data }: FragmentWebProps) => {
  const [fragmentKey, setFragmentKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const trpc = useTRPC();
  const client = useQueryClient();
  const restart = useMutation(trpc.previews.restart.mutationOptions({
    onSuccess: () => {
      client.invalidateQueries(trpc.messages.getMany.pathFilter());
      client.invalidateQueries(trpc.projects.getOne.pathFilter());
      toast.success("Preview restarted");
    },
    onError: (error) => toast.error(error.message),
  }));
  const latest = data.previewSessions[0];
  const session = restart.data && (!latest || restart.data.expiresAt > latest.expiresAt)
    ? restart.data : latest;
  const previewUrl = session?.url;
  const expiry = session?.expiresAt.getTime() ?? 0;
  const [now, setNow] = useState(Date.now);
  const expired = session?.status !== "READY" || expiry <= now || !trustedPreviewUrl(previewUrl);

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const timer = window.setTimeout(refresh, Math.max(0, expiry - Date.now()) + 50);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [expiry]);

  const onRefresh = () => {
    setFragmentKey((prev) => prev + 1);
  };

  const handleCopy = () => {
    if (!previewUrl) return;
    navigator.clipboard
      .writeText(previewUrl)
      .then(() => {
        setCopied(true);
        toast.success("Link copied");
        setTimeout(() => {
          setCopied(false);
        }, 2000);
      })
      .catch(() => {
        toast.error("Something went wrong. Please try again.");
      });
  };

  return (
    <div className="flex flex-col w-full h-full">
      <div className="flex h-11 items-center gap-2 border-b border-border bg-background px-2.5">
        <Hint text="Click to refresh" side="bottom" align="start">
          <Button size="icon-sm" variant="ghost" disabled={expired} onClick={onRefresh}>
            <RefreshCcwIcon />
          </Button>
        </Hint>
        <Hint text="Click to copy" side="bottom">
          <Button
            size="sm"
            variant="outline"
            className="h-7 min-w-0 flex-1 justify-start rounded-md bg-muted/45 text-start text-xs font-normal text-muted-foreground shadow-none"
            disabled={!previewUrl || copied || expired}
            onClick={handleCopy}
          >
            <span className="truncate">{expired ? "Preview expired" : previewUrl}</span>
          </Button>
        </Hint>
        <Hint text="Open in a new tab" side="bottom" align="start">
          <Button
            size="icon-sm"
            disabled={!previewUrl || expired}
            variant="ghost"
            onClick={() => {
              if (!previewUrl || !trustedPreviewUrl(previewUrl)) {
                return;
              }
              window.open(previewUrl, "_blank", "noopener,noreferrer");
            }}
          >
            <ExternalLinkIcon />
          </Button>
        </Hint>
        <Hint text="Download source" side="bottom" align="start">
          <Button asChild size="icon-sm" variant="ghost">
            <a href={`/api/fragments/${data.id}/download`} download><DownloadIcon /></a>
          </Button>
        </Hint>
      </div>
      {expired ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-card p-3 text-xs">
            <span>{data.isRestorable ? "Saved files · Restart uses no credits" : "Saved files · Legacy preview unavailable"}</span>
            {data.isRestorable && (
              <Button size="sm" disabled={restart.isPending} onClick={() => restart.mutate({ fragmentId: data.id })}>
                <RefreshCcwIcon /> {restart.isPending ? "Restarting…" : "Restart preview"}
              </Button>
            )}
          </div>
          <div className="min-h-0 flex-1"><SourceFiles fragmentId={data.id} /></div>
        </>
      ) : (
        <iframe
          key={fragmentKey}
          className="h-full w-full"
          sandbox="allow-forms allow-scripts allow-same-origin"
          loading="lazy"
          src={previewUrl || undefined}
          title={`${data.title} preview`}
        />
      )}
    </div>
  );
};

export { FragmentWeb };
