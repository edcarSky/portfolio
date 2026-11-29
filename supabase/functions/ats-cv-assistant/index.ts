import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {
  "Access-Control-Allow-Origin": "https://edcarsky.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const origin = req.headers.get("origin");
  if (origin && origin !== "https://edcarsky.github.io") return json({ error: "Origin not allowed." }, 403);

  const auth = req.headers.get("Authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  if (!token || !supabaseUrl || !anonKey) return json({ error: "Authentication configuration is incomplete." }, 401);

  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
  });
  if (!userResponse.ok) return json({ error: "Your session is invalid. Sign in again." }, 401);
  const user = await userResponse.json();
  if (user.app_metadata?.role !== "portfolio_owner") return json({ error: "Owner access only." }, 403);
  if (!geminiKey) return json({ error: "Gemini Free is not connected yet. Add GEMINI_API_KEY in Supabase Edge Function secrets." }, 503);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON request." }, 400); }
  const mode = body.mode === "tailor" ? "tailor" : "refresh";
  const sourceCv = String(body.sourceCv || "").trim();
  const targetTitle = String(body.targetTitle || "").trim();
  const jobDescription = String(body.jobDescription || "").trim();
  const consent = body.googleAiDataConsent === true;
  if (!consent) return json({ error: "Confirm that you understand your CV data will be processed by Google's Gemini Free service before continuing." }, 400);
  if (sourceCv.length < 300 || sourceCv.length > 60000) return json({ error: "Master CV text must contain 300 to 60,000 characters. Review the source CV text." }, 400);
  if (!targetTitle || targetTitle.length > 160) return json({ error: "Enter a valid target job title." }, 400);
  const updates = String(body.updates || "").trim();
  const company = String(body.company || "").trim();
  if (updates.length > 30000) return json({ error: "Owner updates must not exceed 30,000 characters." }, 400);
  if (company.length > 160) return json({ error: "Company name must not exceed 160 characters." }, 400);
  if (mode === "tailor" && (!jobDescription || jobDescription.length < 80 || jobDescription.length > 30000)) return json({ error: "Paste the complete job description, at least 80 characters." }, 400);

  const system = `You are a senior ATS resume editor and recruitment document specialist. Return ONLY valid JSON with keys cv_text, cover_letter_text, keyword_analysis, and notes. Write a clean, current, recruiter-readable ATS resume in plain text with standard headings, reverse chronological experience, simple bullets, consistent dates, and no tables, columns, icons, graphics, headers/footers, skill bars, or keyword stuffing. Use job-description language only where the candidate's source evidence supports it. Never invent or infer employers, dates, job titles, qualifications, licenses, certificates, tools, language fluency, metrics, achievements, or responsibilities. Do not upgrade a skill beyond the evidence. Preserve all verified facts. If a detail is missing, omit it and list it in notes as needing confirmation. Do not add a photo, age, sex, civil status, religion, or other irrelevant personal data. Keep contact details as supplied. Use standard section labels such as PROFESSIONAL SUMMARY, CORE SKILLS, PROFESSIONAL EXPERIENCE, EDUCATION, CERTIFICATIONS, and TECHNICAL SKILLS only when supported. keyword_analysis must contain matched_keywords, missing_keywords, unsupported_keywords, and alignment_notes arrays. Never provide a fabricated ATS score. Keep cover letter concise, specific, factual, and addressed to the company only if supplied.`;
  const userPrompt = mode === "tailor"
    ? `TASK: Tailor a job-specific ATS CV and cover letter.\nTARGET ROLE: ${targetTitle}\nCOMPANY: ${company}\nJOB DESCRIPTION:\n${jobDescription}\n\nVERIFIED MASTER CV SOURCE:\n${sourceCv}`
    : `TASK: Refresh the master CV into a current, ATS-readable, hireable format. This is a general master version, not targeted to a specific vacancy.\nTARGET ROLE: ${targetTitle}\nADDITIONAL VERIFIED EXPERIENCE / UPDATES PROVIDED BY OWNER:\n${updates || "None supplied"}\n\nVERIFIED MASTER CV SOURCE:\n${sourceCv}`;

  const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=" + encodeURIComponent(geminiKey);
  const requestBody = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: { responseMimeType: "application/json" },
  };
  let response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });
  if (response.status === 503) {
    await new Promise(resolve => setTimeout(resolve, 800));
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });
  }
  const result = await response.json();
  if (!response.ok) {
    const message = response.status === 429 ? "Gemini Free quota or rate limit reached. No paid fallback is enabled. Try again after the quota resets." :
      response.status === 503 ? "Gemini Free is temporarily overloaded. Try again shortly. No paid fallback is enabled." :
      response.status === 403 ? "Gemini API rejected the key or model access. Check the Free Tier key and model availability." :
      "Gemini request failed. No paid service was called.";
    return json({ error: message, providerStatus: response.status }, response.status === 429 ? 429 : response.status === 503 ? 503 : 502);
  }
  const text = result?.candidates?.[0]?.content?.parts?.map((p: {text?: string}) => p.text || "").join("") || "";
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed.cv_text !== "string" || parsed.cv_text.length < 200) throw new Error("Incomplete CV output");
    return json({ ...parsed, model: "gemini-3.8-flash", mode });
  } catch {
    return json({ error: "Gemini returned an unreadable or incomplete document. Your original CV remains unchanged. Try again." }, 502);
  }
});