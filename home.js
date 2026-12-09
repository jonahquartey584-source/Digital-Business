/* Qp Digital home: smooth scroll-driven examples (GSAP ScrollTrigger). */
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Hero preview: plays while visible.
  var hv = document.getElementById("heroVideo");
  if (hv) {
    if (reduce) { hv.removeAttribute("loop"); }
    else if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { e[0].isIntersecting ? hv.play().catch(function () {}) : hv.pause(); }, { threshold: 0.2 }).observe(hv);
    } else hv.play().catch(function () {});
  }

  if (reduce || !window.gsap || !window.ScrollTrigger) {
    // No scroll scrubbing: let the examples simply play when seen.
    document.querySelectorAll("video[data-scrub]").forEach(function (v) { v.setAttribute("controls", ""); });
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  document.querySelectorAll("[data-work]").forEach(function (stage) {
    var video = stage.querySelector("video[data-scrub]");
    var meter = stage.querySelector(".work__meter span");
    var text = stage.querySelector(".work__text");
    var target = 0, cur = 0, ready = false, raf = 0;
    function ensure() { if (video.readyState < 1) video.load(); }
    video.addEventListener("loadedmetadata", function () { ready = true; tick(); });
    video.addEventListener("canplay", function () { ready = true; });
    ensure();

    function tick() {
      raf = 0;
      if (!ready || !video.duration) return;
      cur += (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.0006) cur = target;
      var t = cur * (video.duration - 0.05);
      if (Math.abs(video.currentTime - t) > 0.012) { try { video.currentTime = t; } catch (e) {} }
      if (meter) meter.style.width = (cur * 100).toFixed(1) + "%";
      if (cur !== target) raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(tick); }

    ScrollTrigger.create({
      trigger: stage, start: "top top+=72", end: "bottom bottom", invalidateOnRefresh: true,
      onUpdate: function (self) { target = self.progress; kick(); },
      onRefresh: function (self) { target = self.progress; kick(); }
    });
    gsap.from(text.children, { y: 28, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: stage, start: "top 75%", once: true } });
    gsap.from(stage.querySelector(".frame"), { y: 50, opacity: 0, scale: 0.97, duration: 1, ease: "power3.out", scrollTrigger: { trigger: stage, start: "top 75%", once: true } });
  });

  // Services cards: a soft staggered rise as they enter.
  gsap.utils.toArray(".service-card, .step").forEach(function (el, i) {
    el.removeAttribute("data-reveal");
    gsap.fromTo(el, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", delay: (i % 4) * 0.06, scrollTrigger: { trigger: el, start: "top 90%", once: true } });
  });
})();
