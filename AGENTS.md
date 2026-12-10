# Boldside crowdfunding

- Stack: Next.js App Router, TypeScript, Tailwind CSS v4, Framer Motion. Mock/local demo; no payment or authentication backend.
- Folders: app/ routes and global styles; components/ reusable UI and feature screens; lib/mock.ts eight seed projects; lib/api.ts all data and browser persistence; lib/motion.ts all shared motion presets; public/ assets.
- Routes: /, /explore, /projects/[slug], /create, /dashboard, /login, /signup.
- Commands: npm install; npm run dev; npm run typecheck; npm test; npm run build; npm start.
- All colors, font families, radii and shadows live in app/globals.css (@theme tokens for Tailwind v4). Never put color literals in components.
- Theme: warm beige paper with grain, near-black ink, Archivo Black headlines, Outfit body, huge tight uppercase headlines with periods. Mustard pill buttons, 3px borders, rounded cards, hard offset shadows; teal, pink, periwinkle and burnt orange accents.
- Reuse Button, Card, Sticker, Pill, Input, ProgressBar, Marquee, ProjectCard, Stat, Stepper and Modal. Thick dividers, framed images, tilted category stickers, chunky progress bars.
- Motion: use lib/motion.ts; short reveals and press/lift effects; reduced-motion must disable continuous and nonessential motion. Accessible labels, keyboard navigation, focus rings, meaningful image alt text, mobile-first layouts.
- Keep data operations in lib/api.ts. Mock contributions are not payments; demo sessions are not secure authentication. Never store passwords. Validate all persisted browser data before using it.
- Verify with typecheck and production build; perform browser checks when available. Do not add libraries without using them.
- Fonts are self-hosted in public/fonts/ with their OFL licenses. Project photos use Unsplash URLs; hero artwork is inline SVG with theme tokens.
- Verified 2026-12-10: TypeScript and production build passed; browser checks at 390px and 1440px covered layout, search/filtering, pledges, updates/comments, five-step publishing, dashboard and demo signup/login. API checks covered persistence, invalid pledges, session requirements, corrupted storage and write errors. Reduced motion is handled in shared motion components and global CSS; no Lighthouse score has been measured.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

- Regression tests: tests/api.test.cjs uses Node’s test runner and the installed TypeScript compiler; covers nested storage corruption, invalid publishing, reward minimums, unknown projects, comments, drafts and storage failures. Form steps and final publication share getDraftError in lib/api.ts.
