# edcarSky™ Portfolio

Live site: https://edcarsky.github.io/portfolio/
Repository: https://github.com/edcarSky/portfolio
Analytics: https://edcarsky.goatcounter.com/

## Architecture
- Static frontend: HTML, CSS and vanilla JavaScript, hosted with GitHub Pages.
- Backend: Supabase Auth, PostgreSQL, Row Level Security and Storage.
- Analytics: GoatCounter.
- Main branch: main.

## Intro deck update (23 November 2026)
The opening hero now uses a five-part responsive introduction:
1. Welcome / personal brand.
2. Professional profile.
3. Digital content creator.
4. Family and Familia Thimawah.
5. Team edcarSky.

The deck supports previous/next controls, numbered slide navigation, keyboard arrows and touch swipe. Existing professional, creator, journey, social, document, inquiry and testimonial sections remain in the page.

## Team edcarSky figures
The Team section uses the figures recorded in the August 2026 Team edcarSky program terms: 200+ monetized YouTube channels, 3,000+ channels assisted, nearly 500 active and former members, and five years of service since 2021. These are program-reported figures, not independently audited results. The source says nearly 500 active and former members, not 500+ active clients. No monetization approval, revenue or platform outcome is guaranteed.

## Supabase
Project ref: cslsyziwxpnmgbatebda
Project URL: https://cslsyziwxpnmgbatebda.supabase.co

Frontend config.js contains only the publishable browser key. Never add service_role or secret keys to the repository.

The database security hardening applied on 23 November 2026 removes legacy broad authenticated-user policies for inquiries and portfolio storage and restores owner-only policies for server-enforced portfolio owner role. The SQL runbook is in supabase/security-hardening-2026-11-23.sql. RLS and security advisor checks were reviewed after the change.

## Owner admin
Open /admin.html. Owner authorization uses the server-controlled Supabase Auth `app_metadata.role` claim and the `public.is_portfolio_owner()` function. No owner email is hardcoded in frontend authorization.
The owner still needs to verify sign-in, upload a profile photo, upload and publish the CV/cover letter, and add consented testimonials. Do not treat an existing dashboard UI as proof these operations have passed an end-to-end test.

## Local preview
Serve the repository root with a local HTTP server, for example:
python -m http.server 8000
Then open http://localhost:8000/portfolio/ or the local root path as appropriate.

## Deployment verification
A GitHub commit confirms source was written to main. It does not, by itself, prove that GitHub Pages completed deployment or that Supabase, OAuth, GoatCounter, external video thumbnails and uploads work on the public site. Verify each integration separately.


## Job Search & Application Center (24 November 2026)
- Public search page: `job-search.html`, linked from the main navigation and owner dashboard.
- Live providers: Remotive (worldwide remote vacancies), Arbeitnow Europe and Arbeitnow UK. Coverage depends on each provider's inventory; it is not a complete index of every country's onsite jobs.
- External search shortcuts: Google Jobs, LinkedIn, Indeed and Jooble. Applications on external platforms remain subject to their own accounts and application steps.
- Supabase Edge Function: `jobs-search`, public read-only search endpoint. No third-party API secret is stored in browser code.
- Private tables: `job_documents` and `job_applications`, with RLS ownership checks and restrictive `public.is_portfolio_owner()` role checks. Anonymous role has no table privileges.
- Private PDF bucket: `job-application-private`, private, 15 MB PDF limit, storage paths begin with the authenticated owner UUID.
- The existing published CV record remains unchanged in `public_documents`. The Job Center includes an owner-only action to copy it into the private application library.
- Application records store job details, source URL, selected CV/cover letter references, notes and status. The owner must submit applications on the employer's original website unless that employer offers an authorized integration.
- The UI calls `public.is_portfolio_owner()`; database RLS remains the final access boundary and checks `auth.uid()` ownership.
- Browser end-to-end search, sign-in, private upload and application-save tests are still required before marking the feature fully verified.


## Job Center and portfolio visual repair (24 November 2026)
- Added filters for Southeast Asia, East Asia, South Asia, Middle East, Europe, North America, South America, Africa and Oceania.
- Country/location include and country exclusion accept comma-separated entries.
- Job title/skill include and job keyword exclusion accept comma-separated entries.
- Search filters apply to the live provider results. Provider API coverage still limits the initial result pool.
- Fixed escaped newline characters in `jobs.js` that previously prevented the private application workspace script from parsing.
- Loaded `slides.js` from the homepage. The five-slide intro now has its actual controller script, 6-second auto-advance, touch swipe, arrows and slide dots.
- The creator slide now links directly to the official main YouTube channel.
- The profile photo is already published in Supabase `site_settings.profile_photo`; homepage code now applies it to the header icon, browser icon and all intro profile panels.
- The featured video thumbnail now falls back to the official YouTube thumbnail for video `3TjTSFc8TnQ`.
- Found the user's original composite brand image in `portfolio-assets/profile/1795471858442-icon_logo_profile_photo_bg_watermarks.jpg`. Added an Admin action to load that saved source into the cropper, so the user can select and publish the separate Team logo, watermark, background or custom 16:9 thumbnail without uploading the original again.
- The composite image has not yet been cropped into separate logo and custom-thumbnail assets. The current official YouTube thumbnail is the fallback until that crop is published.


## Controlled repair update (29 November 2026)

- Master controlling prompt updated to Version 7.0 in `AI_PROMPT.txt`.
- A permanent evidence-based issue register is maintained in `PORTFOLIO_AUDIT_REGISTER.md`.
- Owner authorization now uses the server-controlled `app_metadata.role = portfolio_owner` claim and `public.is_portfolio_owner()`. The owner must sign out and sign in again to refresh the JWT.
- The `portfolio-documents` bucket remains private. Authenticated visitors are restricted to published document objects; anonymous object reads were removed. Owner access remains separate.
- The Privacy Notice source no longer requires social login.
- Phone-number-based WhatsApp, Viber and Telegram URLs were removed from the current main and reference pages. Those controls route to the private inquiry form until number-free public aliases are supplied.
- A transparent circular Community logo PNG is stored at `assets/edcarsky-glive-logo.png`. The homepage now references this PNG. Live rendering still requires browser verification.
- Admin and Edit Page readability were improved. The Edit Page remains a text-only editor.
- The AI Assistant is not verified: six recent `portfolio-ai-chat` POST requests returned HTTP 503. The Edge Function source returns 503 when `GEMINI_API_KEY` is unavailable. Configure the secret in Supabase Edge Function Secrets without publishing it, then test an actual chat response.
- The public site, OAuth, documents, forms, Admin operations, external links and cross-device layouts still require browser acceptance tests.
- GitHub Pages deployment must be checked against the exact latest commit. Do not treat source commits as live verification.
- Every major change requires a full, downloadable offline source ZIP matching the final verified production commit. Verify ZIP integrity and deliver it to the owner. Distinguish repository source backups from separately hosted Supabase database and storage backups.


## Private document delivery

Published CV and cover-letter files remain in the private `portfolio-documents` bucket. Visitors do not query document metadata or read Storage objects directly. The `portfolio-document-download` Edge Function verifies the signed-in user and supported social provider, checks that the document is published, and streams the PDF with a generic filename. Storage paths and permanent file URLs are not returned to visitors. Admin uploads use opaque UUID object names and public-facing document labels.


## Profile icon assets

The profile photo is the source for browser and Apple icons. Run `python scripts/generate-profile-icons.py` to generate the PNG/ICO outputs. The GitHub Actions workflow performs this on changes to the generator, workflow or source photo.
