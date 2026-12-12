"use client";

import { useClerk } from "@clerk/nextjs";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRightIcon, ArrowUpRightIcon, LayersIcon, LoaderCircleIcon } from "lucide-react";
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
  const [front, setFront] = useState(3);
  const templates = PROJECT_TEMPLATES.filter(({ title }) =>
    category === "All" || websites.has(title) === (category === "Websites")
  );
  const [value, setValue] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const clerk = useClerk();
  const trpc = useTRPC();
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
    createProject.mutate({ value: prompt, referenceUrl, clientRequestId: crypto.randomUUID() });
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
      <div className="flex items-center justify-between gap-6 pt-10 pb-7 md:py-12">
        <div>
          <h1 className="text-balance font-serif text-5xl leading-[1.03] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
            What are we <em className="text-primary">building?</em>
          </h1>
          <p className="mt-4 max-w-lg leading-6 text-muted-foreground">
            Describe an app. CodeGenie builds a working preview you can refine in chat and download as source code.
          </p>
        </div>
        <button type="button" aria-label="Show next template preview"
          onClick={() => setFront((front + 1) % PROJECT_TEMPLATES.length)}
          className="group relative mr-10 hidden aspect-[8/5] w-48 shrink-0 rounded-lg md:block lg:w-60">
          {[2, 1, 0].map(offset => {
            const item = PROJECT_TEMPLATES[(front + offset) % PROJECT_TEMPLATES.length];
            return (
              <span key={item.title} className={`absolute inset-0 motion-safe:transition-transform ${[
                "-rotate-3 group-hover:-rotate-6",
                "translate-x-4 rotate-6 group-hover:translate-x-6",
                "translate-x-7 rotate-12 group-hover:translate-x-10 group-hover:rotate-[16deg]",
              ][offset]}`}>
                <TemplatePreview title={item.title} stacked />
              </span>
            );
          })}
          <span className="absolute -right-4 -bottom-3 flex size-10 items-center justify-center rounded-full border bg-card shadow-md group-hover:text-primary">
            <LayersIcon className="size-5" />
          </span>
        </button>
      </div>
      <form onSubmit={submit} className="rounded-2xl border border-foreground/20 bg-card shadow-[0_8px_32px_-16px_rgba(30,54,38,0.25)] focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
        <textarea
          ref={input}
          aria-label="Project description"
          value={value}
          maxLength={10_000}
          rows={3}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="A booking calendar for my pottery studio with a waitlist for full classes…"
          className="block w-full scroll-mt-24 resize-y bg-transparent p-5 leading-7 outline-none placeholder:text-muted-foreground sm:text-lg"
        />
        {referenceUrl && (
          <div className="px-4 pb-2">
            <ReferenceUrlChip url={referenceUrl} onRemove={() => setValue(removeReferenceUrl(value))} />
          </div>
        )}
        <div className="flex items-center gap-3 border-t p-3">
          <span className="hidden pl-2 text-xs text-muted-foreground sm:inline">Shift + Enter for a new line</span>
          <button type="submit" disabled={createProject.isPending || !value.trim()} className="ml-auto flex h-11 items-center gap-3 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-65">
            {createProject.isPending ? <>Creating… <LoaderCircleIcon className="size-4 animate-spin" /></> : <>Create project <ArrowRightIcon className="size-4" /></>}
          </button>
        </div>
      </form>
      {children}
      <section className="mt-12" aria-labelledby="templates-heading">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <h2 id="templates-heading" className="text-2xl font-semibold tracking-tight">Start from a template</h2>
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
