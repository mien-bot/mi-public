# Mi

**Local-first project management and an AI workspace built for architects.**

[HYLO](https://hylo.work) · Architecture and design technology

Mi brings project information, schedules, meeting notes, documents, review tasks, and optional AI assistance into one workspace. It is built for the day-to-day coordination work around architectural projects: keeping decisions findable, tracking deliverables, preparing reviews, and turning notes into actions that a person can inspect and approve.

This is the independently maintained public source edition of Mi. It starts with empty project data folders; you can generate a separate fictional demo workspace or create your own projects. It does not need a HYLO account. This source edition selectively adapts features from Mi 1.0.5; it is not full 1.0.5 feature parity.

**Security status:** this source edition is for local evaluation only. Dependency and platform security review is ongoing; do not expose it to the internet or process untrusted documents. Optional services require your own accounts and explicit configuration. See [the repository review](docs/public-review.md) for earlier findings and review limitations.

## What you can do

- **Organize projects:** maintain project details, milestones, budgets, checklists, questions, decisions, site reports, and deliverables.
- **Manage incoming work:** track leads, meeting notes, draft proposals, and permit QA/QC engagements.
- **Review drawings and documents:** work with PDF previews, a sheet-by-sheet drawing register, chronological revision history, status summaries, a browser-local sheet-list preview, markup records, and document review workflows.
- **Keep knowledge together:** maintain local Markdown/YAML records and searchable project context.
- **Plan your work:** use project schedules, year-view timelines, priority tiers, contract and payment tracking, slip warnings, a personal workspace, and review inboxes for proposed changes.
- **Connect optional services:** link explicitly selected Notion records, locally synced Dropbox folders, and a Google Calendar that Mi reads and can add events to after you confirm each one. Native Revit and AutoCAD 2024/2027 connections let a Claude or Codex agent read an open model or drawing and propose edits you approve; an AutoCAD agent can work across several drawings, open one from the project folder, and copy or reference between drawings with unit conversion. The add-ins need your own build and code-signing certificate.
- **Use optional AI tools:** draft summaries, plans, and proposed edits with supported agent connections. The Electron desktop also provides project terminals and pop-out workspaces.

AI proposals and external writes use review and confirmation boundaries. Project identities and external folder/page mappings must be supplied by the user. AI connections may send selected context to the provider you configure; local-first does not mean that optional cloud AI or sync services are offline. Review the context and provider terms before enabling them.

## Fictional demo screenshots

The following captures use the fictional Aster Library and Juniper Workshop records, never live client data.

![Mi project list, using fictional projects](docs/screenshots/fictional-projects.png)

![Mi drawing register, using fictional revisions](docs/screenshots/fictional-drawing-register.png)

## How it works

The React interface runs in Next.js. Server routes read and validate local records and handle bounded operations. The Electron shell adds native windows, local settings, encrypted credential storage, terminals, and CLI-agent processes. Many pages also work in a browser; native desktop features require Electron.

| Directory | Purpose |
| --- | --- |
| `app/` | Pages and API routes |
| `components/` | User interface and workspace controls |
| `lib/` | Content validation, project operations, AI proposals, themes, and documents |
| `electron/` | Desktop lifecycle, secure settings, terminal sessions, and agent execution |
| `src/` | CLI domain logic, adapters, policies, and services |
| `scripts/`, `bin/` | Development tools and command-line entry points |
| `installer/` | Packaging hooks and agent-workspace templates |
| `public/`, `assets/` | App icons, fonts, and static assets |

The stack includes TypeScript, Next.js 16, React 19, Electron, Tailwind CSS, Zod, Vitest, and xterm.js.

## Run locally

Use Node.js 22.13.0 or newer and npm (Node.js 24 is the tested version). Native desktop dependencies may need platform build tools. Windows is the primary development target. This source release does not include or certify signed Windows/macOS installers.

```bash
npm ci
npm run dev -- --webpack
```

Open `http://127.0.0.1:3000`. The public copy starts without projects or connections. Create your own records through the app. Optional configuration keys are documented in `.env.example`; save your values in an untracked `.env.local` or use desktop Settings.

To start the desktop development shell:

```bash
npm run electron:dev
```

Stop the browser development server before starting the desktop shell: run one development server per checkout. The desktop shell manages its own local server. Native features such as terminal sessions and agent processes are available there. Codex and Claude CLI integrations require their respective tools to be installed and authenticated separately.

## Try the fictional workspace

Mi does not bundle real project data. The demo command creates two entirely invented projects and placeholder PDFs in a **new directory**. It refuses to overwrite an existing directory or read your existing projects.

```bash
node scripts/create-demo-workspace.mjs ../mi-fictional-demo
MI_CONTENT_ROOT="$(cd ../mi-fictional-demo && pwd)" npm run dev -- --webpack
```

PowerShell equivalent:

```powershell
node scripts/create-demo-workspace.mjs ../mi-fictional-demo
$env:MI_CONTENT_ROOT = (Resolve-Path ../mi-fictional-demo).Path
npm run dev -- --webpack
```

Open the local workspace and select either **Demo · Aster Library** or **Demo · Juniper Workshop**. The Drawings page groups sheets by identifier and shows the newest recorded version and earlier revisions. It does not automatically supersede an issued sheet. Paste a sheet list or filenames into the preview to identify sheet numbers, stated revisions, duplicate sheets, and unrecognized lines. Nothing is saved or uploaded by the preview.

Stop the local server and clear `MI_CONTENT_ROOT` before using your own workspace. The sample PDFs are demonstration placeholders, not construction documents.

## Connections and data

Notion and Dropbox are optional. There are no bundled Notion database IDs, credentials, or project-folder mappings. Configure your own integrations and confirm each link. The public configuration disables automatic Notion sync and includes explicit external-write allowlists; retain only the operations you intend to use after reviewing `mi.config.yaml` and the adapter schemas.

Some adapters expect particular Notion property names and studio-oriented database titles. Review `src/adapters/notion/` before connecting an existing workspace. This is a source starting point, not a universal migration tool.

Project/client/lead records, local state, credentials, generated documents, and build output are ignored by Git. Keep private working data outside any public repository. The optional remote-access configuration is disabled by default; local development should stay bound to loopback.

## Development checks

Start with [AGENTS.md](AGENTS.md) and the [developer start guide](docs/agent-start-here.md).
See [architecture](docs/code-structure-guide.md), [optional connections](docs/connections.md),
and [harness maintenance](docs/harness-maintenance.md) for standalone public guidance.
Formal submission PDFs must remain unbranded; the harness guide explains the clean-copy
requirements and the limits of the currently branded PDF pipeline.

```bash
npm run check:public-tree
npm run privacy:check
npm run lint
npm test
npm run validate-content
npm run privacy:check
npm run typecheck:build
npm run build
```

The full application and test-authoring type graph is checked by both `npm run typecheck:all` and the production build.

Desktop packaging starts with `npm run build:desktop`. Configure your own signing and distribution settings before producing a release; internal signing settings and installers are not included here.

## Public edition scope

Included: application source, sanitized test fixtures, generic templates, static app assets, dependency manifests, and empty content directories. Excluded: live project/client/lead/permit records, internal documentation and handoffs, private reference libraries, logs, chat archives, local settings, credentials, signing metadata, installers, and previous commits.

Contract and compliance workflows produce working drafts for professional review. Bundled third-party fonts retain their original license notices in `public/fonts/`. No additional software license is granted by this repository; choose a license before redistributing or incorporating the source into another product.
