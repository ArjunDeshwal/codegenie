import { SignedIn } from "@clerk/nextjs";
import Image from "next/image";

import { ProjectForm } from "@/modules/home/ui/components/project-form";
import { ProjectsList } from "@/modules/home/ui/components/projects-list";

export default function HomePage() {
  return (
    <div id="top" className="scroll-mt-20">
      <section className="relative isolate flex min-h-[max(620px,calc(100svh-5rem))] flex-col items-center bg-white px-4 pt-[clamp(3rem,7svh,7rem)] text-center text-black dark:bg-[#0f1919] dark:text-white">
        <Image src="/meadow.webp" alt="" fill priority unoptimized
          className="-z-10 object-cover object-bottom dark:brightness-75" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-white via-white/20 via-45% to-transparent to-65% dark:from-[#0f1919] dark:via-[#0f1919]/90" />
        <p className="mb-5 text-sm font-medium">CodeGenie Studio</p>
        <h1 className="text-[clamp(2.1rem,5.8vw,6.4rem)] leading-[1.04] tracking-[-0.055em]">
          Describe your idea.
          <span className="block bg-linear-to-r from-black via-neutral-600 to-neutral-400 bg-clip-text pb-1 text-transparent dark:from-white dark:via-neutral-200 dark:to-neutral-400">
            Build a working app.
          </span>
        </h1>
        <p className="mt-4 max-w-lg text-balance text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-200">
          Preview your app, refine it in chat and download the source code when you’re ready.
        </p>
        <a href="#builder" className="mt-6 rounded-full bg-black px-7 py-3 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-black">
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
