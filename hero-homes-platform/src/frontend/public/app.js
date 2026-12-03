const sampleGallery = [
  ["photo-1600607687939-ce8a6c25118c", "A welcoming modern home"],
  ["photo-1600566753086-00f18fb6b3ea", "A garden terrace"],
  ["photo-1600607687920-4e2a09cf159d", "Contemporary architecture"],
  ["photo-1600210492486-724fe5c67fb0", "A considered living space"],
  ["photo-1600566753190-17f0baa2a6c3", "Natural materials and warm light"],
  ["photo-1600607687939-ce8a6c25118c", "A place for the everyday"],
];
let galleryItems = [];
let whatsappNumber = "919811029990";
const $ = (s, root = document) => root.querySelector(s);
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function toast(message) {
  const el = $(".toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
function waLink(intent, number) {
  const text = `Hi, I'm interested in Hero Homes Plots in Vrindavan${intent && intent !== "general enquiry" ? ` — please share ${intent}` : ""}.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
function renderGallery(items) {
  galleryItems = (
    items?.length
      ? items
      : sampleGallery.map(([id, alt]) => ({
          url: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=82`,
          alt,
        }))
  ).slice(0, 12);
  $("#gallery-grid").innerHTML = galleryItems
    .map(
      (image, i) =>
        `<button class="gallery-tile" data-image-index="${i}" aria-label="View image: ${esc(image.alt || `Project view ${i + 1}`)}"><img src="${esc(image.url)}" alt="${esc(image.alt || `Project view ${i + 1}`)}" loading="lazy"><span>0${i + 1} — ${esc(image.alt || "A sense of place")}</span></button>`,
    )
    .join("");
}
function render(content) {
  whatsappNumber = content.whatsapp || whatsappNumber;
  $("#announcement").textContent = content.announcement;
  $("#hero-title").innerHTML =
    `${esc(content.title).replace(/\s+Plots\b/i, " <em>Plots</em>")}`;
  $("#hero-tagline").textContent = content.tagline;
  $("#project-description").textContent = content.description;
  $("#footer-location").textContent = content.location;
  $("#hero-features").innerHTML = content.features
    .map((x) => `<span>${esc(x)}</span>`)
    .join("");
  $("#plot-grid").innerHTML = content.plots
    .map(
      (plot, i) =>
        `<article class="plot-card"><span class="plot-number">0${i + 1} / PLOT COLLECTION</span><span class="plot-icon" aria-hidden="true">${["⌂", "⌘", "✳"][i % 3]}</span><h3>${esc(plot.name)}</h3><p>${esc(plot.detail)}</p><span class="plot-status">${esc(plot.status)}</span><a class="text-link" data-wa="${esc(plot.intent || plot.name)}" href="#visit">Ask about this plot <span>↗</span></a></article>`,
    )
    .join("");
  $("#amenity-list").innerHTML = content.amenities
    .map((x, i) => `<div class="amenity"><span>0${i + 1}</span>${esc(x)}</div>`)
    .join("");
  $("#faq-list").innerHTML = content.faq
    .map(
      (item, i) =>
        `<div class="faq-item"><button class="faq-question" aria-expanded="${i === 0}" aria-controls="faq-answer-${i}">${esc(item.q)}<span>+</span></button><div class="faq-answer" id="faq-answer-${i}" ${i ? "hidden" : ""}>${esc(item.a)}</div></div>`,
    )
    .join("");
  renderGallery(content.gallery);
  document.title = `${content.title} · Vrindavan`;
}
async function init() {
  $("#year").textContent = new Date().getFullYear();
  try {
    render(await (await fetch("/api/content")).json());
  } catch {
    render({
      announcement: "Bookings open · Pre-launch offer · RERA approved",
      title: "Hero Homes Plots",
      tagline: "The iconic life — in Lord Krishna’s homeland.",
      description: $("#project-description").textContent,
      location: "Vrindavan · Mathura · Uttar Pradesh",
      features: [
        "Freehold residential plots",
        "Customisable sizes",
        "80% open spaces",
      ],
      plots: [
        {
          name: "Garden Plots",
          detail: "A considered canvas for your villa",
          status: "Sizes on request",
          intent: "Garden Plot",
        },
        {
          name: "Estate Plots",
          detail: "Space for a home that grows with you",
          status: "Sizes on request",
          intent: "Estate Plot",
        },
        {
          name: "Signature Plots",
          detail: "A distinctive setting for a duplex villa",
          status: "Sizes on request",
          intent: "Signature Plot",
        },
      ],
      amenities: [
        "Grand clubhouse",
        "Resort-style pool",
        "Temple complex",
        "Sports arena",
        "Wellness & yoga",
        "Kids’ and senior zones",
        "Open green spaces",
        "24×7 security",
      ],
      faq: [
        {
          q: "How can I get the brochure and current plot details?",
          a: "Use an enquiry button to contact the project team.",
        },
      ],
    });
  }
  document.querySelectorAll("[data-wa]").forEach((link) => {
    link.href = waLink(link.dataset.wa, whatsappNumber);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });
  const menu = $(".main-nav"),
    menuButton = $(".menu-toggle");
  menuButton.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute(
      "aria-label",
      open ? "Close navigation" : "Open navigation",
    );
    menuButton.textContent = open ? "×" : "☰";
  });
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      menu.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.textContent = "☰";
    }
  });
  document.addEventListener("click", (e) => {
    const q = e.target.closest(".faq-question");
    if (!q) return;
    const willOpen = q.getAttribute("aria-expanded") !== "true";
    document.querySelectorAll(".faq-question").forEach((b) => {
      b.setAttribute("aria-expanded", "false");
      $(b.getAttribute("aria-controls")).hidden = true;
    });
    if (willOpen) {
      q.setAttribute("aria-expanded", "true");
      $(q.getAttribute("aria-controls")).hidden = false;
    }
  });
  document.addEventListener("click", (e) => {
    const go = e.target.closest('.js-enquire, [href="#enquire"]');
    if (!go) return;
    e.preventDefault();
    $("#visit").scrollIntoView({ behavior: "smooth" });
    setTimeout(
      () => $('input[name="name"]').focus({ preventScroll: true }),
      500,
    );
  });
  $("#visit-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const button = $('button[type="submit"]', form);
    const feedback = $(".form-feedback", form);
    button.disabled = true;
    button.textContent = "Sending…";
    feedback.textContent = "";
    const data = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, source: location.href }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Please try again.");
      feedback.textContent =
        "Thank you. Your request is saved. You can also message the team on WhatsApp.";
      feedback.insertAdjacentHTML(
        "beforeend",
        ` <a class="text-link" target="_blank" rel="noopener" href="${waLink(data.intent, whatsappNumber)}">Continue on WhatsApp ↗</a>`,
      );
      form.reset();
    } catch (error) {
      feedback.textContent = `${error.message} You can reach the team directly on WhatsApp.`;
    } finally {
      button.disabled = false;
      button.innerHTML = "Request a call back <span>↗</span>";
    }
  });
  const dialog = $("#lightbox");
  let activeImage = 0;
  function showImage(i) {
    activeImage = (i + galleryItems.length) % galleryItems.length;
    const image = galleryItems[activeImage];
    $("img", dialog).src = image.url;
    $("img", dialog).alt = image.alt || "";
    $("p", dialog).textContent = image.alt || `Project view ${activeImage + 1}`;
  }
  $("#gallery-grid").addEventListener("click", (e) => {
    const tile = e.target.closest("[data-image-index]");
    if (!tile) return;
    showImage(Number(tile.dataset.imageIndex));
    dialog.showModal();
  });
  $(".lightbox-close").addEventListener("click", () => dialog.close());
  $(".lightbox-prev").addEventListener("click", () =>
    showImage(activeImage - 1),
  );
  $(".lightbox-next").addEventListener("click", () =>
    showImage(activeImage + 1),
  );
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  let touchX = 0;
  dialog.addEventListener(
    "touchstart",
    (e) => {
      touchX = e.changedTouches[0].screenX;
    },
    { passive: true },
  );
  dialog.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].screenX - touchX;
      if (Math.abs(dx) > 55) showImage(activeImage + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );
  document.addEventListener("keydown", (e) => {
    if (!dialog.open) return;
    if (e.key === "ArrowRight") showImage(activeImage + 1);
    if (e.key === "ArrowLeft") showImage(activeImage - 1);
  });
  const reveal = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          reveal.unobserve(entry.target);
        }
      }),
    { threshold: 0.08 },
  );
  document
    .querySelectorAll(
      ".story-copy,.story-image,.plot-card,.amenity,.tour-grid>div,.location-copy,.gallery-tile,.visit-form,.faq-item",
    )
    .forEach((el) => {
      el.classList.add("reveal");
      reveal.observe(el);
    });
}
init();
