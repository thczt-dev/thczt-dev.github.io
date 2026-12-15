// La Oveja Negra · Interacciones
// Navbar, menú móvil, enlace activo, formulario demo y reveal al hacer scroll.
(() => {
  const navbar = document.getElementById('navbar');
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const contactForm = document.getElementById('contactForm');
  const formNote = document.getElementById('formNote');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let formTimer = null;

  // ---------- Navbar: fondo al hacer scroll ----------
  let ticking = false;
  const onScroll = () => {
    navbar.classList.toggle('is-scrolled', window.scrollY > 24);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(onScroll);
      ticking = true;
    }
  }, { passive: true });
  onScroll();

  // ---------- Menú móvil ----------
  const closeMenu = () => {
    navMenu.classList.remove('open');
    navToggle.classList.remove('active');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Abrir menú');
  };

  navToggle.addEventListener('click', () => {
    const isOpen = navMenu.classList.toggle('open');
    navToggle.classList.toggle('active', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
  });

  navLinks.forEach((link) => link.addEventListener('click', closeMenu));

  document.addEventListener('click', (event) => {
    if (
      navMenu.classList.contains('open') &&
      !navMenu.contains(event.target) &&
      !navToggle.contains(event.target)
    ) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navMenu.classList.contains('open')) {
      closeMenu();
      navToggle.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.matchMedia('(min-width: 861px)').matches) closeMenu();
  });

  // ---------- Enlace activo según la sección visible ----------
  if ('IntersectionObserver' in window) {
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const active = link.getAttribute('href') === `#${entry.target.id}`;
          link.classList.toggle('is-active', active);
          if (active) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach((section) => spy.observe(section));
  }

  // ---------- Formulario (envío simulado de la demo) ----------
  if (contactForm) {
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(contactForm);
      const nombre = String(data.get('nombre') || '').trim();

      formNote.textContent = nombre
        ? `¡Gracias, ${nombre}! Recibimos tu mensaje. Te contactamos pronto.`
        : '¡Gracias! Recibimos tu mensaje. Te contactamos pronto.';
      formNote.classList.add('is-visible');
      contactForm.reset();

      window.clearTimeout(formTimer);
      formTimer = window.setTimeout(() => {
        formNote.textContent = '';
        formNote.classList.remove('is-visible');
      }, 6000);
    });
  }

  // ---------- Reveal al hacer scroll ----------
  const revealTargets = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !prefersReduced.matches) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealTargets.forEach((el) => {
      el.classList.add('reveal');
      observer.observe(el);
    });
  }

  // ---------- Enlaces sociales de ejemplo ----------
  document.querySelectorAll('.social-link').forEach((link) => {
    link.addEventListener('click', (event) => event.preventDefault());
  });
})();
