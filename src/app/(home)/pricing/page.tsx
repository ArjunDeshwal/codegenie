import { ArrowRightIcon, CheckIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  CREDIT_PERIOD_DAYS,
  FREE_GENERATION_CREDITS,
  PRO_GENERATION_CREDITS,
} from "@/lib/credit-plan";

const plans = [
  {
    name: "Free",
    description: "A simple way to try CodeGenie and ship your first idea.",
    price: "$0",
    cadence: "forever",
    features: [
      `${FREE_GENERATION_CREDITS} full app generations every ${CREDIT_PERIOD_DAYS} days`,
      "Live sandbox preview",
      "Complete generated source code",
    ],
    action: "Start building",
    href: "/#builder",
    featured: false,
  },
  {
    name: "Pro",
    description: "For builders who want room to explore, refine, and ship.",
    price: "Coming soon",
    cadence: "billing is being prepared",
    features: [
      `${PRO_GENERATION_CREDITS} app generations every ${CREDIT_PERIOD_DAYS} days`,
      "Fast iterative editing",
      "Live previews and complete source",
    ],
    action: "Continue with Free",
    href: "/#builder",
    featured: true,
  },
] as const;

export default function PricingPage() {
  return (
    <div className="relative isolate min-h-[calc(100svh-5rem)]">
      <div aria-hidden="true" className="meadow-edge absolute inset-x-0 bottom-0 -z-10 h-56" />
      <div className="mx-auto w-full max-w-5xl px-5 pt-10 pb-40 sm:px-8">
        <header className="mb-10 text-center">
          <p className="mb-4 text-sm font-medium">Pricing</p>
          <h1 className="text-5xl leading-[1.04] tracking-[-0.05em] sm:text-6xl">
            Build at your <span className="headline-fade">own pace.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-balance leading-relaxed text-muted-foreground">
            Start free. Your projects and their source code stay yours.
          </p>
        </header>

        <div className="grid gap-5 lg:grid-cols-2">
          {plans.map((plan) => (
            <article
              key={plan.name}
              className={`relative flex min-h-[390px] flex-col overflow-hidden rounded-2xl border p-7 sm:p-9 ${
                plan.featured
                  ? "border-primary/25 bg-card shadow-sm"
                  : "border-border bg-card shadow-sm"
              }`}
            >
              <p className="text-base font-medium">
                {plan.name}
              </p>
              <div className="mt-6">
                <span className="text-4xl font-medium tracking-[-0.04em] sm:text-5xl">
                  {plan.price}
                </span>
                <p className="mt-2 text-xs text-muted-foreground">
                  {plan.cadence}
                </p>
              </div>
              <p className="mt-6 max-w-md text-sm leading-6 text-muted-foreground">
                {plan.description}
              </p>

              <ul className="mt-8 mb-8 space-y-3 border-t border-border/70 pt-7">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-3 text-sm">
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                asChild
                variant={plan.featured ? "default" : "outline"}
                className="mt-auto h-11 justify-center rounded-full px-4"
              >
                <Link href={plan.href}>
                  {plan.action} <ArrowRightIcon className="size-4" />
                </Link>
              </Button>
            </article>
          ))}
        </div>

        <p className="mx-auto mt-7 w-fit rounded-lg bg-white px-3 py-2 text-center text-xs text-muted-foreground">
          Pro checkout will open after production billing is configured.
        </p>
      </div>
    </div>
  );
}
