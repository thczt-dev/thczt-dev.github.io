/* =========================================================
   NKS │ STREETWEAR — Demo ficticia · Interacciones
   Autor: Diego Alejandro Tellez Tellez (thc.dev)
   JavaScript vanilla, sin dependencias.
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  /* -------------------------------------------------------
     1. Referencias al DOM
     ------------------------------------------------------- */
  const header       = document.getElementById("siteHeader");
  const menuToggle   = document.getElementById("menuToggle");
  const mainNav      = document.getElementById("mainNav");
  const cartToggle   = document.getElementById("cartToggle");
  const cartClose    = document.getElementById("cartClose");
  const cartDrawer   = document.getElementById("cartDrawer");
  const cartOverlay  = document.getElementById("cartOverlay");
  const cartItemsEl  = document.getElementById("cartItems");
  const cartCountEl  = document.getElementById("cartCount");
  const cartCountTxt = document.getElementById("cartItemsCount");
  const cartTotalEl  = document.getElementById("cartTotal");
  const checkoutBtn  = document.getElementById("checkoutBtn");
  const filterBtns   = document.querySelectorAll(".filter");
  const products     = document.querySelectorAll(".product-card");
  const noResults    = document.getElementById("noResults");
  const productCount = document.getElementById("productCount");
  const newsletter   = document.getElementById("newsletterForm");
  const formMsg      = document.getElementById("formMsg");
  const toast        = document.getElementById("toast");
  const yearEl       = document.getElementById("year");

  // Formateador de moneda colombiana: 79000 -> "$ 79.000"
  const money = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  });

  // El carrito vive en memoria: clave "nombre__talla" -> { name, price, size, image, qty }
  const cart = {};

  let toastTimer;

  // Escapa texto antes de inyectarlo en HTML
  const escapeAttr = (value) => String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  /* -------------------------------------------------------
     2. Header: sombra al hacer scroll
     ------------------------------------------------------- */
  function handleHeaderScroll() {
    header.classList.toggle("is-scrolled", window.scrollY > 20);
  }
  handleHeaderScroll();
  window.addEventListener("scroll", handleHeaderScroll, { passive: true });

  /* -------------------------------------------------------
     3. Menú móvil
     ------------------------------------------------------- */
  function setMenu(open) {
    mainNav.classList.toggle("is-open", open);
    menuToggle.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  }

  menuToggle.addEventListener("click", () => {
    setMenu(!mainNav.classList.contains("is-open"));
  });

  // Cerrar el menú al tocar un enlace
  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  // Cerrar el menú al tocar fuera de él
  document.addEventListener("click", (event) => {
    if (!mainNav.classList.contains("is-open")) return;
    if (event.target.closest("#mainNav") || event.target.closest("#menuToggle")) return;
    setMenu(false);
  });

  /* -------------------------------------------------------
     4. Carrito: abrir / cerrar
     ------------------------------------------------------- */
  function setCart(open) {
    cartDrawer.classList.toggle("is-open", open);
    cartDrawer.setAttribute("aria-hidden", String(!open));
    cartDrawer.toggleAttribute("inert", !open);
    cartToggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("no-scroll", open);

    // El resto de la página queda inerte mientras el carrito está abierto
    document.querySelectorAll(".site-header, main, .site-footer").forEach((region) => {
      region.toggleAttribute("inert", open);
    });

    if (open) {
      setMenu(false);
      cartOverlay.hidden = false;
      // Pequeño retraso para que la transición de opacity se vea
      requestAnimationFrame(() => cartOverlay.classList.add("is-visible"));
      cartClose.focus();
      return;
    }

    cartOverlay.classList.remove("is-visible");
    const hideOverlay = () => {
      if (!cartDrawer.classList.contains("is-open")) cartOverlay.hidden = true;
    };
    cartOverlay.addEventListener("transitionend", hideOverlay, { once: true });
    // Respaldo por si no hay transición (p. ej. preferencia de menos movimiento)
    setTimeout(hideOverlay, 450);
    cartToggle.focus();
  }

  cartToggle.addEventListener("click", () => setCart(true));
  cartClose.addEventListener("click", () => setCart(false));
  cartOverlay.addEventListener("click", () => setCart(false));

  // Tecla Escape cierra carrito o menú
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (cartDrawer.classList.contains("is-open")) setCart(false);
    else if (mainNav.classList.contains("is-open")) setMenu(false);
  });

  // Mantiene el foco dentro del carrito mientras está abierto
  cartDrawer.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      cartDrawer.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter((el) => el.offsetParent !== null);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* -------------------------------------------------------
     5. Carrito: agregar, cambiar cantidad, eliminar
     ------------------------------------------------------- */
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  function addToCart(product, size) {
    const { name, price, image } = product.dataset;
    const key = `${name}__${size}`;

    if (cart[key]) {
      cart[key].qty += 1;
    } else {
      cart[key] = { name, price: Number(price), size, image, qty: 1 };
    }
    renderCart();
    showToast(`${name} · Talla ${size} agregado al carrito`);
  }

  function updateQty(key, delta) {
    if (!cart[key]) return;
    cart[key].qty += delta;
    if (cart[key].qty <= 0) delete cart[key];
    renderCart();
  }

  function renderCart() {
    const items = Object.values(cart);
    const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = items.reduce((sum, item) => sum + item.price * item.qty, 0);

    cartCountEl.textContent = totalQty;
    cartCountTxt.textContent = `(${totalQty})`;
    cartTotalEl.textContent = money.format(totalPrice);
    checkoutBtn.disabled = items.length === 0;

    // Pequeño rebote del contador al cambiar
    cartCountEl.classList.remove("is-pop");
    void cartCountEl.offsetWidth;
    if (totalQty > 0) cartCountEl.classList.add("is-pop");

    if (items.length === 0) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">
          <span aria-hidden="true">◯</span>
          <p>Tu carrito está vacío.</p>
          <small>Explora el catálogo y arma tu próximo outfit.</small>
        </div>`;
      if (cartDrawer.classList.contains("is-open") && document.activeElement === document.body) {
        cartClose.focus();
      }
      return;
    }

    cartItemsEl.innerHTML = items.map((item) => {
      const key = `${item.name}__${item.size}`;
      const safeKey = escapeAttr(key);
      const safeName = escapeAttr(item.name);
      return `
        <div class="cart-item">
          <img src="${item.image}" alt="" />
          <div class="cart-item__info">
            <div class="cart-item__name">${safeName}</div>
            <div class="cart-item__meta">Talla ${escapeAttr(item.size)}</div>
            <div class="cart-item__price">${money.format(item.price)}</div>
            <div class="cart-item__qty">
              <button type="button" data-qty="-1" data-key="${safeKey}" aria-label="Quitar una unidad de ${safeName}, talla ${escapeAttr(item.size)}">−</button>
              <span>${item.qty}</span>
              <button type="button" data-qty="1" data-key="${safeKey}" aria-label="Agregar una unidad de ${safeName}, talla ${escapeAttr(item.size)}">+</button>
            </div>
          </div>
          <button class="cart-item__remove" type="button" data-remove="${safeKey}" aria-label="Eliminar ${safeName}, talla ${escapeAttr(item.size)}, del carrito">&times;</button>
        </div>`;
    }).join("");
  }

  // Delegación de eventos: escuchamos los botones dentro del carrito
  cartItemsEl.addEventListener("click", (event) => {
    const qtyBtn = event.target.closest("[data-qty]");
    if (qtyBtn) {
      updateQty(qtyBtn.dataset.key, Number(qtyBtn.dataset.qty));
      return;
    }
    const removeBtn = event.target.closest("[data-remove]");
    if (removeBtn) {
      delete cart[removeBtn.dataset.remove];
      renderCart();
      showToast("Producto eliminado del carrito");
    }
  });

  // Tallas + botón "+" de cada tarjeta
  products.forEach((card) => {
    const sizeBtns = card.querySelectorAll(".size");

    sizeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        sizeBtns.forEach((other) => {
          const active = other === btn;
          other.classList.toggle("is-active", active);
          other.setAttribute("aria-pressed", String(active));
        });
      });
    });

    const addBtn = card.querySelector("[data-add-to-cart]");
    addBtn.addEventListener("click", () => {
      const activeSize = card.querySelector(".size.is-active");
      addToCart(card, activeSize ? activeSize.dataset.size : "Única");
    });
  });

  // Checkout de ejemplo: arma el pedido y lo abre en WhatsApp
  checkoutBtn.addEventListener("click", () => {
    const items = Object.values(cart);
    if (!items.length) return;

    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const lines = items.map((item) =>
      `• ${item.name} | Talla ${item.size} | x${item.qty} | ${money.format(item.price * item.qty)}`
    );
    const message = [
      "Hola NKS ⚡ Quiero hacer este pedido:",
      ...lines,
      `Total: ${money.format(total)}`,
      "",
      "Pedido de demostración: NKS es una marca ficticia, no es una compra real."
    ].join("\n");

    window.open(
      `https://wa.me/573000000000?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
    showToast(`Pedido por ${money.format(total)} abierto en WhatsApp (demo)`);
  });

  renderCart(); // estado inicial

  /* -------------------------------------------------------
     6. Filtros del catálogo
     ------------------------------------------------------- */
  productCount.textContent = `${products.length} ${products.length === 1 ? "pieza" : "piezas"}`;

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      let visibleCount = 0;

      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });

      products.forEach((card) => {
        const match = filter === "todo" || card.dataset.category === filter;
        card.classList.toggle("is-hidden", !match);
        if (match) visibleCount++;
      });

      noResults.hidden = visibleCount > 0;
      productCount.textContent = `${visibleCount} ${visibleCount === 1 ? "pieza" : "piezas"}`;
    });
  });

  /* -------------------------------------------------------
     7. Formulario de suscripción (validación sencilla)
     ------------------------------------------------------- */
  newsletter.addEventListener("submit", (event) => {
    event.preventDefault();

    const emailInput = document.getElementById("email");
    const value = emailInput.value.trim();
    // Expresión regular básica para correo
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

    formMsg.className = "form-msg";
    emailInput.classList.remove("is-invalid");
    emailInput.removeAttribute("aria-invalid");

    if (!isValid) {
      emailInput.classList.add("is-invalid");
      emailInput.setAttribute("aria-invalid", "true");
      formMsg.textContent = "Por favor ingresa un correo válido.";
      formMsg.classList.add("is-error");
      emailInput.focus();
      return;
    }

    formMsg.textContent = "¡Listo! Ya estás en la lista del drop.";
    formMsg.classList.add("is-success");
    emailInput.value = "";
    showToast("¡Suscripción confirmada!");
  });

  /* -------------------------------------------------------
     8. Animaciones al hacer scroll (IntersectionObserver)
     ------------------------------------------------------- */
  const revealElements = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target); // se anima una sola vez
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    // Pequeño escalonamiento visual entre tarjetas hermanas
    revealElements.forEach((el, index) => {
      el.style.transitionDelay = `${(index % 4) * 70}ms`;
      observer.observe(el);
    });
  } else {
    // Navegadores muy antiguos: mostrar todo directamente
    revealElements.forEach((el) => el.classList.add("is-visible"));
  }

  /* -------------------------------------------------------
     9. Resaltar enlace activo del menú según la sección
     ------------------------------------------------------- */
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = mainNav.querySelectorAll("a");

  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    }, { threshold: 0.35 });

    sections.forEach((section) => sectionObserver.observe(section));
  }

  /* -------------------------------------------------------
     10. Año dinámico en el footer
     ------------------------------------------------------- */
  yearEl.textContent = new Date().getFullYear();
});
