/**
 * Without `allow-scripts` nothing on the learner's page can run, so the site may look inside it: measure the height and
 * read styles. Forms, new windows and leaving the page stay forbidden. See Docs/ADR-026-web-page-preview.md.
 */
export const pageSandbox = 'allow-same-origin';
