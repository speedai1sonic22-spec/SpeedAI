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

  // --- Hero Realistic Biological 3D DNA Simulation Canvas ---
  const heroSection = document.querySelector(".hero-section");
  const liveCanvas = document.getElementById("heroLiveCanvas");
  if (liveCanvas && heroSection) {
    const ctx = liveCanvas.getContext("2d");
    let width, height, dpr;
    let animId = null;

    // Mouse tracking with smooth momentum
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

    // Canonical Watson-Crick Base Pair Types
    // Adenine (Emerald) pairs with Thymine (Aquamarine/Cyan) - 2 H-bonds
    // Guanine (Sapphire Blue) pairs with Cytosine (Bio Violet) - 3 H-bonds
    const baseColors = {
      A: { r: 16, g: 185, b: 129, name: "Adenine" },   // Emerald
      T: { r: 6, g: 182, b: 212, name: "Thymine" },    // Cyan
      G: { r: 59, g: 130, b: 246, name: "Guanine" },   // Sapphire Blue
      C: { r: 139, g: 92, b: 246, name: "Cytosine" }   // Violet
    };

    // Pre-generate biologically authentic base-pair sequence
    const sequencePairs = [
      ["A", "T", 2], ["G", "C", 3], ["C", "G", 3], ["A", "T", 2],
      ["T", "A", 2], ["G", "C", 3], ["A", "T", 2], ["C", "G", 3],
      ["G", "C", 3], ["T", "A", 2], ["A", "T", 2], ["C", "G", 3],
      ["T", "A", 2], ["G", "C", 3], ["A", "T", 2], ["C", "G", 3],
      ["G", "C", 3], ["A", "T", 2], ["T", "A", 2], ["G", "C", 3],
      ["C", "G", 3], ["A", "T", 2], ["G", "C", 3], ["T", "A", 2],
      ["A", "T", 2], ["C", "G", 3], ["T", "A", 2], ["G", "C", 3],
      ["C", "G", 3], ["A", "T", 2], ["G", "C", 3], ["T", "A", 2],
      ["A", "T", 2], ["C", "G", 3], ["G", "C", 3], ["A", "T", 2],
      ["T", "A", 2], ["G", "C", 3], ["C", "G", 3], ["A", "T", 2]
    ];

    // Floating cellular solutes & cytoplasmic micro-ions (living cellular environment)
    const cellularParticles = [];
    const particleCount = 28;

    function initParticles() {
      cellularParticles.length = 0;
      for (let i = 0; i < particleCount; i++) {
        cellularParticles.push({
          x: Math.random() * 1200 - 600,
          y: Math.random() * 800 - 400,
          z: Math.random() * 600 - 300,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          vz: (Math.random() - 0.5) * 0.3,
          radius: Math.random() * 2.2 + 1.2,
          pulse: Math.random() * Math.PI * 2,
          pulseSpeed: Math.random() * 0.02 + 0.01,
          color: Math.random() > 0.5 ? baseColors.A : (Math.random() > 0.5 ? baseColors.G : baseColors.T)
        });
      }
    }

    let angle = 0;
    const fov = 720; // 3D Camera Field of View

    function project(x, y, z, cx, cy) {
      const scale = fov / (fov + z);
      return {
        x: cx + x * scale,
        y: cy + y * scale,
        scale: scale,
        z: z
      };
    }

    // 3D rotation matrix helper
    function rotate3D(x, y, z, rotX, rotY, rotZ) {
      // Rotate around X
      let cosX = Math.cos(rotX), sinX = Math.sin(rotX);
      let y1 = y * cosX - z * sinX;
      let z1 = y * sinX + z * cosX;

      // Rotate around Y
      let cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      let x2 = x * cosY + z1 * sinY;
      let z2 = -x * sinY + z1 * cosY;

      // Rotate around Z
      let cosZ = Math.cos(rotZ), sinZ = Math.sin(rotZ);
      let x3 = x2 * cosZ - y1 * sinZ;
      let y3 = x2 * sinZ + y1 * cosZ;

      return { x: x3, y: y3, z: z2 };
    }

    function render() {
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse damping
      if (mouse.targetX !== null && mouse.targetY !== null) {
        const targetInfluenceX = (mouse.targetX - width / 2) / (width / 2);
        const targetInfluenceY = (mouse.targetY - height / 2) / (height / 2);
        mouseInfluenceX += (targetInfluenceX - mouseInfluenceX) * 0.05;
        mouseInfluenceY += (targetInfluenceY - mouseInfluenceY) * 0.05;
      } else {
        mouseInfluenceX += (0 - mouseInfluenceX) * 0.03;
        mouseInfluenceY += (0 - mouseInfluenceY) * 0.03;
      }

      angle += 0.007; // Natural continuous unwinding of the double helix

      // Center of the DNA in the hero section
      const cx = width / 2;
      const cy = height / 2;

      // Double helix physical configuration
      const numRungs = sequencePairs.length;
      const rungSpacing = Math.max(16, height / (numRungs * 0.78));
      const helixRadius = Math.min(110, width * 0.12);
      const startY = -((numRungs - 1) * rungSpacing) / 2;

      // 3D Rotation Angles: tilted diagonally like living macromolecule in cryo-EM / cellular tomogram
      const tiltZ = -0.38 + mouseInfluenceX * 0.15;
      const tiltX = 0.32 + mouseInfluenceY * 0.18;
      const tiltY = mouseInfluenceX * 0.22;

      // Draw queue for Z-sorting (Painter's Algorithm for realistic 3D depth)
      const renderQueue = [];

      // 1. Process Cytoplasmic Particles
      for (let i = 0; i < cellularParticles.length; i++) {
        const p = cellularParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;
        p.pulse += p.pulseSpeed;

        // Wrap around bounds
        if (p.x < -600) p.x = 600;
        else if (p.x > 600) p.x = -600;
        if (p.y < -400) p.y = 400;
        else if (p.y > 400) p.y = -400;
        if (p.z < -300) p.z = 300;
        else if (p.z > 300) p.z = -300;

        const rotated = rotate3D(p.x, p.y, p.z, tiltX * 0.3, tiltY * 0.3, tiltZ * 0.3);
        const proj = project(rotated.x, rotated.y, rotated.z, cx, cy);

        // Alpha modulated by depth and pulse
        const depthAlpha = Math.max(0.12, Math.min(0.45, 0.25 - rotated.z / 1200));
        const pulseFactor = 0.8 + Math.sin(p.pulse) * 0.2;

        renderQueue.push({
          type: "particle",
          z: rotated.z,
          draw: () => {
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, p.radius * proj.scale * pulseFactor, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${p.color.r}, ${p.color.g}, ${p.color.b}, ${depthAlpha})`;
            ctx.fill();
          }
        });
      }

      // 2. Compute 3D Coordinates for DNA Strands & Nucleotide Base Pairs
      const strand1Points = [];
      const strand2Points = [];

      for (let i = 0; i < numRungs; i++) {
        // Natural B-DNA twist: ~10.5 base pairs per helical turn (0.60 radians per step)
        const rungAngle = angle + i * 0.52;
        // Minor & major groove offset (~140° vs 220° for real DNA asymmetry)
        const strand1Angle = rungAngle;
        const strand2Angle = rungAngle + Math.PI + 0.18;

        // Subtle biological organic wave flex along helix
        const organicFlex = Math.sin(angle * 1.5 + i * 0.18) * 8;
        const localY = startY + i * rungSpacing;

        // 3D coordinates for Strand 1 (Phosphate-Deoxyribose Backbone A)
        const s1RawX = Math.cos(strand1Angle) * helixRadius + organicFlex;
        const s1RawZ = Math.sin(strand1Angle) * helixRadius;
        const s1Rot = rotate3D(s1RawX, localY, s1RawZ, tiltX, tiltY, tiltZ);
        const s1Proj = project(s1Rot.x, s1Rot.y, s1Rot.z, cx, cy);

        // 3D coordinates for Strand 2 (Phosphate-Deoxyribose Backbone B)
        const s2RawX = Math.cos(strand2Angle) * helixRadius - organicFlex;
        const s2RawZ = Math.sin(strand2Angle) * helixRadius;
        const s2Rot = rotate3D(s2RawX, localY, s2RawZ, tiltX, tiltY, tiltZ);
        const s2Proj = project(s2Rot.x, s2Rot.y, s2Rot.z, cx, cy);

        strand1Points.push({ proj: s1Proj, rot: s1Rot, raw: { x: s1RawX, y: localY, z: s1RawZ } });
        strand2Points.push({ proj: s2Proj, rot: s2Rot, raw: { x: s2RawX, y: localY, z: s2RawZ } });

        // Base pair data
        const pair = sequencePairs[i % sequencePairs.length];
        const baseA = baseColors[pair[0]];
        const baseB = baseColors[pair[1]];
        const numHbonds = pair[2];

        // Central Hydrogen bond junction 3D coordinates
        const midRotZ = (s1Rot.z + s2Rot.z) / 2;

        // Queue Nucleotide Rung (Base Pair with Hydrogen Bonding)
        renderQueue.push({
          type: "rung",
          z: midRotZ,
          draw: () => {
            // Depth modulation: front is brighter & more saturated, back is atmospheric & subdued
            const depthFactor = Math.max(0.18, Math.min(0.85, 0.52 - midRotZ / 800));
            const lineWidth = Math.max(1.2, 3.2 * ((s1Proj.scale + s2Proj.scale) / 2));

            // Midpoint where base A and base B meet in hydrogen bonds
            const midX = (s1Proj.x + s2Proj.x) / 2;
            const midY = (s1Proj.y + s2Proj.y) / 2;

            // Base 1 segment (Strand 1 to near center)
            const gap = 0.08; // Molecular hydrogen bond clearance gap
            const base1EndX = s1Proj.x + (midX - s1Proj.x) * (1 - gap);
            const base1EndY = s1Proj.y + (midY - s1Proj.y) * (1 - gap);

            ctx.beginPath();
            ctx.moveTo(s1Proj.x, s1Proj.y);
            ctx.lineTo(base1EndX, base1EndY);
            ctx.strokeStyle = `rgba(${baseA.r}, ${baseA.g}, ${baseA.b}, ${depthFactor * 0.95})`;
            ctx.lineWidth = lineWidth;
            ctx.lineCap = "round";
            ctx.stroke();

            // Base 2 segment (Strand 2 to near center)
            const base2EndX = s2Proj.x + (midX - s2Proj.x) * (1 - gap);
            const base2EndY = s2Proj.y + (midY - s2Proj.y) * (1 - gap);

            ctx.beginPath();
            ctx.moveTo(s2Proj.x, s2Proj.y);
            ctx.lineTo(base2EndX, base2EndY);
            ctx.strokeStyle = `rgba(${baseB.r}, ${baseB.g}, ${baseB.b}, ${depthFactor * 0.95})`;
            ctx.lineWidth = lineWidth;
            ctx.lineCap = "round";
            ctx.stroke();

            // Hydrogen Bonds: Subtle glowing molecular bridge dots between the two base purine/pyrimidine rings
            const hBondAlpha = depthFactor * 0.8;
            ctx.fillStyle = `rgba(255, 255, 255, ${hBondAlpha})`;
            const hDotRadius = Math.max(1, 1.8 * ((s1Proj.scale + s2Proj.scale) / 2));

            for (let h = 0; h < numHbonds; h++) {
              const hOffset = (h - (numHbonds - 1) / 2) * 3.5;
              ctx.beginPath();
              ctx.arc(midX + hOffset * 0.5, midY + hOffset * 0.8, hDotRadius, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        });

        // Queue Phosphate Backbone Node on Strand 1
        renderQueue.push({
          type: "node",
          z: s1Rot.z,
          draw: () => {
            const depthFactor = Math.max(0.2, Math.min(0.95, 0.58 - s1Rot.z / 800));
            const nodeRadius = Math.max(2.4, 5.2 * s1Proj.scale);

            // Bioluminescent glow for front-facing nodes
            if (s1Rot.z < 0) {
              ctx.shadowColor = `rgba(${baseA.r}, ${baseA.g}, ${baseA.b}, ${depthFactor * 0.6})`;
              ctx.shadowBlur = 8 * s1Proj.scale;
            } else {
              ctx.shadowBlur = 0;
            }

            ctx.beginPath();
            ctx.arc(s1Proj.x, s1Proj.y, nodeRadius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${baseA.r}, ${baseA.g}, ${baseA.b}, ${depthFactor})`;
            ctx.fill();

            // Inner phosphate core reflection
            ctx.beginPath();
            ctx.arc(s1Proj.x - nodeRadius * 0.28, s1Proj.y - nodeRadius * 0.28, nodeRadius * 0.38, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${depthFactor * 0.85})`;
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        });

        // Queue Phosphate Backbone Node on Strand 2
        renderQueue.push({
          type: "node",
          z: s2Rot.z,
          draw: () => {
            const depthFactor = Math.max(0.2, Math.min(0.95, 0.58 - s2Rot.z / 800));
            const nodeRadius = Math.max(2.4, 5.2 * s2Proj.scale);

            if (s2Rot.z < 0) {
              ctx.shadowColor = `rgba(${baseB.r}, ${baseB.g}, ${baseB.b}, ${depthFactor * 0.6})`;
              ctx.shadowBlur = 8 * s2Proj.scale;
            } else {
              ctx.shadowBlur = 0;
            }

            ctx.beginPath();
            ctx.arc(s2Proj.x, s2Proj.y, nodeRadius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${baseB.r}, ${baseB.g}, ${baseB.b}, ${depthFactor})`;
            ctx.fill();

            // Inner phosphate core reflection
            ctx.beginPath();
            ctx.arc(s2Proj.x - nodeRadius * 0.28, s2Proj.y - nodeRadius * 0.28, nodeRadius * 0.38, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${depthFactor * 0.85})`;
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        });
      }

      // 3. Queue Continuous Sugar-Phosphate Backbone Helical Strands
      for (let i = 0; i < numRungs - 1; i++) {
        const s1A = strand1Points[i];
        const s1B = strand1Points[i + 1];
        const s1MidZ = (s1A.rot.z + s1B.rot.z) / 2;

        renderQueue.push({
          type: "backbone",
          z: s1MidZ,
          draw: () => {
            const depthFactor = Math.max(0.18, Math.min(0.85, 0.52 - s1MidZ / 800));
            const width1 = Math.max(1.4, 3.4 * ((s1A.proj.scale + s1B.proj.scale) / 2));
            ctx.beginPath();
            ctx.moveTo(s1A.proj.x, s1A.proj.y);
            ctx.lineTo(s1B.proj.x, s1B.proj.y);
            ctx.strokeStyle = `rgba(5, 150, 105, ${depthFactor * 0.75})`;
            ctx.lineWidth = width1;
            ctx.lineCap = "round";
            ctx.stroke();
          }
        });

        const s2A = strand2Points[i];
        const s2B = strand2Points[i + 1];
        const s2MidZ = (s2A.rot.z + s2B.rot.z) / 2;

        renderQueue.push({
          type: "backbone",
          z: s2MidZ,
          draw: () => {
            const depthFactor = Math.max(0.18, Math.min(0.85, 0.52 - s2MidZ / 800));
            const width2 = Math.max(1.4, 3.4 * ((s2A.proj.scale + s2B.proj.scale) / 2));
            ctx.beginPath();
            ctx.moveTo(s2A.proj.x, s2A.proj.y);
            ctx.lineTo(s2B.proj.x, s2B.proj.y);
            ctx.strokeStyle = `rgba(59, 102, 222, ${depthFactor * 0.75})`;
            ctx.lineWidth = width2;
            ctx.lineCap = "round";
            ctx.stroke();
          }
        });
      }

      // 4. Painter's Algorithm: Sort all 3D components by Z (furthest/backmost first)
      renderQueue.sort((a, b) => b.z - a.z);

      // 5. Render sorted queue
      for (let i = 0; i < renderQueue.length; i++) {
        renderQueue[i].draw();
      }

      animId = requestAnimationFrame(render);
    }

    function init() {
      resize();
      initParticles();
      if (animId) cancelAnimationFrame(animId);
      render();
    }

    init();

    window.addEventListener("resize", () => {
      resize();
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
