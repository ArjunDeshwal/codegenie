"use client";

import { SignedIn, SignedOut, SignInButton, SignUpButton } from "@clerk/nextjs";
import { ArrowUpRightIcon, PlusIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { UserControl } from "@/components/user-control";

const Navbar = () => {
  return (
    <nav className="sticky top-0 z-50 bg-background">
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
          <SignedOut>
            <div className="ml-1 flex items-center gap-2">
              <SignInButton>
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </SignInButton>
              <SignUpButton>
                <Button size="sm" className="hidden px-5 sm:flex">
                  Sign up
                  <ArrowUpRightIcon />
                </Button>
              </SignUpButton>
            </div>
          </SignedOut>
          <SignedIn>
            <div className="ml-1 flex items-center gap-2">
              <Button asChild size="sm" className="hidden px-5 sm:flex">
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
