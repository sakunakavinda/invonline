/**
 * SUSAMÁ® Hair Care — Advanced Creative Interaction Engine
 * Features:
 * - Fluid custom cursor with magnetic element physics
 * - Cinematic splash screen with audio-visual text reveal
 * - Smooth scroll & nav morphing
 * - Micro-parallax on campaign imagery & 3D tilt cards
 * - Kinetic drum roll countdown
 * - Responsive timeline spine reveal
 * - In-place interactive RSVP flow with state persistence
 * - Calendar ICS generation & Native Web Share with Toast feedback
 */

import {
  getInvitee,
  updateRsvp,
  createPublicRsvp,
  getPublicRsvp,
  findPublicRsvpByEmail,
  updatePublicRsvp
} from "./firebase.js";

const CONFIG = {
  defaultIso: "2026-12-07T18:30:00",
  durationHours: 3,
  brand: "SUSAMÁ® Hair Care",
  eventTitle: "SUSAMÁ® Hair Care — Grand Launch Soirée",
  venueName: "The Splendour Grand Hotel, First Floor",
  description: "Exclusive Grand Launch Soirée of SUSAMÁ® Hair Care.",
  splashKey: "susama_splash_entered_v3",
  publicRsvpKey: "susama_public_rsvp_id",
  inviteeId: null,
  inviteeDisplayName: null,
  publicRsvpId: null
};

document.addEventListener("DOMContentLoaded", () => {
  initDateSync();
  initInviteePersonalization();
  initCustomCursor();
  initSplash();
  initNav();
  initMagneticElements();
  initScrollReveals();
  initHeroParallax();
  init3DTilt();
  initDrumCountdown();
  initRsvpFlow();
  initCalendarDownload();
  initShare();
});

/* ── 1. Date & Venue Synchronization ── */
function initDateSync() {
  const countdownEl = document.getElementById("countdown");
  const datasetTarget = countdownEl?.getAttribute("data-target");

  if (datasetTarget) {
    const parsed = new Date(datasetTarget);
    if (!Number.isNaN(parsed.getTime())) {
      CONFIG.eventDate = parsed;
    }
  }

  const heroDate = document.getElementById("hero-date")?.textContent.trim();
  const heroTime = document.getElementById("hero-time")?.textContent.trim();
  const cardYear = document.querySelector(".card-year")?.textContent.trim() || "2026";

  if (!CONFIG.eventDate && heroDate && heroTime) {
    let dateStr = heroDate.replace(/^[A-Za-z]+,\s*/, "").trim();
    if (!/\d{4}/.test(dateStr)) {
      dateStr = `${dateStr} ${cardYear}`;
    }
    const match = heroTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    let h = 18;
    let m = 30;
    if (match) {
      h = parseInt(match[1], 10);
      m = parseInt(match[2], 10);
      const mer = (match[3] || "").toUpperCase();
      if (mer === "PM" && h < 12) h += 12;
      if (mer === "AM" && h === 12) h = 0;
    }
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
      parsed.setHours(h, m, 0, 0);
      CONFIG.eventDate = parsed;
    }
  }

  if (!CONFIG.eventDate || Number.isNaN(CONFIG.eventDate.getTime())) {
    CONFIG.eventDate = new Date(CONFIG.defaultIso);
  }
}

/* ── 1b. Personalized Invitee & Returning Public Guest Lookup ── */
function showExistingRsvpState(record, lockName = false) {
  const nameInput = document.getElementById("f-name");
  const emailInput = document.getElementById("f-email");
  const guestsSelect = document.getElementById("f-guests");
  const noteInput = document.getElementById("f-note");

  if (nameInput && record.name) {
    nameInput.value = record.name;
    if (lockName) nameInput.readOnly = true;
  }
  if (emailInput && record.email) emailInput.value = record.email;
  if (guestsSelect && record.guests) guestsSelect.value = String(record.guests);
  if (noteInput && record.notes) noteInput.value = record.notes;

  if (record.rsvpStatus === "accepted" || record.rsvpStatus === "declined") {
    const choicesView = document.getElementById("rsvp-choices-view");
    const formView = document.getElementById("rsvp-form-view");
    const successView = document.getElementById("rsvp-success-view");
    const titleEl = document.getElementById("success-title");
    const msgEl = document.getElementById("success-msg");
    const passChip = document.getElementById("pass-chip");
    const editBtn = document.getElementById("edit-rsvp");

    if (choicesView) choicesView.hidden = true;
    if (formView) formView.hidden = true;
    if (successView) successView.hidden = false;

    const statusLabel = record.rsvpStatus === "accepted" ? "Attending" : "Unable to Attend";
    if (titleEl) titleEl.textContent = "You've already informed us";
    if (msgEl) msgEl.textContent = `Your current response is "${statusLabel}". Want to change your response?`;
    if (passChip) passChip.style.display = "none";
    if (editBtn) editBtn.textContent = "Change Response";
  }
}

async function initInviteePersonalization() {
  const params = new URLSearchParams(window.location.search);
  const inviteId = params.get("invite")?.trim();

  if (!inviteId) {
    let savedPublicId = null;
    try { savedPublicId = localStorage.getItem(CONFIG.publicRsvpKey); } catch {}
    if (!savedPublicId) return;

    try {
      const pub = await getPublicRsvp(savedPublicId);
      if (!pub) {
        try { localStorage.removeItem(CONFIG.publicRsvpKey); } catch {}
        return;
      }
      CONFIG.publicRsvpId = pub.id;
      showExistingRsvpState(pub, false);
    } catch (err) {
      console.error("Failed to load public RSVP:", err);
    }
    return;
  }

  try {
    const invitee = await getInvitee(inviteId);
    if (!invitee || !invitee.name) return;

    const isVip = invitee.category === "VIP";
    const displayName = isVip ? `Hon. ${invitee.name}` : invitee.name;
    CONFIG.inviteeId = invitee.id;
    CONFIG.inviteeDisplayName = displayName;

    const greetingEl = document.getElementById("hero-invitee-greeting");
    if (greetingEl) {
      greetingEl.textContent = `Dear ${displayName},`;
      if (isVip) {
        const badge = document.createElement("span");
        badge.className = "vip-tag";
        badge.textContent = "VIP";
        greetingEl.appendChild(badge);
      }
      greetingEl.hidden = false;
    }

    showExistingRsvpState(invitee, true);
  } catch (err) {
    console.error("Failed to load invitee details:", err);
  }
}

/* ── 2. Fluid Custom Cursor ── */
function initCustomCursor() {
  const cursor = document.getElementById("cursor");
  const dot = document.getElementById("cursor-dot");
  if (!cursor || !dot || window.matchMedia("(pointer: coarse)").matches) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let cursorX = mouseX;
  let cursorY = mouseY;
  let isHovering = false;

  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
  });

  const render = () => {
    cursorX += (mouseX - cursorX) * 0.16;
    cursorY += (mouseY - cursorY) * 0.16;
    cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);

  document.querySelectorAll("a, button, input, select, textarea, [data-magnetic]").forEach((el) => {
    el.addEventListener("mouseenter", () => cursor.classList.add("hover"));
    el.addEventListener("mouseleave", () => cursor.classList.remove("hover"));
  });
}

/* ── 3. Cinematic Splash Screen ── */
function initSplash() {
  const splash = document.getElementById("splash");
  const brandEl = document.getElementById("splash-brand");
  const enterBtn = document.getElementById("splash-btn");
  const site = document.getElementById("site");
  if (!splash) return;

  const phrase = "SUSAMÁ®";
  if (brandEl) {
    brandEl.innerHTML = "";
    phrase.split("").forEach((char, i) => {
      const span = document.createElement("span");
      span.textContent = char;
      span.style.display = "inline-block";
      span.style.opacity = "0";
      span.style.transform = "translateY(24px)";
      span.style.transition = `all 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${0.8 + i * 0.08}s`;
      brandEl.appendChild(span);
      requestAnimationFrame(() => {
        span.style.opacity = "1";
        span.style.transform = "translateY(0)";
      });
    });
  }

  const dismissSplash = () => {
    splash.classList.add("exit");
    if (site) site.classList.add("visible");
    sessionStorage.setItem(CONFIG.splashKey, "1");
    triggerHeroSequence();
  };

  if (sessionStorage.getItem(CONFIG.splashKey) === "1") {
    splash.style.display = "none";
    if (site) site.classList.add("visible");
    triggerHeroSequence();
  } else {
    enterBtn?.addEventListener("click", dismissSplash);
  }
}

function triggerHeroSequence() {
  setTimeout(() => {
    document.querySelectorAll(".hero [data-reveal]").forEach((el) => {
      const delay = parseInt(el.getAttribute("data-delay") || "0", 10);
      setTimeout(() => el.classList.add("entered"), delay);
    });
  }, 150);
}

/* ── 4. Dynamic Sticky Nav ── */
function initNav() {
  const nav = document.getElementById("nav");
  if (!nav) return;
  const onScroll = () => {
    if (window.scrollY > 48) {
      nav.classList.add("scrolled");
    } else {
      nav.classList.remove("scrolled");
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ── 5. Magnetic Hover Effect ── */
function initMagneticElements() {
  if (window.matchMedia("(pointer: coarse)").matches) return;
  document.querySelectorAll("[data-magnetic]").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate3d(${x * 0.28}px, ${y * 0.28}px, 0)`;
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.transform = "translate3d(0, 0, 0)";
      btn.style.transition = "transform 0.4s var(--ease-out)";
      setTimeout(() => { btn.style.transition = ""; }, 400);
    });
  });
}

/* ── 6. Advanced Scroll Reveals & Timeline Spine ── */
function initScrollReveals() {
  const elements = document.querySelectorAll("[data-reveal]:not(.hero [data-reveal])");
  const spine = document.getElementById("tl-spine");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const delay = parseInt(entry.target.getAttribute("data-delay") || "0", 10);
          setTimeout(() => {
            entry.target.classList.add("entered");
          }, delay);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );

  elements.forEach((el) => observer.observe(el));

  if (spine) {
    const spineObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            spine.classList.add("draw");
            spineObserver.unobserve(spine);
          }
        });
      },
      { threshold: 0.2 }
    );
    spineObserver.observe(spine);
  }
}

/* ── 7. Hero Visual Parallax & Mouse Reactivity ── */
function initHeroParallax() {
  const hero = document.getElementById("hero");
  const heroImg = document.getElementById("hero-img");
  if (!hero || !heroImg) return;

  // Mouse tilt parallax on desktop
  if (!window.matchMedia("(pointer: coarse)").matches) {
    hero.addEventListener("mousemove", (e) => {
      const { innerWidth, innerHeight } = window;
      const offsetX = (e.clientX / innerWidth - 0.5) * 16;
      const offsetY = (e.clientY / innerHeight - 0.5) * 16;
      heroImg.style.transform = `scale(1.06) translate3d(${offsetX}px, ${offsetY}px, 0)`;
    });
    hero.addEventListener("mouseleave", () => {
      heroImg.style.transform = "scale(1.03) translate3d(0, 0, 0)";
    });
  }

  // Subtle scroll parallax
  window.addEventListener("scroll", () => {
    if (window.scrollY < window.innerHeight) {
      const yOffset = window.scrollY * 0.12;
      heroImg.style.objectPosition = `center calc(20% + ${yOffset}px)`;
    }
  }, { passive: true });
}

/* ── 8. Interactive 3D Tilt Card ── */
function init3DTilt() {
  const card = document.getElementById("details-card");
  if (!card || window.matchMedia("(pointer: coarse)").matches) return;
  const inner = card.querySelector(".card-inner");
  const shine = card.querySelector(".card-shine");

  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -9;
    const rotateY = ((x - centerX) / centerX) * 9;

    inner.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    if (shine) {
      const moveX = (x / rect.width) * 100;
      const moveY = (y / rect.height) * 100;
      shine.style.background = `radial-gradient(circle at ${moveX}% ${moveY}%, rgba(255, 255, 255, 0.45) 0%, transparent 65%)`;
    }
  });

  card.addEventListener("mouseleave", () => {
    inner.style.transform = "rotateX(0deg) rotateY(0deg)";
    inner.style.transition = "transform 0.6s var(--ease-out)";
    setTimeout(() => { inner.style.transition = ""; }, 600);
  });
}

/* ── 9. Drum Roll Countdown ── */
function initDrumCountdown() {
  const drums = {
    days: document.getElementById("drum-days"),
    hours: document.getElementById("drum-hours"),
    mins: document.getElementById("drum-mins"),
    secs: document.getElementById("drum-secs")
  };
  if (!drums.days || !drums.hours || !drums.mins || !drums.secs) return;

  const currentValues = { days: "", hours: "", mins: "", secs: "" };

  const updateDrum = (drumEl, newValue, isInitial = false) => {
    if (!drumEl) return;
    const currentSpan = drumEl.querySelector("span");

    if (isInitial || !currentSpan) {
      drumEl.innerHTML = `<span>${newValue}</span>`;
      drumEl.style.transform = "translateY(0)";
      return;
    }

    if (currentSpan.textContent === newValue) return;

    // Dual-span drum roll: append next digit below and roll upward
    const nextSpan = document.createElement("span");
    nextSpan.textContent = newValue;
    drumEl.appendChild(nextSpan);

    drumEl.style.transition = "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)";
    drumEl.style.transform = "translateY(-50%)";

    const onEnd = () => {
      drumEl.removeEventListener("transitionend", onEnd);
      drumEl.style.transition = "none";
      drumEl.innerHTML = `<span>${newValue}</span>`;
      drumEl.style.transform = "translateY(0)";
    };
    drumEl.addEventListener("transitionend", onEnd, { once: true });
  };

  const tick = (isInitial = false) => {
    const target = (CONFIG.eventDate || new Date(CONFIG.defaultIso)).getTime();
    const now = Date.now();
    const diff = Math.max(0, target - now);

    const d = String(Math.floor(diff / (1000 * 60 * 60 * 24))).padStart(2, "0");
    const h = String(Math.floor((diff / (1000 * 60 * 60)) % 24)).padStart(2, "0");
    const m = String(Math.floor((diff / (1000 * 60)) % 60)).padStart(2, "0");
    const s = String(Math.floor((diff / 1000) % 60)).padStart(2, "0");

    if (isInitial) {
      updateDrum(drums.days, d, true); currentValues.days = d;
      updateDrum(drums.hours, h, true); currentValues.hours = h;
      updateDrum(drums.mins, m, true); currentValues.mins = m;
      updateDrum(drums.secs, s, true); currentValues.secs = s;
      return;
    }

    if (d !== currentValues.days) { updateDrum(drums.days, d); currentValues.days = d; }
    if (h !== currentValues.hours) { updateDrum(drums.hours, h); currentValues.hours = h; }
    if (m !== currentValues.mins) { updateDrum(drums.mins, m); currentValues.mins = m; }
    if (s !== currentValues.secs) { updateDrum(drums.secs, s); currentValues.secs = s; }
  };

  tick(true);
  setInterval(() => tick(false), 1000);
}

/* ── 10. Interactive RSVP Flow ── */
function initRsvpFlow() {
  const choicesView = document.getElementById("rsvp-choices-view");
  const formView = document.getElementById("rsvp-form-view");
  const successView = document.getElementById("rsvp-success-view");
  const backBtn = document.getElementById("form-back");
  const editBtn = document.getElementById("edit-rsvp");
  const form = document.getElementById("rsvp-form");
  const hairWrap = document.getElementById("f-hair-wrap");
  const errorEl = document.getElementById("f-error");
  const submitBtn = document.getElementById("f-submit");
  const submitLabel = document.getElementById("f-submit-label");

  let currentChoice = "ACCEPTED";

  const renderSuccess = (data) => {
    choicesView.hidden = true;
    formView.hidden = true;
    successView.hidden = false;

    const isAccepted = data.attendance === "ACCEPTED";
    document.getElementById("success-title").textContent = isAccepted ? "You're on the guest list!" : "Response Recorded";
    document.getElementById("success-msg").textContent = isAccepted
      ? `Thank you, ${data.name}. We look forward to welcoming you to the launch soirée.`
      : `Thank you for letting us know, ${data.name}. We will miss you and share launch highlights soon.`;
    document.getElementById("pass-code").textContent = data.code;
    document.getElementById("pass-chip").style.display = isAccepted ? "inline-flex" : "none";
  };

  // Clear any previously stored RSVP entries so each visit starts fresh
  ["susama_rsvp_v3", "susama_launch_rsvp_v2", "susama_launch_rsvp_v1"].forEach((k) => {
    try { localStorage.removeItem(k); } catch {}
  });

  // Select Choice
  document.querySelectorAll(".choice-card").forEach((card) => {
    card.addEventListener("click", () => {
      currentChoice = card.getAttribute("data-rsvp") || "ACCEPTED";
      choicesView.hidden = true;
      formView.hidden = false;
      successView.hidden = true;
      if (hairWrap) hairWrap.style.display = currentChoice === "ACCEPTED" ? "grid" : "none";
      if (submitLabel) {
        submitLabel.textContent = currentChoice === "ACCEPTED" ? "Confirm Attendance" : "Submit Decline";
      }
      document.getElementById("f-name")?.focus();
    });
  });

  backBtn?.addEventListener("click", () => {
    formView.hidden = true;
    choicesView.hidden = false;
    successView.hidden = true;
  });

  editBtn?.addEventListener("click", () => {
    successView.hidden = true;
    formView.hidden = true;
    choicesView.hidden = false;
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (errorEl) errorEl.hidden = true;

    const name = document.getElementById("f-name")?.value.trim();
    const email = document.getElementById("f-email")?.value.trim();
    const guests = document.getElementById("f-guests")?.value || "1";
    const hair = document.getElementById("f-hair")?.value || "";
    const notes = document.getElementById("f-note")?.value.trim() || "";

    if (!name) {
      if (errorEl) { errorEl.textContent = "Please enter your full name."; errorEl.hidden = false; }
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (errorEl) { errorEl.textContent = "Please enter a valid email address."; errorEl.hidden = false; }
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (submitLabel) submitLabel.textContent = "Securing Pass...";

    try {
      const status = currentChoice === "ACCEPTED" ? "accepted" : "declined";
      if (CONFIG.inviteeId) {
        await updateRsvp(CONFIG.inviteeId, status, { email, guests, notes });
      } else if (CONFIG.publicRsvpId) {
        await updatePublicRsvp(CONFIG.publicRsvpId, status, { name, email, guests, notes });
      } else {
        const existing = await findPublicRsvpByEmail(email);
        if (existing) {
          CONFIG.publicRsvpId = existing.id;
          try { localStorage.setItem(CONFIG.publicRsvpKey, existing.id); } catch {}
          await updatePublicRsvp(existing.id, status, { name, email, guests, notes });
        } else {
          const newId = await createPublicRsvp({ name, email, guests, notes, status });
          CONFIG.publicRsvpId = newId;
          try { localStorage.setItem(CONFIG.publicRsvpKey, newId); } catch {}
        }
      }
      const code = `SSM-${Math.floor(1000 + Math.random() * 9000)}`;
      const payload = {
        name,
        email,
        guests,
        hair,
        notes,
        attendance: currentChoice,
        code
      };
      renderSuccess(payload);
      showToast("RSVP registered successfully!");
    } catch (err) {
      console.error("RSVP submission failed:", err);
      if (errorEl) {
        errorEl.textContent = "Could not save your RSVP. Please try again.";
        errorEl.hidden = false;
      }
      if (submitLabel) {
        submitLabel.textContent = currentChoice === "ACCEPTED" ? "Confirm Attendance" : "Submit Decline";
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

/* ── 11. Calendar ICS Download ── */
function initCalendarDownload() {
  const downloadCalendar = () => {
    const start = CONFIG.eventDate;
    const end = new Date(start.getTime() + CONFIG.durationHours * 60 * 60 * 1000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SUSAMA Hair Care//Launch Invitation//EN",
      "BEGIN:VEVENT",
      `UID:susama-grand-launch-${start.getTime()}@susamahaircare.com`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${CONFIG.eventTitle}`,
      `LOCATION:${CONFIG.venueName}`,
      `DESCRIPTION:${CONFIG.description}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "SUSAMA-Hair-Care-Launch.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Calendar invite downloaded!");
  };

  document.getElementById("hero-cal-btn")?.addEventListener("click", downloadCalendar);
  document.getElementById("closing-cal")?.addEventListener("click", downloadCalendar);
}

/* ── 12. Share & Toast Feedback ── */
function initShare() {
  const share = async () => {
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    const shareData = {
      title: CONFIG.eventTitle,
      text: "You are cordially invited to the grand launch of SUSAMÁ® Hair Care.",
      url: cleanUrl
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(cleanUrl);
      showToast("Invitation link copied to clipboard!");
    } catch {
      showToast("Copy the link from your browser address bar.");
    }
  };

  document.getElementById("share-btn")?.addEventListener("click", share);
  document.getElementById("closing-share")?.addEventListener("click", share);
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3200);
}
