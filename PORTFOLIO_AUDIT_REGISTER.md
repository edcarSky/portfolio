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
- Baseline source commit before this register update: `bc67d81edaa88e5db36f97db883c1dba7a6c0546`.
- Latest source changes from this repair batch are recorded in Git history.
- Supabase project status: ACTIVE_HEALTHY.
- `portfolio-ai-chat`: ACTIVE, version 9, JWT verification disabled by design for public visitor questions.
- `portfolio-ai-test`: ACTIVE, version 4, JWT verification enabled; owner-role protected prompt test modes only.
- `ats-cv-assistant`: ACTIVE, version 3, JWT verification enabled; owner-role protected ATS processing.
- `portfolio-document-download`: ACTIVE, version 1, JWT verification enabled; social-provider protected PDF streaming.
- Public site retrieval through the available browser retrieval service failed. Physical Android/iOS and desktop browser testing was not available in this session.
- Supabase Edge Function logs show 6 POST requests to `portfolio-ai-chat`, all HTTP 503, with 0 HTTP 200. The deployed function source returns HTTP 503 when `GEMINI_API_KEY` is missing. Verify the secret exists in Edge Function Secrets without exposing its value. A successful Gemini chat response has not been recorded.

## Permanent issue register

| ID | Area | Original/repeated requirement | Current evidence and root cause | Repair / next test | Status |
|---|---|---|---|---|---|
| SEC-001 | CV Storage RLS | Visitors must not read Storage objects or unpublished CVs; published PDFs are delivered only after supported social sign-in. | A broad authenticated SELECT policy previously allowed reads across the full `portfolio-documents` bucket. | Storage object reads are owner-only. Visitors use `portfolio-document-download`, which checks JWT/social provider and streams only published PDFs. No storage path or signed URL is returned. Role-based browser tests remain pending. | DEPLOYED, NOT TESTED |
| PRIV-001 | Public contact exposure | Do not expose private email addresses or personal mobile numbers in public source. | Phone-number-based WhatsApp, Viber and Telegram URLs were removed from current `index.html` and `color.html`; those controls now fall back to the private inquiry route. Hardcoded owner email checks were replaced in current frontend code, SQL schema and migration runbooks with `is_portfolio_owner()` and server-controlled `app_metadata.role`. The owner role claim is set in Supabase. | Verify number-free WhatsApp, Viber and Telegram aliases before restoring direct messaging. Recheck all tracked files and repository history for historical contact exposure. | FAILED |
| PRIV-002 | Privacy Notice | Visitors must read the Privacy Notice without social login. | The old page gated the notice behind OAuth. | Removed the social-login gate and made the notice content visible in source. Verify the published page and confirm it remains readable while signed out. | SOURCE FIXED |
| AI-001 | Public AI Assistant | A visitor must send a real message and receive a non-empty Gemini response. | Edge Function v9 is active. Six earlier POSTs returned 503 before v9; no successful generation POST is recorded after deployment. Code now removes the unsupported temperature parameter and retries one temporary 503. The function returns 503 if `GEMINI_API_KEY` is absent or empty. | Verify the secret in Supabase Edge Function Secrets, then test a real browser POST and visible answer. | FAILED |
| AI-002 | Private ATS CV Assistant | Only the owner may submit CV text to Gemini, after explicit consent. | ATS function v3 now requires JWT verification and server-side `app_metadata.role = portfolio_owner`; hardcoded email authorization was removed. It validates CV/job text lengths and retries one temporary 503. | Test owner success, non-owner 403, missing consent 400, and Gemini output after secret configuration. | DEPLOYED, NOT TESTED |
| AI-003 | Private AI Test Lab | Owner-only Visitor/Owner/Business prompt tests, with no external tools. | Function v4 requires JWT verification and owner role. Test page now uses this endpoint. | Test owner login, each mode, denied non-owner, and real response after secret configuration. | DEPLOYED, NOT TESTED |
| MSG-001 | WhatsApp / Viber / Telegram | Shortcuts must work on desktop, Android and iOS without exposing private phone numbers. | Current phone-number URLs were removed from the main and reference pages. The buttons now route to the private inquiry form. Direct app messaging is paused until number-free aliases are supplied. | Obtain number-free WhatsApp short link, Viber public link and Telegram username, or temporarily disable the respective direct routes. Test app and browser fallback. | BLOCKED |
| UI-001 | Section 10 Community logo | Official edcarSky g! live logo must be fully circular on desktop and mobile. | Earlier declarations forced `border-radius:0` on the image, while later rules attempted a circular crop. A transparent circular PNG derived from the supplied artwork has been added and the production page references it. Rendered verification is still pending. | Removed contradictory square declarations, centered the mobile logo, created `assets/edcarsky-glive-logo.png` from the supplied artwork and changed the production page and reference page to use it. Verify the rendered crop and alpha edge in the deployed page. | PARTIALLY FIXED |
| UI-002 | Color system and text contrast | Remove brown tones and make every text/background pair readable. | The first slide had obsolete high-specificity light-theme rules, global pale section-kicker colors reached light sections, the professional skills strip inherited pale text on a light surface, and Job Search muted labels fell below 4.5:1. | Removed the obsolete first-slide light block instead of stacking another override; scoped section-kicker colors by light/dark section; set professional skills-strip text to light on the final dark Professional section; darkened Job Search muted labels to `#536176` (5.86:1 on `#f5f7fa`, 6.29:1 on white). Removed the obsolete inline palette and moved the remaining approved production rules to `production-theme.css`. No brown color tokens remain in active CSS. Full rendered WCAG and device verification remains pending because browser access is blocked. | SOURCE FIXED |
| UI-003 | Admin Edit Page | Text editor must be readable and clearly text-only. | Source used 11px helper text, 12px labels and short textareas. | Increased labels, helper text, textarea size, field spacing and mobile input font. Test loading, edit, save, failed save retention and owner-only access. | SOURCE FIXED |
| AUTH-001 | Owner authorization | Admin and private tools must be owner-only through server-enforced authorization. | Owner access now uses a database `is_portfolio_owner()` function reading the server-controlled Auth `app_metadata.role`; the owner claim is set and email-based policies were removed. | Sign out and sign back in to refresh the owner's JWT, then test the Admin, Edit Page and Job Center as owner and as a separate authenticated non-owner. | PARTIALLY FIXED |
| LINK-001 | Social profiles and navigation | Every icon and link must open the correct account or destination. | Source links exist; no comprehensive live click test was available. | Test each destination, redirects, app handling, desktop fallback and mobile fallback. Separate profile links from OAuth authentication. | NOT TESTED |
| DOC-001 | CV and cover-letter flow | Verified visitors access only published documents; owner manages all versions. | Frontend now calls the protected document streaming function; no direct table metadata or Storage URL is returned. One CV is published; no cover-letter record exists. | Test view/download with supported social account, deny email-only/anonymous access, and test owner upload/replace/unpublish/delete. | DEPLOYED, NOT TESTED |
| FORM-001 | Private inquiry form | Name, email and brief message by default; optional fields expand; inquiries stay private. | Source submits to Supabase. No end-to-end insert and owner inbox verification was performed. | Test consent, validation, duplicate prevention, spam controls, successful insert, failed insert and owner-only read. | NOT TESTED |
| TEST-001 | Recommendations | Authentic approved recommendations only, popup details and 5–7 second rotation. | Source handlers exist; current live behavior and authorized records were not tested. | Verify consent, source, exact wording, popup controls, timer interval and mobile fit. | NOT TESTED |
| JOB-001 | Job Center | Worldwide default, compact results, ten initial results and More control; private application tracking. | `jobs.js` contains global search/filter logic and owner workspace checks. No live provider or owner-workspace test was performed. | Verify global search, filters, exclusions, pagination, application links, ATS analysis and private document storage. | NOT TESTED |
| ADMIN-001 | Admin Dashboard | Uploads, documents, inquiries, testimonials and settings must work for the owner only. | Source and database objects exist; complete owner operation tests are absent. | Test each owner operation and visitor denial. Record actual response evidence. | NOT TESTED |
| ANALYTICS-001 | Visitor analytics | Display real visitor counts and respect consent. | Supabase visitor events exist. GoatCounter display and consent behavior were not browser-tested. | Verify actual count, consent accept/reject, duplicate prevention and footer display. | NOT TESTED |
| RESPONSIVE-001 | Desktop / tablet / Android / iOS | No clipping, unreadable text, overflow or overlapping floating controls. | Source includes multiple layered stylesheets and inline rules. No actual browser screenshots or physical-device test were available. | Test Windows Chrome/Edge, macOS Safari, iOS Safari and Android Chrome at approved viewport widths in portrait and landscape. Label emulation separately from physical-device tests. | NOT TESTED |

| NAV-002 | Canonical homepage and approved design reference | Owner approved `color.html` as the visual design source on 28 November 2026 and requires the root homepage to reflect it. | `color.html` contains the approved palette, compact Team edcarSky treatment and design direction. `index.html` contains later integrations and the current 14-section content structure. | Ported the complete approved `color.html` style block into `production-theme.css`, loaded by root `index.html`. Preserved the production index markup and later integrations rather than copying older sample markup wholesale. Live visual parity test remains pending. | SOURCE FIXED |\n| NAV-001 | Section order and numbering | Latest owner prompt requires Creator/Online Work as Section 02, Contact as Section 07, Community as Section 10 and AI Technologies as Section 14 after Recommendations. | The source previously placed Creator at 06, Contact at 12, Join Team at 11 and AI Technologies before Contact/Recommendations. | Reordered the main sections and updated the visible numbering: 02 Creator, 03 Professional, 04 Journey, 05 Documents, 06 Find Me Online, 07 Contact, 08 Creator Learning, 09 Join Team, 10 Community, 13 Recommendations, 14 AI Technologies. Verify navigation and live layout. | SOURCE FIXED |\n\n| PRIV-003 | Inquiry consent and analytics consent | The consent checkbox was hidden inside collapsed optional details, while the GoatCounter tracking script loaded unconditionally. | Mandatory consent was not visible by default and Reject did not prevent the third-party tracking script. | Moved required consent into the visible primary form, kept it required, removed the static GoatCounter script and load GoatCounter plus first-party visit logging only after Accept. Reject prevents both. | SOURCE FIXED |\n| PRIV-004 | Retention schedule | The Privacy Notice had no fixed retention period and no automated deletion schedule exists. | No approved retention period or scheduled cleanup is evidenced. | Notice now accurately states that no automated schedule is configured and records require periodic owner review. A fixed period remains an owner policy decision. | BLOCKED |\n\n| SEC-003 | CV metadata and Storage path exposure | The published CV label and Storage object path contained internal DMW/PDS/WES submission wording. Authenticated visitors previously read document metadata and could access Storage objects directly. | The display label and Storage path disclosed internal submission context after social sign-in. | Updated the published label to `Edcar Tenedero - Professional CV.pdf`. Added `portfolio-document-download` v1 with JWT and social-provider checks; it streams only published PDFs with generic filenames. Changed table and Storage RLS to owner-only; visitors no longer receive `storage_path`. Admin uploads now use opaque UUID object paths and block internal labels. Existing object path is retained for owner access but is not returned to visitors. | DEPLOYED, NOT TESTED |\n\n## Historical report reconciliation
- 22 November: Admin and document workflows were reported not working; offline ZIP and GitHub source synchronization were required.
- 23 November: Community design, section backgrounds and visual consistency were revised; live behavior still needed verification.
- 24 November: Job Search & Application Center and private application storage were added; provider coverage and end-to-end owner tests remained pending.
- 26 November: Team/Community consolidation, slide readability, mobile layout and Community logo presentation were repeatedly reported.
- 28 November: The owner required the approved sample design to be applied to the canonical homepage, with no brown tones, readable contrast, correct social links, circular logos and complete visitor-side testing.
- 29 November: Security, owner role, Privacy Notice, AI 503 responses, messaging privacy, Edit Page readability and the circular transparent logo were addressed in the current repair batch.

## Changes made in this repair batch
- Database: restricted authenticated reads in `storage.objects` to published document records; removed anonymous CV object reads. The resulting policy was queried and verified after migration.
- `index.html`: removed contradictory square-corner declarations for the Community logo, centered the mobile logo, switched to the new transparent circular PNG, applied the approved hero headline and corrected the homepage section order and numbering.
- `edit-page.html`: improved label, helper, status and textarea readability and mobile sizing.
- `privacy.html`: removed the social-login gate and made the Privacy Notice content publicly readable in source.
- `AI_PROMPT.txt`: replaced the outdated prompt with the Version 7.0 controlling specification.
- `README.md`, `PROJECT_DOSSIER_2026-11-23.md`, `color.html`, historical SQL migrations and the security runbook: removed private contact values from current tracked text files.
- `admin.html` and `ai-assistant-test.html`: improved readability, enforced owner-role checks and aligned the test lab with the deployed Visitor AI endpoint.

## Known incomplete items
- The existing CV Storage object still has its old internal object name in owner-only Storage metadata. It is not exposed to visitors because table and Storage reads are owner-only and the new download function streams the file. Future Admin uploads use UUID paths. A one-time object rename is optional cleanup.
- A fixed inquiry and analytics retention period is not configured. The Privacy Notice accurately discloses this. Owner approval and an operational deletion schedule are still required.
- Section order and numbering are source-corrected. Verify the actual published visitor layout and all navigation anchors after deployment.
- Direct WhatsApp, Viber and Telegram messaging remains paused until number-free public aliases are supplied. The inquiry-form fallback is active in source.
- Current tracked text files were scanned for private email and mobile values. Generic form placeholders remain. Older Git commits retain historical values; history rewriting requires owner approval because it changes repository history.
- Six AI POST requests returned HTTP 503 before version 9. Configure or verify `GEMINI_API_KEY` in Supabase Edge Function Secrets, then test a real response. The key value must not be shared. The public chat, private test lab and ATS assistant all depend on this secret.
- The owner must sign out and sign in again to refresh the JWT after the owner-role claim change.
- The Community PNG is committed and referenced in source; the deployed visual still requires browser verification.
- One Supabase security advisor warning remains: Leaked Password Protection is disabled. Enable it in Supabase Auth settings.
- Performance advisor after RLS consolidation and CV index migration: zero unindexed foreign keys and zero multiple-permissive-policy warnings. Seven indexes are currently flagged unused; retain them until query plans and real workload usage justify removal.
- GitHub Pages deployment, actual visitor browser behavior, OAuth, CV downloads, inquiry submission, Admin operations, social links and physical device layouts remain unverified.
- Offline ZIP has not yet been created from the final verified production commit.

## Required evidence for closure
For each issue, attach the source commit, deployment run, actual page URL, test account role, device/browser and viewport, exact action performed, observed result, and relevant sanitized log evidence. Never include secrets, personal contact values or private visitor data in the report.


## Required owner action and closure sequence
1. In Supabase Edge Function Secrets, verify/add `GEMINI_API_KEY` without pasting it into chat or GitHub.
2. Sign out and sign back in to refresh the owner JWT.
3. Supply number-free WhatsApp Business, Viber and Telegram public links if direct app messaging should be restored.
4. Enable Leaked Password Protection in Supabase Auth settings.
5. Complete real browser acceptance testing and create the matching offline ZIP.

| UI-005 | Profile favicon and Apple touch icon | Use the owner's profile photo for browser and Apple home-screen icons. | HTML linked the WebP photo for both favicon and Apple touch icon; Apple touch icon compatibility was not reliable. | Added a one-time GitHub Actions generator using Pillow. The workflow completed successfully and committed PNG icons at `assets/apple-touch-icon.png`, `assets/favicon-16x16.png`, `assets/favicon-32x32.png` and `assets/favicon.ico`. All seven HTML pages now reference the generated PNG/ICO assets. | DEPLOYED, NOT TESTED |


## 2026-11-29 AI assistant follow-up

| Issue | Requirement | Source correction | Status | Evidence / remaining work |
|---|---|---|---|---|
| AI-001 | Restore the approved visitor chat appearance and verify real Gemini replies. | Restored the navy and blue-gray chat palette in `formal-theme.css`, replaced the profile-photo header image with the official `edcarsky-glive-logo.svg` in `index.html`, and refreshed the stylesheet cache version. | PARTIALLY FIXED | Source verified on `main` at commit `976ad1a4d202c036c015e0e3ad8ada7505185c85`. Supabase function `portfolio-ai-chat` remains active at version 9. Recent logged POST requests on 2026-11-28 returned HTTP 503. Function source returns 503 when `GEMINI_API_KEY` is absent, but the secret's current presence and the provider response have not been verified. GitHub Pages deployment and desktop/mobile visual acceptance tests remain pending. Do not mark live-fixed until a real visitor message receives a Gemini answer. |
