import { useRef } from "react";

// Reuse the key after an ambiguous network failure until the intent changes.
export function useRequestId() {
  const request = useRef<{ intent: string; id: string } | null>(null);
  return {
    forIntent(intent: string) {
      if (request.current?.intent !== intent) request.current = { intent, id: crypto.randomUUID() };
      return request.current.id;
    },
    clear() { request.current = null; },
  };
}
