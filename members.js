import { getUser, handleAuthCallback, login, logout, signup } from "@netlify/identity";

await handleAuthCallback().catch(() => null);

const form = document.getElementById("memberLoginForm");
const codeInput = document.getElementById("memberCode");
const note = document.getElementById("memberLoginNote");
const results = document.getElementById("memberResults");
const memberAccess = document.getElementById("memberAccess");
const adminAccess = document.getElementById("adminAccess");
const memberModeButton = document.getElementById("memberModeButton");
const adminModeButton = document.getElementById("adminModeButton");
const adminLoginForm = document.getElementById("adminPortalLoginForm");
const adminLoginNote = document.getElementById("adminPortalLoginNote");
const adminMemberResults = document.getElementById("adminMemberResults");
let activeMemberState = null;
let memberRefreshTimer = null;
let memberRefreshInFlight = false;
const passwordLoginForm = document.getElementById("memberPasswordLoginForm");
const createPasswordForm = document.getElementById("memberCreatePasswordForm");
const passwordLoginNote = document.getElementById("memberPasswordLoginNote");
const createPasswordNote = document.getElementById("memberCreatePasswordNote");
const firstLoginButton = document.getElementById("firstLoginButton");
const passwordLoginButton = document.getElementById("passwordLoginButton");
let verifiedFirstLogin = null;
let activeAdminToken = "";

const ADMIN_SESSION_STORAGE_KEY = "qpAdminSession";
const MEMBER_SESSION_STORAGE_KEY = "qpMemberSession";

async function adminAccessRequest(action, account, extra = {}) {
  const token = String(activeAdminToken || "").trim();
  if (!token) throw new Error("Your administrator session has expired. Sign in again and retry.");
  const endpoint = `${window.location.origin}/api/manage-member-access`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    body: JSON.stringify({ action, account: String(account || "").trim(), ...extra }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "The member-access update failed.");
  return data;
}

// Head-admin auto-recognition: if the Netlify Identity user already signed
// in through the ordinary Member "Password login" form is the site's
// ADMIN_EMAIL, this silently exchanges that for an admin session token —
// no separate admin password prompt. Same qpAdminSession storage shape
// admin.html itself reads, so opening it (the embedded New Client Setup
// iframe below included, same origin) picks the session straight up too.
async function tryAutoAdminSession() {
  try {
    const response = await fetch("/api/admin_auto_session.php");
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.status !== "ok" || !data.token) return false;
    activeAdminToken = data.token;
    localStorage.setItem(ADMIN_SESSION_STORAGE_KEY, JSON.stringify({ token: data.token, email: data.email }));
    sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

function showNewClientSetupPanel() {
  const panel = document.getElementById("adminNewClientPanel");
  const frame = document.getElementById("adminNewClientFrame");
  if (!panel || !frame) return;
  if (!frame.src) frame.src = "admin.html";
  panel.hidden = false;
}

// Loads every member record and the New Client Setup tool straight into the
// Administrator tab — called the moment a head admin is recognised, so the
// tab is fully populated before they've even clicked it, with no login form
// in between.
async function revealHeadAdminAccess(email) {
  adminModeButton.textContent = "Administrator (You)";
  try {
    const membersResponse = await fetch("/api/list_clients.php", { headers: { Authorization: `Bearer ${activeAdminToken}` } });
    const membersData = await membersResponse.json();
    if (membersResponse.ok && membersData.status === "ok") {
      renderAdministratorMembers(membersData.clients || [], email);
    } else {
      adminLoginNote.textContent = membersData.message || "Could not load member records.";
    }
  } catch {
    adminLoginNote.textContent = "Could not reach the member records.";
  }
  showNewClientSetupPanel();
}

function selectMemberLoginMode(mode) {
  const returning = mode === "password";
  form.hidden = returning;
  passwordLoginForm.hidden = !returning;
  createPasswordForm.hidden = true;
  firstLoginButton.classList.toggle("is-active", !returning);
  passwordLoginButton.classList.toggle("is-active", returning);
  firstLoginButton.setAttribute("aria-selected", String(!returning));
  passwordLoginButton.setAttribute("aria-selected", String(returning));
  if (returning) document.getElementById("returningMemberEmail").focus();
  else document.getElementById("memberEmail").focus();
}

firstLoginButton.addEventListener("click", () => selectMemberLoginMode("code"));
passwordLoginButton.addEventListener("click", () => selectMemberLoginMode("password"));

function selectPortalMode(mode) {
  const adminMode = mode === "admin";
  memberAccess.hidden = adminMode;
  adminAccess.hidden = !adminMode;
  memberModeButton.classList.toggle("is-active", !adminMode);
  adminModeButton.classList.toggle("is-active", adminMode);
  memberModeButton.setAttribute("aria-selected", String(!adminMode));
  adminModeButton.setAttribute("aria-selected", String(adminMode));
  if (adminMode) document.getElementById("adminPortalEmail").focus();
  else document.getElementById("memberEmail").focus();
}

memberModeButton.addEventListener("click", () => selectPortalMode("member"));
adminModeButton.addEventListener("click", () => selectPortalMode("admin"));

document.getElementById("year").textContent = new Date().getFullYear();

const themeToggle = document.getElementById("themeToggle");
const themeLabel = themeToggle.querySelector(".theme-toggle__label");
function syncTheme() {
  const light = document.documentElement.dataset.theme === "light";
  themeLabel.textContent = light ? "Dark" : "Light";
  themeToggle.setAttribute("aria-pressed", String(light));
}
syncTheme();
themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("qpTheme", next);
  syncTheme();
});

const navToggle = document.getElementById("navToggle");
navToggle.addEventListener("click", () => {
  const open = document.getElementById("nav").classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(open));
});

codeInput.addEventListener("input", () => {
  const digits = codeInput.value.replace(/\D/g, "").slice(0, 12);
  codeInput.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
});

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}

const SERVICE_CATALOG = [
  { name: "Web Development", page: "web-development.html", description: "View your website, request edits and manage your ongoing website plan.", aliases: ["website", "web design", "website management", "site management", "hosting", "seo"] },
  { name: "CRM", page: "crm.html", description: "Manage your personalised lead database and sales pipeline.", aliases: ["crm", "customer relationship"] },
  { name: "Booking System", page: "booking-system.html", description: "Manage appointments, availability, services and customer bookings.", aliases: ["booking", "appointments"] },
  { name: "Branding", page: "branding.html", description: "View and download your branding products or request more work.", aliases: ["branding", "logo", "flyer", "business card", "print"] },
  { name: "AI & Automation", page: "ai-automation.html", description: "Control the AI tools and automated workflows running for your business.", aliases: ["ai", "automation", "chatbot", "follow-up", "follow up", "live chat"] },
  { name: "Social Media", page: "social-media.html", description: "Review your content, approvals, publishing plan and campaign progress.", aliases: ["social media", "content"] },
];

function findPurchasedService(service, purchases) {
  return purchases.find((purchase) => {
    const searchable = `${purchase.title || ""} ${purchase.service || ""}`.toLowerCase();
    return searchable.includes("all services") || service.aliases.some((alias) => searchable.includes(alias));
  });
}

function renderServiceLibrary(purchases) {
  const services = SERVICE_CATALOG.map((service, catalogIndex) => ({
    service,
    purchase: findPurchasedService(service, purchases),
    catalogIndex,
  })).sort((left, right) => Number(Boolean(right.purchase)) - Number(Boolean(left.purchase)) || left.catalogIndex - right.catalogIndex);

  const adminCards = purchases.filter((purchase) => purchase.hasAdmin).map((purchase) => `<article class="portal-service portal-service--unlocked"><div class="portal-service__top"><span class="status-pill status-pill--active">Unlocked</span><span class="portal-service__key" aria-label="Unlocked">&#128275;</span></div><h3>Shop Admin</h3><p>Bookings, repair jobs, orders and customers for ${escapeHtml(purchase.title || "your business")}. You are signed in automatically.</p><dl><div><dt>Account</dt><dd>${escapeHtml(purchase.account)}</dd></div></dl><div class="member-purchase__actions"><a class="btn btn--primary" href="/api/member-admin-link?account=${encodeURIComponent(purchase.account)}" target="_blank" rel="noopener">Open shop admin ↗</a></div></article>`).join("");
  return adminCards + services.map(({ service, purchase }) => {
    if (!purchase) {
      return `<button class="portal-service portal-service--locked" type="button" data-quote-service="${escapeHtml(service.name)}" aria-label="${escapeHtml(service.name)}, locked. Request a quote"><div class="portal-service__blur" aria-hidden="true"><span class="status-pill">Available service</span><p>${escapeHtml(service.description)}</p><div class="portal-service__placeholder"></div></div><div class="portal-service__lock"><span aria-hidden="true">&#128274;</span><h3>${escapeHtml(service.name)}</h3><strong>Locked</strong><small>Click to request a quote.</small></div></button>`;
    }
    const liveUrl = safeUrl(purchase.liveUrl);
    const fileUrl = safeUrl(purchase.deliverableFileUrl);
    const date = purchase.activatedAt ? new Date(purchase.activatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "Active";
    const dashboardUrl = `${service.page}?account=${encodeURIComponent(purchase.account)}`;
    return `<article class="portal-service portal-service--unlocked"><div class="portal-service__top"><span class="status-pill status-pill--active">Unlocked</span><span class="portal-service__key" aria-label="Unlocked">&#128275;</span></div><h3>${escapeHtml(service.name)}</h3><p>${escapeHtml(service.description)}</p><dl><div><dt>Account</dt><dd>${escapeHtml(purchase.account)}</dd></div><div><dt>Activated</dt><dd>${escapeHtml(date)}</dd></div><div><dt>Price</dt><dd>${escapeHtml(purchase.price)}</dd></div></dl><div class="member-purchase__actions"><a class="btn btn--primary" href="${escapeHtml(dashboardUrl)}" target="_blank" rel="noopener">Launch ${escapeHtml(service.name)} ↗</a>${fileUrl ? `<a class="btn btn--ghost" href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener" download>Download Your Files →</a>` : ""}</div></article>`;
  }).join("");
}

function renderPurchases(purchases, profile = null) {
  sessionStorage.setItem("qpMemberPurchases", JSON.stringify(purchases));
  localStorage.setItem("qpMemberPurchases", JSON.stringify(purchases));
  results.innerHTML = `<div class="member-results__head"><div><p class="section__tag">Access Granted</p><h1>Qp Digital Members Portal</h1><p>${profile ? `Welcome, ${escapeHtml(profile.contactName)} from ${escapeHtml(profile.businessName)}.` : "Everything Qp Digital offers is shown below."} Your purchases are unlocked and ready to use.</p></div><button class="btn btn--ghost" id="memberLogout" type="button">Sign Out</button></div><div class="portal-service-grid">${renderServiceLibrary(purchases)}</div><div class="portal-more-service"><p>Want another service?</p><button class="btn btn--primary" type="button" data-quote-service="another Qp Digital service">Get a Quote →</button></div><div class="portal-quote-modal" id="portalQuoteModal" hidden><div class="portal-quote-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="portalQuoteTitle"><span class="portal-quote-modal__icon" aria-hidden="true">&#128274;</span><p class="section__tag">Locked Service</p><h2 id="portalQuoteTitle">Get a quote?</h2><p id="portalQuoteService"></p><div class="portal-quote-modal__actions"><button class="btn btn--ghost" id="portalQuoteCancel" type="button">Cancel</button><a class="btn btn--primary" href="https://qp-digital.co.uk/#enquire">Continue →</a></div></div></div>`;
  form.hidden = true;
  passwordLoginForm.hidden = true;
  createPasswordForm.hidden = true;
  document.querySelector(".member-login-mode").hidden = true;
  document.getElementById("memberPanelLead").hidden = true;
  results.hidden = false;
  document.querySelector(".members-page").classList.add("is-dashboard");
  const quoteModal = document.getElementById("portalQuoteModal");
  results.querySelectorAll("[data-quote-service]").forEach((card) => card.addEventListener("click", () => {
    document.getElementById("portalQuoteService").textContent = `Would you like to request a quote for ${card.dataset.quoteService}?`;
    quoteModal.hidden = false;
    document.getElementById("portalQuoteCancel").focus();
  }));
  document.getElementById("portalQuoteCancel").addEventListener("click", () => { quoteModal.hidden = true; });
  quoteModal.addEventListener("click", (event) => { if (event.target === quoteModal) quoteModal.hidden = true; });
  document.getElementById("memberLogout").addEventListener("click", async () => {
    await logout().catch(() => {});
    await fetch("/api/member-device", { method: "DELETE" }).catch(() => {});
    localStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
    sessionStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
    results.hidden = true;
    results.innerHTML = "";
    form.reset();
    form.hidden = false;
    document.querySelector(".member-login-mode").hidden = false;
    selectMemberLoginMode("password");
    document.getElementById("memberPanelLead").hidden = false;
    document.querySelector(".members-page").classList.remove("is-dashboard");
    note.textContent = "";
  });
}

function renderAdministratorMembers(clients, email) {
  const memberCards = clients.map((client, index) => {
    const liveUrl = safeUrl(client.liveUrl);
    const fileUrl = safeUrl(client.deliverableFileUrl);
    const active = client.status === "active";
    const created = client.createdAt ? new Date(client.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—";
    const accessText = String(client.service || "").toLowerCase();
    const serviceChecks = SERVICE_CATALOG.map((service) => `<label class="admin-access-option"><input type="checkbox" name="services" value="${escapeHtml(service.name)}" ${accessText.includes("all services") || service.aliases.some((alias) => accessText.includes(alias)) ? "checked" : ""}> <span>${escapeHtml(service.name)}</span></label>`).join("");
    const displayedCode = client.portalCode ? String(client.portalCode).replace(/(\d{4})(?=\d)/g, "$1 ") : "Protected. Generate a replacement to view it";
    return `<article class="member-purchase" data-admin-member="${escapeHtml(client.account)}"><div class="member-purchase__number">${String(index + 1).padStart(2, "0")}</div><div class="member-purchase__content"><span class="status-pill ${active ? "status-pill--active" : ""}">${active ? "Active" : "Pending payment"}</span><h3>${escapeHtml(client.title || client.service)}</h3><p>${escapeHtml(client.clientEmail || "No client email saved")}</p><dl><div><dt>Account</dt><dd>${escapeHtml(client.account)}</dd></div><div><dt>Created</dt><dd>${escapeHtml(created)}</dd></div><div><dt>Price</dt><dd>${escapeHtml(client.price)}</dd></div></dl><p>${escapeHtml(client.preview || "No description added.")}</p><section class="admin-access-panel"><div><span class="section__tag">Private admin link</span><input type="url" name="adminUrl" value="${escapeHtml(client.adminUrl || "")}" placeholder="https://client-site.com/staff" style="width:100%;margin-top:8px"></div><button class="btn btn--ghost" type="button" data-save-admin-url>Save link</button></section><section class="admin-access-panel"><div><span class="section__tag">Member access code</span><strong class="admin-access-code">${escapeHtml(displayedCode)}</strong></div><button class="btn btn--ghost" type="button" data-reset-code>Generate New 12-Digit Code</button><details><summary>Edit service access</summary><div class="admin-access-grid">${serviceChecks}</div><label class="portal-remember"><input type="checkbox" name="enabled" ${active ? "checked" : ""}> <span>Member access enabled</span></label><button class="btn btn--primary" type="button" data-save-access>Save Access</button><p class="form-note" data-access-note aria-live="polite"></p></details></section><div class="member-purchase__actions">${liveUrl ? `<a class="btn btn--primary" href="${escapeHtml(liveUrl)}" target="_blank" rel="noopener">Open Service →</a>` : ""}${fileUrl ? `<a class="btn btn--ghost" href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener">Open Deliverable →</a>` : ""}</div></div></article>`;
  }).join("");

  adminLoginForm.hidden = true;
  adminLoginForm.previousElementSibling.hidden = true;
  adminLoginForm.nextElementSibling.hidden = true;
  adminMemberResults.innerHTML = `<div class="member-results__head"><div><p class="section__tag">Administrator Access</p><h2>All member portals</h2><p>Logged in as ${escapeHtml(email)} · ${clients.length} member record${clients.length === 1 ? "" : "s"}</p></div><button class="btn btn--ghost" id="adminMemberLogout" type="button">Sign Out</button></div>${memberCards || '<p class="members-panel__lead">No member records have been created yet.</p>'}`;
  adminMemberResults.hidden = false;
  adminMemberResults.querySelectorAll("[data-admin-member]").forEach((card) => {
    const account = card.dataset.adminMember;
    const noteTarget = card.querySelector("[data-access-note]");
    card.querySelector("[data-reset-code]").addEventListener("click", async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      noteTarget.textContent = "Generating a secure replacement code…";
      try {
        const data = await adminAccessRequest("regenerate_code", account);
        card.querySelector(".admin-access-code").textContent = data.code;
        noteTarget.textContent = "New code created. The previous 12-digit code no longer works.";
      } catch (error) { noteTarget.textContent = error.message; }
      finally { button.disabled = false; }
    });
    card.querySelector("[data-save-admin-url]").addEventListener("click", async (event) => {
      const button = event.currentTarget;
      const adminUrl = card.querySelector('input[name="adminUrl"]').value.trim();
      button.disabled = true;
      noteTarget.textContent = "Saving the private link…";
      try {
        await adminAccessRequest("set_admin_url", account, { adminUrl });
        noteTarget.textContent = adminUrl ? "Link saved. The member now sees an Open shop admin button." : "Link removed.";
      } catch (error) { noteTarget.textContent = error.message; }
      finally { button.disabled = false; }
    });
    card.querySelector("[data-save-access]").addEventListener("click", async (event) => {
      const button = event.currentTarget;
      const services = [...card.querySelectorAll('input[name="services"]:checked')].map((input) => input.value);
      const enabled = card.querySelector('input[name="enabled"]').checked;
      button.disabled = true;
      noteTarget.textContent = "Saving member access…";
      try {
        const data = await adminAccessRequest("update_access", account, { services, enabled });
        noteTarget.textContent = "Member access updated successfully.";
      } catch (error) { noteTarget.textContent = error.message; }
      finally { button.disabled = false; }
    });
  });
  document.getElementById("adminMemberLogout").addEventListener("click", () => {
    localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    adminMemberResults.hidden = true;
    adminMemberResults.innerHTML = "";
    adminLoginForm.reset();
    adminLoginForm.hidden = false;
    adminLoginForm.previousElementSibling.hidden = false;
    adminLoginForm.nextElementSibling.hidden = false;
    adminLoginNote.textContent = "";
    activeAdminToken = "";
    adminModeButton.textContent = "Administrator";
    const newClientPanel = document.getElementById("adminNewClientPanel");
    const newClientFrame = document.getElementById("adminNewClientFrame");
    if (newClientPanel) newClientPanel.hidden = true;
    if (newClientFrame) newClientFrame.removeAttribute("src");
  });
}

// The five onboarding questions, one per wizard page ("Question N/5") —
// see renderOnboardingWizard below.
const ONBOARDING_STEPS = [
  { name: "contactName", label: "Your name", type: "input", placeholder: "e.g. Sarah Coleman" },
  { name: "businessName", label: "Business name", type: "input", placeholder: "e.g. Coleman & Co" },
  { name: "industry", label: "What industry are you in?", type: "input", placeholder: "e.g. Hair & beauty, trades, retail…" },
  { name: "idealCustomer", label: "Who is your ideal customer?", type: "textarea", placeholder: "Describe who you most want to reach" },
  { name: "primaryGoal", label: "What is your main business goal?", type: "textarea", placeholder: "e.g. More bookings, more leads, a professional website…" },
];

function renderOnboardingWizard(purchases, email) {
  let stepIndex = 0;
  const answers = {};

  results.innerHTML = `<div class="member-onboarding">
    <p class="section__tag">First-time setup</p>
    <h2>Tell us about your business</h2>
    <p class="members-panel__lead">Answer five quick questions so Qp Digital can personalise your services. It takes about a minute, and we save your answers to your account so we'll never ask again.</p>
    <div class="onboarding-progress"><span id="onboardingStepLabel">Question 1/${ONBOARDING_STEPS.length}</span><div class="onboarding-progress__bar"><div class="onboarding-progress__fill" id="onboardingProgressFill" style="width:${Math.round(100 / ONBOARDING_STEPS.length)}%"></div></div></div>
    <form class="member-login member-onboarding__form" id="memberOnboardingForm" novalidate>
      ${ONBOARDING_STEPS.map((step, i) => `
        <div class="onboarding-step" data-onboarding-step="${i}" ${i === 0 ? "" : "hidden"}>
          <label for="onboarding_${step.name}">${step.label}</label>
          ${step.type === "textarea"
            ? `<textarea id="onboarding_${step.name}" name="${step.name}" placeholder="${step.placeholder}"></textarea>`
            : `<input id="onboarding_${step.name}" name="${step.name}" placeholder="${step.placeholder}">`}
        </div>`).join("")}
      <p class="form-note" id="onboardingNote" aria-live="polite"></p>
      <div class="onboarding-actions">
        <button type="button" class="btn btn--ghost" id="onboardingBackBtn" hidden>← Back</button>
        <button type="submit" class="btn btn--primary btn--lg" id="onboardingNextBtn">Next →</button>
      </div>
    </form>
  </div>`;

  const stepEls = Array.from(results.querySelectorAll("[data-onboarding-step]"));
  const stepLabel = document.getElementById("onboardingStepLabel");
  const progressFill = document.getElementById("onboardingProgressFill");
  const backBtn = document.getElementById("onboardingBackBtn");
  const nextBtn = document.getElementById("onboardingNextBtn");
  const wizardNote = document.getElementById("onboardingNote");
  const wizardForm = document.getElementById("memberOnboardingForm");

  function showStep(index) {
    stepEls.forEach((el, i) => { el.hidden = i !== index; });
    stepLabel.textContent = `Question ${index + 1}/${ONBOARDING_STEPS.length}`;
    progressFill.style.width = `${Math.round(((index + 1) / ONBOARDING_STEPS.length) * 100)}%`;
    backBtn.hidden = index === 0;
    nextBtn.textContent = index === ONBOARDING_STEPS.length - 1 ? "Personalise My Portal →" : "Next →";
    wizardNote.textContent = "";
    stepEls[index].querySelector("input, textarea")?.focus();
  }

  backBtn.addEventListener("click", () => {
    if (stepIndex === 0) return;
    stepIndex -= 1;
    showStep(stepIndex);
  });

  wizardForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const field = ONBOARDING_STEPS[stepIndex];
    const input = stepEls[stepIndex].querySelector("input, textarea");
    const value = input.value.trim();
    if (!value) {
      wizardNote.textContent = "Please answer this question to continue.";
      input.focus();
      return;
    }
    answers[field.name] = value;

    if (stepIndex < ONBOARDING_STEPS.length - 1) {
      stepIndex += 1;
      showStep(stepIndex);
      return;
    }

    nextBtn.disabled = true;
    backBtn.disabled = true;
    wizardNote.textContent = "Saving…";
    try {
      const response = await fetch("/api/member-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(answers),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.status !== "ok") throw new Error(data.message || "Could not save your answers.");
      const profile = data.profile || answers;
      localStorage.setItem(`qpMemberProfile:${email.toLowerCase()}`, JSON.stringify(profile));
      sessionStorage.setItem("qpMemberProfile", JSON.stringify(profile));
      renderPurchases(purchases, profile);
      startMemberAccessRefresh();
    } catch (error) {
      wizardNote.textContent = error.message || "Could not save your answers. Please try again.";
      nextBtn.disabled = false;
      backBtn.disabled = false;
    }
  });

  showStep(0);
}

async function openMemberPortal(purchases, email, remember = false) {
  activeMemberState = { email: email.toLowerCase(), purchases, remember };
  // Remember this device (server-signed cookie) so they never have to type the password here again.
  if (remember) fetch("/api/member-device", { method: "POST" }).catch(() => {});
  const memberSession = JSON.stringify({ email, purchases, expiresAt: Date.now() + (365 * 24 * 60 * 60 * 1000) });
  if (remember) {
    localStorage.setItem(MEMBER_SESSION_STORAGE_KEY, memberSession);
    sessionStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
  } else {
    sessionStorage.setItem(MEMBER_SESSION_STORAGE_KEY, memberSession);
    localStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
  }

  form.hidden = true;
  document.getElementById("memberPanelLead").hidden = true;
  results.hidden = false;

  const profileKey = `qpMemberProfile:${email.toLowerCase()}`;
  let profile = null;
  const cached = localStorage.getItem(profileKey);
  if (cached) { try { profile = JSON.parse(cached); } catch { /* ignore a corrupt cache entry */ } }
  if (!profile) results.innerHTML = '<p class="form-note">Loading your workspace…</p>';

  // The onboarding answers live on the client's account server-side (see
  // /api/member-profile) — not just this browser's storage — so the
  // five-question wizard below only ever runs once, however many devices,
  // browsers or cleared caches this client comes back through.
  try {
    const response = await fetch("/api/member-profile");
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.status === "ok" && data.profile) profile = data.profile;
  } catch {
    // Network hiccup — fall back to whatever was cached locally, if anything.
  }

  if (profile) {
    localStorage.setItem(profileKey, JSON.stringify(profile));
    sessionStorage.setItem("qpMemberProfile", JSON.stringify(profile));
    renderPurchases(purchases, profile);
    startMemberAccessRefresh();
    return;
  }

  renderOnboardingWizard(purchases, email);
}

function saveRefreshedMemberSession(state) {
  const storage = state.remember ? localStorage : sessionStorage;
  const otherStorage = state.remember ? sessionStorage : localStorage;
  storage.setItem(MEMBER_SESSION_STORAGE_KEY, JSON.stringify({
    email: state.email,
    purchases: state.purchases,
    expiresAt: Date.now() + (365 * 24 * 60 * 60 * 1000),
  }));
  otherStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
}

async function refreshMemberAccess() {
  if (!activeMemberState || memberRefreshInFlight) return;
  memberRefreshInFlight = true;
  try {
    const response = await fetch("/api/member-purchases", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    const latest = response.ok && data.status === "ok" && Array.isArray(data.purchases)
      ? data.purchases
      : response.status === 404 ? [] : null;
    if (!latest || JSON.stringify(latest) === JSON.stringify(activeMemberState.purchases)) return;
    activeMemberState.purchases = latest;
    saveRefreshedMemberSession(activeMemberState);
    const profileKey = `qpMemberProfile:${activeMemberState.email}`;
    const profileValue = localStorage.getItem(profileKey);
    const profile = profileValue ? JSON.parse(profileValue) : null;
    renderPurchases(latest, profile);
    const announcement = document.createElement("p");
    announcement.className = "form-note member-access-updated";
    announcement.setAttribute("role", "status");
    announcement.textContent = "Your service access has just been updated.";
    results.prepend(announcement);
  } catch {
    // Keep the last verified view during a temporary connection problem and
    // retry automatically; never replace it with invented access data.
  } finally {
    memberRefreshInFlight = false;
  }
}

function startMemberAccessRefresh() {
  if (!memberRefreshTimer) memberRefreshTimer = window.setInterval(refreshMemberAccess, 15000);
}

window.addEventListener("focus", refreshMemberAccess);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshMemberAccess();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button[type=submit]");
  note.textContent = "Checking your secure access…";
  button.disabled = true;
  try {
    const response = await fetch("/api/member-access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.email.value.trim(), code: form.code.value }) });
    const data = await response.json();
    if (!response.ok || data.status !== "ok") throw new Error(data.message || "We couldn't verify those details.");
    verifiedFirstLogin = { email: form.email.value.trim().toLowerCase(), purchases: data.purchases };
    form.hidden = true;
    passwordLoginForm.hidden = true;
    document.querySelector(".member-login-mode").hidden = true;
    createPasswordForm.hidden = false;
    document.getElementById("newMemberPassword").focus();
    note.textContent = "";
  } catch (error) {
    note.textContent = error.message || "We couldn't verify those details. Check the email and code, then try again.";
  } finally { button.disabled = false; }
});

createPasswordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!verifiedFirstLogin) return;
  const button = createPasswordForm.querySelector("button[type=submit]");
  const password = createPasswordForm.password.value;
  if (password !== createPasswordForm.confirmPassword.value) {
    createPasswordNote.textContent = "The passwords do not match.";
    return;
  }
  createPasswordNote.textContent = "Creating your secure account…";
  button.disabled = true;
  try {
    const user = await signup(verifiedFirstLogin.email, password, { full_name: verifiedFirstLogin.email.split("@")[0] });
    if (!user.emailVerified) {
      createPasswordNote.textContent = "Your account was created. Check your email to confirm it, then use Password login.";
      selectMemberLoginMode("password");
      passwordLoginForm.email.value = verifiedFirstLogin.email;
      return;
    }
    await openMemberPortal(verifiedFirstLogin.purchases, verifiedFirstLogin.email, createPasswordForm.remember.checked);
  } catch (error) {
    const message = String(error?.message || "We couldn't create your password.");
    createPasswordNote.textContent = /already|registered|exists/i.test(message)
      ? "An account already exists for this email. Choose Password login instead."
      : message;
  } finally {
    button.disabled = false;
  }
});

passwordLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = passwordLoginForm.querySelector("button[type=submit]");
  const email = passwordLoginForm.email.value.trim().toLowerCase();
  passwordLoginNote.textContent = "Signing you in securely…";
  button.disabled = true;
  try {
    await login(email, passwordLoginForm.password.value);
    // Same Identity sign-in doubles as the admin check — no second password.
    const isHeadAdmin = await tryAutoAdminSession();
    if (isHeadAdmin) {
      window.location.assign("/admin");
      return;
    }
    let purchases = [];
    try {
      const response = await fetch("/api/member-purchases");
      const data = await response.json();
      if (response.ok && data.status === "ok" && Array.isArray(data.purchases)) purchases = data.purchases;
      else if (!isHeadAdmin) throw new Error(data.message || "Your purchased services could not be loaded.");
    } catch (purchaseError) {
      if (!isHeadAdmin) throw purchaseError;
    }
    passwordLoginForm.password.value = "";
    if (purchases.length) {
      await openMemberPortal(purchases, email, passwordLoginForm.remember.checked);
    } else if (isHeadAdmin) {
      passwordLoginNote.textContent = "Signed in as head administrator. See the Administrator tab above.";
      selectPortalMode("admin");
    } else {
      throw new Error("Your purchased services could not be loaded.");
    }
  } catch (error) {
    passwordLoginNote.textContent = error?.status === 401
      ? "Incorrect email or password."
      : (error?.message || "We couldn't sign you in. Please try again.");
  } finally {
    button.disabled = false;
  }
});

const identityUser = await getUser().catch(() => null);

// Runs on every page load where Identity already has this browser signed
// in (password login persists across reloads) — so the head admin never
// has to re-prove who they are beyond that one Identity password, ever.
if (identityUser?.email) {
  tryAutoAdminSession().then((isHeadAdmin) => {
    if (isHeadAdmin) revealHeadAdminAccess(identityUser.email);
  });
}

// Remembered device: if Identity has lapsed but this browser carries the signed
// device cookie, the server still recognises the member — restore without a password.
if (!identityUser?.email) {
  try {
    const response = await fetch("/api/member-purchases", { cache: "no-store" });
    if (response.ok) {
      const data = await response.json();
      if (data.status === "ok" && data.email && Array.isArray(data.purchases)) {
        await openMemberPortal(data.purchases, data.email, true);
      }
    }
  } catch { /* fall through to the normal sign-in form */ }
}

const rememberedMember = localStorage.getItem(MEMBER_SESSION_STORAGE_KEY) || sessionStorage.getItem(MEMBER_SESSION_STORAGE_KEY);
if (rememberedMember && !activeMemberState) {
  try {
    const session = JSON.parse(rememberedMember);
    if (identityUser?.email?.toLowerCase() === session.email?.toLowerCase() && session.expiresAt > Date.now() && Array.isArray(session.purchases)) {
      await openMemberPortal(session.purchases, session.email, Boolean(localStorage.getItem(MEMBER_SESSION_STORAGE_KEY)));
      refreshMemberAccess();
    } else {
      localStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
      sessionStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
    }
  } catch {
    localStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
    sessionStorage.removeItem(MEMBER_SESSION_STORAGE_KEY);
  }
}

adminLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = adminLoginForm.querySelector("button[type=submit]");
  const email = adminLoginForm.email.value.trim();
  const remember = adminLoginForm.remember.checked;
  adminLoginNote.textContent = "Verifying administrator access…";
  button.disabled = true;

  try {
    const response = await fetch("/api/admin_login.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: adminLoginForm.password.value, remember }),
    });
    const data = await response.json();
    if (!response.ok || data.status !== "ok" || !data.token) {
      throw new Error(data.message || "Wrong administrator email or password.");
    }

    const storedSession = JSON.stringify({ token: data.token, email });
    activeAdminToken = data.token;
    if (remember) {
      localStorage.setItem(ADMIN_SESSION_STORAGE_KEY, storedSession);
      sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, storedSession);
      localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    }
    adminLoginForm.password.value = "";
    adminLoginNote.textContent = "Access granted. Opening the Admin Dashboard…";
    window.location.assign("/admin");
  } catch (error) {
    adminLoginNote.textContent = error.message || "We couldn't verify your administrator details. Please try again.";
  } finally {
    button.disabled = false;
  }
});
