"use client";

import { useClerk } from "@clerk/nextjs";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRightIcon, LoaderCircleIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { PROJECT_TEMPLATES } from "@/constants";
import { ReferenceUrlChip } from "@/components/reference-url-chip";
import { extractReferenceUrl, removeReferenceUrl } from "@/lib/reference-url";
import { useTRPC } from "@/trpc/client";

const ProjectForm = () => {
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

  return (
    <div>
      <form onSubmit={submit} className="rounded-xl border border-foreground/20 bg-card shadow-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
        <textarea
          ref={input}
          aria-label="Project description"
          value={value}
          maxLength={10_000}
          rows={4}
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
        <div className="flex items-center gap-3 p-3">
          <span className="hidden pl-2 text-xs text-muted-foreground sm:inline">Shift + Enter for a new line</span>
          <button type="submit" disabled={createProject.isPending || !value.trim()} className="ml-auto flex h-11 items-center gap-3 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground">
            {createProject.isPending ? <>Creating… <LoaderCircleIcon className="size-4 animate-spin" /></> : <>Create project <ArrowRightIcon className="size-4" /></>}
          </button>
        </div>
      </form>
      <h2 className="mt-12 mb-4 text-lg font-medium tracking-tight">Start from a template</h2>
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
        {PROJECT_TEMPLATES.map((template) => (
          <button key={template.title} type="button" onClick={() => {
            setValue(template.prompt);
            input.current?.focus({ preventScroll: true });
            input.current?.scrollIntoView({ block: "nearest" });
          }} className="group text-left text-sm leading-5 hover:text-primary">
            <svg viewBox="0 0 144 94" aria-hidden="true" className="mb-2 w-full rounded-md bg-secondary text-primary group-hover:bg-primary/15">
              <rect x="16" y="12" width="112" height="70" rx="4" fill="var(--card)" stroke="currentColor" strokeOpacity=".35" />
              <path d="M22 18h2m3 0h2m3 0h2" stroke="currentColor" strokeWidth="2" />
              <path d="M16 24H128" stroke="currentColor" opacity=".3" />
              {previews[template.title]}
            </svg>
            {template.title}
          </button>
        ))}
      </div>
    </div>
  );
};

const previews = {
  "SaaS launch page": <g fill="currentColor">
    <path d="M25 39h43v5H25zm0 8h31v5H25zm0 14h19v7H25z" />
    <circle cx="94" cy="53" r="21" opacity=".25" /><path d="m78 70 17-35 18 35z" />
  </g>,
  "Analytics cockpit": <g fill="currentColor">
    <path d="M23 31h17v44H23zm24 0h32v12H47zm38 0h35v12H85z" opacity=".25" />
    <path d="m47 68 16-12 16 5 16-11 10 4 15-9v30H47z" opacity=".18" />
    <path d="m47 68 16-12 16 5 16-11 10 4 15-9" fill="none" stroke="currentColor" strokeWidth="2" />
  </g>,
  "Team command center": <g fill="currentColor">
    {[24,58,92].map((x,i) => <g key={x} transform={`translate(${x} 31)`}>
      <rect width="18" height="3" /><rect y="8" width="28" height={14+i*4} opacity=".35" />
      {i !== 1 && <rect y={25+i*4} width="28" height="12" opacity=".15" />}
    </g>)}
  </g>,
  "Creator portfolio": <g fill="currentColor">
    <text x="24" y="49" fontSize="22" fontFamily="Georgia" fontStyle="italic">Folio</text>
    <path d="M25 59h42v2H25zm0 6h26v2H25z" />
    <path d="M77 76V51a20 20 0 0 1 40 0v25" opacity=".3" /><circle cx="97" cy="53" r="12" />
  </g>,
  "AI support desk": <g fill="currentColor">
    <path d="M23 31h27v44H23z" opacity=".2" />
    <rect x="57" y="33" width="43" height="11" rx="5" opacity=".4" />
    <rect x="78" y="48" width="42" height="11" rx="5" /><rect x="57" y="68" width="63" height="6" opacity=".2" />
  </g>,
  "Curated storefront": <g fill="currentColor">
    <path d="M23 31h30v33H23zm34 0h30v33H57zm34 0h30v33H91z" opacity=".15" />
    <path d="M31 41h14v16H31zm33 16 8-18 8 18zM23 69h19v3H23zm34 0h19v3H57zm34 0h19v3H91z" />
    <circle cx="106" cy="48" r="9" />
  </g>,
};

export { ProjectForm };
