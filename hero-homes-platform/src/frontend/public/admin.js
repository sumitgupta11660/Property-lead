const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let me = null,
  content = null,
  users = [],
  leads = [];
async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  const data = response.status === 204 ? {} : await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
function toast(message) {
  const t = $(".toast");
  if (!t) return;
  t.textContent = message;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2600);
}
function message(form, text, good = false) {
  const m = $(".admin-message", form);
  if (m) {
    m.textContent = text;
    m.style.color = good ? "#3d7657" : "";
  }
}
async function start() {
  try {
    const data = await api("/api/me");
    me = data.user;
    if (me) showDashboard();
  } catch {}
}
function showDashboard() {
  $("#login-panel").hidden = true;
  $("#dashboard").hidden = false;
  $("#user-name").textContent = `${me.name.split(" ")[0]}.`;
  if (me.role !== "admin") $$("[data-admin-only]").forEach((el) => el.remove());
  loadContent();
  if (me.role === "admin") {
    loadLeads();
    loadUsers();
  }
}
function setTab(name) {
  $$(".dash-nav button").forEach((b) =>
    b.classList.toggle("active", b.dataset.tab === name),
  );
  $$(".dash-tab").forEach((p) =>
    p.classList.toggle("active", p.id === `tab-${name}`),
  );
  if (name === "enquiries") loadLeads();
  if (name === "team") loadUsers();
  if (name === "content" || name === "gallery") loadContent();
}
$(".dash-nav").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tab]");
  if (b) setTab(b.dataset.tab);
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-jump]");
  if (b) setTab(b.dataset.jump);
});
$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const button = $('button[type="submit"]', form);
  button.disabled = true;
  message(form, "Signing in…");
  try {
    const result = await api("/api/login", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    me = result.user;
    showDashboard();
  } catch (err) {
    message(form, err.message);
  } finally {
    button.disabled = false;
  }
});
$("#logout").addEventListener("click", async () => {
  try {
    await api("/api/logout", { method: "POST", body: "{}" });
    location.reload();
  } catch (e) {
    toast(e.message);
  }
});
async function loadContent() {
  try {
    content = await api("/api/content");
    const f = $("#content-form");
    for (const key of [
      "announcement",
      "title",
      "tagline",
      "description",
      "location",
      "whatsapp",
    ])
      f.elements[key].value = content[key] || "";
    f.elements.features.value = (content.features || []).join("\n");
    f.elements.amenities.value = (content.amenities || []).join("\n");
    $("#plot-editor").innerHTML = (content.plots || [])
      .map(
        (p, i) =>
          `<div class="plot-editor-card"><b>Plot collection ${i + 1}</b><label>Name<input data-plot="name" data-index="${i}" value="${esc(p.name)}"></label><label>Short description<input data-plot="detail" data-index="${i}" value="${esc(p.detail)}"></label><label>Availability note<input data-plot="status" data-index="${i}" value="${esc(p.status)}"></label><label>Enquiry topic<input data-plot="intent" data-index="${i}" value="${esc(p.intent)}"></label></div>`,
      )
      .join("");
    $("#faq-editor").innerHTML = (content.faq || [])
      .map(
        (item, i) =>
          `<div class="plot-editor-card"><b>Answer ${i + 1}</b><label>Question<input data-faq="q" data-index="${i}" value="${esc(item.q)}"></label><label>Answer<textarea data-faq="a" data-index="${i}" rows="3">${esc(item.a)}</textarea></label></div>`,
      )
      .join("");
    renderGallery();
  } catch (err) {
    toast(err.message);
  }
}
function collectContent() {
  const f = $("#content-form");
  const data = { ...content };
  for (const k of [
    "announcement",
    "title",
    "tagline",
    "description",
    "location",
    "whatsapp",
  ])
    data[k] = f.elements[k].value.trim();
  data.features = f.elements.features.value
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  data.amenities = f.elements.amenities.value
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  data.plots = (data.plots || []).map((p, i) => ({
    ...p,
    ...Object.fromEntries(
      $$(`[data-plot][data-index="${i}"]`).map((el) => [
        el.dataset.plot,
        el.value.trim(),
      ]),
    ),
  }));
  data.faq = (data.faq || []).map((item, i) => ({
    ...item,
    ...Object.fromEntries(
      $$(`[data-faq][data-index="${i}"]`).map((el) => [
        el.dataset.faq,
        el.value.trim(),
      ]),
    ),
  }));
  data.gallery = galleryDraft;
  return data;
}
$("#content-form").addEventListener("submit", saveContent);
$("#save-content").addEventListener("click", saveContent);
async function saveContent(e) {
  e?.preventDefault();
  const button = $("#save-content");
  button.disabled = true;
  try {
    content = await api("/api/admin/content", {
      method: "PUT",
      body: JSON.stringify(collectContent()),
    });
    message($("#content-form"), "Saved and published.", true);
    toast("Website content updated.");
    setTimeout(() => message($("#content-form"), ""), 3000);
    renderGallery();
  } catch (err) {
    message($("#content-form"), err.message);
  } finally {
    button.disabled = false;
  }
}
$("#save-gallery").addEventListener("click", async () => {
  const button = $("#save-gallery");
  button.disabled = true;
  try {
    content.gallery = galleryDraft;
    content = await api("/api/admin/content", {
      method: "PUT",
      body: JSON.stringify(content),
    });
    $("#gallery-message").textContent = "Gallery saved and published.";
    $("#gallery-message").style.color = "#3d7657";
    toast("Gallery updated.");
  } catch (err) {
    $("#gallery-message").textContent = err.message;
  } finally {
    button.disabled = false;
  }
});
let galleryDraft = [];
function renderGallery() {
  galleryDraft = (content?.gallery || []).map((x) => ({ ...x }));
  const root = $("#admin-gallery");
  if (!root) return;
  root.innerHTML = galleryDraft.length
    ? galleryDraft
        .map(
          (img, i) =>
            `<article class="admin-gallery-card"><img src="${esc(img.url)}" alt="${esc(img.alt)}"><button type="button" data-remove-image="${i}" aria-label="Remove image">×</button><input data-image-alt="${i}" value="${esc(img.alt)}" aria-label="Image description" placeholder="Describe this image"></article>`,
        )
        .join("")
    : '<div class="empty-state" style="grid-column:1/-1"><span>▧</span><h3>Your gallery is ready for a new view.</h3><p>Add approved project images to bring the page to life.</p></div>';
}
$("#admin-gallery").addEventListener("input", (e) => {
  if (e.target.matches("[data-image-alt]"))
    galleryDraft[Number(e.target.dataset.imageAlt)].alt = e.target.value;
});
$("#admin-gallery").addEventListener("click", (e) => {
  const b = e.target.closest("[data-remove-image]");
  if (b) {
    galleryDraft.splice(Number(b.dataset.removeImage), 1);
    renderGallery();
  }
});
$("#image-upload").addEventListener("change", async (e) => {
  const input = e.currentTarget;
  const files = [...input.files];
  if (!files.length) return;
  for (const file of files) {
    if (file.size > 5 * 1024 * 1024) {
      toast(`${file.name} is over 5 MB.`);
      continue;
    }
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const image = await api("/api/admin/upload", {
        method: "POST",
        body: JSON.stringify({
          data: dataUrl,
          alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
        }),
      });
      galleryDraft.push(image);
    } catch (err) {
      toast(`${file.name}: ${err.message}`);
    }
  }
  renderGallery();
  input.value = "";
  toast("Images uploaded. Save changes to publish them.");
});
async function loadLeads() {
  try {
    leads = await api("/api/admin/leads");
    $("#lead-count").textContent = leads.filter(
      (x) => x.status === "new",
    ).length;
    $("#enquiry-total").textContent = leads.length;
    $("#lead-empty").hidden = leads.length > 0;
    $("#lead-table").innerHTML = leads
      .map(
        (x) =>
          `<tr><td><b>${esc(x.name)}</b><small>${esc(x.phone)}${x.email ? ` · ${esc(x.email)}` : ""}</small>${x.message ? `<small>${esc(x.message)}</small>` : ""}</td><td>${esc(x.intent)}</td><td>${new Date(x.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</td><td><select class="status-select" data-lead-status="${esc(x.id)}" aria-label="Follow-up status for ${esc(x.name)}">${["new", "contacted", "qualified", "closed"].map((s) => `<option ${s === x.status ? "selected" : ""} value="${s}">${s[0].toUpperCase() + s.slice(1)}</option>`).join("")}</select></td></tr>`,
      )
      .join("");
  } catch (err) {
    if (err.message !== "Sign in to continue.") toast(err.message);
  }
}
$("#lead-table").addEventListener("change", async (e) => {
  if (!e.target.matches("[data-lead-status]")) return;
  try {
    await api(
      `/api/admin/leads/${encodeURIComponent(e.target.dataset.leadStatus)}`,
      { method: "PATCH", body: JSON.stringify({ status: e.target.value }) },
    );
    toast("Follow-up status saved.");
  } catch (err) {
    toast(err.message);
  }
});
$("#export-leads").addEventListener("click", () => {
  const headers = [
    "Name",
    "Phone",
    "Email",
    "Interest",
    "Message",
    "Status",
    "Received",
  ];
  const rows = leads.map((x) => [
    x.name,
    x.phone,
    x.email,
    x.intent,
    x.message,
    x.status,
    x.createdAt,
  ]);
  const csv = [headers, ...rows]
    .map((row) =>
      row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = `hero-homes-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
});
async function loadUsers() {
  try {
    users = await api("/api/admin/users");
    $("#team-list").innerHTML =
      users
        .map(
          (u) =>
            `<div class="team-list-row"><span class="team-avatar">${esc(u.name[0]?.toUpperCase() || "H")}</span><span class="team-person"><b>${esc(u.name)}</b><small>${esc(u.email)}</small></span><span class="role-pill">${esc(u.role)}</span>${u.id !== me.id ? `<button class="team-remove" data-remove-user="${esc(u.id)}" aria-label="Remove ${esc(u.name)}">×</button>` : ""}</div>`,
        )
        .join("") || "<p>No team members yet.</p>";
  } catch (e) {
    toast(e.message);
  }
}
$("#team-list").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-remove-user]");
  if (!b) return;
  if (!confirm("Remove this person’s access?")) return;
  try {
    await api(`/api/admin/users/${encodeURIComponent(b.dataset.removeUser)}`, {
      method: "DELETE",
    });
    await loadUsers();
    toast("Access removed.");
  } catch (err) {
    toast(err.message);
  }
});
$("#user-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const button = $('button[type="submit"]', f);
  button.disabled = true;
  try {
    await api("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(new FormData(f))),
    });
    f.reset();
    message(f, "Teammate added.", true);
    await loadUsers();
  } catch (err) {
    message(f, err.message);
  } finally {
    button.disabled = false;
  }
});
start();
