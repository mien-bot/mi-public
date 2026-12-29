# Public refresh review candidate

This candidate selectively adapts the pure drawing-register and sheet-list parsing functionality from a reviewed Mi 1.0.5 source snapshot. It does not import private repository history, project/firm data, deployment details, or internal documentation.

## Included

- Sheet grouping, natural sheet-number order, current-record status counts, and expandable earlier revisions.
- Browser-local pasted sheet list/filename parsing, with unknown lines and missing revisions preserved for review.
- Explicitly separate, fictional demo workspace generator. No demo records are committed into the live project folders.
- Updated README, package description/homepage/keywords, and dependency versions.
- Rejected Windows absolute and drive-relative PDF paths on every host; retained realpath containment. Hardened standalone trace exclusions for data, credentials, and logs.
- Production and test-authoring type-checks use the full graph; runtime tests continue to run separately. No type-checking is disabled.

The preview does not add to or edit the register; it does not scan files, parse PDF title blocks, access external APIs, send emails, or write to any third-party service.

## Withheld

The editable register/issue/transmittal workflows, expanded project management suite, cloud client review, new AI integrations, communications and CAD/3D changes are not part of this candidate. Their data flows, endpoints, dependencies and private defaults require independent review before inclusion.

## Build and privacy limitations

This is not a claim of full 1.0.5 parity, an audited distribution, or a clean bill of security. The public base contains pre-existing security findings and prior history which must be considered during release review. The review gate must be satisfied before a branch, pull request, website metadata update, release, or installer is made public.

Third-party assets and packages retain their existing notices. No new software license is selected by this work.

Capture README screenshots only from the separately generated demo workspace. Do not capture a real workspace or include generated demo PDFs, raw audits, installers, or live settings in Git.

## Public-source privacy preflight

Run `npm run privacy:check` before staging a public source release, and again
after staging every intended file. The check fails on tracked live-data folders,
private config files, unreviewed binary files, protected document/model/archive
types, recognizable credential literals, non-placeholder Notion links, and
nonfictional-looking addresses or profile paths. It reports categories and paths,
not matched values. Run the independent guard self-test with
`node scripts/check-public-privacy.mjs --self-test`.

This is a conservative static guard, not a complete PII detector. A successful
run is not authorization to publish. Also run an independent secret scanner,
inspect all source/fixture files and assets, inspect generated artifacts, verify
fresh dummy-workspace builds, and obtain human approval. Never distribute local
build keys, logs, generated project data, or raw security scan results.

Native CAD integration identity values in this edition are independently generated
for the public-source candidate. They are not the identifiers of an internal
installed add-in. Signing remains unconfigured; the native installers have not
been tested or authorized for distribution.
