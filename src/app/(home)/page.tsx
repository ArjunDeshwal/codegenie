import { SignedIn } from "@clerk/nextjs";

import { ProjectForm } from "@/modules/home/ui/components/project-form";
import { ProjectsList } from "@/modules/home/ui/components/projects-list";

export default function HomePage() {
  return (
    <div id="top" className="mx-auto w-full max-w-5xl scroll-mt-20 px-5 pb-16 sm:px-8">
      <section className="pt-12 sm:pt-20">
        <h1 className="text-balance font-serif text-5xl leading-[1.03] tracking-[-0.045em] sm:text-7xl">
          What are we <em className="text-primary">building?</em>
        </h1>
        <p className="mt-4 mb-8 max-w-xl leading-6 text-muted-foreground">
          Describe an app. CodeGenie builds a working preview you can refine in chat and download as source code.
        </p>
        <ProjectForm />
      </section>
      <SignedIn>
        <ProjectsList />
      </SignedIn>
    </div>
  );
}
