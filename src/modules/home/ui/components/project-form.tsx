"use client";

import { useRequestId } from "@/hooks/use-request-id";

import { useClerk } from "@clerk/nextjs";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRightIcon, ArrowUpRightIcon, LoaderCircleIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { PROJECT_TEMPLATES } from "@/constants";
import { ReferenceUrlChip } from "@/components/reference-url-chip";
import { extractReferenceUrl, removeReferenceUrl } from "@/lib/reference-url";
import { useTRPC } from "@/trpc/client";

import { TemplatePreview } from "./template-preview";

const filters = ["All", "Websites", "Apps"] as const;
const websites = new Set(["SaaS launch page", "Creator portfolio", "Curated storefront"]);

const ProjectForm = ({ children }: { children?: React.ReactNode }) => {
  const [category, setCategory] = useState<typeof filters[number]>("All");
  const templates = PROJECT_TEMPLATES.filter(({ title }) =>
    category === "All" || websites.has(title) === (category === "Websites")
  );
  const [value, setValue] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const clerk = useClerk();
  const trpc = useTRPC();
  const request = useRequestId();
  const queryClient = useQueryClient();
  const inspectionAvailable = process.env.NEXT_PUBLIC_WEBSITE_INSPECTION_ENABLED !== "false";
  let referenceUrl: string | null = null;
  try { referenceUrl = inspectionAvailable ? extractReferenceUrl(value) : null; } catch { referenceUrl = null; }
  const createProject = useMutation(trpc.projects.create.mutationOptions({
    onSuccess: (data) => {
      queryClient.invalidateQueries(trpc.projects.getMany.queryOptions());
      queryClient.invalidateQueries(trpc.usage.status.queryOptions());
      router.push(`/projects/${data.project.id}`);
    },
    onError: (error) => {
      if (error.data?.code === "UNAUTHORIZED") clerk.openSignIn();
      if (error.data?.code === "TOO_MANY_REQUESTS") router.push("/pricing");
      toast.error(error.message);
    },
  }));

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const prompt = value.trim();
    if (!prompt || createProject.isPending) return;
    createProject.mutate({ value: prompt, referenceUrl, clientRequestId: request.forIntent(prompt) });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!event.nativeEvent.isComposing && event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submit(); }
  };

  const chooseTemplate = (prompt: string) => {
    setValue(prompt);
    input.current?.focus({ preventScroll: true });
    input.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div>
      <section className="mx-auto max-w-3xl">
        <h2 className="mb-6 text-center text-3xl font-medium tracking-tight">What are we building?</h2>
        <form onSubmit={submit} className="rounded-2xl border border-border bg-card shadow-[0_8px_32px_-16px_rgba(23,45,71,0.18)] focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
          <textarea
            ref={input}
            aria-label="Project description"
            value={value}
            maxLength={10_000}
            rows={3}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="A trail guide with offline maps and a field journal…"
            className="block w-full scroll-mt-24 resize-y bg-transparent p-5 leading-7 outline-none placeholder:text-muted-foreground sm:text-lg"
          />
          {referenceUrl && (
            <div className="px-4 pb-2">
              <ReferenceUrlChip url={referenceUrl} onRemove={() => setValue(removeReferenceUrl(value))} />
            </div>
          )}
          <div className="flex items-center gap-3 border-t p-3">
            <span className="hidden pl-2 text-xs text-muted-foreground sm:inline">Shift + Enter for a new line</span>
            <button type="submit" disabled={createProject.isPending || !value.trim()} className="ml-auto flex h-11 items-center gap-3 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-65">
              {createProject.isPending ? <>Creating… <LoaderCircleIcon className="size-4 animate-spin" /></> : <>Create project <ArrowRightIcon className="size-4" /></>}
            </button>
          </div>
        </form>
      </section>
      {children}
      <section id="templates" className="mt-16 scroll-mt-24" aria-labelledby="templates-heading">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <h2 id="templates-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">Start from a template</h2>
          <div role="group" aria-label="Filter templates" className="flex rounded-xl border bg-muted p-1">
            {filters.map(filter => (
              <button key={filter} type="button" aria-pressed={category === filter}
                onClick={() => setCategory(filter)}
                className="rounded-lg px-4 py-2 text-sm text-muted-foreground hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm">
                {filter}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map(template => (
            <button key={template.title} type="button" onClick={() => chooseTemplate(template.prompt)}
              className="group rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4">
              <TemplatePreview title={template.title} />
              <span className="mt-3 flex items-center justify-between font-medium group-hover:text-primary">
                {template.title}
                <ArrowUpRightIcon className="size-4" />
              </span>
              <span className="text-sm text-muted-foreground">{template.description}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

export { ProjectForm };
