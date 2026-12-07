/*
 * Qp Digital — live website content loader.
 * Add to a client's site:
 *   <script src="https://YOUR-QP-DOMAIN/qp-site.js" data-site="client-id" defer></script>
 * Attributes:
 *   data-qp="key"                 -> element text
 *   data-qp-src="key"             -> src (images)
 *   data-qp-href="key" [data-qp-prefix="tel:"] -> href
 *   data-qp-show="key"            -> hidden when the field is empty
 *   data-qp-announcement          -> banner, hidden when no announcement
 *   data-qp-products + <template> -> one clone per product; inside use data-qp-p="name|price|description|image|category|availability"
 *   <form data-qp-enquiry>        -> posts name/email/phone/message/subject to Qp Digital
 */
(function () {
  var script = document.currentScript;
  if (!script) return;
  var slug = script.getAttribute("data-site");
  if (!slug) return;
  var origin = new URL(script.src, location.href).origin;
  var api = origin + "/api/sites/" + encodeURIComponent(slug);

  function safeUrl(v, allowed) {
    try {
      var u = new URL(v, location.href);
      return allowed.indexOf(u.protocol) !== -1 ? v : "";
    } catch (e) { return ""; }
  }
  function each(sel, root, fn) {
    Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn);
  }

  function apply(data) {
    var c = data.content || {};
    each("[data-qp]", null, function (el) {
      var v = c[el.getAttribute("data-qp")];
      if (v) el.textContent = v;
    });
    each("[data-qp-src]", null, function (el) {
      var v = c[el.getAttribute("data-qp-src")];
      if (v && safeUrl(v, ["https:", "http:"])) el.setAttribute("src", v);
    });
    each("[data-qp-href]", null, function (el) {
      var v = c[el.getAttribute("data-qp-href")];
      if (!v) return;
      var prefix = el.getAttribute("data-qp-prefix") || "";
      var href = prefix + (prefix === "tel:" || prefix.indexOf("wa.me") !== -1 ? v.replace(/[^\d+]/g, "") : v);
      if (safeUrl(href, ["https:", "http:", "tel:", "mailto:"])) el.setAttribute("href", href);
    });
    each("[data-qp-show]", null, function (el) {
      el.hidden = !c[el.getAttribute("data-qp-show")];
    });
    each("[data-qp-announcement]", null, function (el) {
      var text = c.announcement;
      el.hidden = !text;
      if (!text) return;
      var link = c.announcement_link && safeUrl(c.announcement_link, ["https:", "http:"]);
      el.textContent = "";
      if (link) {
        var a = document.createElement("a");
        a.href = link; a.textContent = text; el.appendChild(a);
      } else { el.textContent = text; }
    });
    if (c.seo_title) document.title = c.seo_title;
    if (c.seo_description) {
      var m = document.querySelector('meta[name="description"]');
      if (!m) { m = document.createElement("meta"); m.name = "description"; document.head.appendChild(m); }
      m.content = c.seo_description;
    }

    each("[data-qp-products]", null, function (box) {
      var tpl = box.querySelector("template");
      if (!tpl) return;
      Array.prototype.forEach.call(box.querySelectorAll("[data-qp-item]"), function (n) { n.remove(); });
      (data.products || []).forEach(function (p) {
        var frag = tpl.content.cloneNode(true);
        var root = frag.firstElementChild;
        if (root) { root.setAttribute("data-qp-item", ""); root.setAttribute("data-availability", p.availability); }
        each("[data-qp-p]", frag, function (el) {
          var key = el.getAttribute("data-qp-p");
          if (key === "image") {
            if (p.image && safeUrl(p.image, ["https:", "http:"])) el.setAttribute("src", p.image); else el.hidden = true;
          } else if (key === "price") {
            el.textContent = p.price_label || "";
          } else if (key === "availability") {
            el.textContent = { in_stock: "In stock", low_stock: "Low stock", out_of_stock: "Out of stock" }[p.availability] || "";
          } else {
            el.textContent = p[key] || "";
          }
        });
        box.appendChild(frag);
      });
      box.dispatchEvent(new CustomEvent("qp:products", { bubbles: true, detail: data.products }));
    });
    document.dispatchEvent(new CustomEvent("qp:loaded", { detail: data }));
  }

  fetch(api + "/content").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (d) apply(d);
  }).catch(function () { /* keep the site's built-in content */ });

  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!form || !form.hasAttribute || !form.hasAttribute("data-qp-enquiry")) return;
    e.preventDefault();
    var body = {};
    new FormData(form).forEach(function (v, k) { body[k] = v; });
    var btn = form.querySelector('[type="submit"]');
    if (btn) btn.disabled = true;
    fetch(api + "/enquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        form.dispatchEvent(new CustomEvent(res.ok ? "qp:sent" : "qp:error", { bubbles: true, detail: res.j }));
        if (res.ok) form.reset();
        var note = form.querySelector("[data-qp-status]");
        if (note) note.textContent = res.ok ? "Thanks — we'll be in touch shortly." : (res.j.error || "Something went wrong.");
      })
      .catch(function () {
        var note = form.querySelector("[data-qp-status]");
        if (note) note.textContent = "Couldn't send — please call us instead.";
      })
      .then(function () { if (btn) btn.disabled = false; });
  });
})();
