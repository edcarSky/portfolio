import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const ALLOWED_ORIGIN = "https://edcarsky.github.io";
const allowedProviders = ["google", "facebook", "linkedin_oidc", "twitter"];

const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function hasSupportedSocialProvider(user: any) {
  const app = user?.app_metadata ?? {};
  const providers = Array.isArray(app.providers) ? app.providers : [];
  return allowedProviders.includes(String(app.provider ?? "")) ||
    providers.some((provider: string) => allowedProviders.includes(provider));
}

function safeFilename(type: string) {
  return type === "cover_letter"
    ? "Edcar_Tenedero_Professional_Cover_Letter.pdf"
    : "Edcar_Tenedero_Professional_CV.pdf";
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin && origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Sign in with a supported social account to access this document." }, 401);
  if (!SUPABASE_URL || !ANON_KEY) return json({ error: "Document service is not configured." }, 503);

  let body: { document_type?: string; action?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid document request." }, 400);
  }

  const type = body.document_type ?? "";
  const action = body.action ?? "view";
  if (!["cv", "cover_letter"].includes(type)) return json({ error: "Document type is not available." }, 400);
  if (!["view", "download"].includes(action)) return json({ error: "Document action is not available." }, 400);

  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  const user = userData?.user;
  if (userError || !user) return json({ error: "Your sign-in session is invalid. Sign in again." }, 401);

  const isOwner = user.app_metadata?.role === "portfolio_owner";
  if (!isOwner && !hasSupportedSocialProvider(user)) {
    return json({ error: "Connect Google, Facebook, LinkedIn or X to verify access." }, 403);
  }

  let secretKey = "";
  try {
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    secretKey = secretKeys.default ?? "";
  } catch {
    secretKey = "";
  }
  secretKey ||= Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!secretKey) return json({ error: "Document service is not configured." }, 503);

  const admin = createClient(SUPABASE_URL, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: doc, error: docError } = await admin
    .from("public_documents")
    .select("storage_path, is_published")
    .eq("document_type", type)
    .eq("is_published", true)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (docError || !doc?.storage_path) return json({ error: "This document is not currently published." }, 404);

  const { data: file, error: fileError } = await admin.storage
    .from("portfolio-documents")
    .download(doc.storage_path);

  if (fileError || !file) return json({ error: "The published document is temporarily unavailable." }, 503);

  const filename = safeFilename(type);
  const disposition = action === "download" ? "attachment" : "inline";
  return new Response(file, {
    status: 200,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="${filename}"`,
      "Content-Length": String(file.size),
      "Cache-Control": "private, no-store, max-age=0",
      "Pragma": "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
