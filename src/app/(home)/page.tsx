import { SignedIn } from "@clerk/nextjs";
import { Meadow } from "@/modules/home/ui/components/meadow";

import { ProjectForm } from "@/modules/home/ui/components/project-form";
import { ProjectsList } from "@/modules/home/ui/components/projects-list";

export default function HomePage() {
  return (
    <div id="top" className="scroll-mt-20">
      <section className="relative isolate flex min-h-[max(620px,calc(100svh-5rem))] flex-col items-center bg-white px-4 pt-[clamp(3rem,5svh,7rem)] text-center text-black">
        <Meadow />
        <p className="mb-5 text-sm font-medium">CodeGenie Studio</p>
        <h1 className="text-[clamp(2.1rem,min(5.8vw,9svh),6.4rem)] leading-[1.04] tracking-[-0.055em]">
          Describe your idea.
          <span className="headline-fade block pb-1">
            Build a working app.
          </span>
        </h1>
        <p className="mt-4 max-w-lg text-balance text-base leading-relaxed text-neutral-600 sm:text-lg">
          Preview your app, refine it in chat and download the source code when you’re ready.
        </p>
        <a href="#builder" className="mt-6 rounded-full bg-black px-7 py-3 text-sm font-medium text-white hover:bg-neutral-800">
          Start building
        </a>
      </section>
      <div id="builder" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 pt-12 pb-16 sm:px-8">
        <ProjectForm>
          <SignedIn>
            <ProjectsList />
          </SignedIn>
        </ProjectForm>
      </div>
    </div>
  );
}
