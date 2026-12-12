"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { ArrowUpRightIcon, BoxIcon, Clock3Icon, PlusIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useTRPC } from "@/trpc/client";
import { ProjectArt, projectArt } from "./project-art";

const ProjectsList = () => {
  const { user } = useUser();
  const trpc = useTRPC();
  const { data: projects, isError, refetch } = useQuery(trpc.projects.getMany.queryOptions());

  return (
    <section className="mt-14 scroll-mt-20" id="projects">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-sm text-muted-foreground">
            Your workspace
          </p>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Continue building{user?.firstName ? `, ${user.firstName}` : ""}
          </h2>
        </div>
        <Button asChild variant="outline" size="sm" className="rounded-lg bg-card/60">
          <Link href="#builder">
            <PlusIcon />
            New project
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {!projects && !isError &&
          Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-40 rounded-2xl" />
          ))}

        {isError && !projects && (
          <div className="col-span-full flex items-center gap-4 text-sm">
            Couldn’t load projects.
            <Button variant="outline" onClick={() => refetch()}>Retry</Button>
          </div>
        )}

        {projects?.length === 0 && (
          <div className="col-span-full flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/35 px-6 py-12 text-center">
            <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BoxIcon className="size-5" />
            </div>
            <p className="text-sm font-medium">Your first build starts above</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Pick a starting point or describe an original idea.
            </p>
          </div>
        )}

        {projects?.map(project => {
          const art = projectArt(project.id);
          return (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              style={{ background: `linear-gradient(155deg, ${art.paper} 32%, white 132%)` }}
              className="group relative isolate min-w-0 overflow-hidden rounded-2xl p-5 ring-1 ring-black/5 ring-inset hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 motion-safe:transition motion-safe:hover:-translate-y-1"
            >
              <div className="flex items-start justify-between">
                <ProjectArt art={art} />
                <span className="relative grid size-8 place-items-center rounded-full bg-white/80 group-hover:bg-white">
                  <ArrowUpRightIcon className="size-4" />
                </span>
              </div>
              <h3 className="relative mt-5 truncate text-lg font-semibold tracking-tight" title={project.name}>
                {project.name}
              </h3>
              <div className="relative mt-1 flex items-center justify-between gap-2">
                <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock3Icon className="size-3 shrink-0" />
                  Updated {formatDistanceToNow(project.updatedAt, { addSuffix: true })}
                </p>
                {project.activeGeneration && <Badge className="shrink-0">Building</Badge>}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export { ProjectsList };
