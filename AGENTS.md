# CodeGenie

Keep replies short and conversational. Distinguish local checks, mocked browser checks and live verification.

## Development

- Use Node 22 as specified in `.nvmrc`. Install with `npm ci` and start with `npm run dev` on port 3008.
- See `.env.example` and README.md for service configuration. Keep credentials server-side and out of commits.
- Run `npm run check` for types, lint, unit and integration tests, and the production build. CI also runs `npm exec prisma validate` and `npm audit --omit=dev --audit-level=high`.
- Use the ArjunDeshwal GitHub account for pushes. Check the staged files and leave reference screenshots out of commits.

## Interface

- Keep CodeGenie's own pages light regardless of system appearance. Use shared tokens in `src/app/globals.css`, Geist Sans for UI and Geist Mono for code.
- Keep the terminal logo and the white meadow design. Reserve landscape artwork for the homepage and supporting page edges. Keep the workspace readable and preserve the independent styling of generated previews.
- Keep decorative motion subtle. Respect reduced motion, pause offscreen, and test mobile widths and sticky navigation.
