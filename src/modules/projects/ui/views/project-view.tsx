"use client";

import { useAuth } from "@clerk/nextjs";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CodeIcon,
  CrownIcon,
  EyeIcon,
  MessageSquareIcon,
  MonitorIcon,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Suspense, useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";

import { SourceFiles } from "../components/source-files";
import { Button } from "@/components/ui/button";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserControl } from "@/components/user-control";
import type { FragmentSummary } from "@/lib/workspace";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTRPC } from "@/trpc/client";
import { FragmentWeb } from "../components/fragment-web";
import { MessagesContainer } from "../components/messages-container";
import { ProjectHeader } from "../components/project-header";

interface ProjectViewProps {
  projectId: string;
}

const EmptyOutput = () => (
  <div className="flex h-full flex-col items-center justify-center bg-muted/25 px-8 text-center">
    <div className="mb-4 flex size-11 items-center justify-center rounded-lg border border-border bg-card text-primary">
      <MonitorIcon className="size-5" />
    </div>
    <p className="text-sm font-medium">Your build will appear here</p>
    <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
      CodeGenie is preparing a runnable preview and its complete file tree.
    </p>
  </div>
);

const Output = ({
  activeFragment,
  tab,
}: {
  activeFragment: FragmentSummary | null;
  tab: "preview" | "code";
}) => {
  if (!activeFragment) return <EmptyOutput />;
  if (tab === "preview") return <FragmentWeb key={activeFragment.id} data={activeFragment} />;
  return <SourceFiles fragmentId={activeFragment.id} />;
};

const isActive = (status: string) => ["QUEUED", "RUNNING", "CANCEL_REQUESTED"].includes(status);

const ProjectView = ({ projectId }: ProjectViewProps) => {
  const { has } = useAuth();
  const hasProAccess = has?.({ plan: "pro" });
  const trpc = useTRPC();
  const { data: usage } = useQuery(trpc.usage.status.queryOptions());
  const hasUnlimitedAccess = usage?.isUnlimited === true;
  const isMobile = useIsMobile();
  const client = useQueryClient();
  const project = useQuery(trpc.projects.getOne.queryOptions({ id: projectId }));
  const history = useInfiniteQuery(trpc.messages.getMany.infiniteQueryOptions(
    { projectId }, { getNextPageParam: (page) => page.nextCursor },
  ));
  const { data: latest } = useQuery(trpc.generations.getLatest.queryOptions(
    { projectId }, {
      staleTime: 0,
      refetchInterval: ({ state }) => state.data && isActive(state.data.status) ? 2000 : false,
      refetchIntervalInBackground: false,
    },
  ));
  const activeGeneration = latest && isActive(latest.status) ? latest : null;
  const messages = history.data?.pages.flatMap((page) => page.items).reverse() ?? [];
  const [selection, select] = useState<string | null>(null);
  const activeFragment = messages.find((message) => message.fragment?.id === selection)?.fragment
    ?? messages.findLast((message) => message.fragment)?.fragment
    ?? project.data?.messages[0]?.fragment ?? null;
  const [outputTab, setOutputTab] = useState<"preview" | "code">("preview");
  const [mobileTab, setMobileTab] = useState<"chat" | "preview" | "code">(
    "chat"
  );

  // Parallel reads can straddle the commit that finishes a build.
  const listedStatus = messages.find((message) => message.promptGeneration?.id === latest?.id)?.promptGeneration?.status;
  const previous = useRef(latest);
  useEffect(() => {
    const prior = previous.current;
    previous.current = latest;
    if (!latest || isActive(latest.status)) return;
    const transitioned = prior !== undefined && (prior?.id !== latest.id || prior.status !== latest.status);
    if (transitioned || (listedStatus && isActive(listedStatus))) {
      client.invalidateQueries(trpc.messages.getMany.infiniteQueryFilter({ projectId }));
    }
    if (!transitioned) return;
    client.invalidateQueries(trpc.projects.getOne.queryOptions({ id: projectId }));
    client.invalidateQueries(trpc.usage.status.queryOptions());
    client.invalidateQueries(trpc.projects.getMany.queryOptions());
    if (latest.status === "SUCCEEDED") {
      select(null);
      setOutputTab("preview");
      setMobileTab("preview");
      toast.success("Build ready");
    } else if (latest.status === "CANCELLED") toast.info("Build cancelled");
    else toast.error(latest.failureMessage || "Build failed");
  }, [latest, listedStatus, projectId, client, trpc]);

  const conversation = (
    <ErrorBoundary fallback={<p className="p-4 text-sm">Unable to load conversation.</p>}>
      <Suspense fallback={<p className="p-4 text-sm text-muted-foreground">Loading conversation…</p>}>
        <MessagesContainer
          projectId={projectId}
          activeFragment={activeFragment}
          messages={messages}
          activeGeneration={activeGeneration}
          loadOlder={history.hasNextPage ? () => history.fetchNextPage() : undefined}
          loadingOlder={history.isFetchingNextPage}
          setActiveFragment={(fragment) => {
            select(fragment?.id ?? null);
            setMobileTab("preview");
          }}
        />
      </Suspense>
    </ErrorBoundary>
  );

  if (isMobile) {
    return (
      <div className="flex h-dvh flex-col bg-background">
        <ProjectHeader projectId={projectId} />
        <Tabs
          value={mobileTab}
          onValueChange={(value) => setMobileTab(value as typeof mobileTab)}
          className="min-h-0 flex-1 gap-0"
        >
          <div className="flex items-center border-b border-border px-2 py-2">
            <TabsList className="h-8 rounded-md bg-muted p-0.5">
              <TabsTrigger value="chat" className="rounded-[5px] text-xs">
                <MessageSquareIcon /> Chat
              </TabsTrigger>
              <TabsTrigger value="preview" className="rounded-[5px] text-xs">
                <EyeIcon /> Preview
              </TabsTrigger>
              <TabsTrigger value="code" className="rounded-[5px] text-xs">
                <CodeIcon /> Code
              </TabsTrigger>
            </TabsList>
            <div className="ml-auto"><UserControl /></div>
          </div>
          <TabsContent value="chat" className="min-h-0 flex flex-col data-[state=inactive]:hidden" forceMount>{conversation}</TabsContent>
          <TabsContent value="preview" className="min-h-0">
            <Output activeFragment={activeFragment} tab="preview" />
          </TabsContent>
          <TabsContent value="code" className="min-h-0">
            <Output activeFragment={activeFragment} tab="code" />
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  return (
    <div className="h-screen bg-background">
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel
          defaultSize={34}
          minSize={25}
          maxSize={48}
          className="flex min-h-0 flex-col border-r border-border"
        >
          <ProjectHeader projectId={projectId} />
          {conversation}
        </ResizablePanel>

        <ResizableHandle className="w-px bg-transparent transition-colors hover:bg-primary" />

        <ResizablePanel defaultSize={66} minSize={45} className="bg-muted/25">
          <Tabs
            className="h-full gap-0"
            value={outputTab}
            onValueChange={(value) => setOutputTab(value as typeof outputTab)}
          >
            <div className="flex h-[53px] items-center border-b border-border bg-background px-3">
              <div className="mr-4 hidden lg:block">
                <p className="text-xs text-muted-foreground">
                  Output
                </p>
              </div>
              <TabsList className="h-8 rounded-md bg-muted p-0.5">
                <TabsTrigger value="preview" className="rounded-[5px] text-xs">
                  <EyeIcon /> Preview
                </TabsTrigger>
                <TabsTrigger value="code" className="rounded-[5px] text-xs">
                  <CodeIcon /> Code
                </TabsTrigger>
              </TabsList>

              <div className="ml-auto flex items-center gap-2">
                {activeFragment && (
                  <span className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex">
                    <span className="size-1.5 rounded-full bg-primary" />
                    Build ready
                  </span>
                )}
                {!hasProAccess && !hasUnlimitedAccess && (
                  <Button asChild size="xs" variant="outline">
                    <Link href="/pricing">
                      <CrownIcon /> Upgrade
                    </Link>
                  </Button>
                )}
                <UserControl />
              </div>
            </div>

            <TabsContent value="preview" className="min-h-0">
              <Output activeFragment={activeFragment} tab="preview" />
            </TabsContent>
            <TabsContent value="code" className="min-h-0">
              <Output activeFragment={activeFragment} tab="code" />
            </TabsContent>
          </Tabs>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
};

export { ProjectView };
