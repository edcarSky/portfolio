(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const cfg = window.PORTFOLIO_CONFIG || {};
  const client = window.portfolioSupabaseClient || null;
  const popup = $("#recommendationDialog");
  const open = $("#addRecommendationButton");
  const close = $("#recommendationClose");
  const status = $("#recommendationStatus");
  const identity = $("#recommendationIdentity");
  const form = $("#recommendationForm");
  const submit = $("#recommendationSubmit");
  const confirm = $("#recommendationConfirmation");
  const owner = $("#recommendationOwner");
  const ownerList = $("#recommendationOwnerList");
  if (!popup || !open || !form) return;
  const providers = new Set(["google", "facebook", "linkedin_oidc", "twitter"]);
  let signedIn = null;
  let ownerMode = false;
  let pending = false;
  const setStatus = value => { if (status) status.textContent = value; };
  const providerOf = user => user?.app_metadata?.provider || "";
  const isSocial = user => !!user && providers.has(providerOf(user));
  const isOwner = user => user?.app_metadata?.role === "portfolio_owner";
  const device = () => {
    const ua = navigator.userAgent || "";
    const os = /iPad/i.test(ua) ? "iPadOS" : /iPhone/i.test(ua) ? "iOS" :
      /Android/i.test(ua) ? "Android" : /Windows/i.test(ua) ? "Windows" :
      /Mac OS/i.test(ua) ? "macOS" : /Linux/i.test(ua) ? "Linux" : "Other OS";
    const browser = /Edg\//i.test(ua) ? "Edge" : /CriOS|Chrome\//i.test(ua) ? "Chrome" :
      /FxiOS|Firefox\//i.test(ua) ? "Firefox" : /Safari\//i.test(ua) ? "Safari" : "Other browser";
    return os + " / " + browser;
  };
  const show = async () => {
    popup.hidden = false;
    document.body.classList.add("rec-open");
    if (confirm) confirm.hidden = true;
    await updateSession();
    close?.focus();
  };
  const hide = () => {
    if (pending) return;
    popup.hidden = true;
    document.body.classList.remove("rec-open");
    open.focus();
  };
  open.addEventListener("click", show);
  close?.addEventListener("click", hide);
  popup.querySelector(".recommendation-dialog-backdrop")?.addEventListener("click", hide);
  document.addEventListener("keydown", event => {
    if (!popup.hidden && event.key === "Escape") { event.preventDefault(); hide(); }
  });

  const updateSession = async () => {
    if (!client) {
      identity.textContent = "Social verification is unavailable. The submission form is locked.";
      submit.disabled = true;
      return;
    }
    try {
      const { data, error } = await client.auth.getUser();
      if (error) throw error;
      signedIn = data?.user || null;
      ownerMode = isOwner(signedIn);
      const provider = providerOf(signedIn);
      identity.textContent = signedIn
        ? "Thank you for visiting our Official edcarSky™ Online Professional Live Portfolio. " +
          "Your account session was checked on " +
          new Date().toLocaleString("en-PH", {timeZone:"Asia/Manila", dateStyle:"medium", timeStyle:"medium"}) +
          " (Philippine time). Platform: " + (provider || "account") +
          ". Device/browser: " + device() + ". " +
          (isSocial(signedIn) ? "Social-account verification recognized. You may submit a recommendation for review."
            : "Connect one of the supported social providers below to submit a recommendation.") +
          (ownerMode ? " Your authorized owner role permits review and publication of pending submissions." : "")
        : "Connect a supported social account below before submitting. No recommendation is published automatically.";
      if (signedIn && !form.elements.display_name.value) {
        const m = signedIn.user_metadata || {};
        form.elements.display_name.value = String(m.full_name || m.name || "").slice(0,120);
      }
      submit.disabled = !isSocial(signedIn);
      owner.hidden = !ownerMode;
      if (ownerMode) await loadOwnerQueue();
    } catch (_) {
      identity.textContent = "Account verification failed. Please reconnect.";
      signedIn = null;
      ownerMode = false;
      submit.disabled = true;
      owner.hidden = true;
    }
  };
  const authButtons = popup.querySelectorAll("[data-recommendation-provider]");
  let enabledProviders = null;
  const checkProviders = async () => {
    if (!client) return;
    try {
      const response = await fetch(cfg.SUPABASE_URL + "/auth/v1/settings", {
        headers: { apikey: cfg.SUPABASE_ANON_KEY }, cache: "no-store"
      });
      if (response.ok) {
        enabledProviders = (await response.json()).external || null;
        if (enabledProviders) {
          authButtons.forEach(button => {
            const provider = button.dataset.recommendationProvider;
            button.disabled = enabledProviders[provider] === false;
            button.title = button.disabled ? "Provider not enabled" : "Connect with " + provider;
          });
          if ([...authButtons].every(button => button.disabled)) {
            setStatus("Social sign-in is not yet enabled in Supabase. You can read recommendations, but new submissions require an enabled provider.");
          }
        }
      }
    } catch (_) { /* Leave provider choice available if preflight is inconclusive. */ }
  };
  checkProviders();
  authButtons.forEach(button => button.addEventListener("click", async () => {
    if (!client) { setStatus("Social verification is unavailable."); return; }
    const provider = button.dataset.recommendationProvider;
    if (!providers.has(provider)) return;
    if (enabledProviders?.[provider] === false) {
      setStatus("This provider is not enabled. Contact the portfolio administrator through the private inquiry section.");
      return;
    }
    setStatus("Connecting to " + provider + "...");
    try {
      sessionStorage.setItem("edcarsky-recommendation-open", "1");
      const { error } = await client.auth.signInWithOAuth({
        provider, options: { redirectTo: location.origin + location.pathname + "#recommendations" }
      });
      if (error) throw error;
    } catch (error) {
      sessionStorage.removeItem("edcarsky-recommendation-open");
      setStatus("Social sign-in is unavailable. " + String(error.message || "Please try another supported account.").slice(0,180));
    }
  }));

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (pending || !client || !isSocial(signedIn)) { setStatus("A connected social account is required."); return; }
    const name = form.elements.display_name.value.trim();
    const category = form.elements.category.value;
    const message = form.elements.message.value.trim();
    const consent = !!form.elements.publication_consent.checked;
    if (name.length < 2 || name.length > 120 || message.length < 20 || message.length > 1500 ||
        !["personal", "professional", "portfolio"].includes(category) || !consent) {
      setStatus("Complete the name, category, recommendation and publication consent before submitting.");
      return;
    }
    pending = true;
    submit.disabled = true;
    setStatus("Submitting privately for moderation...");
    try {
      const { data, error } = await client.from("recommendation_submissions")
        .insert({
          submitter_user_id: signedIn.id,
          display_name: name,
          category, message,
          provider: providerOf(signedIn),
          device_summary: device(),
          publication_consent: consent
        }).select("id,submitted_at").single();
      if (error) throw error;
      const submittedAt = data?.submitted_at || new Date().toISOString();
      const humanTime = new Date(submittedAt).toLocaleString("en-PH", {
        timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "medium"
      });
      confirm.textContent = "Thank you for visiting our Official edcarSky™ Online Professional Live Portfolio.\n\n" +
        "We acknowledge receipt of your recommendation. Your submission has been recorded for review and will not appear publicly unless the authorized portfolio administrator approves it.\n\n" +
        "Reference: " + (data?.id || "Recorded") + "\n" +
        "Received: " + humanTime + " (Philippine time)\n" +
        "Connected platform: " + providerOf(signedIn) + "\n" +
        "Device/browser: " + device() + "\n\n" +
        "Thank you for sharing your feedback. We appreciate your time and contribution.";
      confirm.hidden = false;
      form.reset();
      setStatus("Submission received. This is an on-screen acknowledgement. Email, SMS and Messenger delivery are not configured.");
      if (ownerMode) await loadOwnerQueue();
    } catch (error) {
      setStatus("Recommendation was not submitted. " + String(error.message || "Please retry.").slice(0,230));
    } finally { pending = false; submit.disabled = !isSocial(signedIn); }
  });

  async function loadOwnerQueue() {
    if (!client || !ownerMode) return;
    ownerList.replaceChildren();
    const { data, error } = await client.from("recommendation_submissions")
      .select("id, submitted_at, display_name, category, message, provider, device_summary")
      .eq("status", "pending").order("submitted_at", { ascending: false }).limit(30);
    if (error) { setStatus("Owner review queue unavailable. Verify your refreshed owner session."); return; }
    if (!data?.length) { ownerList.textContent = "No recommendations awaiting review."; return; }
    data.forEach(item => {
      const article = document.createElement("article");
      article.className = "rec-owner-item";
      const heading = document.createElement("strong");
      heading.textContent = item.display_name + " · " + item.category;
      const info = document.createElement("span");
      info.textContent = [item.provider, new Date(item.submitted_at).toLocaleString("en-PH", { timeZone: "Asia/Manila" }), item.device_summary].filter(Boolean).join(" · ");
      const quote = document.createElement("p");
      quote.textContent = item.message;
      const actions = document.createElement("div");
      actions.className = "rec-owner-actions";
      for (const [text, approve] of [["Approve and publish", true], ["Reject", false]]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        button.addEventListener("click", async () => {
          if (!isOwner(signedIn) || pending) return;
          pending = true;
          actions.querySelectorAll("button").forEach(b => b.disabled = true);
          const { error } = await client.rpc("moderate_portfolio_recommendation", {
            p_id: item.id, p_approve: approve
          });
          pending = false;
          if (error) {
            setStatus("Moderation failed. " + String(error.message || "Owner authorization required.").slice(0,160));
            actions.querySelectorAll("button").forEach(b => b.disabled = false);
            return;
          }
          setStatus(approve
            ? "Approved and published. Reload the portfolio to see the updated public recommendation list."
            : "Recommendation rejected and excluded from publication.");
          await loadOwnerQueue();
        });
        actions.append(button);
      }
      article.append(heading, info, quote, actions);
      ownerList.append(article);
    });
  }
  if (sessionStorage.getItem("edcarsky-recommendation-open") === "1") {
    sessionStorage.removeItem("edcarsky-recommendation-open");
    show();
  }
})();
