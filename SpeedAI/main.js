document.addEventListener("DOMContentLoaded", () => {
  // Intersection Observer for scroll animations
  const observerOptions = {
    root: null,
    rootMargin: "0px",
    threshold: 0.1,
  };

  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  const fadeElements = document.querySelectorAll(".fade-in-up");
  fadeElements.forEach((el) => observer.observe(el));

  // --- Top Navigation Controls (Try Sonic, Search, Menu Drawer) ---
  const navTryBtn = document.getElementById("navTryBtn");
  const navTryMenu = document.getElementById("navTryMenu");
  const navMenuBtn = document.getElementById("navMenuBtn");
  const navDrawer = document.getElementById("navDrawer");
  const navSearchBtn = document.getElementById("navSearchBtn");
  const searchModal = document.getElementById("searchModal");
  const searchInput = document.getElementById("searchInput");
  const searchCloseBtn = document.getElementById("searchCloseBtn");
  const searchResults = document.getElementById("searchResults");

  // Fallback for legacy navToggle/navLinks if present
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");

  function closeAllNavPopups() {
    if (navTryBtn) navTryBtn.classList.remove("active");
    if (navTryMenu) navTryMenu.classList.remove("active");
    if (navMenuBtn) navMenuBtn.classList.remove("active");
    if (navDrawer) navDrawer.classList.remove("active");
    if (navToggle && navLinks) {
      navToggle.classList.remove("open");
      navLinks.classList.remove("active");
      navToggle.setAttribute("aria-expanded", "false");
    }
  }

  function closeSearch() {
    if (searchModal) {
      searchModal.classList.remove("active");
      if (searchInput) searchInput.value = "";
      if (searchResults) {
        searchResults.querySelectorAll(".search-result-item").forEach((item) => {
          item.style.display = "flex";
        });
      }
    }
  }

  // 1. Try Sonic Dropdown
  if (navTryBtn && navTryMenu) {
    navTryBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isActive = navTryMenu.classList.toggle("active");
      navTryBtn.classList.toggle("active", isActive);
      navTryBtn.setAttribute("aria-expanded", isActive ? "true" : "false");
      if (navDrawer) navDrawer.classList.remove("active");
      if (navMenuBtn) navMenuBtn.classList.remove("active");
    });
  }

  // 2. Menu Drawer Button
  if (navMenuBtn && navDrawer) {
    navMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isActive = navDrawer.classList.toggle("active");
      navMenuBtn.classList.toggle("active", isActive);
      navMenuBtn.setAttribute("aria-expanded", isActive ? "true" : "false");
      if (navTryMenu) navTryMenu.classList.remove("active");
      if (navTryBtn) navTryBtn.classList.remove("active");
    });
  }

  // 3. Search Modal
  if (navSearchBtn && searchModal) {
    navSearchBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeAllNavPopups();
      searchModal.classList.add("active");
      if (searchInput) {
        setTimeout(() => searchInput.focus(), 50);
      }
    });
  }

  if (searchCloseBtn) {
    searchCloseBtn.addEventListener("click", () => {
      closeSearch();
    });
  }

  if (searchModal) {
    searchModal.addEventListener("click", (e) => {
      if (e.target === searchModal) {
        closeSearch();
      }
    });
  }

  // Live filter for search modal
  if (searchInput && searchResults) {
    searchInput.addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase().trim();
      const items = searchResults.querySelectorAll(".search-result-item");
      items.forEach((item) => {
        const text = item.textContent.toLowerCase();
        item.style.display = text.includes(q) ? "flex" : "none";
      });
    });
  }

  // Legacy nav toggle fallback
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = navToggle.classList.toggle("open");
      navLinks.classList.toggle("active");
      navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
  }

  // Close when clicking outside
  document.addEventListener("click", (e) => {
    if (navTryBtn && !navTryBtn.contains(e.target) && navTryMenu && !navTryMenu.contains(e.target)) {
      if (navTryBtn) navTryBtn.classList.remove("active");
      if (navTryMenu) navTryMenu.classList.remove("active");
    }
    if (navMenuBtn && !navMenuBtn.contains(e.target) && navDrawer && !navDrawer.contains(e.target)) {
      if (navMenuBtn) navMenuBtn.classList.remove("active");
      if (navDrawer) navDrawer.classList.remove("active");
    }
    if (navToggle && navLinks && !navToggle.contains(e.target) && !navLinks.contains(e.target)) {
      closeAllNavPopups();
    }
  });

  // Close on Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllNavPopups();
      closeSearch();
    }
  });

  // Smooth scrolling for anchor links
  document.querySelectorAll('.nav-link, .nav-drawer-link, .search-result-item, a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const href = this.getAttribute("href");

      // Only handle internal section links starting with #
      if (href && href.startsWith("#") && href.length > 1) {
        const targetId = href.substring(1);
        const targetElement = document.getElementById(targetId);

        if (targetElement) {
          e.preventDefault();
          closeAllNavPopups();
          closeSearch();
          window.scrollTo({
            top: targetElement.offsetTop - 70, // Offset for fixed navbar
            behavior: "smooth",
          });
        }
      } else {
        closeAllNavPopups();
        closeSearch();
      }
    });
  });
  // --- Dynamic Job Loading from JSON ---
  const openingsGrid = document.querySelector(".openings-grid");
  const roleSelect = document.getElementById("role");

  async function loadJobs() {
    try {
      const response = await fetch("jobs.json");
      const jobs = await response.json();

      // Clear existing hardcoded jobs
      if (openingsGrid) openingsGrid.innerHTML = "";
      if (roleSelect) {
        roleSelect.innerHTML =
          '<option value="" disabled selected>Select a position</option>';
      }

      jobs.forEach((job) => {
        // Add to Grid
        if (openingsGrid) {
          const card = document.createElement("div");
          card.className = "opening-card";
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
        }

        // Add to Select Dropdown
        if (roleSelect) {
          const option = document.createElement("option");
          option.value = job.role;
          option.textContent = job.role;
          roleSelect.appendChild(option);
        }
      });

      // Add "Other" option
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

  // --- Careers Form Logic ---
  const careersForm = document.getElementById("careers-form");
  const formSuccess = document.getElementById("form-success");

  if (careersForm) {
    careersForm.addEventListener("submit", (e) => {
      e.preventDefault();

      // 1. IMMEDIATE UI FEEDBACK
      const submitBtn = careersForm.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn.textContent;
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

      // 2. Persist success state in session immediately
      sessionStorage.setItem("speedai_submitted", "true");

      // 3. SHOW MESSAGE INSTANTLY (to fix "lag")
      careersForm.classList.add("hidden");
      formSuccess.classList.remove("hidden");
      formSuccess.scrollIntoView({ behavior: "auto", block: "center" });

      // 4. SAVE TO LOCALSTORAGE
      const applications = JSON.parse(
        localStorage.getItem("speedai_apps") || "[]"
      );
      applications.push(application);
      localStorage.setItem("speedai_apps", JSON.stringify(applications));

      // 5. HYBRID SAVING (Set mode to "cloud" to test email/formspree right now)
      const mode = "cloud";
      const FORMSPREE_ID = "mqedrkeb";
      const isLocalHost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";

      // If mode is "cloud" OR if we are NOT on localhost, use Formspree
      const endpoint =
        mode === "local" && isLocalHost
          ? "http://localhost:8000/apply"
          : `https://formspree.io/f/${FORMSPREE_ID}`;

      fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(application),
      })
        .then((response) => {
          if (response.ok) {
            console.log("Successfully saved to:", endpoint);
          }
        })
        .catch((err) => {
          console.error("Save failed:", err);
        });
    });
  }

  // This ensures the success state persists across auto-refreshes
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

  // Run check on load
  checkSubmissionState();

  // --- Benchmark Point Interactive Tooltips ---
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

  function updateTooltipPos(pointEl) {
    if (!pointEl) return;
    const rect = pointEl.getBoundingClientRect();
    const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;

    const left = rect.left + rect.width / 2 + scrollX;
    const top = rect.top + scrollY - 8;

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function showTooltip(el) {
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

    updateTooltipPos(el);
    tooltip.classList.add("visible");
  }

  function hideTooltip() {
    activePoint = null;
    tooltip.classList.remove("visible");
  }

  document.querySelectorAll(".graph-point").forEach((point) => {
    point.addEventListener("mouseenter", () => showTooltip(point));
    point.addEventListener("mousemove", () => {
      if (activePoint === point) updateTooltipPos(point);
    });
    point.addEventListener("mouseleave", () => hideTooltip());
    point.addEventListener("touchstart", (e) => {
      e.stopPropagation();
      showTooltip(point);
    }, { passive: true });
  });

  window.addEventListener("scroll", () => {
    if (activePoint) updateTooltipPos(activePoint);
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (activePoint) updateTooltipPos(activePoint);
  }, { passive: true });

  document.addEventListener("touchstart", (e) => {
    if (!e.target.closest(".graph-point")) {
      hideTooltip();
    }
  }, { passive: true });

  // Global selector function
  window.selectRole = (role) => {
    if (roleSelect) {
      roleSelect.value = role;
      const formContainer = document.getElementById("apply-form-container");
      if (formContainer) {
        window.scrollTo({
          top: formContainer.offsetTop - 120,
          behavior: "smooth",
        });
      }
    }
  };
});
