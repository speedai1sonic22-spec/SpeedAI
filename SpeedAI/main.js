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

  // --- Upper Bar Navigation Menu Drawer ---
  const navMenuBtn = document.getElementById("navMenuBtn");
  const navDrawer = document.getElementById("navDrawer");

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
    navMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isActive = navDrawer.classList.toggle("active");
      navMenuBtn.classList.toggle("active", isActive);
      navMenuBtn.setAttribute("aria-expanded", isActive ? "true" : "false");
    });

    // Close when clicking outside
    document.addEventListener("click", (e) => {
      if (!navMenuBtn.contains(e.target) && !navDrawer.contains(e.target)) {
        closeNavDrawer();
      }
    });

    // Close on Escape key
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeNavDrawer();
      }
    });
  }

  // Smooth scrolling for anchor links & auto-close drawer
  document.querySelectorAll('.nav-drawer-link, .nav-link, a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const href = this.getAttribute("href");

      // Only handle internal section links starting with #
      if (href && href.startsWith("#") && href.length > 1) {
        const targetId = href.substring(1);
        const targetElement = document.getElementById(targetId);

        if (targetElement) {
          e.preventDefault();
          closeNavDrawer();
          window.scrollTo({
            top: targetElement.offsetTop - 70, // Offset for fixed navbar
            behavior: "smooth",
          });
        }
      } else {
        closeNavDrawer();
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

  // --- Benchmark Chart Image Download ---
  function downloadBenchmarkImage(viewId) {
    const viewEl = document.getElementById(viewId);
    if (!viewEl) return;

    const card = viewEl.querySelector(".benchmark-graph-card");
    const svgEl = viewEl.querySelector("svg");
    if (!card || !svgEl) return;

    const titleEl = card.querySelector(".graph-title");
    const subtitleEl = card.querySelector(".graph-subtitle");
    const titleText = titleEl ? titleEl.textContent.trim() : "SpeedAI Benchmark";
    const subtitleText = subtitleEl ? subtitleEl.textContent.trim() : "";

    const exportWidth = 1400;
    const exportHeight = 900;

    const canvas = document.createElement("canvas");
    canvas.width = exportWidth;
    canvas.height = exportHeight;
    const ctx = canvas.getContext("2d");

    // 1. Fill clean background
    ctx.fillStyle = "#faf8f5";
    ctx.fillRect(0, 0, exportWidth, exportHeight);

    // 2. Draw card background with border
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#e8e6e1";
    ctx.lineWidth = 2;
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(30, 30, exportWidth - 60, exportHeight - 60, 24);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(30, 30, exportWidth - 60, exportHeight - 60);
      ctx.strokeRect(30, 30, exportWidth - 60, exportHeight - 60);
    }

    // 3. Header title and subtitle
    ctx.fillStyle = "#1c1a17";
    ctx.font = "bold 32px 'Inter', system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(titleText, 70, 95);

    ctx.fillStyle = "#5e5c5a";
    ctx.font = "16px 'Inter', system-ui, -apple-system, sans-serif";
    ctx.fillText(subtitleText, 70, 130);

    // 4. Legend items
    const legends = [
      { name: "Sonic Thinking 2.2", color: "#3b66de" },
      { name: "Sonic Thinking 2.1", color: "#059669" },
      { name: "Sonic Thinking 2.0", color: "#475569" },
      { name: "Sonic Thinking 1.8", color: "#94a3b8" },
      { name: "Sonic Code 1.2", color: "#7c3aed" }
    ];

    let legendX = 70;
    const legendY = 175;
    ctx.font = "600 15px 'Inter', system-ui, -apple-system, sans-serif";
    legends.forEach((item) => {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(legendX + 6, legendY - 5, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1c1a17";
      ctx.fillText(item.name, legendX + 20, legendY);
      legendX += ctx.measureText(item.name).width + 36;
    });

    // 5. SpeedAI Watermark / Branding footer
    ctx.fillStyle = "#8c8b88";
    ctx.font = "600 14px 'Inter', system-ui, -apple-system, sans-serif";
    ctx.fillText("SpeedAI • Sonic Thinking 2.2 • speedai1sonic22-spec.github.io", 70, exportHeight - 55);

    // 6. Serialize SVG and draw onto canvas
    const svgClone = svgEl.cloneNode(true);
    svgClone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svgClone.setAttribute("width", "100%");
    svgClone.setAttribute("height", "100%");

    const svgData = new XMLSerializer().serializeToString(svgClone);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = function () {
      const graphX = 55;
      const graphY = 195;
      const graphW = exportWidth - 110;
      const graphH = exportHeight - 275;

      ctx.drawImage(img, graphX, graphY, graphW, graphH);
      URL.revokeObjectURL(url);

      const downloadLink = document.createElement("a");
      const cleanFileName = titleText.replace(/[^a-zA-Z0-9_-]/g, "_") + "_SpeedAI.png";
      downloadLink.download = cleanFileName;
      downloadLink.href = canvas.toDataURL("image/png");
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    };
    img.src = url;
  }

  document.querySelectorAll(".download-chart-btn").forEach((btn) => {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      const targetId = this.getAttribute("data-target");
      if (targetId) {
        downloadBenchmarkImage(targetId);
      }
    });
  });
});
