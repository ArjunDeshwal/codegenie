import { CheckIcon } from "lucide-react";

import { Navbar } from "@/modules/home/ui/components/navbar";

const principles = [
  "Your projects remain tied to your account",
  "Every build includes inspectable source code",
  "Continue refining from one focused workspace",
];

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="relative min-h-screen bg-background">
      <Navbar />
      <div className="relative isolate mx-auto grid min-h-[calc(100svh-5rem)] items-center gap-10 px-4 pt-10 pb-32 lg:grid-cols-2 lg:px-[10%]">
        <div aria-hidden="true" className="meadow-edge absolute inset-x-0 bottom-0 -z-10 h-52" />
        <section className="hidden lg:block">
          <h1 className="text-6xl leading-[1.04] tracking-[-0.05em]">
            Your projects.
            <span className="headline-fade block pb-2">Your code.</span>
          </h1>
          <ul className="mt-6 space-y-3 text-muted-foreground">
            {principles.map(principle => (
              <li key={principle} className="flex items-center gap-3">
                <CheckIcon className="size-4 text-primary" />
                {principle}
              </li>
            ))}
          </ul>
        </section>
        <section className="flex min-w-0 justify-center">{children}</section>
      </div>
    </main>
  );
}
