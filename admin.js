/**
 * SUSAMÁ® Admin Panel — Invitee Management & Link Generator
 */
import { createInvitee, listInvitees, listPublicRsvps } from "./firebase.js";

// Simple admin passphrase (change as desired)
const ADMIN_PASS = "susama2026";
const SESSION_KEY = "susama_admin_unlocked";

let allInvitees = [];
let allPublicRsvps = [];

document.addEventListener("DOMContentLoaded", () => {
  initLock();
  initNav();
  initAddForm();
  initFilters();
});

/* ── Lock Screen ── */
function initLock() {
  const lockScreen = document.getElementById("lock-screen");
  const adminWrap = document.getElementById("admin-wrap");
  const lockForm = document.getElementById("lock-form");
  const lockPass = document.getElementById("lock-pass");
  const lockError = document.getElementById("lock-error");
  const logoutBtn = document.getElementById("logout-btn");

  const unlock = () => {
    lockScreen.hidden = true;
    adminWrap.hidden = false;
    loadInvitees();
    loadPublicRsvps();
  };

  if (sessionStorage.getItem(SESSION_KEY) === "1") {
    unlock();
  }

  lockForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (lockPass.value === ADMIN_PASS) {
      sessionStorage.setItem(SESSION_KEY, "1");
      lockError.hidden = true;
      unlock();
    } else {
      lockError.hidden = false;
      lockPass.focus();
    }
  });

  logoutBtn?.addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    adminWrap.hidden = true;
    lockScreen.hidden = false;
    lockPass.value = "";
  });
}

/* ── Sidebar Navigation ── */
function initNav() {
  const items = document.querySelectorAll(".snav-item");
  const views = document.querySelectorAll(".view");

  items.forEach((item) => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      const target = item.getAttribute("data-view");
      items.forEach((i) => i.classList.remove("active"));
      item.classList.add("active");
      views.forEach((v) => v.classList.remove("active"));
      document.getElementById(`view-${target}`)?.classList.add("active");
    });
  });
}

/* ── Build Invite URL ── */
function buildPublicUrl() {
  return window.location.href.replace(/admin\.html.*$/, "");
}

function buildInviteUrl(id) {
  return `${buildPublicUrl()}?invite=${encodeURIComponent(id)}`;
}

/* ── Shared Expandable Record Builder ── */
function createExpandableRecord(emailText, isMuted, detailsHtml) {
  const item = document.createElement("div");
  item.className = "record-item";
  item.innerHTML = `
    <button class="record-summary" type="button" aria-expanded="false">
      <span class="record-email ${isMuted ? "record-email--muted" : ""}">${escapeHtml(emailText)}</span>
      <svg class="record-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M5 7.5l5 5 5-5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
    <div class="record-details" hidden>${detailsHtml}</div>
  `;
  const btn = item.querySelector(".record-summary");
  const details = item.querySelector(".record-details");
  btn?.addEventListener("click", () => {
    const isOpen = item.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(isOpen));
    if (details) details.hidden = !isOpen;
  });
  return item;
}

/* ── Load & Render Invitees ── */
async function loadInvitees() {
  const listEl = document.getElementById("inv-list");
  try {
    allInvitees = await listInvitees();
    updateStats();
    renderTable();
  } catch (err) {
    console.error("Failed to load invitees:", err);
    if (listEl) {
      listEl.innerHTML = `<div class="record-empty">Failed to load invitees. Check Firestore rules &amp; config.</div>`;
    }
  }
}

function updateStats() {
  const total = allInvitees.length;
  const vip = allInvitees.filter((i) => i.category === "VIP").length;
  const gen = allInvitees.filter((i) => i.category !== "VIP").length;
  const accepted = allInvitees.filter((i) => i.rsvpStatus === "accepted").length;
  const declined = allInvitees.filter((i) => i.rsvpStatus === "declined").length;
  const pending = total - accepted - declined;

  setText("stat-total", `${total} invitee${total === 1 ? "" : "s"}`);
  setText("stat-vip", `${vip} VIP`);
  setText("stat-gen", `${gen} General`);
  setHtml("stat-accepted", `<span class="dot dot-green"></span>${accepted} accepted`);
  setHtml("stat-pending", `<span class="dot dot-orange"></span>${pending} pending`);

  setText("sg-accepted", accepted);
  setText("sg-pending", pending);
  setText("sg-declined", declined);
  setText("sg-vip", vip);
  setText("sg-gen", gen);
  updateCombinedStats();
}

function updateCombinedStats() {
  const sumHeads = (list) =>
    list
      .filter((r) => r.rsvpStatus === "accepted")
      .reduce((sum, r) => sum + (parseInt(r.guests, 10) || 1), 0);

  setText("sg-headcount", sumHeads(allInvitees) + sumHeads(allPublicRsvps));
}

function renderTable() {
  const listEl = document.getElementById("inv-list");
  if (!listEl) return;

  const search = (document.getElementById("filter-search")?.value || "").trim().toLowerCase();
  const catFilter = document.getElementById("filter-cat")?.value || "";
  const rsvpFilter = document.getElementById("filter-rsvp")?.value || "";

  const filtered = allInvitees.filter((inv) => {
    const matchesQuery =
      !search ||
      (inv.name || "").toLowerCase().includes(search) ||
      (inv.email || "").toLowerCase().includes(search);
    const matchesCat = !catFilter || inv.category === catFilter;
    const status = inv.rsvpStatus || "pending";
    const matchesRsvp = !rsvpFilter || status === rsvpFilter;
    return matchesQuery && matchesCat && matchesRsvp;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="record-empty">No invitees found.</div>`;
    return;
  }

  listEl.innerHTML = "";
  filtered.forEach((inv, idx) => {
    const url = buildInviteUrl(inv.id);
    const isVip = inv.category === "VIP";
    const displayName = isVip ? `Hon. ${inv.name}` : inv.name;
    const status = inv.rsvpStatus || "pending";
    const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
    const hasEmail = Boolean(inv.email);
    const summaryLabel = hasEmail ? inv.email : `${displayName} (no email yet)`;

    const detailsHtml = `
      <div class="detail-row"><span class="detail-lbl">#</span><span class="detail-val">${idx + 1}</span></div>
      <div class="detail-row"><span class="detail-lbl">Name</span><span class="detail-val"><strong>${escapeHtml(displayName)}</strong></span></div>
      <div class="detail-row"><span class="detail-lbl">Category</span><span class="detail-val"><span class="badge ${isVip ? "badge-vip" : "badge-gen"}">${escapeHtml(inv.category || "General")}</span></span></div>
      <div class="detail-row"><span class="detail-lbl">RSVP</span><span class="detail-val"><span class="badge badge-${status}">${escapeHtml(statusLabel)}</span></span></div>
      <div class="detail-row"><span class="detail-lbl">Email</span><span class="detail-val">${escapeHtml(inv.email || "—")}</span></div>
      <div class="detail-row"><span class="detail-lbl">Guests</span><span class="detail-val">${escapeHtml(inv.guests ? String(inv.guests) : "—")}</span></div>
      <div class="detail-row"><span class="detail-lbl">Notes</span><span class="detail-val">${escapeHtml(inv.notes || "—")}</span></div>
      <div class="detail-row">
        <span class="detail-lbl">Link</span>
        <span class="detail-val">
          <div class="link-cell">
            <span class="link-preview" title="${escapeHtml(url)}">${escapeHtml(url)}</span>
            <button class="btn-copy" type="button">Copy Link</button>
          </div>
        </span>
      </div>
    `;

    const card = createExpandableRecord(summaryLabel, !hasEmail, detailsHtml);
    card.querySelector(".btn-copy")?.addEventListener("click", () => copyText(url));
    listEl.appendChild(card);
  });
}

/* ── Add Invitee Form ── */
function initAddForm() {
  const openBtn = document.getElementById("open-add-btn");
  const cancelBtn = document.getElementById("cancel-add-btn");
  const addPanel = document.getElementById("add-panel");
  const addForm = document.getElementById("add-form");
  const nameInput = document.getElementById("a-name");
  const submitBtn = document.getElementById("add-submit-btn");
  const errorEl = document.getElementById("add-error");
  const linkToast = document.getElementById("link-toast");
  const linkToastUrl = document.getElementById("link-toast-url");
  const linkToastCopy = document.getElementById("link-toast-copy");

  openBtn?.addEventListener("click", () => {
    addPanel.hidden = false;
    nameInput?.focus();
  });

  cancelBtn?.addEventListener("click", () => {
    addPanel.hidden = true;
    addForm?.reset();
    errorEl.hidden = true;
  });

  linkToastCopy?.addEventListener("click", () => {
    if (linkToastUrl?.value) copyText(linkToastUrl.value);
  });

  addForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorEl.hidden = true;

    const name = nameInput?.value.trim();
    const category = addForm.querySelector('input[name="category"]:checked')?.value || "General";

    if (!name) {
      errorEl.textContent = "Please enter the invitee's name.";
      errorEl.hidden = false;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Creating…";

    try {
      const id = await createInvitee(name, category);
      const url = buildInviteUrl(id);
      if (linkToastUrl) linkToastUrl.value = url;
      if (linkToast) linkToast.hidden = false;

      addForm.reset();
      addPanel.hidden = true;
      showAdminToast(`Invite created for ${category === "VIP" ? "Hon. " : ""}${name}`);
      await loadInvitees();
    } catch (err) {
      console.error("Failed to create invitee:", err);
      errorEl.textContent = "Could not save invitee. Check Firestore permissions.";
      errorEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Create & Generate Link";
    }
  });
}

/* ── Load & Render Public RSVPs ── */
async function loadPublicRsvps() {
  const listEl = document.getElementById("pub-list");
  try {
    allPublicRsvps = await listPublicRsvps();
    updatePublicStats();
    renderPublicTable();
  } catch (err) {
    console.error("Failed to load public RSVPs:", err);
    if (listEl) {
      listEl.innerHTML = `<div class="record-empty">Failed to load public RSVPs. Check Firestore rules.</div>`;
    }
  }
}

function updatePublicStats() {
  const total = allPublicRsvps.length;
  const accepted = allPublicRsvps.filter((r) => r.rsvpStatus === "accepted").length;
  const declined = allPublicRsvps.filter((r) => r.rsvpStatus === "declined").length;

  setText("pub-total", `${total} response${total === 1 ? "" : "s"}`);
  setHtml("pub-accepted", `<span class="dot dot-green"></span>${accepted} accepted`);
  setText("pub-declined", `${declined} declined`);

  setText("sg-pub-accepted", accepted);
  setText("sg-pub-declined", declined);
  updateCombinedStats();
}

function renderPublicTable() {
  const listEl = document.getElementById("pub-list");
  if (!listEl) return;

  const search = (document.getElementById("pub-filter-search")?.value || "").trim().toLowerCase();
  const rsvpFilter = document.getElementById("pub-filter-rsvp")?.value || "";

  const filtered = allPublicRsvps.filter((r) => {
    const matchesQuery =
      !search ||
      (r.name || "").toLowerCase().includes(search) ||
      (r.email || "").toLowerCase().includes(search);
    const status = r.rsvpStatus || "accepted";
    const matchesRsvp = !rsvpFilter || status === rsvpFilter;
    return matchesQuery && matchesRsvp;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="record-empty">No public RSVPs yet.</div>`;
    return;
  }

  listEl.innerHTML = "";
  filtered.forEach((r, idx) => {
    const status = r.rsvpStatus || "accepted";
    const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
    const hasEmail = Boolean(r.email);
    const summaryLabel = hasEmail ? r.email : (r.name || "—");

    const detailsHtml = `
      <div class="detail-row"><span class="detail-lbl">#</span><span class="detail-val">${idx + 1}</span></div>
      <div class="detail-row"><span class="detail-lbl">Name</span><span class="detail-val"><strong>${escapeHtml(r.name || "—")}</strong></span></div>
      <div class="detail-row"><span class="detail-lbl">Email</span><span class="detail-val">${escapeHtml(r.email || "—")}</span></div>
      <div class="detail-row"><span class="detail-lbl">Guests</span><span class="detail-val">${escapeHtml(String(r.guests || 1))}</span></div>
      <div class="detail-row"><span class="detail-lbl">Status</span><span class="detail-val"><span class="badge badge-${status}">${escapeHtml(statusLabel)}</span></span></div>
      <div class="detail-row"><span class="detail-lbl">Notes</span><span class="detail-val">${escapeHtml(r.notes || "—")}</span></div>
    `;

    listEl.appendChild(createExpandableRecord(summaryLabel, !hasEmail, detailsHtml));
  });
}

/* ── Filters & Actions ── */
function initFilters() {
  document.getElementById("filter-search")?.addEventListener("input", renderTable);
  document.getElementById("filter-cat")?.addEventListener("change", renderTable);
  document.getElementById("filter-rsvp")?.addEventListener("change", renderTable);
  document.getElementById("pub-filter-search")?.addEventListener("input", renderPublicTable);
  document.getElementById("pub-filter-rsvp")?.addEventListener("change", renderPublicTable);
  document.getElementById("copy-public-url-btn")?.addEventListener("click", () => {
    copyText(buildPublicUrl());
  });
}

/* ── Utilities ── */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showAdminToast("Invitation link copied!");
  } catch {
    showAdminToast("Copy failed — select the URL manually.");
  }
}

function showAdminToast(msg) {
  const toast = document.getElementById("a-toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2800);
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function setHtml(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
