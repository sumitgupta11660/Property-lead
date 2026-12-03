"use strict";

const DEFAULT_CONTENT = Object.freeze({
  announcement: "Bookings open · Pre-launch offer · RERA approved",
  title: "Hero Homes Plots",
  tagline: "The iconic life — in Lord Krishna’s homeland.",
  description:
    "A thoughtfully planned plotted community in Vrindavan, where open green spaces, room to design your own home, and a deeply rooted sense of place come together.",
  location: "Vrindavan · Mathura · Uttar Pradesh",
  whatsapp: "919811029990",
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
  gallery: [],
  faq: [
    {
      q: "How can I get the brochure and current plot details?",
      a: "Use any enquiry button to open WhatsApp with a prefilled request. The sales team can share current information.",
    },
    {
      q: "Can I arrange a site visit?",
      a: "Yes. Choose “Book a site visit” and the WhatsApp message will include that request.",
    },
    {
      q: "Are plot sizes and prices available online?",
      a: "Availability and pricing may change. Contact the project team for current details and verify all particulars before making a decision.",
    },
  ],
});

const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
function list(value, maxItems, maxText, name) {
  if (!Array.isArray(value) || value.length > maxItems)
    throw new Error(`${name} must be a list with at most ${maxItems} items.`);
  return value.map((item) => {
    const result = text(item, maxText);
    if (!result) throw new Error(`${name} items cannot be empty.`);
    return result;
  });
}
function safeImageUrl(value) {
  const url = text(value, 1200);
  if (url.startsWith("/uploads/") && !url.includes("..")) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? url : "";
  } catch {
    return "";
  }
}
function normalizeContent(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Content must be an object.");
  const next = { ...DEFAULT_CONTENT, ...input };
  next.announcement = text(next.announcement, 180);
  next.title = text(next.title, 100);
  next.tagline = text(next.tagline, 240);
  next.description = text(next.description, 1200);
  next.location = text(next.location, 180);
  next.whatsapp = text(next.whatsapp, 20).replace(/\D/g, "");
  if (
    !next.title ||
    !next.tagline ||
    !next.description ||
    !/^\d{10,15}$/.test(next.whatsapp)
  )
    throw new Error(
      "Title, tagline, description, and a valid WhatsApp number are required.",
    );
  next.features = list(next.features, 8, 100, "Features");
  next.amenities = list(next.amenities, 16, 100, "Amenities");
  if (!Array.isArray(next.plots) || next.plots.length > 12)
    throw new Error("Plots must be a list with at most 12 entries.");
  next.plots = next.plots.map((plot) => {
    const normalized = {
      name: text(plot?.name, 100),
      detail: text(plot?.detail, 240),
      status: text(plot?.status, 100),
      intent: text(plot?.intent, 120),
    };
    if (!normalized.name || !normalized.detail)
      throw new Error("Each plot needs a name and a short description.");
    return normalized;
  });
  if (!Array.isArray(next.gallery) || next.gallery.length > 40)
    throw new Error("Gallery must contain at most 40 images.");
  next.gallery = next.gallery.map((image) => {
    const url = safeImageUrl(image?.url);
    const alt = text(image?.alt, 160);
    if (!url || !alt)
      throw new Error(
        "Each gallery image needs a secure URL and descriptive alt text.",
      );
    return { url, alt };
  });
  if (!Array.isArray(next.faq) || next.faq.length > 16)
    throw new Error("FAQ must contain at most 16 entries.");
  next.faq = next.faq.map((item) => {
    const q = text(item?.q, 240);
    const a = text(item?.a, 1200);
    if (!q || !a)
      throw new Error("Each FAQ entry needs a question and an answer.");
    return { q, a };
  });
  return next;
}

module.exports = { DEFAULT_CONTENT, normalizeContent };
