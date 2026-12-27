/* تفاعلات واجهة سيلفر ستار. لا تعتمد على app.js، وتستخدم واجهات سلة الرسمية فقط. */
(function () {
  "use strict";

  var doc = document;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function qs(selector, scope) { return (scope || doc).querySelector(selector); }
  function qsa(selector, scope) { return Array.prototype.slice.call((scope || doc).querySelectorAll(selector)); }
  function on(selector, handler, scope) {
    qsa(selector, scope).forEach(function (node) { node.addEventListener("click", function (event) { handler(node, event); }); });
  }

  /* النوافذ: القائمة والفيديو */
  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    dialog.showModal();
    doc.documentElement.classList.add("ss-locked");
  }

  function initDialogs() {
    qsa("dialog.ss-dialog").forEach(function (dialog) {
      dialog.addEventListener("click", function (event) { if (event.target === dialog) dialog.close(); });
      dialog.addEventListener("close", function () {
        doc.documentElement.classList.remove("ss-locked");
        var body = qs("[data-ss-dialog-body]", dialog);
        if (body) body.textContent = "";
      });
      on("[data-ss-dialog-close]", function () { dialog.close(); }, dialog);
    });
    on("[data-ss-menu-open]", function () { openDialog(qs("[data-ss-menu]")); });
  }

  /* لا يُنشأ عنصر الفيديو إلا بعد ضغط العميل */
  function initVideos() {
    var dialog = qs("[data-ss-dialog]");
    if (!dialog) return;
    on("[data-ss-video]", function (button) {
      var source = button.getAttribute("data-ss-video");
      if (!source) return;
      var title = button.getAttribute("data-ss-video-title") || "";
      var body = qs("[data-ss-dialog-body]", dialog);
      var video = doc.createElement("video");
      video.controls = video.autoplay = video.muted = video.playsInline = true;
      video.src = source;
      video.setAttribute("aria-label", title);
      if (button.getAttribute("data-ss-video-poster")) video.poster = button.getAttribute("data-ss-video-poster");
      video.addEventListener("error", function () {
        var note = doc.createElement("p");
        note.setAttribute("role", "status");
        note.textContent = "تعذّر تشغيل المقطع حالياً.";
        body.appendChild(note);
      }, { once: true });
      qs("[data-ss-dialog-title]", dialog).textContent = title;
      body.textContent = "";
      body.appendChild(video);
      openDialog(dialog);
    });
  }

  function initNotice() {
    var items = qsa("[data-ss-notice-item]");
    var index = 0;
    on("[data-ss-notice-step]", function (button) {
      if (!items.length) return;
      index = (index + Number(button.getAttribute("data-ss-notice-step")) + items.length) % items.length;
      items.forEach(function (item, i) { item.hidden = i !== index; });
    });
  }

  function initCurrentLinks() {
    function path(url) { return decodeURIComponent(url.pathname).replace(/\/+$/, "") || "/"; }
    qsa("[data-ss-nav-link]").forEach(function (link) {
      if (path(new URL(link.href, location.href)) === path(location)) link.setAttribute("aria-current", "page");
    });
  }

  function initHero() {
    var hero = qs("[data-ss-hero]");
    if (!hero) return;
    var slides = qsa("[data-ss-hero-slide]", hero);
    var specs = qsa("[data-ss-hero-spec]", hero);
    var picks = qsa("[data-ss-hero-pick]", hero);
    var toggle = qs("[data-ss-hero-toggle]", hero);
    if (slides.length < 2) return;
    var active = 0;
    var playing = !reduceMotion.matches;

    function show(next) {
      active = next;
      [slides, specs].forEach(function (group) {
        group.forEach(function (node, i) {
          node.classList.toggle("is-active", i === next);
          if (i === next) node.removeAttribute("aria-hidden"); else node.setAttribute("aria-hidden", "true");
        });
      });
      picks.forEach(function (node, i) { node.setAttribute("aria-pressed", String(i === next)); });
    }

    function setPlaying(value) {
      playing = value;
      if (!toggle) return;
      toggle.classList.toggle("is-paused", !value);
      toggle.setAttribute("aria-label", value ? "إيقاف التبديل التلقائي" : "تشغيل التبديل التلقائي");
    }

    picks.forEach(function (node, i) { node.addEventListener("click", function () { show(i); setPlaying(false); }); });
    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener("click", function () { setPlaying(!playing); });
    }
    setPlaying(playing);
    if (reduceMotion.addEventListener) reduceMotion.addEventListener("change", function (event) { if (event.matches) setPlaying(false); });
    window.setInterval(function () { if (playing && !doc.hidden) show((active + 1) % slides.length); }, 7000);
  }

  function initCompare() {
    qsa("[data-ss-compare]").forEach(function (box) {
      var range = qs("[data-ss-compare-range]", box);
      function sync() { box.style.setProperty("--ss-split", range.value + "%"); }
      range.addEventListener("input", sync);
      sync();
    });
  }

  function initFinder() {
    qsa("[data-ss-finder]").forEach(function (finder) {
      var steps = qsa("[data-ss-finder-step]", finder);
      var results = qsa("[data-ss-finder-result]", finder);
      var bars = qsa(".ss-finder__bars i", finder);
      var label = qs("[data-ss-finder-label]", finder);
      var answers = [];

      function render() {
        var done = answers.length >= steps.length;
        var match = answers.indexOf("large") > -1 ? "large" : "small";
        steps.forEach(function (step, i) { step.hidden = done || i !== answers.length; });
        results.forEach(function (item) { item.hidden = !done || item.getAttribute("data-ss-finder-result") !== match; });
        bars.forEach(function (bar, i) { bar.classList.toggle("is-on", i <= answers.length); });
        label.textContent = done ? "النتيجة" : "السؤال " + (answers.length + 1) + " من " + steps.length;
        var focusTarget = qs(done ? "[data-ss-finder-result]:not([hidden]) a" : "[data-ss-finder-step]:not([hidden]) button", finder);
        if (focusTarget) focusTarget.focus({ preventScroll: true });
      }

      on("[data-ss-answer]", function (button) { answers.push(button.getAttribute("data-ss-answer")); render(); }, finder);
      on("[data-ss-finder-back]", function () { answers.pop(); render(); }, finder);
      on("[data-ss-finder-reset]", function () { answers = []; render(); }, finder);
    });
  }

  function initGallery() {
    var main = qs("[data-ss-main-image]");
    var thumbs = qsa("[data-ss-thumb]");
    if (!main || thumbs.length < 2) return;
    var index = 0;
    function show(next) {
      index = (next + thumbs.length) % thumbs.length;
      main.src = thumbs[index].getAttribute("data-ss-thumb");
      thumbs.forEach(function (thumb, i) { thumb.setAttribute("aria-pressed", String(i === index)); });
    }
    thumbs.forEach(function (thumb, i) { thumb.addEventListener("click", function () { show(i); }); });
    on("[data-ss-gallery]", function (button) { show(index + Number(button.getAttribute("data-ss-gallery"))); });
    var startX = 0;
    main.addEventListener("touchstart", function (event) { startX = event.touches[0].clientX; }, { passive: true });
    main.addEventListener("touchend", function (event) {
      var delta = event.changedTouches[0].clientX - startX;
      if (Math.abs(delta) > 46) show(index + (delta > 0 ? 1 : -1));
    });
  }

  function initStickyBuy() {
    var bar = qs("[data-ss-sticky-buy]");
    var form = qs("[data-ss-product-form]");
    if (!bar || !form) return;
    doc.body.classList.add("ss-has-sticky-buy");
    /* نفس نموذج المنتج: الخيارات المطلوبة تُراجع قبل الإضافة */
    on("[data-ss-sticky-add]", function () {
      if (form.requestSubmit) form.requestSubmit(); else qs("[data-ss-add]", form).click();
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        bar.classList.toggle("is-hidden", entries[0].isIntersecting);
      }).observe(qs(".ss-pdp__buy", form) || form);
    }
  }

  function initListing() {
    on("[data-ss-filters-toggle]", function (button) {
      var open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      qs("#ss-filters").classList.toggle("is-open", open);
    });
    var sort = qs("[data-ss-sort]");
    var list = qs(".ss-listing salla-products-list");
    if (!sort) return;
    sort.addEventListener("change", function () {
      if (/^(https?:|\/|\?)/.test(sort.value)) { window.location.href = sort.value; return; }
      var url = new URL(location.href);
      url.searchParams.set("sort", sort.value);
      history.replaceState(null, "", url);
      if (list && typeof list.reload === "function") { list.sortBy = sort.value; list.reload(); } else { location.reload(); }
    });
  }

  /* صور بطاقات سلة تصل بـ data-src وتحتاج من يحمّلها إن لم يوفّر المتجر أداة تحميل */
  function initLazyImages() {
    function load(nodes) {
      Array.prototype.forEach.call(nodes || qsa("img.lazy[data-src]"), function (img) {
        if (!img.getAttribute || !img.getAttribute("data-src")) return;
        img.loading = "lazy";
        img.src = img.getAttribute("data-src");
        img.removeAttribute("data-src");
        img.classList.add("loaded");
      });
    }
    if (!doc.lazyLoadInstance) doc.lazyLoadInstance = { update: load };
    load();
  }

  function setMoney(node, value) { node.innerHTML = window.salla.money(value); }

  function currentPrice(product) {
    return product.is_on_sale && product.sale_price ? product.sale_price : product.price;
  }

  /* الأسعار والتوفر من سلة في طلب واحد. عند الفشل يبقى السعر مخفياً ويبقى رابط المنتج */
  function loadProducts() {
    var prices = qsa("[data-ss-price]");
    var pairs = qsa("[data-ss-pair]");
    var ids = {};
    prices.forEach(function (node) { ids[node.getAttribute("data-ss-price")] = true; });
    pairs.forEach(function (node) { node.getAttribute("data-ss-pair").split(",").forEach(function (id) { ids[id.trim()] = true; }); });
    var list = Object.keys(ids).filter(function (id) { return /^\d+$/.test(id); });
    if (!list.length) return;

    window.salla.product.fetch({ source: "selected", source_value: list, limit: list.length }).then(function (response) {
      var found = {};
      (response.data || []).forEach(function (product) { found[product.id] = product; });
      prices.forEach(function (node) {
        var product = found[node.getAttribute("data-ss-price")];
        var price = product && currentPrice(product);
        if (!price) return;
        setMoney(node, price);
        node.hidden = false;
      });
      qsa("[data-ss-product-link]").forEach(function (link) {
        var product = found[link.getAttribute("data-ss-product-link")];
        if (product && product.url) link.href = product.url;
      });
      pairs.forEach(function (section) {
        section.hidden = !section.getAttribute("data-ss-pair").split(",").every(function (id) {
          var product = found[id.trim()];
          return product && product.is_available !== false && !product.is_out_of_stock;
        });
      });
    }).catch(function () { /* الواجهة تبقى صالحة دون السعر */ });
  }

  function initProductPrice() {
    var form = qs("[data-ss-product-form]");
    if (!form) return;
    form.addEventListener("change", function () {
      if (form.checkValidity()) window.salla.product.getPrice(new FormData(form));
    });
    window.salla.event.product.onPriceUpdated(function (response) {
      var data = response.data;
      qsa("[data-ss-product-price]").forEach(function (node) { setMoney(node, data.price); });
      var before = qs("[data-ss-product-before]");
      if (before) {
        before.hidden = !(data.has_sale_price && data.regular_price > data.price);
        setMoney(before, data.regular_price);
      }
    });
  }

  function initCart() {
    var salla = window.salla;
    if (!qs("[data-ss-cart-item]")) return;

    on("[data-ss-cart-remove]", function (button) {
      var id = button.getAttribute("data-ss-cart-remove");
      button.disabled = true;
      salla.cart.deleteItem(id).then(function () {
        var row = qs('[data-ss-cart-item="' + id + '"]');
        if (row) row.remove();
        if (!qs("[data-ss-cart-item]")) location.reload();
      }).catch(function () { button.disabled = false; });
    });

    on("[data-ss-checkout]", function () {
      var valid = qsa("[data-ss-cart-item]").every(function (form) { return form.reportValidity(); });
      if (valid) salla.cart.submit();
    });

    salla.event.cart.onUpdated(function (cart) {
      if (!cart.count) { location.reload(); return; }
      (cart.items || []).forEach(function (item) {
        var total = qs('[data-ss-cart-item="' + item.id + '"] [data-ss-item-total]');
        var offers = item.detailed_offers && item.detailed_offers.length;
        if (total) setMoney(total, offers ? item.total_special_price : item.total);
      });
      setMoney(qs("[data-ss-cart-subtotal]"), cart.sub_total);
      setMoney(qs("[data-ss-cart-total]"), cart.total);
      var discount = cart.total_discount || cart.discount || 0;
      qs("[data-ss-cart-discount-row]").hidden = !discount;
      setMoney(qs("[data-ss-cart-discount]"), discount);
      var bar = cart.free_shipping_bar;
      var box = qs("[data-ss-free-shipping]");
      box.hidden = !bar;
      if (bar) {
        qs("progress", box).value = bar.percent;
        qs("[data-ss-free-shipping-text]", box).innerHTML = bar.has_free_shipping
          ? "بلغت حد الشحن المجاني"
          : "تبقّى " + salla.money(bar.remaining) + " للشحن المجاني";
      }
    });
  }

  function initNotifier() {
    var salla = window.salla;
    if (!salla.notify || !salla.notify.setNotifier) return;
    var toast = doc.createElement("div");
    var timer;
    toast.className = "ss-toast";
    toast.setAttribute("role", "status");
    doc.body.appendChild(toast);
    salla.notify.setNotifier(function (message, type) {
      var text = message && typeof message === "object" ? message.text || message.title || "" : message;
      if (!text) return;
      toast.textContent = String(text).replace(/<[^>]*>/g, "");
      toast.className = "ss-toast is-visible" + (type === "error" ? " is-error" : "");
      clearTimeout(timer);
      timer = setTimeout(function () { toast.classList.remove("is-visible"); }, 3500);
    });
  }

  function initSalla() {
    on("[data-ss-search]", function () { window.salla.event.dispatch("search::open"); });
    on("[data-ss-login]", function () { window.salla.event.dispatch("login::open"); });
    [initNotifier, initLazyImages, loadProducts, initProductPrice, initCart].forEach(function (init) {
      try { init(); } catch (error) { console.error("silverstar:", error); }
    });
  }

  /* مكتبة سلة تُحقن من خطافات المنصة وقد تصل بعد هذا الملف */
  function waitForSalla(tries) {
    if (window.salla && window.salla.onReady) { window.salla.onReady(initSalla); return; }
    if (tries < 300) setTimeout(function () { waitForSalla(tries + 1); }, 100);
  }

  function start() {
    [initDialogs, initVideos, initNotice, initCurrentLinks, initHero, initCompare, initFinder, initGallery, initStickyBuy, initListing].forEach(function (init) {
      try { init(); } catch (error) { console.error("silverstar:", error); }
    });
    waitForSalla(0);
  }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
