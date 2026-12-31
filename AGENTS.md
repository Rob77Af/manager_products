<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:user-workflow-rules -->
# User Workflow Requirements
- ALWAYS run `npm run build` (or via `cmd.exe /c "npm run build"`) and check for errors BEFORE committing and pushing to GitHub.
- ALWAYS commit and push changes to `origin` (`master` — `https://github.com/Rob77Af/manager_products.git`) immediately after successfully completing a task and verifying the build.
- Git Author Requirement: Os commits neste repositório devem SEMPRE ser assinados com `user.name` `"Rob77Af"` e `user.email` `"flauzino27@gmail.com"` para manter o deploy automático gratuito ativo na Vercel (plano Hobby — conta flauz77 / Rob77Af).
<!-- END:user-workflow-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
