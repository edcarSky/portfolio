const ALLOWED_ORIGIN = "https://edcarsky.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
  "Content-Type": "application/json",
};

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, ...extra } });

// Best-effort per-isolate abuse control. This is not a substitute for a
// shared edge/WAF rate limiter, but prevents repeated bursts within an isolate.
const requestWindows = new Map<string, number[]>();
function allowSearch(req: Request) {
  const ip = req.headers.get("cf-connecting-ip")
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
  const now = Date.now();
  const recent = (requestWindows.get(ip) || []).filter(t => now - t < 60_000);
  if (recent.length >= 8) return false;
  recent.push(now);
  requestWindows.set(ip, recent);
  if (requestWindows.size > 5000) {
    for (const [key, times] of requestWindows) {
      if (!times.some(t => now - t < 60_000)) requestWindows.delete(key);
      if (requestWindows.size <= 4000) break;
    }
  }
  return true;
}

const plainText = (value: unknown) => String(value ?? "")
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;|&#160;/gi, " ")
  .replace(/&amp;/gi, "&")
  .replace(/&lt;/gi, "<")
  .replace(/&gt;/gi, ">")
  .replace(/&quot;/gi, '"')
  .replace(/&#39;|&apos;/gi, "'")
  .replace(/\s+/g, " ").trim().slice(0, 3500);

const safeUrl = (value: unknown) => {
  try { const url = new URL(String(value ?? "")); return url.protocol === "https:" ? url.toString() : ""; }
  catch { return ""; }
};

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!allowSearch(req)) return json({ error: "Search limit reached. Wait one minute before trying again." }, 429, { "Retry-After": "60" });

  try {
    const body = await req.json();
    const query = typeof body.query === "string" ? body.query.trim().slice(0, 100) : "";
    const location = typeof body.location === "string" ? body.location.trim().slice(0, 80) : "";
    const limit = Math.min(50, Math.max(1, Number(body.limit) || 40));
    if (query.length < 2) return json({ error: "Enter at least two characters to search." }, 400);

    const queryTokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    const locationFilter = location.toLowerCase();
    const locationIsGlobal = !locationFilter || ["global","worldwide","anywhere","all countries"].includes(locationFilter);
    const matches = (job: { title: string; company: string; location: string; description: string; tags?: string[] }) => {
      const haystack = [job.title, job.company, job.location, job.description, ...(job.tags || [])].join(" ").toLowerCase();
      return queryTokens.every(token => haystack.includes(token)) &&
        (locationIsGlobal || job.location.toLowerCase().includes(locationFilter));
    };

    const fetchJson = async (url: string, label: string) => {
      const response = await fetch(url, {
        headers: { "Accept": "application/json", "User-Agent": "edcarSky-JobFinder/1.0" },
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error(label + " " + response.status);
      return response.json();
    };
    const requests = await Promise.allSettled([
      fetchJson("https://remotive.com/api/remote-jobs?search=" + encodeURIComponent(query) + "&limit=50", "Remotive"),
      ...Array.from({ length: 4 }, (_, i) => fetchJson("https://www.arbeitnow.com/api/job-board-api?page=" + (i + 1), "Arbeitnow")),
      ...Array.from({ length: 4 }, (_, i) => fetchJson("https://www.arbeitnow.co.uk/api/job-board-api?page=" + (i + 1), "Arbeitnow UK")),
      ...Array.from({ length: 3 }, (_, i) => fetchJson("https://himalayas.app/jobs/api/search?q=" + encodeURIComponent(query) + "&page=" + (i + 1), "Himalayas")),
      fetchJson("https://jobicy.com/api/v2/remote-jobs?count=100" + (query.length >= 3 ? "&tag=" + encodeURIComponent(query.slice(0, 50)) : ""), "Jobicy"),
    ]);

    const results: Record<string, unknown>[] = [];
    const sourceStatus: Record<string, string> = {};
    const remotive = requests[0];
    if (remotive.status === "fulfilled") {
      const list = Array.isArray(remotive.value.jobs) ? remotive.value.jobs : [];
      for (const item of list) {
        const job = {
          id: String(item.id ?? ""),
          title: String(item.title ?? "Untitled role").slice(0, 240),
          company: String(item.company_name ?? "Employer not listed").slice(0, 200),
          location: String(item.candidate_required_location ?? "Remote, location not specified").slice(0, 180),
          description: plainText(item.description),
          tags: [String(item.category ?? "")],
          employment_type: String(item.job_type ?? "").slice(0, 80),
          salary: String(item.salary ?? "").slice(0, 120),
          published_at: String(item.publication_date ?? ""),
          url: safeUrl(item.url),
          source: "Remotive",
          source_url: "https://remotive.com",
          remote: true,
        };
        if (job.id && job.url && matches(job)) results.push(job);
      }
      sourceStatus.Remotive = "available";
    } else sourceStatus.Remotive = "unavailable";

    for (const [startIndex, endIndex, label, sourceUrl] of [
      [1, 4, "Arbeitnow Europe", "https://www.arbeitnow.com"],
      [5, 8, "Arbeitnow UK", "https://www.arbeitnow.co.uk"],
    ] as const) {
      let available = false;
      for (let index = startIndex; index <= endIndex; index++) {
        const response = requests[index];
        if (response.status !== "fulfilled") continue;
        available = true;
        const list = Array.isArray(response.value.data) ? response.value.data : [];
        for (const item of list) {
          const job = {
            id: String(item.slug ?? item.id ?? ""),
            title: String(item.title ?? "Untitled role").slice(0, 240),
            company: String(item.company_name ?? "Employer not listed").slice(0, 200),
            location: String(item.location ?? "Location not specified").slice(0, 180),
            description: plainText(item.description),
            tags: Array.isArray(item.tags) ? item.tags.map(String).slice(0, 12) : [],
            employment_type: Array.isArray(item.job_types) ? item.job_types.map(String).join(", ").slice(0, 80) : "",
            salary: "",
            published_at: item.created_at ? new Date(Number(item.created_at) * 1000).toISOString() : "",
            url: safeUrl(item.url),
            source: label,
            source_url: sourceUrl,
            remote: Boolean(item.remote),
          };
          if (job.id && job.url && matches(job)) results.push(job);
        }
      }
      sourceStatus[label] = available ? "available" : "unavailable";
    }

    let himalayasAvailable = false;
    for (let index = 9; index <= 11; index++) {
      const response = requests[index];
      if (response.status !== "fulfilled") continue;
      himalayasAvailable = true;
      const list = Array.isArray(response.value.jobs) ? response.value.jobs
        : Array.isArray(response.value.data) ? response.value.data : [];
      for (const item of list) {
        const job = {
          id: String(item.id ?? item.jobSlug ?? item.slug ?? ""),
          title: String(item.title ?? item.name ?? "Untitled role").slice(0, 240),
          company: String(item.companyName ?? item.company ?? "Employer not listed").slice(0, 200),
          location: String(item.location ?? item.locationRestrictions ?? "Worldwide").slice(0, 180),
          description: plainText(item.description ?? item.excerpt),
          tags: Array.isArray(item.tags) ? item.tags.map(String).slice(0, 12) : [],
          employment_type: String(item.employmentType ?? item.type ?? "").slice(0, 80),
          salary: String(item.salary ?? "").slice(0, 120),
          published_at: String(item.publishedAt ?? item.pubDate ?? ""),
          url: safeUrl(item.applicationLink ?? item.url),
          source: "Himalayas",
          source_url: "https://himalayas.app",
          remote: true,
        };
        if (job.id && job.url && matches(job)) results.push(job);
      }
    }
    sourceStatus.Himalayas = himalayasAvailable ? "available" : "unavailable";

    const jobicyResponse = requests[12];
    if (jobicyResponse.status === "fulfilled") {
      const list = Array.isArray(jobicyResponse.value.jobs) ? jobicyResponse.value.jobs : [];
      for (const item of list) {
        const salary = item.salaryMin || item.salaryMax
          ? [item.salaryMin ? String(item.salaryMin) : "", item.salaryMax ? String(item.salaryMax) : ""].filter(Boolean).join("–") + " " + String(item.salaryCurrency || "") + " / " + String(item.salaryPeriod || "")
          : "";
        const job = {
          id: String(item.id ?? item.jobSlug ?? ""),
          title: String(item.jobTitle ?? "Untitled role").slice(0, 240),
          company: String(item.companyName ?? "Employer not listed").slice(0, 200),
          location: String(item.jobGeo ?? "Worldwide").slice(0, 180),
          description: plainText(item.jobDescription || item.jobExcerpt),
          tags: Array.isArray(item.jobIndustry) ? item.jobIndustry.map(String).slice(0, 12) : [],
          employment_type: Array.isArray(item.jobType) ? item.jobType.map(String).join(", ").slice(0, 80) : String(item.jobType || "").slice(0, 80),
          salary,
          published_at: String(item.pubDate ?? ""),
          url: safeUrl(item.url),
          source: "Jobicy",
          source_url: "https://jobicy.com",
          remote: true,
        };
        if (job.id && job.url && matches(job)) results.push(job);
      }
      sourceStatus.Jobicy = "available";
    } else sourceStatus.Jobicy = "unavailable";

    const unique = new Map<string, Record<string, unknown>>();
    for (const job of results) if (!unique.has(String(job.url))) unique.set(String(job.url), job);
    const jobs = Array.from(unique.values()).slice(0, limit);
    const availableSources = Object.values(sourceStatus).filter(x => x === "available").length;
    if (!availableSources) return json({ error: "All live job sources are temporarily unavailable.", sources: sourceStatus }, 502);

    return json({
      jobs, total: jobs.length, sources: sourceStatus,
      scope: "Remote vacancies worldwide plus regional Europe and UK listings",
      coverage_note: "Coverage depends on each provider's published inventory. Search additional countries through the external job-board links.",
      fetched_at: new Date().toISOString(),
    }, 200, { "Cache-Control": "public, max-age=180, s-maxage=300" });
  } catch (_error) {
    return json({ error: "Search failed. Please retry in a moment." }, 500);
  }
});