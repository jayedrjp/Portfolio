/* ===========================
   ARJ Portfolio - script.js
   =========================== */

// ===== LOADER =====

(function () {
  const loader = document.getElementById("loader");
  if (!loader) return;

  function getNavigationType() {
    const entries =
      performance.getEntriesByType &&
      performance.getEntriesByType("navigation");
    if (entries && entries.length) return entries[0].type;
    if (performance.navigation) {
      const legacyMap = { 0: "navigate", 1: "reload", 2: "back_forward" };
      return legacyMap[performance.navigation.type] || "navigate";
    }
    return "navigate";
  }

  function shouldShowLoader() {
    const navType = getNavigationType();

    if (navType === "reload") {
      sessionStorage.setItem("arj-visited", "1");
      return true;
    }

    if (navType === "back_forward") return false;

    if (!sessionStorage.getItem("arj-visited")) {
      sessionStorage.setItem("arj-visited", "1");
      return true;
    }

    return false;
  }

  function revealHero() {
    document
      .querySelectorAll(".hero-left, .hero-right")
      .forEach((el) => el.classList.add("in"));
  }

  if (!shouldShowLoader()) {
    loader.style.display = "none";
    revealHero();
    return;
  }

  // Animation timeline breakdown from assets/portfolio-loader.svg (dur = 6s):
  // 1. 0s to 0.208s (keyTime 0.034722): Idle initial delay
  // 2. 0.208s to 2.500s (keyTime 0.416667): "HELLO" stroke drawing animation (reaches "99 1")
  // 3. 2.500s to 3.108s (keyTime 0.518056): Path 'd' finishes settling into final shape
  // 4. 3.108s to 4.158s (keyTime 0.693056): Complete "HELLO" text is fully rendered and static
  // 5. 4.158s to 5.750s: Stroke undraws (erasing)
  // Target duration to complete the full "HELLO" text/logo animation: ~3108ms
  let svgAnimDuration = 3108; // ms

  const loaderImg = loader.querySelector(".loader-svg, img");
  const loaderSvg = loader.querySelector("svg");

  // Attempt to parse dynamic duration if SVG is inspectable
  if (loaderSvg) {
    try {
      const dAnim = loaderSvg.querySelector('animate[attributeName="d"]');
      const durAttr = dAnim ? dAnim.getAttribute("dur") : null;
      const keyTimesAttr = dAnim ? dAnim.getAttribute("keyTimes") : null;
      if (durAttr && keyTimesAttr) {
        const durSec = parseFloat(durAttr);
        const times = keyTimesAttr.split(";").map((t) => parseFloat(t.trim()));
        if (durSec > 0 && times.length >= 3 && !isNaN(times[2])) {
          svgAnimDuration = Math.round(times[2] * durSec * 1000);
        }
      }
    } catch (_) {}
  } else if (loaderImg && loaderImg.src && window.fetch) {
    fetch(loaderImg.src)
      .then((res) => (res.ok ? res.text() : ""))
      .then((svgText) => {
        if (!svgText) return;
        const durMatch = svgText.match(/dur="(\d+(?:\.\d+)?)(s|ms)"/);
        const dMatch = svgText.match(/attributeName="d"[^>]*keyTimes="([^"]+)"/);
        if (durMatch && dMatch) {
          const totalMs = parseFloat(durMatch[1]) * (durMatch[2] === "s" ? 1000 : 1);
          const times = dMatch[1].split(";").map((t) => parseFloat(t.trim()));
          if (times.length >= 3 && !isNaN(times[2])) {
            svgAnimDuration = Math.round(times[2] * totalMs);
          }
        }
      })
      .catch(() => {});
  }

  // Determine when the SVG animation started
  let animStartTime = 0;
  function getAnimStartTime() {
    if (window.performance && performance.getEntriesByName && loaderImg && loaderImg.src) {
      const entries = performance.getEntriesByName(loaderImg.src);
      if (entries.length && entries[0].responseEnd > 0) {
        return entries[0].responseEnd;
      }
    }
    return 0;
  }

  if (loaderImg && !loaderImg.complete) {
    loaderImg.addEventListener("load", () => {
      animStartTime = performance.now();
    });
  } else {
    animStartTime = getAnimStartTime();
  }

  let pageLoaded = document.readyState === "complete";
  if (!pageLoaded) {
    window.addEventListener("load", () => {
      pageLoaded = true;
    });
  }

  let dismissed = false;
  function dismissLoader() {
    if (dismissed) return;
    dismissed = true;

    // Pause SVG if inline to keep "HELLO" visibly frozen during fade-out
    if (loaderSvg && typeof loaderSvg.pauseAnimations === "function") {
      loaderSvg.pauseAnimations();
    }

    // Start smooth fade-out
    loader.classList.add("hide");
    revealHero();

    const onTransitionEnd = () => {
      loader.style.display = "none";
      loader.removeEventListener("transitionend", onTransitionEnd);
    };

    loader.addEventListener("transitionend", onTransitionEnd);
    // Fallback in case transitionend does not fire or is interrupted
    setTimeout(onTransitionEnd, 700);
  }

  function checkSync() {
    if (dismissed) return;

    let animElapsed = 0;
    if (loaderSvg && typeof loaderSvg.getCurrentTime === "function") {
      animElapsed = loaderSvg.getCurrentTime() * 1000;
    } else {
      const now = performance.now();
      animElapsed = now - animStartTime;
    }

    // Must wait for both:
    // 1. Page main content to be loaded
    // 2. The entire "HELLO" animation to complete
    if (pageLoaded && animElapsed >= svgAnimDuration) {
      dismissLoader();
    } else {
      requestAnimationFrame(checkSync);
    }
  }

  requestAnimationFrame(checkSync);
})();

// ===== THEME TOGGLE =====
const htmlEl = document.documentElement;
const themeSwitchInput = document.getElementById("themeSwitchInput");

function setTheme(dark) {
  htmlEl.style.colorScheme = dark ? "dark" : "light";

  if (dark) {
    htmlEl.classList.add("dark");
    htmlEl.classList.remove("light");
  } else {
    htmlEl.classList.remove("dark");
    htmlEl.classList.add("light");
  }

  if (themeSwitchInput) {
    themeSwitchInput.checked = Boolean(dark);
    themeSwitchInput.setAttribute(
      "aria-label",
      dark ? "Switch to light mode" : "Switch to dark mode",
    );
  }

  localStorage.setItem("arj-theme", dark ? "dark" : "light");
}

const saved = localStorage.getItem("arj-theme");
setTheme(saved === "dark");

if (themeSwitchInput) {
  themeSwitchInput.addEventListener("change", (e) => {
    setTheme(e.target.checked);
  });

  themeSwitchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      themeSwitchInput.checked = !themeSwitchInput.checked;
      setTheme(themeSwitchInput.checked);
    }
  });
}

// ===== NAVBAR SCROLL =====
const navbar = document.getElementById("navbar");
const navInner = navbar.querySelector(".nav-inner");

window.addEventListener(
  "scroll",
  () => {
    if (window.scrollY > 30) {
      navInner.classList.add("scrolled");
    } else {
      navInner.classList.remove("scrolled");
    }
    updateActiveNav();
  },
  { passive: true },
);

// ===== MOBILE MENU =====
const menuBtn = document.getElementById("menuBtn");
const mobileMenu = document.getElementById("mobileMenu");

menuBtn.addEventListener("click", () => {
  const open = mobileMenu.classList.toggle("open");
  menuBtn.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
});

// Close mobile menu on link click
mobileMenu.querySelectorAll("a, button").forEach((el) => {
  el.addEventListener("click", () => {
    mobileMenu.classList.remove("open");
    menuBtn.classList.remove("open");
  });
});

// ===== ACTIVE NAV LINK =====
const sections = ["home", "about", "skills", "projects", "services", "contact"];
function updateActiveNav() {
  const scrollY = window.scrollY + 120;
  let current = "home";
  sections.forEach((id) => {
    const el = document.getElementById(id);
    if (el && el.offsetTop <= scrollY) current = id;
  });
  document.querySelectorAll(".nav-link[data-section]").forEach((link) => {
    link.classList.toggle("active", link.dataset.section === current);
  });
}

// ===== SMOOTH SCROLL =====
function scrollToElement(target) {
  if (!target) return;
  const navbarHeight = 80;
  const targetPosition =
    target.getBoundingClientRect().top + window.scrollY - navbarHeight;
  window.scrollTo({
    top: Math.max(0, targetPosition),
    behavior: "smooth",
  });
}

// Handle all link clicks for in-page smooth scrolling across all pages
document.addEventListener("click", (e) => {
  const link = e.target.closest("a");
  if (!link) return;

  const href = link.getAttribute("href");
  if (!href || href === "#") return;

  // Check if link points to an anchor on the current page
  let targetId = null;
  if (href.startsWith("#")) {
    targetId = href.slice(1);
  } else {
    try {
      const url = new URL(link.href, window.location.href);
      const currentPath = window.location.pathname.replace(/\/$/, "");
      const linkPath = url.pathname.replace(/\/$/, "");
      if (
        url.hash &&
        url.origin === window.location.origin &&
        (linkPath === currentPath ||
          linkPath.endsWith("/" + currentPath.split("/").pop()))
      ) {
        targetId = url.hash.slice(1);
      }
    } catch (_) {}
  }

  if (targetId) {
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      e.preventDefault();

      // Close mobile menu if open
      if (mobileMenu && mobileMenu.classList.contains("open")) {
        mobileMenu.classList.remove("open");
        if (menuBtn) menuBtn.classList.remove("open");
      }

      scrollToElement(targetEl);

      if (history.pushState) {
        history.pushState(null, "", "#" + targetId);
      }
    }
  }
});

// Scroll indicator on hero
const scrollIndicator = document.querySelector(".scroll-indicator");
if (scrollIndicator) {
  scrollIndicator.addEventListener("click", () => {
    const nextSection =
      document.getElementById("about") ||
      document.querySelector("section:nth-of-type(2)");
    if (nextSection) {
      scrollToElement(nextSection);
    }
  });
}

// Handle smooth scroll on initial load if URL has an anchor hash
if (window.location.hash) {
  const initialHash = window.location.hash.slice(1);
  const initialTarget = document.getElementById(initialHash);
  if (initialTarget) {
    setTimeout(() => {
      scrollToElement(initialTarget);
    }, 400);
  }
}

// ===== TYPING EFFECT =====
const roles = [
  "Full Stack Developer",
  "Frontend Developer",
  "Backend Developer",
  "Problem Solver",
];
let rIdx = 0,
  cIdx = 0,
  deleting = false;
const typingEl = document.getElementById("typingText");

function type() {
  if (!typingEl) return;
  const word = roles[rIdx];
  if (!deleting) {
    typingEl.textContent = word.slice(0, cIdx + 1);
    cIdx++;
    if (cIdx === word.length) {
      deleting = true;
      setTimeout(type, 1800);
      return;
    }
  } else {
    typingEl.textContent = word.slice(0, cIdx - 1);
    cIdx--;
    if (cIdx === 0) {
      deleting = false;
      rIdx = (rIdx + 1) % roles.length;
    }
  }
  setTimeout(type, deleting ? 50 : 80);
}
setTimeout(type, 1800);

// ===== EDUCATION MODAL =====
function openEdu() {
  const modal = document.getElementById("educationModal");
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeEdu() {
  const modal = document.getElementById("educationModal");
  modal.classList.remove("open");
  document.body.style.overflow = "";
}

["educationBtn", "educationBtnMobile", "educationBtnFooter"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", openEdu);
});

document.getElementById("closeEdu").addEventListener("click", closeEdu);
document.querySelector(".edu-backdrop").addEventListener("click", closeEdu);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeEdu();
});

// ===== SCROLL REVEAL =====
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        if (
          (entry.target.classList.contains("project-card") &&
            entry.target.closest("#projects")) ||
          (entry.target.classList.contains("skill-category") &&
            entry.target.closest("#skills")) ||
          (entry.target.classList.contains("service-card") &&
            entry.target.closest("#services"))
        ) {
          const delaySteps =
            parseFloat(
              getComputedStyle(entry.target).getPropertyValue("--delay"),
            ) || 0;
          setTimeout(
            () => {
              entry.target.classList.add("card-revealed");
            },
            Math.round(delaySteps * 120 + 700),
          );
        }
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1, rootMargin: "0px 0px -60px 0px" },
);

document
  .querySelectorAll(".reveal-up, .reveal-left, .reveal-right")
  .forEach((el) => {
    revealObserver.observe(el);
  });

// ===== SKILL BARS =====
const skillObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.querySelectorAll(".skill-fill").forEach((bar) => {
          const w = bar.dataset.w;
          setTimeout(() => {
            bar.style.width = w + "%";
          }, 300);
        });
        skillObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.3 },
);

document
  .querySelectorAll(".skill-category")
  .forEach((el) => skillObserver.observe(el));

// ===== COUNTER ANIMATION =====
const counterObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.count);
        let current = 0;
        const step = Math.ceil(target / 30);
        const timer = setInterval(() => {
          current = Math.min(current + step, target);
          el.textContent = current;
          if (current >= target) clearInterval(timer);
        }, 50);
        counterObserver.unobserve(el);
      }
    });
  },
  { threshold: 0.5 },
);

document
  .querySelectorAll("[data-count]")
  .forEach((el) => counterObserver.observe(el));

// ===== CONTACT FORM =====
emailjs.init("_08qm8xNzP2MNgZVs");

const submitBtn = document.getElementById("submitBtn");
if (submitBtn) {
  submitBtn.addEventListener("click", () => {
    const name = document.getElementById("fname");
    const email = document.getElementById("femail");
    const subject = document.getElementById("fsubject");
    const message = document.getElementById("fmessage");

    let valid = true;

    function validate(input, errId, test) {
      const err = document.getElementById(errId);
      if (!test) {
        err.classList.remove("hidden");
        err.classList.add("show");
        input.style.borderColor = "#f87171";
        valid = false;
      } else {
        err.classList.add("hidden");
        err.classList.remove("show");
        input.style.borderColor = "";
      }
    }

    validate(name, "fnameErr", name.value.trim().length > 0);
    validate(
      email,
      "femailErr",
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value),
    );
    validate(subject, "fsubjectErr", subject.value.trim().length > 0);
    validate(message, "fmessageErr", message.value.trim().length > 0);

    if (valid) {
      submitBtn.textContent = "Sending...";
      submitBtn.disabled = true;

      emailjs
        .send("service_sxbgwxd", "template_sx2bcub", {
          name: name.value,
          message: message.value,
          time: new Date().toLocaleString("en-US", {
            weekday: "short",
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          email: email.value,
          subject: subject.value,
        })
        .then(() => {
          document.getElementById("formContent").classList.add("hidden");
          document.getElementById("formSuccess").classList.remove("hidden");
        })
        .catch((error) => {
          console.error("EmailJS error:", error);
          submitBtn.textContent = "Send Message";
          submitBtn.disabled = false;
          alert(
            "Failed to send. Please email me directly at jayedrjp@gmail.com",
          );
        });
    }
  });
}


// ===== HOVER.DEV CARD INTERACTIONS (SKILLS & SERVICES) =====
function initHoverDevCards(selector, activeClass) {
  const cards = document.querySelectorAll(selector);
  if (!cards.length) return;

  cards.forEach((card) => {
    card.addEventListener("pointerleave", () => {
      if (card.classList.contains("in")) {
        card.classList.add("card-revealed");
      }
    });

    card.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType !== "touch") return;
        const wasActive = card.classList.contains(activeClass);
        cards.forEach((c) => c.classList.remove(activeClass));
        if (!wasActive) card.classList.add(activeClass);
      },
      { passive: true },
    );
  });

  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType !== "touch") return;
      if (!e.target.closest(selector)) {
        cards.forEach((c) => c.classList.remove(activeClass));
      }
    },
    { passive: true },
  );
}

initHoverDevCards("#skills .skill-category", "skill-active");
initHoverDevCards("#services .service-card", "service-active");

// ===== FEATURED PROJECTS GLASS SHINE =====
const projectCards = document.querySelectorAll("#projects .project-card");
if (projectCards.length) {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  projectCards.forEach((card) => {
    let rafId = 0;
    let touchTimer = 0;
    let lastLeaveTime = 0;

    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch" || prefersReducedMotion) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--shine-x", `${e.clientX - rect.left}px`);
      card.style.setProperty("--shine-y", `${e.clientY - rect.top}px`);

      if (performance.now() - lastLeaveTime < 320) {
        card.classList.add("shine-reset");
        void card.offsetWidth;
        card.classList.remove("shine-reset");
      }
    });

    card.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch" || prefersReducedMotion) return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        card.style.setProperty("--shine-x", `${x}px`);
        card.style.setProperty("--shine-y", `${y}px`);
      });
    });

    card.addEventListener("pointerleave", () => {
      lastLeaveTime = performance.now();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (card.classList.contains("in")) {
        card.classList.add("card-revealed");
      }
    });

    card.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType !== "touch") return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--shine-x", `${e.clientX - rect.left}px`);
        card.style.setProperty("--shine-y", `${e.clientY - rect.top}px`);

        clearTimeout(touchTimer);
        card.classList.remove("shine-active");
        void card.offsetWidth;
        card.classList.add("shine-active");

        touchTimer = setTimeout(() => {
          card.classList.remove("shine-active");
        }, 1200);
      },
      { passive: true },
    );
  });
}

// ===== REDUCE MOTION =====
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll('[style*="animation"]').forEach((el) => {
    el.style.animation = "none";
  });
}

// ===== BACK TO TOP =====
const backToTop = document.getElementById("backToTop");
if (backToTop) {
  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// ===== FLOATING CONTACT WIDGET =====
// Swap icons/links in FLOATING_CONTACT_CONFIG without modifying interaction logic.
const FLOATING_CONTACT_CONFIG = {
  triggerIcon: `
    <svg fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6.7 6.5h10.6A2.2 2.2 0 0 1 19.5 8.7v4.6a2.2 2.2 0 0 1-2.2 2.2h-5.6L8.4 18.9v-3.4H6.7a2.2 2.2 0 0 1-2.2-2.2V8.7a2.2 2.2 0 0 1 2.2-2.2Z" />
    </svg>
  `,
  items: [
    {
      className: "fc-whatsapp",
      label: "WhatsApp",
      ariaLabel: "WhatsApp",
      href: "https://wa.me/8801832377654",
      external: true,
      icon: `
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.531.078-1.203.109-1.938-.125-.453-.141-1.031-.328-1.766-.656-3.094-1.344-5.109-4.469-5.266-4.672-.156-.203-1.266-1.688-1.266-3.219s.797-2.281 1.078-2.594c.281-.313.609-.391.813-.391.203 0 .406 0 .578.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.344-.313.531-.156.188-.328.422-.469.563-.156.156-.313.328-.141.641.172.313.781 1.297 1.688 2.109 1.156 1.031 2.141 1.359 2.453 1.516.313.156.484.125.672-.078.188-.203.766-.891.969-1.203.203-.313.406-.266.688-.156.281.109 1.781.844 2.094 1 .313.156.516.234.594.359.078.125.078.734-.172 1.438z" />
        </svg>
      `,
    },
    {
      className: "fc-phone",
      label: "Call",
      ariaLabel: "Call +880 1832-377654",
      href: "tel:+8801832377654",
      external: false,
      icon: `
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
        </svg>
      `,
    },
    {
      className: "fc-linkedin",
      label: "LinkedIn",
      ariaLabel: "LinkedIn",
      href: "https://linkedin.com/in/jayedrjp",
      external: true,
      icon: `
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      `,
    },
  ],
};

(function initFloatingContact() {
  if (document.getElementById("floatingContact")) return;

  const widget = document.createElement("div");
  widget.className = "floating-contact";
  widget.id = "floatingContact";

  const itemsMarkup = FLOATING_CONTACT_CONFIG.items
    .map(
      (item) => `
        <a
          href="${item.href}"
          ${item.external ? 'target="_blank" rel="noopener noreferrer"' : ""}
          class="fc-item ${item.className}"
          aria-label="${item.ariaLabel}"
          role="menuitem"
        >
          <span class="fc-tooltip">${item.label}</span>
          ${item.icon}
        </a>
      `,
    )
    .join("");

  widget.innerHTML = `
    <div class="fc-menu" id="fcMenu" role="menu" aria-label="Quick contact options">
      ${itemsMarkup}
    </div>
    <button
      type="button"
      class="fc-trigger"
      aria-label="Open contact options"
      aria-expanded="false"
      aria-controls="fcMenu"
    >
      ${FLOATING_CONTACT_CONFIG.triggerIcon}
    </button>
  `;

  document.body.appendChild(widget);

  const trigger = widget.querySelector(".fc-trigger");
  let lastPointerType = "";

  function setOpen(open) {
    widget.classList.toggle("is-open", open);
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
    trigger.setAttribute(
      "aria-label",
      open ? "Close contact options" : "Open contact options",
    );
  }

  trigger.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "touch") {
      setOpen(true);
    }
  });

  widget.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "touch") {
      setOpen(false);
    }
  });

  trigger.addEventListener("pointerdown", (e) => {
    lastPointerType = e.pointerType;
  });

  trigger.addEventListener("click", (e) => {
    if (lastPointerType === "mouse" && e.detail > 0) return;
    setOpen(!widget.classList.contains("is-open"));
    lastPointerType = "";
  });

  widget.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && widget.classList.contains("is-open")) {
      setOpen(false);
      trigger.focus();
    }
  });

  widget.addEventListener("focusout", (e) => {
    if (!widget.contains(e.relatedTarget)) {
      setOpen(false);
    }
  });

  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!widget.contains(e.target) && widget.classList.contains("is-open")) {
        setOpen(false);
      }
    },
    { passive: true },
  );
})();

// Init nav state
updateActiveNav();
