/* ============================================
   ROGI.AI LTD — MAIN JAVASCRIPT
   Scroll reveal · Navigation · Accordion · Mobile menu
   ============================================ */

'use strict';

// ============================================
// DOM READY
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initMobileNav();
  initScrollReveal();
  initAccordion();
  initSmoothScrollLinks();
  initProductGallery();
});

// ============================================
// 1. HEADER — SCROLL STATE
// ============================================

function initHeader() {
  const header = document.getElementById('header');
  if (!header) return;

  let ticking = false;

  function updateHeader() {
    if (window.scrollY > 20) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(updateHeader);
      ticking = true;
    }
  }, { passive: true });

  // Initial check
  updateHeader();
}

// ============================================
// 2. MOBILE NAVIGATION
// ============================================

function initMobileNav() {
  const burger = document.getElementById('burger');
  const mobileNav = document.getElementById('mobile-nav');
  const mobileLinks = mobileNav ? mobileNav.querySelectorAll('a') : [];

  if (!burger || !mobileNav) return;

  let isOpen = false;

  function openMenu() {
    isOpen = true;
    burger.classList.add('open');
    mobileNav.classList.add('open');
    burger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    isOpen = false;
    burger.classList.remove('open');
    mobileNav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  burger.addEventListener('click', () => {
    if (isOpen) closeMenu();
    else openMenu();
  });

  // Close on link click
  mobileLinks.forEach(link => {
    link.addEventListener('click', () => {
      closeMenu();
    });
  });

  // Close on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closeMenu();
  });
}

// ============================================
// 3. SCROLL REVEAL — IntersectionObserver
// ============================================

function initScrollReveal() {
  const revealEls = document.querySelectorAll('.reveal');
  const revealStaggerParents = document.querySelectorAll('.reveal-stagger');

  const options = {
    threshold: 0.1,
    rootMargin: '0px 0px -40px 0px'
  };

  // Single reveal elements
  if (revealEls.length > 0) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, options);

    revealEls.forEach(el => observer.observe(el));
  }

  // Stagger reveal — observe children
  if (revealStaggerParents.length > 0) {
    const staggerObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const children = entry.target.children;
          Array.from(children).forEach((child, i) => {
            setTimeout(() => {
              child.classList.add('visible');
            }, i * 80);
          });
          staggerObserver.unobserve(entry.target);
        }
      });
    }, { ...options, threshold: 0.05 });

    revealStaggerParents.forEach(parent => staggerObserver.observe(parent));
  }
}

// ============================================
// 4. ACCORDION
// ============================================

function initAccordion() {
  const items = document.querySelectorAll('.accordion__item');
  if (!items.length) return;

  items.forEach(item => {
    const header = item.querySelector('.accordion__header');
    const body = item.querySelector('.accordion__body');
    const icon = item.querySelector('.accordion__icon');

    if (!header || !body) return;

    header.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      // Close all
      items.forEach(i => {
        i.classList.remove('open');
        const b = i.querySelector('.accordion__body');
        if (b) b.classList.remove('open');
        const btn = i.querySelector('.accordion__header');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });

      // Open if was closed
      if (!isOpen) {
        item.classList.add('open');
        body.classList.add('open');
        header.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

// ============================================
// 5. SMOOTH SCROLL FOR ANCHOR LINKS
// ============================================

function initSmoothScrollLinks() {
  const headerHeight = 64;

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId === '#') return;

      const target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();

      const top = target.getBoundingClientRect().top + window.scrollY - headerHeight;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
}

// ============================================
// 6. ACTIVE NAV LINK ON SCROLL
// ============================================

(function initActiveNav() {
  const sections = document.querySelectorAll('section[id], div[id="hero"]');
  const navLinks = document.querySelectorAll('.header__link');

  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navLinks.forEach(link => {
          const href = link.getAttribute('href');
          if (href === `#${id}`) {
            link.style.color = 'var(--text-primary)';
          } else {
            link.style.color = '';
          }
        });
      }
    });
  }, {
    threshold: 0.3,
    rootMargin: '-64px 0px 0px 0px'
  });

  sections.forEach(s => observer.observe(s));
})();

// ============================================
// 7. PRODUCT GALLERY — COLOR VARIANT SWITCHER
// ============================================

function initProductGallery() {
  const buttons = document.querySelectorAll('.gallery-color-btn');
  const variants = document.querySelectorAll('.gallery-variant');

  if (!buttons.length || !variants.length) return;

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const color = btn.dataset.color;

      // Update button states
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Swap variant with a quick fade
      variants.forEach(v => {
        if (v.id === `variant-${color}`) {
          v.style.opacity = '0';
          v.classList.add('active');
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              v.style.transition = 'opacity 0.35s ease';
              v.style.opacity = '1';
            });
          });
        } else {
          v.classList.remove('active');
          v.style.opacity = '';
          v.style.transition = '';
        }
      });
    });
  });
}
