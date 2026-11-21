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

  // --- Hero Live Neural Background Canvas ---
  const heroSection = document.querySelector(".hero-section");
  const liveCanvas = document.getElementById("heroLiveCanvas");
  if (liveCanvas && heroSection) {
    const ctx = liveCanvas.getContext("2d");
    let width, height, dpr;
    let particles = [];
    const particleCount = 42;
    const maxDistance = 140;
    const mouse = { x: null, y: null, radius: 150 };

    function resize() {
      dpr = window.devicePixelRatio || 1;
      width = heroSection.offsetWidth;
      height = heroSection.offsetHeight;
      liveCanvas.width = width * dpr;
      liveCanvas.height = height * dpr;
      liveCanvas.style.width = width + "px";
      liveCanvas.style.height = height + "px";
      ctx.scale(dpr, dpr);
    }

    class Particle {
      constructor() {
        this.reset();
      }

      reset() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.6;
        this.vy = (Math.random() - 0.5) * 0.6;
        this.radius = Math.random() * 2.2 + 1.6;
        const colors = [
          { r: 59, g: 102, b: 222 }, // Sapphire Blue
          { r: 14, g: 165, b: 233 }, // Cyan
          { r: 5, g: 150, b: 105 },  // Jade
          { r: 124, g: 58, b: 237 }, // Violet
        ];
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.alpha = Math.random() * 0.4 + 0.35;
        this.pulseSpeed = Math.random() * 0.02 + 0.01;
        this.pulse = Math.random() * Math.PI;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;
        this.pulse += this.pulseSpeed;

        if (this.x < -15) this.x = width + 15;
        else if (this.x > width + 15) this.x = -15;
        if (this.y < -15) this.y = height + 15;
        else if (this.y > height + 15) this.y = -15;

        if (mouse.x !== null && mouse.y !== null) {
          const dx = mouse.x - this.x;
          const dy = mouse.y - this.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < mouse.radius) {
            const force = (1 - dist / mouse.radius) * 0.7;
            this.x -= (dx / dist) * force;
            this.y -= (dy / dist) * force;
          }
        }
      }

      draw() {
        const currentAlpha = Math.max(0.15, this.alpha + Math.sin(this.pulse) * 0.2);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${currentAlpha})`;
        ctx.shadowColor = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, 0.5)`;
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    function init() {
      resize();
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
      }
    }

    function connect() {
      for (let a = 0; a < particles.length; a++) {
        for (let b = a + 1; b < particles.length; b++) {
          const dx = particles[a].x - particles[b].x;
          const dy = particles[a].y - particles[b].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDistance) {
            const alpha = (1 - dist / maxDistance) * 0.22;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(59, 102, 222, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.moveTo(particles[a].x, particles[a].y);
            ctx.lineTo(particles[b].x, particles[b].y);
            ctx.stroke();
          }
        }

        if (mouse.x !== null && mouse.y !== null) {
          const dx = particles[a].x - mouse.x;
          const dy = particles[a].y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < mouse.radius) {
            const alpha = (1 - dist / mouse.radius) * 0.35;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(59, 102, 222, ${alpha})`;
            ctx.lineWidth = 1.2;
            ctx.moveTo(particles[a].x, particles[a].y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }
      }
    }

    function animate() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        particles[i].update();
        particles[i].draw();
      }
      connect();

      requestAnimationFrame(animate);
    }

    init();
    animate();

    window.addEventListener("resize", () => {
      resize();
    });

    heroSection.addEventListener("mousemove", (e) => {
      const rect = heroSection.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    });

    heroSection.addEventListener("mouseleave", () => {
      mouse.x = null;
      mouse.y = null;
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
