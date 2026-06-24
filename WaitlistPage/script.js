/**
 * Waitlist Page — JavaScript
 * Created by: lautandigital.id
 * Website: https://lautandigital.id
 */

'use strict';

/* =============================================
   1. WAITLIST FORM
   ============================================= */

(function initWaitlistForm() {
  const form      = document.getElementById('js-waitlist-form');
  const success   = document.getElementById('js-form-success');
  const submitBtn = document.getElementById('js-submit-btn');
  const position  = document.getElementById('js-position');
  const countEl   = document.getElementById('waitlist-count');

  if (!form) return;

  const nameInput  = document.getElementById('input-name');
  const emailInput = document.getElementById('input-email');
  const errorName  = document.getElementById('error-name');
  const errorEmail = document.getElementById('error-email');

  /* -- Validation helpers -- */

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  }

  function showError(input, errorEl, msg) {
    input.classList.add('is-invalid');
    errorEl.textContent = msg;
  }

  function clearError(input, errorEl) {
    input.classList.remove('is-invalid');
    errorEl.textContent = '';
  }

  function validateForm() {
    let valid = true;

    if (!nameInput.value.trim()) {
      showError(nameInput, errorName, 'Nama lengkap wajib diisi.');
      valid = false;
    } else if (nameInput.value.trim().length < 2) {
      showError(nameInput, errorName, 'Nama minimal 2 karakter.');
      valid = false;
    } else {
      clearError(nameInput, errorName);
    }

    if (!emailInput.value.trim()) {
      showError(emailInput, errorEmail, 'Alamat email wajib diisi.');
      valid = false;
    } else if (!isValidEmail(emailInput.value)) {
      showError(emailInput, errorEmail, 'Format email tidak valid.');
      valid = false;
    } else {
      clearError(emailInput, errorEmail);
    }

    return valid;
  }

  /* -- Real-time validation on blur -- */

  nameInput.addEventListener('blur', function () {
    if (!nameInput.value.trim()) {
      showError(nameInput, errorName, 'Nama lengkap wajib diisi.');
    } else if (nameInput.value.trim().length < 2) {
      showError(nameInput, errorName, 'Nama minimal 2 karakter.');
    } else {
      clearError(nameInput, errorName);
    }
  });

  emailInput.addEventListener('blur', function () {
    if (!emailInput.value.trim()) {
      showError(emailInput, errorEmail, 'Alamat email wajib diisi.');
    } else if (!isValidEmail(emailInput.value)) {
      showError(emailInput, errorEmail, 'Format email tidak valid.');
    } else {
      clearError(emailInput, errorEmail);
    }
  });

  nameInput.addEventListener('input', function () {
    if (nameInput.classList.contains('is-invalid')) {
      clearError(nameInput, errorName);
    }
  });

  emailInput.addEventListener('input', function () {
    if (emailInput.classList.contains('is-invalid')) {
      clearError(emailInput, errorEmail);
    }
  });

  /* -- Form submit -- */

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    if (!validateForm()) return;

    /* Loading state */
    submitBtn.classList.add('is-loading');
    submitBtn.disabled = true;

    /* Simulate API call — replace with real fetch() call */
    setTimeout(function () {
      submitBtn.classList.remove('is-loading');
      submitBtn.disabled = false;

      const newCount = getNextCount();

      /* Update counter in hero */
      if (countEl) {
        animateCount(countEl, parseFormattedNumber(countEl.textContent), newCount);
      }

      /* Show success */
      form.classList.add('hidden');
      success.classList.remove('hidden');
      if (position) {
        position.textContent = '#' + formatNumber(newCount);
      }

      /* Save to localStorage so repeat visits show success */
      try {
        localStorage.setItem('wl_registered', '1');
        localStorage.setItem('wl_position', newCount);
      } catch (_) { /* storage might be unavailable */ }

    }, 1600);
  });

  /* -- Check if already registered (persistence across page reloads) -- */
  try {
    if (localStorage.getItem('wl_registered') === '1') {
      const savedPos = parseInt(localStorage.getItem('wl_position'), 10);
      form.classList.add('hidden');
      success.classList.remove('hidden');
      if (position && !isNaN(savedPos)) {
        position.textContent = '#' + formatNumber(savedPos);
      }
    }
  } catch (_) { /* storage unavailable */ }

}());


/* =============================================
   2. FAQ ACCORDION
   ============================================= */

(function initFAQ() {
  const buttons = document.querySelectorAll('.faq-item__question');

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      const answerId = btn.getAttribute('aria-controls');
      const answer   = document.getElementById(answerId);

      if (!answer) return;

      /* Close all others */
      buttons.forEach(function (other) {
        if (other !== btn) {
          other.setAttribute('aria-expanded', 'false');
          const otherId  = other.getAttribute('aria-controls');
          const otherAns = document.getElementById(otherId);
          if (otherAns) otherAns.hidden = true;
        }
      });

      /* Toggle current */
      btn.setAttribute('aria-expanded', String(!expanded));
      answer.hidden = expanded;
    });
  });
}());


/* =============================================
   3. SMOOTH SCROLL — internal links
   ============================================= */

(function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}());


/* =============================================
   4. SCROLL-IN ANIMATION (Intersection Observer)
   ============================================= */

(function initScrollReveal() {
  const elements = document.querySelectorAll(
    '.feature-card, .testimonial-card, .faq-item, .stat'
  );

  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.style.animation = 'fadeInUp 0.4s ease both';
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  elements.forEach(function (el) {
    el.style.opacity = '0';
    observer.observe(el);
  });
}());


/* =============================================
   5. UTILITIES
   ============================================= */

/**
 * Format a number with thousand separators.
 * e.g. 2848 → "2,848"
 */
function formatNumber(n) {
  return n.toLocaleString('en-US');
}

/**
 * Parse a formatted number string back to integer.
 * e.g. "2,847" → 2847
 */
function parseFormattedNumber(str) {
  return parseInt(str.replace(/[^0-9]/g, ''), 10) || 0;
}

/**
 * Return next waitlist count (simulated; replace with server value).
 */
function getNextCount() {
  const stored = parseInt(localStorage.getItem('wl_count'), 10);
  const base   = !isNaN(stored) ? stored : 2847;
  const next   = base + 1;
  try { localStorage.setItem('wl_count', next); } catch (_) { /* noop */ }
  return next;
}

/**
 * Animate a numeric counter from `from` to `to` inside an element.
 */
function animateCount(el, from, to) {
  const duration = 1200;
  const start    = performance.now();

  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased    = 1 - Math.pow(1 - progress, 3); /* ease-out cubic */
    el.textContent = formatNumber(Math.round(from + (to - from) * eased));
    if (progress < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}
