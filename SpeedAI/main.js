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

  // --- Mobile Navigation Toggle ---
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");

  function closeMobileNav() {
    if (navToggle && navLinks) {
      navToggle.classList.remove("open");
      navLinks.classList.remove("active");
      navToggle.setAttribute("aria-expanded", "false");
    }
  }

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = navToggle.classList.toggle("open");
      navLinks.classList.toggle("active");
      navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    // Close when clicking outside
    document.addEventListener("click", (e) => {
      if (!navToggle.contains(e.target) && !navLinks.contains(e.target)) {
        closeMobileNav();
      }
    });

    // Close on Escape key
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMobileNav();
      }
    });
  }

  // Smooth scrolling for anchor links
  document.querySelectorAll('.nav-link, a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const href = this.getAttribute("href");

      // Only handle internal section links starting with #
      if (href && href.startsWith("#") && href.length > 1) {
        e.preventDefault();
        closeMobileNav();
        const targetId = href.substring(1);
        const targetElement = document.getElementById(targetId);

        if (targetElement) {
          window.scrollTo({
            top: targetElement.offsetTop - 70, // Offset for fixed navbar
            behavior: "smooth",
          });
        }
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

  // --- Hero Planetary Atmospheric Horizon & Solar Starburst Canvas ---
  const heroSection = document.querySelector(".hero-section");
  const liveCanvas = document.getElementById("heroLiveCanvas");
  if (liveCanvas && heroSection) {
    const ctx = liveCanvas.getContext("2d");
    let width, height, dpr;
    let animId = null;

    // Smooth mouse parallax tracking
    const mouse = { x: null, y: null, targetX: null, targetY: null };
    let mouseInfluenceX = 0;
    let mouseInfluenceY = 0;

    function resize() {
      dpr = window.devicePixelRatio || 1;
      width = heroSection.offsetWidth || window.innerWidth;
      height = heroSection.offsetHeight || 600;
      liveCanvas.width = width * dpr;
      liveCanvas.height = height * dpr;
      liveCanvas.style.width = width + "px";
      liveCanvas.style.height = height + "px";
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    }

    // Faint stars & cosmic dust in the deep space void above the planet
    const cosmicStars = [];
    const starCount = 55;

    function initStars() {
      cosmicStars.length = 0;
      for (let i = 0; i < starCount; i++) {
        cosmicStars.push({
          x: Math.random() * width,
          y: Math.random() * height * 0.55,
          radius: Math.random() * 1.3 + 0.6,
          baseAlpha: Math.random() * 0.45 + 0.2,
          twinkleSpeed: Math.random() * 0.03 + 0.015,
          twinklePhase: Math.random() * Math.PI * 2,
          vx: (Math.random() - 0.5) * 0.08
        });
      }
    }

    let time = 0;

    // Helper: calculate horizon curve y for a given x
    function getHorizonY(x, peakY, archDrop) {
      const normX = (x - width / 2) / (width / 2); // -1 to 1
      return peakY + (normX * normX) * archDrop + mouseInfluenceY * 10;
    }

    // Helper: draw tapered diffraction starburst spike
    function drawSpike(cx, cy, length, baseWidth, angleRad, alpha, colorRgb) {
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);
      const perpCos = Math.cos(angleRad + Math.PI / 2);
      const perpSin = Math.sin(angleRad + Math.PI / 2);

      const tipX = cx + cos * length;
      const tipY = cy + sin * length;
      const leftX = cx + perpCos * (baseWidth / 2);
      const leftY = cy + perpSin * (baseWidth / 2);
      const rightX = cx - perpCos * (baseWidth / 2);
      const rightY = cy - perpSin * (baseWidth / 2);

      ctx.beginPath();
      ctx.moveTo(leftX, leftY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(rightX, rightY);
      ctx.closePath();
      ctx.fillStyle = `rgba(${colorRgb}, ${alpha})`;
      ctx.fill();
    }

    function render() {
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse momentum lerping
      if (mouse.targetX !== null && mouse.targetY !== null) {
        const targetInfluenceX = (mouse.targetX - width / 2) / (width / 2);
        const targetInfluenceY = (mouse.targetY - height / 2) / (height / 2);
        mouseInfluenceX += (targetInfluenceX - mouseInfluenceX) * 0.05;
        mouseInfluenceY += (targetInfluenceY - mouseInfluenceY) * 0.05;
      } else {
        mouseInfluenceX += (0 - mouseInfluenceX) * 0.03;
        mouseInfluenceY += (0 - mouseInfluenceY) * 0.03;
      }

      time += 0.02;

      // 1. Draw Cosmic Deep Space Stars
      for (let i = 0; i < cosmicStars.length; i++) {
        const star = cosmicStars[i];
        star.x += star.vx;
        if (star.x < 0) star.x = width;
        if (star.x > width) star.x = 0;

        const twinkle = Math.sin(time * star.twinkleSpeed * 10 + star.twinklePhase) * 0.25;
        const currentAlpha = Math.max(0.1, star.baseAlpha + twinkle);

        ctx.beginPath();
        ctx.arc(star.x + mouseInfluenceX * -8, star.y + mouseInfluenceY * -6, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 246, 255, ${currentAlpha})`;
        ctx.fill();
      }

      // 2. Determine Horizon Arc Geometry
      const gapEl = heroSection.querySelector(".hero-horizon-gap");
      let horizonPeakY = height * 0.44;
      if (gapEl) {
        const gapRect = gapEl.getBoundingClientRect();
        const heroRect = heroSection.getBoundingClientRect();
        horizonPeakY = (gapRect.top + gapRect.bottom) / 2 - heroRect.top;
      }

      const archDrop = Math.min(65, width * 0.065);
      const step = 8;
      const numPoints = Math.ceil((width + 40) / step) + 1;

      // 3. Draw Atmospheric Rayleigh Scattering Glow (Upper Blue/Cyan Diffusion)
      // Layer A: Wide Atmospheric Deep Indigo Haze
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const x = -20 + i * step;
        const y = getHorizonY(x, horizonPeakY, archDrop);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(30, 64, 175, 0.22)";
      ctx.lineWidth = 60;
      ctx.lineCap = "round";
      ctx.stroke();

      // Layer B: Cobalt / Sapphire Atmospheric Glow
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const x = -20 + i * step;
        const y = getHorizonY(x, horizonPeakY, archDrop);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(59, 130, 246, 0.45)";
      ctx.lineWidth = 32;
      ctx.stroke();

      // Layer C: Radiant Cyan / Electric Blue Near-Limb Scatter
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const x = -20 + i * step;
        const y = getHorizonY(x, horizonPeakY, archDrop);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(96, 165, 250, 0.75)";
      ctx.lineWidth = 14;
      ctx.stroke();

      // Layer D: Aquamarine Sharp Outer Edge
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const x = -20 + i * step;
        const y = getHorizonY(x, horizonPeakY, archDrop);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(186, 230, 253, 0.9)";
      ctx.lineWidth = 5;
      ctx.stroke();

      // 4. Draw Atmospheric Solar Dawn Rim (Warm Amber / Coral Glow hugging underside of curve)
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const x = -20 + i * step;
        const y = getHorizonY(x, horizonPeakY, archDrop) + 7;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(251, 146, 60, 0.52)";
      ctx.lineWidth = 18;
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const x = -20 + i * step;
        const y = getHorizonY(x, horizonPeakY, archDrop) + 14;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(245, 158, 11, 0.24)";
      ctx.lineWidth = 28;
      ctx.stroke();

      // 5. Draw Ultra-Crisp White Horizon Limb Core Line
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const x = -20 + i * step;
        const y = getHorizonY(x, horizonPeakY, archDrop);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(255, 255, 255, 0.98)";
      ctx.lineWidth = 2.4;
      ctx.shadowColor = "#93c5fd";
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.restore();

      // 6. Draw Rising Stellar Starburst / Solar Lens Flare
      // Position on the horizon curve (around x = 31% of width, matching reference screenshot)
      const flareX = width * 0.31 + mouseInfluenceX * 18;
      const flareY = getHorizonY(flareX, horizonPeakY, archDrop);
      const flarePulse = 1.0 + Math.sin(time * 2.6) * 0.05;

      // Component A: Giant Radial Solar Corona Backscatter
      const coronaGrad = ctx.createRadialGradient(flareX, flareY, 0, flareX, flareY, 230 * flarePulse);
      coronaGrad.addColorStop(0, "rgba(255, 255, 250, 0.96)");
      coronaGrad.addColorStop(0.08, "rgba(254, 240, 138, 0.85)");
      coronaGrad.addColorStop(0.22, "rgba(251, 146, 60, 0.5)");
      coronaGrad.addColorStop(0.42, "rgba(59, 130, 246, 0.24)");
      coronaGrad.addColorStop(0.75, "rgba(30, 64, 175, 0.08)");
      coronaGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.save();
      ctx.fillStyle = coronaGrad;
      ctx.beginPath();
      ctx.arc(flareX, flareY, 230 * flarePulse, 0, Math.PI * 2);
      ctx.fill();

      // Component B: Anamorphic Horizontal Lens Flare Laser Streak
      const streakLength = Math.min(380, width * 0.42);
      const streakGrad = ctx.createLinearGradient(flareX - streakLength, flareY, flareX + streakLength, flareY);
      streakGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
      streakGrad.addColorStop(0.35, "rgba(147, 197, 253, 0.4)");
      streakGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.98)");
      streakGrad.addColorStop(0.65, "rgba(147, 197, 253, 0.4)");
      streakGrad.addColorStop(1, "rgba(255, 255, 255, 0)");

      ctx.beginPath();
      ctx.ellipse(flareX, flareY, streakLength, 2.4 * flarePulse, 0, 0, Math.PI * 2);
      ctx.fillStyle = streakGrad;
      ctx.shadowColor = "#60a5fa";
      ctx.shadowBlur = 12;
      ctx.fill();

      // Component C: Multi-Point Diffraction Starburst Spikes
      const spikeAngles = [
        0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4,
        Math.PI, (5 * Math.PI) / 4, (3 * Math.PI) / 2, (7 * Math.PI) / 4,
        Math.PI / 8, (3 * Math.PI) / 8, (5 * Math.PI) / 8, (7 * Math.PI) / 8
      ];

      for (let s = 0; s < spikeAngles.length; s++) {
        const isPrimary = s < 8;
        const length = (isPrimary ? 115 : 65) * flarePulse;
        const baseWidth = isPrimary ? 8 : 4.5;
        const alpha = isPrimary ? 0.78 : 0.5;
        const color = isPrimary ? "255, 255, 255" : "254, 215, 170";

        drawSpike(flareX, flareY, length, baseWidth, spikeAngles[s], alpha, color);
      }

      // Component D: Brilliant White-Hot Solar Core
      const coreGrad = ctx.createRadialGradient(flareX, flareY, 0, flareX, flareY, 14 * flarePulse);
      coreGrad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
      coreGrad.addColorStop(0.4, "rgba(255, 255, 255, 0.95)");
      coreGrad.addColorStop(0.8, "rgba(254, 240, 138, 0.6)");
      coreGrad.addColorStop(1, "rgba(251, 146, 60, 0)");

      ctx.beginPath();
      ctx.arc(flareX, flareY, 14 * flarePulse, 0, Math.PI * 2);
      ctx.fillStyle = coreGrad;
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 24;
      ctx.fill();
      ctx.restore();

      animId = requestAnimationFrame(render);
    }

    function init() {
      resize();
      initStars();
      if (animId) cancelAnimationFrame(animId);
      render();
    }

    init();

    window.addEventListener("resize", () => {
      resize();
      initStars();
    });

    heroSection.addEventListener("mousemove", (e) => {
      const rect = heroSection.getBoundingClientRect();
      mouse.targetX = e.clientX - rect.left;
      mouse.targetY = e.clientY - rect.top;
    });

    heroSection.addEventListener("mouseleave", () => {
      mouse.targetX = null;
      mouse.targetY = null;
    });
  }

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
