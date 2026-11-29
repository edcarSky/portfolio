# edcarSky Portfolio Audit Register
Audit baseline: 2026-11-29
Repository: https://github.com/edcarSky/portfolio
Production URL: https://edcarsky.github.io/portfolio/
Supabase project: edcarsky-portfolio

## Status rules
- CONFIRMED FIXED LIVE: tested in the published visitor interface and passed.
- SOURCE FIXED: code correction committed; deployed behavior not yet verified.
- DEPLOYED, NOT TESTED: deployment confirmed; functional test pending.
- PARTIALLY FIXED: part of the requirement is corrected; remaining acceptance tests or work remain.
- FAILED: an actual test confirmed a defect.
- BLOCKED: a named external dependency or owner-provided item is required.
- NOT TESTED: no valid test evidence exists.
- REGRESSION: a previously passing behavior failed after a later change.

No feature is CONFIRMED FIXED LIVE in this register until a real browser test is recorded.

## Baseline
- Latest source commit recorded in this repair batch: `e74d5b217cbcaa01ab961ddf76a918cf31c90975`.
- Latest source changes from this repair batch are recorded in Git history.
- Supabase project status: ACTIVE_HEALTHY.
- `portfolio-ai-chat`: ACTIVE, version 7, JWT verification disabled by its existing public visitor design.
- Public site retrieval through the available browser retrieval service failed. Physical Android/iOS and desktop browser testing was not available in this session.
- Supabase Edge Function logs show 6 POST requests to `portfolio-ai-chat`, all HTTP 503, with 0 HTTP 200. The deployed function source returns HTTP 503 when `GEMINI_API_KEY` is missing. Verify the secret exists in Edge Function Secrets without exposing its value. A successful Gemini chat response has not been recorded.

## Permanent issue register

| ID | Area | Original/repeated requirement | Current evidence and root cause | Repair / next test | Status |
|---|---|---|---|---|---|
| SEC-001 | CV Storage RLS | Visitors must not read unpublished CVs, cover letters or private job documents. | A broad authenticated SELECT policy previously allowed reads across the full `portfolio-documents` bucket. | Replaced with a published-record-only authenticated SELECT policy. Anonymous CV object access was removed. Test owner, authenticated visitor, and anonymous access against published and unpublished objects. | PARTIALLY FIXED |
| PRIV-001 | Public contact exposure | Do not expose private email addresses or personal mobile numbers in public source. | Phone-number-based WhatsApp, Viber and Telegram URLs were removed from the current `index.html`; those controls now fall back to the private inquiry route. Hardcoded owner email checks were replaced in the current `jobs.js`, `admin.js`, `edit-page.js` and `supabase/schema.sql` with the `is_portfolio_owner()` function and server-controlled `app_metadata.role`. The owner role claim is set in Supabase. | Verify number-free WhatsApp, Viber and Telegram aliases before restoring direct messaging. Recheck all tracked files and repository history for historical contact exposure. | FAILED |
| PRIV-002 | Privacy Notice | Visitors must read the Privacy Notice without social login. | The old page gated the notice behind OAuth. | Removed the social-login gate and made the notice content visible in source. Verify the published page and confirm it remains readable while signed out. | SOURCE FIXED |
| AI-001 | Public AI Assistant | A visitor must send a real message and receive a non-empty Gemini response. | Edge Function v7 is active. Six actual POST requests returned HTTP 503 and zero returned HTTP 200. The Edge Function source returns 503 when `GEMINI_API_KEY` is absent. The secret value was not inspected. A real successful Gemini response has not been recorded. | Test browser POST, function response, Gemini generation, safe rendering, retry behavior and privacy. Inspect provider status without exposing secrets. | FAILED |
| MSG-001 | WhatsApp / Viber / Telegram | Shortcuts must work on desktop, Android and iOS without exposing private phone numbers. | Current phone-number URLs were removed from the published source and the buttons now route to the private inquiry form. Direct app messaging is paused until number-free aliases are supplied. | Obtain number-free WhatsApp short link, Viber public link and Telegram username, or temporarily disable the respective direct routes. Test app and browser fallback. | BLOCKED |
| UI-001 | Section 10 Community logo | Official edcarSky g! live logo must be fully circular on desktop and mobile. | Earlier declarations forced `border-radius:0` on the image, while later rules attempted a circular crop. A transparent circular PNG has now been added and the production page references it. | Removed contradictory square declarations, centered the mobile logo, created `assets/edcarsky-glive-logo.png` from the supplied artwork and changed the production page to use it. Verify the rendered crop and alpha edge in the deployed page. | PARTIALLY FIXED |
| UI-002 | Color system | Remove brown tones and make all text readable against its background. | Warm charcoal/brown-gray values appeared in several index and Privacy Notice rules. Other sections and shared styles still require a full contrast scan. | Replaced identified warm tones in `index.html` and `privacy.html`. Measure every rendered text/background pair to WCAG 2.2 AA: 4.5:1 normal text, 3:1 large text and essential UI. | PARTIALLY FIXED |
| UI-003 | Admin Edit Page | Text editor must be readable and clearly text-only. | Source used 11px helper text, 12px labels and short textareas. | Increased labels, helper text, textarea size, field spacing and mobile input font. Test loading, edit, save, failed save retention and owner-only access. | SOURCE FIXED |
| AUTH-001 | Owner authorization | Admin and private tools must be owner-only through server-enforced authorization. | Owner access now uses a database `is_portfolio_owner()` function reading the server-controlled Auth `app_metadata.role`; the owner claim is set and email-based policies were removed. | Sign out and sign back in to refresh the owner's JWT, then test the Admin, Edit Page and Job Center as owner and as a separate authenticated non-owner. | PARTIALLY FIXED |
| LINK-001 | Social profiles and navigation | Every icon and link must open the correct account or destination. | Source links exist; no comprehensive live click test was available. | Test each destination, redirects, app handling, desktop fallback and mobile fallback. Separate profile links from OAuth authentication. | NOT TESTED |
| DOC-001 | CV and cover-letter flow | Verified visitors access only published documents; owner manages all versions. | Frontend requests published metadata and signed URLs. Storage policy was narrowed; role-by-role end-to-end testing remains. | Test published/unpublished CV and cover-letter objects with owner, authenticated visitor and anonymous sessions. | PARTIALLY FIXED |
| FORM-001 | Private inquiry form | Name, email and brief message by default; optional fields expand; inquiries stay private. | Source submits to Supabase. No end-to-end insert and owner inbox verification was performed. | Test consent, validation, duplicate prevention, spam controls, successful insert, failed insert and owner-only read. | NOT TESTED |
| TEST-001 | Recommendations | Authentic approved recommendations only, popup details and 5–7 second rotation. | Source handlers exist; current live behavior and authorized records were not tested. | Verify consent, source, exact wording, popup controls, timer interval and mobile fit. | NOT TESTED |
| JOB-001 | Job Center | Worldwide default, compact results, ten initial results and More control; private application tracking. | `jobs.js` contains global search/filter logic and owner workspace checks. No live provider or owner-workspace test was performed. | Verify global search, filters, exclusions, pagination, application links, ATS analysis and private document storage. | NOT TESTED |
| ADMIN-001 | Admin Dashboard | Uploads, documents, inquiries, testimonials and settings must work for the owner only. | Source and database objects exist; complete owner operation tests are absent. | Test each owner operation and visitor denial. Record actual response evidence. | NOT TESTED |
| ANALYTICS-001 | Visitor analytics | Display real visitor counts and respect consent. | Supabase visitor events exist. GoatCounter display and consent behavior were not browser-tested. | Verify actual count, consent accept/reject, duplicate prevention and footer display. | NOT TESTED |
| RESPONSIVE-001 | Desktop / tablet / Android / iOS | No clipping, unreadable text, overflow or overlapping floating controls. | Source includes multiple layered stylesheets and inline rules. No actual browser screenshots or physical-device test were available. | Test Windows Chrome/Edge, macOS Safari, iOS Safari and Android Chrome at approved viewport widths in portrait and landscape. Label emulation separately from physical-device tests. | NOT TESTED |

## Changes made in this repair batch
- Database: restricted authenticated reads in `storage.objects` to published document records; removed anonymous CV object reads. The resulting policy was queried and verified after migration.
- `index.html`: removed contradictory square-corner declarations for the Community logo, centered the mobile logo, switched to the new transparent circular PNG and replaced identified brown-toned colors with cool blue-gray values.
- `edit-page.html`: improved label, helper, status and textarea readability and mobile sizing.
- `privacy.html`: removed the social-login gate and made the Privacy Notice content publicly readable in source.
- `AI_PROMPT.txt`: removed the direct private contact values from the current file.

## Known incomplete items
- The same contact destinations still appear in public HTML and must be replaced with number-free aliases before the privacy requirement passes.
- Owner email references remain in `jobs.js` and `supabase/schema.sql`. Replace these only as part of a complete server-enforced owner-role migration; do not weaken authorization.
- The source migration file for the Storage policy must be kept synchronized with the live database.
- No deployed page, real AI POST conversation, OAuth flow, CV download, form submission, Admin action, or physical device view is marked tested by this register.

## Required evidence for closure
For each issue, attach the source commit, deployment run, actual page URL, test account role, device/browser and viewport, exact action performed, observed result, and relevant sanitized log evidence. Never include secrets, personal contact values or private visitor data in the report.
