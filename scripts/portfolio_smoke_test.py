#!/usr/bin/env python3
"""Public production smoke test for edcarSky. Does not read or print secrets."""
import json
import re
import sys
import time
from urllib import error, request

ORIGIN = "https://edcarsky.github.io/portfolio/"
PROJECT = "https://cslsyziwxpnmgbatebda.supabase.co"
from pathlib import Path
source = Path(__file__).resolve().parents[1]
homepage = (source / "index.html").read_text(encoding="utf-8")
EXPECTED_MARKER = re.search(r'app\.js\?v=([\w.-]+)"', homepage).group(1)
SLIDE_SCRIPT = re.search(r'slides\.js\?v=[\w.-]+"', homepage).group(0)
failures = []

def http(url, method="GET", payload=None, key=None, timeout=22):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"User-Agent": "edcarSky-public-smoke-test/1.0"}
    if payload is not None:
        headers["Content-Type"] = "application/json"
    if key:
        headers["apikey"] = key
    req = request.Request(url, method=method, data=data, headers=headers)
    try:
        with request.urlopen(req, timeout=timeout) as response:
            return response.status, response.read(600_000).decode("utf-8", "replace")
    except error.HTTPError as exc:
        return exc.code, exc.read(3000).decode("utf-8", "replace")

def check(label, passed, detail=""):
    print(("[PASS] " if passed else "[FAIL] ") + label + (": " + detail if detail else ""))
    if not passed:
        failures.append(label)

try:
    page_status, html = 0, ""
    for attempt in range(8):
        page_status, html = http(ORIGIN)
        if page_status == 200 and EXPECTED_MARKER in html:
            break
        if attempt < 7:
            time.sleep(8)
    check("Homepage serves the new production revision", page_status == 200 and EXPECTED_MARKER in html, f"HTTP {page_status}")
    check("Published messaging links retain approved direct-chat routes", "https://wa.me/" in html and "viber://chat?" in html and "tg://resolve?phone=" not in html)
    check("Professional Recommendations container exists", 'id="testimonials"' in html)
    check("Add Recommendation control and private popup are published", 'id="addRecommendationButton"' in html and 'id="recommendationDialog"' in html)
    check("Professional social sharing banner metadata published", "assets/portfolio-social-preview.png" in html)
    check("Five-slide script is referenced", SLIDE_SCRIPT in html)
    status, js = http(ORIGIN + "app.js?v=" + EXPECTED_MARKER)
    check("Production AI/OAuth script reachable", status == 200 and "function localGuide(" in js and "portfolio-ai-chat" in js and js.strip() == (source / "app.js").read_text(encoding="utf-8").strip() and "/auth/v1/settings" in js, f"HTTP {status}")

    with open("config.js", encoding="utf-8") as file:
        config = file.read()
    match = re.search(r'SUPABASE_ANON_KEY:\s*"([^"]+)"', config)
    if not match:
        check("Public Supabase publishable key found in local config", False)
    else:
        public_key = match.group(1)
        settings_status, settings_text = http(PROJECT + "/auth/v1/settings", key=public_key)
        check("Supabase public Auth settings endpoint reachable", settings_status == 200, f"HTTP {settings_status}")
        rec_status, rec_body = http(PROJECT + "/rest/v1/recommendation_submissions?select=id&limit=1", key=public_key)
        check("Anonymous visitors denied recommendation identity records", rec_status in (401,403), f"HTTP {rec_status}")
        rpc_status, rpc_body = http(PROJECT + "/rest/v1/rpc/moderate_portfolio_recommendation", method="POST", payload={"p_id":"00000000-0000-0000-0000-000000000001","p_approve": True}, key=public_key)
        check("Anonymous cannot approve or publish recommendations", rpc_status in (401,403,404), f"HTTP {rpc_status}")
        if settings_status == 200:
            settings = json.loads(settings_text)
            external = settings.get("external") if isinstance(settings, dict) else None
            if isinstance(external, dict):
                for provider in ("google", "facebook", "linkedin_oidc", "twitter"):
                    print("[INFO] OAuth %s enabled: %s" % (provider, str(external.get(provider, "not specified")).lower()))
        ai_url = PROJECT + "/functions/v1/portfolio-ai-chat"
        health_status, health_text = http(ai_url, key=public_key)
        check("Public AI metadata GET returns JSON", health_status == 200, f"HTTP {health_status}")
        try:
            info = json.loads(health_text)
            print("[INFO] Gemini metadata configured: %s" % str(info.get("configured", "not reported")).lower())
            print("[INFO] Gemini metadata reason: %s" % (info.get("reason", "none") if info.get("reason") in ("missing_secret","key_rejected","model_unavailable","quota","provider_unavailable") else "none/other"))
        except Exception:
            print("[INFO] AI health body was not parseable JSON")
        language_cases = [
            ("English", "In one brief English sentence, describe this professional portfolio."),
            ("Filipino", "Sa Filipino, ano ang ipinapakita ng propesyonal na portfolio ni Edcar? Isang pangungusap lang."),
            ("Taglish", "Pwede mo bang i-explain in natural Taglish kung ano ang Team edcarSky? One short sentence lang."),
        ]
        for language, visitor_message in language_cases:
            try:
                post_status, post_text = http(ai_url, method="POST", timeout=55, payload={
                    "message": visitor_message,
                    "history": []
                }, key=public_key)
                try:
                    body = json.loads(post_text)
                except Exception:
                    body = {}
                answer = body.get("answer", "") if isinstance(body, dict) else ""
                nonempty = post_status == 200 and isinstance(answer, str) and bool(answer.strip())
                check("Actual Gemini visitor POST responds in " + language, nonempty, f"HTTP {post_status}, answer chars {len(answer)}")
                if nonempty:
                    invalid = bool(re.search(r"(?m)^\s*#{1,6}\s|\*\*|__|`|[—–\u200B-\u200D\uFEFF]|[\U0001F300-\U0001FAFF]", answer))
                    check(language + " answer has no raw Markdown or disallowed symbols", not invalid)
                else:
                    print("[INFO] " + language + " generation unavailable, no confidential answer text displayed")
            except Exception as exc:
                check("Actual Gemini visitor POST responds in " + language, False, type(exc).__name__ + ": " + str(exc)[:120])
except Exception as exc:
    check("Smoke test completed without unexpected exception", False, type(exc).__name__ + ": " + str(exc)[:180])
print("[RESULT] %d failed checks" % len(failures))
sys.exit(1 if failures else 0)
