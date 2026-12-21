# Security policy

## Reporting a vulnerability

Please report security issues privately through GitHub: **Security → Report a vulnerability** on [this repository](https://github.com/Mohammed-H-Faruki/clicktour/security/advisories/new). Do not open a public issue.

You will get a reply within 7 days. Fixes ship in a patch release with credit to you, unless you prefer otherwise.

## Supported versions

Only the latest release gets security fixes.

## In scope

- **Export escaping**: anything that lets demo content (titles, tooltips, page labels) run script in an exported HTML file or the editor.
- **Redaction**: blurred areas that can be recovered from an exported file, or private data (URLs, page titles, original screenshots) that leaks into an export.
- **Permissions**: the recorder running in tabs you did not choose to record, reading form input, or staying attached after a recording ends.
- Any network request made by the extension or an exported file.

## Out of scope

- Content a user chooses to put in their own demo.
- Pages Chrome does not let extensions access (`chrome://`, the Web Store).
