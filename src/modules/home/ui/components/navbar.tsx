"use client";

import { SignedIn, SignedOut, SignInButton, SignUpButton } from "@clerk/nextjs";
import { ArrowUpRightIcon, MoonIcon, PlusIcon, SunIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { UserControl } from "@/components/user-control";
import { useCurrentTheme } from "@/hooks/use-current-theme";

const Navbar = () => {
  const currentTheme = useCurrentTheme();
  const { setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <nav className="sticky top-0 z-50 bg-white dark:bg-[#0f1919]">
      <div className="mx-auto relative flex h-20 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-1.5">
          <Image
            suppressHydrationWarning
            src="/logo.svg"
            alt=""
            width={30}
            height={30}
            className="transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105"
          />
          <span className="text-lg sm:text-2xl font-semibold tracking-tight">
            CodeGenie
          </span>
        </Link>

        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-9 text-sm text-muted-foreground lg:flex">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <Link href="/#builder" className="hover:text-foreground">Studio</Link>
          <Link href="/#templates" className="hover:text-foreground">Templates</Link>
          <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
        </div>
        <div className="flex items-center gap-1.5">
          <Link
            href="/pricing"
            className="rounded-lg px-1 sm:px-3 py-2 text-sm text-muted-foreground hover:text-foreground lg:hidden"
          >
            Pricing
          </Link>
          <Button
            suppressHydrationWarning
            aria-label="Toggle theme"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={() => setTheme(currentTheme === "dark" ? "light" : "dark")}
          >
            {!mounted ? (
              <span className="size-4" aria-hidden="true" />
            ) : currentTheme === "dark" ? (
              <SunIcon />
            ) : (
              <MoonIcon />
            )}
          </Button>

          <SignedOut>
            <div className="ml-1 flex items-center gap-2">
              <SignInButton>
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </SignInButton>
              <SignUpButton>
                <Button size="sm" className="hidden bg-[#081526] px-5 text-white hover:bg-black sm:flex">
                  Sign up
                  <ArrowUpRightIcon />
                </Button>
              </SignUpButton>
            </div>
          </SignedOut>
          <SignedIn>
            <div className="ml-1 flex items-center gap-2">
              <Button asChild size="sm" className="hidden bg-[#081526] px-5 text-white hover:bg-black sm:flex">
                <Link href="/#builder">
                  <PlusIcon />
                  New build
                </Link>
              </Button>
              <UserControl />
            </div>
          </SignedIn>
        </div>
      </div>
    </nav>
  );
};

export { Navbar };
