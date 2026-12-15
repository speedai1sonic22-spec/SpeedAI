document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // --- 1. Staggered Scroll-Reveal Observer (Sections + Individual Cards) ---
  const revealSelector = [
    ".fade-in-up",
    ".benchmark-graph-card",
    ".research-card",
    ".research-paper-box",
    ".research-table-card",
    ".cyber-spotlight-card",
    ".stat-card",
    ".benefit-item",
    ".apply-form-wrapper",
  ].join(", ");

  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      const entering = entries.filter((e) => e.isIntersecting);
      entering.forEach((entry, idx) => {
        const el = entry.target;
        if (!prefersReducedMotion && !el.matches(".fade-in-up") && entering.length > 1) {
          const staggerMs = Math.min(idx * 55, 240);
          el.style.transitionDelay = `${staggerMs}ms`;
          const clearDelay = () => {
            el.style.transitionDelay = "";
            el.removeEventListener("transitionend", clearDelay);
          };
          el.addEventListener("transitionend", clearDelay);
        }
        el.classList.add("visible");
        obs.unobserve(el);
      });
    },
    {
      root: null,
      rootMargin: "0px 0px -36px 0px",
      threshold: 0.06,
    }
  );

  function registerRevealElements(root = document) {
    root.querySelectorAll(revealSelector).forEach((el) => {
      if (!el.classList.contains("fade-in-up") && !el.classList.contains("reveal-item")) {
        el.classList.add("reveal-item");
      }
      revealObserver.observe(el);
    });
  }

  // Remove outer-slab fade-in-up on huge multi-card containers so individual cards stagger smoothly instead
  document
    .querySelectorAll(".benchmark-container.fade-in-up, .research-container.fade-in-up")
    .forEach((container) => container.classList.remove("fade-in-up"));

  registerRevealElements();

  // --- 2. Smooth SVG Benchmark Line-Drawing Observer ---
  const graphCards = document.querySelectorAll(".benchmark-graph-card");
  graphCards.forEach((card) => {
    const paths = card.querySelectorAll("svg path");
    paths.forEach((p, i) => {
      if (p.hasAttribute("stroke-dasharray")) {
        p.classList.add("anim-dashed");
      } else {
        p.setAttribute("pathLength", "1");
        p.classList.add("anim-curve");
        if (!prefersReducedMotion) {
          p.style.transitionDelay = `${i * 75}ms`;
        }
      }
    });

    const points = card.querySelectorAll("svg .graph-point");
    points.forEach((pt, idx) => {
      if (!prefersReducedMotion) {
        const delayMs = 220 + Math.min(idx * 18, 420);
        pt.style.transitionDelay = `${delayMs}ms`;
        const clearPtDelay = () => {
          pt.style.transitionDelay = "";
          pt.removeEventListener("transitionend", clearPtDelay);
        };
        pt.addEventListener("transitionend", clearPtDelay);
      }
    });
  });

  if (graphCards.length > 0) {
    const curveObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("curves-drawn");
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -60px 0px", threshold: 0.15 }
    );
    graphCards.forEach((card) => curveObserver.observe(card));
  }

  // --- 3. Navbar Scroll Elevation & Morphing Drawer Menu ---
  const navbar = document.querySelector(".navbar");
  const navMenuBtn = document.getElementById("navMenuBtn");
  const navDrawer = document.getElementById("navDrawer");

  let navScrollTicking = false;
  function syncNavbarScroll() {
    if (navbar) {
      navbar.classList.toggle("scrolled", window.scrollY > 12);
    }
    navScrollTicking = false;
  }
  syncNavbarScroll();

  function closeNavDrawer() {
    if (navMenuBtn) {
      navMenuBtn.classList.remove("active");
      navMenuBtn.setAttribute("aria-expanded", "false");
    }
    if (navDrawer) {
      navDrawer.classList.remove("active");
    }
  }

  if (navMenuBtn && navDrawer) {
    // Match 3rd hamburger line width so X morph is symmetrical when active
    const thirdLine = navMenuBtn.querySelector("svg line:nth-child(3)");
    const syncHamburgerLines = (open) => {
      if (thirdLine) {
        thirdLine.setAttribute("x2", open ? "15" : "10");
      }
    };

    navMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isActive = navDrawer.classList.toggle("active");
      navMenuBtn.classList.toggle("active", isActive);
      navMenuBtn.setAttribute("aria-expanded", isActive ? "true" : "false");
      syncHamburgerLines(isActive);
    });

    document.addEventListener("click", (e) => {
      if (!navMenuBtn.contains(e.target) && !navDrawer.contains(e.target)) {
        closeNavDrawer();
        syncHamburgerLines(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeNavDrawer();
        syncHamburgerLines(false);
      }
    });
  }

  // --- 4. Interruptible rAF Ease-Out-Quart Smooth Anchor Scrolling ---
  let activeScrollRaf = null;

  function cancelSmoothScroll() {
    if (activeScrollRaf !== null) {
      cancelAnimationFrame(activeScrollRaf);
      activeScrollRaf = null;
    }
  }

  window.addEventListener("wheel", cancelSmoothScroll, { passive: true });
  window.addEventListener("touchstart", cancelSmoothScroll, { passive: true });

  function smoothScrollToY(targetY, duration = 640) {
    cancelSmoothScroll();
    if (prefersReducedMotion) {
      window.scrollTo(0, targetY);
      return;
    }
    const startY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const clampedY = Math.max(0, Math.min(targetY, maxScroll));
    const delta = clampedY - startY;
    if (Math.abs(delta) < 2) return;

    const startTime = performance.now();
    const easeInOutQuart = (t) =>
      t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      window.scrollTo(0, startY + delta * easeInOutQuart(progress));
      if (progress < 1) {
        activeScrollRaf = requestAnimationFrame(step);
      } else {
        activeScrollRaf = null;
      }
    }
    activeScrollRaf = requestAnimationFrame(step);
  }

  document.querySelectorAll('.nav-drawer-link, .nav-link, a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const href = this.getAttribute("href");
      const thirdLine = navMenuBtn ? navMenuBtn.querySelector("svg line:nth-child(3)") : null;
      if (thirdLine) thirdLine.setAttribute("x2", "10");

      if (href === "#") {
        e.preventDefault();
        closeNavDrawer();
        smoothScrollToY(0);
        return;
      }

      if (href && href.startsWith("#") && href.length > 1) {
        const targetElement = document.getElementById(href.substring(1));
        if (targetElement) {
          e.preventDefault();
          closeNavDrawer();
          const navOffset = 78;
          const offsetPosition =
            targetElement.getBoundingClientRect().top + window.scrollY - navOffset;
          smoothScrollToY(offsetPosition);
        }
      } else {
        closeNavDrawer();
      }
    });
  });

  // --- 5. Dynamic Job Loading from JSON ---
  const openingsGrid = document.querySelector(".openings-grid");
  const roleSelect = document.getElementById("role");

  async function loadJobs() {
    if (!openingsGrid && !roleSelect) return;
    try {
      const response = await fetch("jobs.json");
      const jobs = await response.json();

      if (openingsGrid) openingsGrid.innerHTML = "";
      if (roleSelect) {
        roleSelect.innerHTML =
          '<option value="" disabled selected>Select a position</option>';
      }

      jobs.forEach((job) => {
        if (openingsGrid) {
          const card = document.createElement("div");
          card.className = "opening-card reveal-item";
          card.onclick = () => selectRole(job.role);
          card.innerHTML = `
            <div class="opening-badge">${job.category}</div>
            <div class="opening-content">
              <h3>${job.role}</h3>
              <p>${job.description}</p>
            </div>
            <div class="opening-footer">
              <span class="btn-text">View Role & Apply →</span>
            </div>
          `;
          openingsGrid.appendChild(card);
          revealObserver.observe(card);
        }

        if (roleSelect) {
          const option = document.createElement("option");
          option.value = job.role;
          option.textContent = job.role;
          roleSelect.appendChild(option);
        }
      });

      if (roleSelect) {
        const otherOpt = document.createElement("option");
        otherOpt.value = "Other";
        otherOpt.textContent = "Other Position";
        roleSelect.appendChild(otherOpt);
      }
    } catch (error) {
      console.error("Error loading jobs:", error);
    }
  }

  loadJobs();

  // --- 6. Careers Form Logic ---
  const careersForm = document.getElementById("careers-form");
  const formSuccess = document.getElementById("form-success");

  if (careersForm) {
    careersForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const submitBtn = careersForm.querySelector('button[type="submit"]');
      submitBtn.textContent = "Sending...";
      submitBtn.disabled = true;

      const application = {
        id: Date.now(),
        fullName: document.getElementById("full-name").value,
        role: roleSelect.value,
        workType: document.getElementById("work-type").value,
        email: document.getElementById("email").value,
        portfolio: document.getElementById("portfolio").value,
        message: document.getElementById("message").value,
        date: new Date().toLocaleString(),
      };

      sessionStorage.setItem("speedai_submitted", "true");
      careersForm.classList.add("hidden");
      formSuccess.classList.remove("hidden");
      formSuccess.scrollIntoView({ behavior: "smooth", block: "center" });

      const applications = JSON.parse(
        localStorage.getItem("speedai_apps") || "[]"
      );
      applications.push(application);
      localStorage.setItem("speedai_apps", JSON.stringify(applications));

      const FORMSPREE_ID = "mqedrkeb";
      const endpoint = `https://formspree.io/f/${FORMSPREE_ID}`;

      fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(application),
      }).catch((err) => {
        console.error("Save failed:", err);
      });
    });
  }

  function checkSubmissionState() {
    if (careersForm && formSuccess) {
      if (sessionStorage.getItem("speedai_submitted") === "true") {
        careersForm.classList.add("hidden");
        formSuccess.classList.remove("hidden");
      } else {
        careersForm.classList.remove("hidden");
        formSuccess.classList.add("hidden");
        careersForm.reset();
      }
    }
  }

  checkSubmissionState();

  // --- 7. GPU-Composited Gliding Benchmark Tooltips ---
  const tooltip = document.createElement("div");
  tooltip.className = "benchmark-tooltip";
  tooltip.innerHTML = `
    <div class="tooltip-header"><span class="tooltip-model"></span> · <span class="tooltip-effort"></span></div>
    <div class="tooltip-body"><span class="tooltip-score"></span> · <span class="tooltip-cost"></span></div>
  `;
  document.body.appendChild(tooltip);

  const modelSpan = tooltip.querySelector(".tooltip-model");
  const effortSpan = tooltip.querySelector(".tooltip-effort");
  const scoreSpan = tooltip.querySelector(".tooltip-score");
  const costSpan = tooltip.querySelector(".tooltip-cost");

  let activePoint = null;
  let tooltipVisible = false;

  function positionTooltip(pointEl, instant = false) {
    if (!pointEl) return;
    const anchorEl = pointEl.tagName.toLowerCase() === "g"
      ? pointEl.querySelector("circle") || pointEl
      : pointEl.querySelector(".elo-bar-fill") || pointEl;
    const rect = anchorEl.getBoundingClientRect();
    const x = Math.round(rect.left + rect.width / 2);
    const y = Math.round(rect.top - 8);

    if (instant) {
      tooltip.style.transition = "opacity 0.18s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.18s";
      tooltip.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%) scale(1)`;
      requestAnimationFrame(() => {
        tooltip.style.transition = "";
      });
    } else {
      tooltip.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%) scale(1)`;
    }
  }

  function showTooltip(el) {
    const wasHidden = !tooltipVisible;
    activePoint = el;
    const model = el.getAttribute("data-model");
    const effort = el.getAttribute("data-effort");
    const score = el.getAttribute("data-score");
    const cost = el.getAttribute("data-cost");

    if (!model || !score) return;

    modelSpan.textContent = model;
    effortSpan.textContent = effort;
    scoreSpan.textContent = score;
    costSpan.textContent = cost;

    positionTooltip(el, wasHidden);
    tooltip.classList.add("visible");
    tooltipVisible = true;
  }

  function hideTooltip() {
    activePoint = null;
    tooltipVisible = false;
    tooltip.classList.remove("visible");
  }

  document.querySelectorAll(".graph-point").forEach((point) => {
    point.addEventListener("mouseenter", () => showTooltip(point));
    point.addEventListener("mouseleave", () => hideTooltip());
    point.addEventListener(
      "touchstart",
      (e) => {
        e.stopPropagation();
        showTooltip(point);
      },
      { passive: true }
    );
  });

  window.addEventListener(
    "scroll",
    () => {
      if (!navScrollTicking) {
        requestAnimationFrame(syncNavbarScroll);
        navScrollTicking = true;
      }
      if (activePoint) hideTooltip();
    },
    { passive: true }
  );

  window.addEventListener(
    "resize",
    () => {
      if (activePoint) positionTooltip(activePoint, true);
    },
    { passive: true }
  );

  document.addEventListener(
    "touchstart",
    (e) => {
      if (!e.target.closest(".graph-point")) {
        hideTooltip();
      }
    },
    { passive: true }
  );

  // Global role selector
  window.selectRole = (role) => {
    if (roleSelect) {
      roleSelect.value = role;
      const formContainer = document.getElementById("apply-form-container");
      if (formContainer) {
        const targetY =
          formContainer.getBoundingClientRect().top + window.scrollY - 95;
        smoothScrollToY(targetY);
      }
    }
  };
});
