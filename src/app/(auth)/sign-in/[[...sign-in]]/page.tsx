"use client";

import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <SignIn
      appearance={{
        elements: {
          cardBox: "border! border-border! shadow-none! rounded-xl!",
          card: "bg-card!",
        },
      }}
    />
  );
}
