# Public source release review

Mi is a local-first project and AI workspace for architects. This repository is a source edition, not a signed installer, a hosted client service, or a security certification.

## Privacy and scope

- The release source tree has empty project/client/lead/library/permit record folders. The opt-in demo generator creates fictional data in a new, separate directory.
- No integration credentials, live service configuration, internal signing materials, project records, or generated build output belong in the public tree.
- Notion and Dropbox remain optional. Users supply their own accounts and explicitly confirm project links. Automatic Notion sync and remote access default to off.
- The public CAD manifests use public-edition registration identifiers and placeholder signing values. Native installation and coexistence with other editions have not been verified.
- This selective update does not include every feature of the private edition. Cloud client publishing and other workflows that have not been reviewed are not included.

## Verification and maintenance

Use the documented Node version, a clean checkout with no personal configuration, and the pinned npm lockfile. Before sharing any new version:

```sh
npm ci
npm run check:public-tree
npm run privacy:check
npm run lint
npm run typecheck:all
npm test
npm run validate-content
npm run build
npm audit
```

The path and privacy guards are complementary to an independent secret scanner, manual review of identifying content, asset metadata, and any proposed Git history. They do not guarantee absence of confidential information. Never commit unredacted scan logs. Do not upload compiled Next.js output; framework-generated preview and server-action keys belong to each local build.

Dependency audits are point-in-time checks, not proof that dependencies or untrusted documents are safe. The lockfile applies targeted overrides to vulnerable transitive dependencies. Reassess compatibility, advisories and the build before modifying these overrides.

## Outstanding platform and license boundaries

- A public source evaluation is supported on a local loopback development server. Do not expose it to the internet or open untrusted documents based on a passing dependency audit.
- An actual desktop install, OS-specific native add-in packaging, signing, distribution, and coexistence require additional Windows/macOS verification and explicit release approval. Do not distribute binaries, built server archives or native installers from a working project folder.
- Third-party fonts retain their original notices. Dependency license metadata is not a complete redistribution review. No additional software license is granted; choose a license before representing Mi as open source or permitting redistribution.
