# CodeGenie workspace

The supplied signed-in screenshot shows a white studio directly below the meadow, a centered prompt and a three-column project grid. Keep the terminal logo, light surfaces and Geist Sans. Use Geist Mono for code.

## References

Desktop screenshots and branding from [BoardUI](https://www.boardui.com/) and [Footer Design](https://www.footer.design/) were reviewed through Firecrawl on December 12, 2026. BoardUI’s gallery pairs compact cards with colorful graphics on white. Footer Design’s gallery includes illustrative and typographic layouts with prominent wordmarks. Both references reported Inter and a white background. CodeGenie retains its own fonts and artwork. The component choices below are original adaptations. Mobile layouts were checked locally with sample project data.

## Components

- Keep the workspace within 72rem. Fade the final 23% of the animated meadow to white, bounded between 8rem and 16rem. Avoid a sharp edge or an overlay across the prompt.
- Use a 48rem prompt and a responsive one-, two- or three-column project grid. The project ID selects a stable symbol and color pairing in project-art.tsx. Keep project names, status and update times readable without relying on color.
- Keep the footer links above the landscape and use the navy primary color for the home wordmark. Reuse public/meadow.webp for the landscape so no external asset requests are needed.
- Use the shared tokens in src/app/globals.css. Keep primary text near black, surfaces white and secondary text slate. Preserve reduced-motion and keyboard navigation behavior.
