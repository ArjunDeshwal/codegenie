"use client";

import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <SignUp
      appearance={{
        elements: {
          cardBox: "border! border-border! shadow-none! rounded-xl!",
          card: "bg-card!",
        },
      }}
    />
  );
}
