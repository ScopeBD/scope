# SCOPE

Website for SCOPE, an independent technology studio in Bangladesh. Built with Astro 7, strict TypeScript, plain CSS, Three.js and anime.js.

## Commands

```bash
pnpm dev       # Start local dev server
pnpm build     # Type-check with astro check and build to dist/
pnpm preview   # Preview the built dist/ output locally
```

## Structure

- `src/pages/`: routes. `index.astro` is the motion landing page.
- `src/scripts/scene/objects.ts`: the miniatures in the opening (shop, burger, heart, truck) and the padlock on the services page. The opening ones are chosen in `src/pages/index.astro` through `src/scripts/builder.ts`
- `src/scripts/scene/formations.ts`, `more.ts`, `tall.ts`: the other arrangements of the 960 blocks, and upright versions for phones
- `src/scripts/scene/stage.ts`: Three.js renderer and the morph between shapes, with a lighter path for phones (30fps, no shadows, slows down further if a device struggles)
- `src/scripts/story.ts`: anime.js choreography that ties scrolling to the scene
- `src/components/Stage.astro`: put one on a page and list the shapes it should tell, in order
- `src/scripts/app.ts`: header, buttons, menu and logo row, on every page
- `src/scripts/contact.ts`, `deliver.ts`: form validation and sending
- `src/styles/global.css`: colour, type and shared styles
- `src/content/clients/`: client logos

## Adding a client logo

1. Drop the SVG or PNG file into `public/clients/` (for example `public/clients/acme.svg`), in white on a transparent background.
2. Add a JSON file in `src/content/clients/` (for example `src/content/clients/acme.json`):

```json
{
  "name": "Acme",
  "logo": "/clients/acme.svg",
  "order": 1,
  "placeholder": false
}
```

Entries with `"placeholder": true` are shown only in `pnpm dev` and filtered out of production builds. If no non-placeholder entries remain, the entire "Worked with" section is omitted from the production build.

## Contact form

Messages go through [FormSubmit](https://formsubmit.co) to support@scopebd.tech. The first message ever sent triggers an activation email to that inbox; click the link in it once. Until then the form reports a failure and offers the visitor's email app instead.

## Deployment

`.github/workflows/deploy.yml` builds and deploys `dist/` on pushes to `main` using official GitHub Pages actions.

The repository's GitHub Pages source must be **GitHub Actions** (Settings > Pages).
