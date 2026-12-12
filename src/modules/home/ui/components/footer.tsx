import { ArrowUpIcon } from "lucide-react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-background">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-6 border-t py-7 text-sm">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-muted-foreground">
            <Link className="hover:text-foreground" href="/#builder">Studio</Link>
            <Link className="hover:text-foreground" href="/#templates">Templates</Link>
            <Link className="hover:text-foreground" href="/pricing">Pricing</Link>
          </nav>
          <a href="#page-start" className="inline-flex items-center gap-2 font-medium hover:underline">
            Back to top <ArrowUpIcon className="size-4" />
          </a>
        </div>
      </div>
      <div className="footer-landscape text-center">
        <Link href="/" className="inline-block pr-[.07em] text-[min(16vw,13rem)] leading-none font-semibold tracking-[-.058em] text-primary">
          CodeGenie
        </Link>
      </div>
    </footer>
  );
}
