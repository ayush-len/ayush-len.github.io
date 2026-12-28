// =========================================================
// Main site behavior: spotlight, active nav, Lab toys
// =========================================================
const prefersReduced = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;
const hasFinePointer = window.matchMedia(
  "(hover: hover) and (pointer: fine)"
).matches;

/* ---------- 1. Subtle Cursor Spotlight ---------- */
if (hasFinePointer && !prefersReduced) {
  window.addEventListener(
    "pointermove",
    (e) => {
      document.documentElement.style.setProperty("--mx", `${e.clientX}px`);
      document.documentElement.style.setProperty("--my", `${e.clientY}px`);
    },
    { passive: true }
  );
}

/* ---------- 2. Active Section Highlight in Left Rail ---------- */
const navLinks = Array.from(document.querySelectorAll('.nav a[href^="#"]'));
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if (sections.length && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === id);
        });
      });
    },
    { rootMargin: "-25% 0px -60% 0px", threshold: 0 }
  );
  sections.forEach((sec) => observer.observe(sec));
}

/* ---------- 3. Graceful Placeholder for Missing Photos ---------- */
document.querySelectorAll(".photo-slot img").forEach((img) => {
  const markMissing = () => img.closest(".photo-slot")?.classList.add("missing");
  img.addEventListener("error", markMissing);
  if (img.complete && img.naturalWidth === 0) markMissing();
});

/* ---------- 4. Lab 01: Interactive Constellation Canvas ---------- */
const canvas = document.getElementById("constellation");
if (canvas) {
  const ctx = canvas.getContext("2d");
  const stars = [];
  const ripples = [];
  const pointer = { x: -999, y: -999, active: false };
  let width = 0;
  let height = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const seedStars = () => {
    stars.length = 0;
    const count = 30;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.4 + 0.7,
      });
    }
  };

  const drawFrame = () => {
    ctx.clearRect(0, 0, width, height);

    // Move & wrap stars
    for (const s of stars) {
      if (!prefersReduced) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.x < 0 || s.x > width) s.vx *= -1;
        if (s.y < 0 || s.y > height) s.vy *= -1;
      }
    }

    // Star-to-star links
    ctx.lineWidth = 0.7;
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const dx = stars[i].x - stars[j].x;
        const dy = stars[i].y - stars[j].y;
        const d = Math.hypot(dx, dy);
        if (d < 72) {
          ctx.strokeStyle = `rgba(237, 237, 237, ${(1 - d / 72) * 0.16})`;
          ctx.beginPath();
          ctx.moveTo(stars[i].x, stars[i].y);
          ctx.lineTo(stars[j].x, stars[j].y);
          ctx.stroke();
        }
      }
      // Link to cursor
      if (pointer.active) {
        const dp = Math.hypot(stars[i].x - pointer.x, stars[i].y - pointer.y);
        if (dp < 105) {
          ctx.strokeStyle = `rgba(237, 237, 237, ${(1 - dp / 105) * 0.45})`;
          ctx.beginPath();
          ctx.moveTo(stars[i].x, stars[i].y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }
    }

    // Star dots
    for (const s of stars) {
      ctx.fillStyle = "rgba(237, 237, 237, 0.8)";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Click pulse rings
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 1.6;
      rp.alpha -= 0.02;
      if (rp.alpha <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(237, 237, 237, ${rp.alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!prefersReduced) requestAnimationFrame(drawFrame);
  };

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
  });

  canvas.addEventListener("pointerleave", () => {
    pointer.active = false;
  });

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    ripples.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      r: 4,
      alpha: 0.65,
    });
    if (prefersReduced) drawFrame();
  });

  resize();
  seedStars();
  drawFrame();
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => {
      resize();
      if (prefersReduced) drawFrame();
    }).observe(canvas);
  }
}

/* ---------- 5. Lab 02: NSSC Power-Rail Toggle ---------- */
const railToggle = document.getElementById("rail-toggle");
const railStage = document.getElementById("rail-stage");
const railReadout = document.getElementById("rail-readout");
const railLabel = document.getElementById("rail-label");

if (railToggle && railStage && railReadout && railLabel) {
  railToggle.addEventListener("click", () => {
    const isFault = railStage.classList.toggle("is-fault");
    railToggle.setAttribute("aria-checked", String(isFault));
    railLabel.textContent = isFault ? "Rail: Shared" : "Rail: Isolated";
    railReadout.innerHTML = isFault
      ? "2.9V DROP · BACK-CURRENT FAULT<br />STATUS: CHECK MULTIMETER"
      : "5.0V LOGIC · 11.1V MOTOR<br />STATUS: ISOLATED";
  });
}