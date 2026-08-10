---
name: Vercel install reliability
description: Package-firewall-safe Vercel CLI dependency handling in this workspace
---

When adding the Vercel CLI to a pnpm workspace, the package firewall can reject the older `tar` release pulled by `@vercel/fun`; pin that transitive dependency to a current maintained `tar` release in the workspace overrides.

**Why:** A frozen clean install failed on the old transitive archive package even though the application dependencies were otherwise valid.

**How to apply:** Keep the override and regenerate `pnpm-lock.yaml` before declaring a Vercel-ready install. For this workspace, Vercel must also receive a root-level `public` output directory; copy the artifact build output there in the build command.