import { SignedIn } from "@clerk/nextjs";

import { ProjectForm } from "@/modules/home/ui/components/project-form";
import { ProjectsList } from "@/modules/home/ui/components/projects-list";

export default function HomePage() {
  return (
    <div id="top" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 pb-16 sm:px-8">
      <ProjectForm>
        <SignedIn>
          <ProjectsList />
        </SignedIn>
      </ProjectForm>
    </div>
  );
}
