import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const $ = (selector) => document.querySelector(selector);
const starterHtml = (name) => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(name)}</title>
<style>body{font-family:Arial,sans-serif;margin:0;background:#f4f7fb;color:#17283d}header{background:#092b52;color:white;padding:48px 8%}main{max-width:900px;margin:45px auto;padding:0 20px}h1{font-size:clamp(30px,6vw,52px);margin:0 0 12px}p{line-height:1.7}a{display:inline-block;background:#1769a8;color:white;padding:12px 18px;text-decoration:none;border-radius:5px}</style></head>
<body><header><h1>Welcome to ${escapeHtml(name)}</h1><p>Your new website starts here.</p></header><main><h2>Build something great</h2><p>Replace this text with your own content. You can edit the HTML in your MENTOR ONLINE TECH workspace.</p><a href="#contact">Get in touch</a><h2 id="contact">Contact</h2><p>Add your contact details here.</p></main></body></html>`;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}

let supabase;
let currentUser;
let activeProject;
let activePath;

async function startDashboard() {
  const response = await fetch("/api/config", { cache: "no-store" });
  if (!response.ok) throw new Error("Supabase configuration is missing. Please contact support.");
  const config = await response.json();
  supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) { window.location.replace("/account"); return; }
  currentUser = data.user;
  $(".workspace-head h1").textContent = `Welcome, ${currentUser.user_metadata?.full_name || currentUser.email || "Customer"}`;
  $(".workspace-head p").textContent = "Your websites, domains and account details in one place.";
  $("#profileEmail").value = currentUser.email || "";
  $("#signOutLink").addEventListener("click", async (event) => {
    event.preventDefault();
    await supabase.auth.signOut();
    window.location.replace("/account");
  });
  $("#newProjectBtn").addEventListener("click", openCreateModal);
  $("#closeProjectModal").addEventListener("click", closeCreateModal);
  $("#newProjectModal").addEventListener("click", (event) => { if (event.target.id === "newProjectModal") closeCreateModal(); });
  $("#newProjectForm").addEventListener("submit", createProject);
  $("#backToProjects").addEventListener("click", closeBuilder);
  $("#previewBtn").addEventListener("click", renderPreview);
  $("#saveProjectBtn").addEventListener("click", saveProjectFile);
  $("#domainRequestForm").addEventListener("submit", submitDomainRequest);
  $("#profileForm").addEventListener("submit", saveProfile);
  $("#refreshNotifications").addEventListener("click", loadNotifications);
  await Promise.all([loadProjects(), loadDomainOrders(), loadProfile(), loadNotifications()]);
  $("#dashboardNotice").textContent = "Welcome! Your workspace is ready. You can manage your projects, domain requests and account details here.";
  document.body.style.visibility = "visible";
}

function openCreateModal() { $("#newProjectModal").hidden = false; $("#projectName").focus(); }
function closeCreateModal() { $("#newProjectModal").hidden = true; }

async function loadProjects() {
  const { data, error } = await supabase.from("projects").select("id,project_name,project_type,description,status,created_at").eq("user_id", currentUser.id).order("created_at", { ascending: false });
  if (error) {
    $("#projectsList").innerHTML = '<div class="empty-state compact"><h3>Could not load projects</h3><p id="projectLoadError"></p></div>';
    $("#projectLoadError").textContent = "Please refresh the page or contact support if this continues.";
    return;
  }
  const projects = data || [];
  $("#projectCount").textContent = projects.length;
  $("#publishedCount").textContent = projects.filter(project => project.status === "published").length;
  const list = $("#projectsList");
  list.replaceChildren();
  if (!projects.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state compact";
    const title = document.createElement("h3"); title.textContent = "Your first project starts here";
    const copy = document.createElement("p"); copy.textContent = "Create a website, portfolio or landing page, then edit its starter HTML in your workspace.";
    empty.append(title, copy); list.append(empty); return;
  }
  projects.forEach(project => {
    const card = document.createElement("article"); card.className = "project-card";
    const type = document.createElement("span"); type.className = "preview-tag"; type.textContent = (project.project_type || "website").replace("-", " ").toUpperCase();
    const title = document.createElement("h3"); title.textContent = project.project_name;
    const description = document.createElement("p"); description.textContent = project.description || "Your website project.";
    const status = document.createElement("small"); status.textContent = (project.status || "draft").toUpperCase() + " · NOT PUBLISHED";
    const open = document.createElement("button"); open.className = "action-btn primary-action"; open.type = "button"; open.textContent = "Open builder";
    open.addEventListener("click", () => openProject(project));
    card.append(type, title, description, status, open); list.append(card);
  });
}

async function createProject(event) {
  event.preventDefault();
  const button = $("#createProjectSubmit");
  const projectName = $("#projectName").value.trim();
  if (!projectName) {
    $("#dashboardNotice").textContent = "Please enter a project name.";
    return;
  }

  button.disabled = true;
  button.textContent = "Creating...";
  $("#dashboardNotice").classList.remove("warning");
  $("#dashboardNotice").textContent = "Creating your project...";

  try {
    const projectType = $("#projectType").value;
    const description = $("#projectDescription").value.trim();
    const { data, error } = await supabase.from("projects").insert({
      user_id: currentUser.id,
      project_name: projectName,
      project_type: projectType,
      description,
      status: "draft"
    }).select("id,project_name,project_type,description,status,created_at").single();

    if (error) {
      console.error("Project creation failed:", { code: error.code, message: error.message, details: error.details, hint: error.hint });
      if (error.code === "42501" || /row-level security|permission denied/i.test(error.message || "")) {
        $("#dashboardNotice").textContent = "Project creation is blocked by account permissions. The project-table permissions need the update supplied with this release.";
      } else if (error.code === "23503") {
        $("#dashboardNotice").textContent = "Your account setup is incomplete. Please sign out and sign in again, then retry. If it continues, contact support.";
      } else {
        $("#dashboardNotice").textContent = "Project creation failed: " + (error.message || "Please try again or contact support.");
      }
      $("#dashboardNotice").classList.add("warning");
      return;
    }

    closeCreateModal();
    $("#newProjectForm").reset();
    $("#dashboardNotice").textContent = "Your project has been created. You can now start editing it.";
    await loadProjects();
    await openProject(data);
  } catch (error) {
    console.error("Unexpected project creation error:", error);
    $("#dashboardNotice").textContent = "We could not complete the project request. Please refresh and try again.";
    $("#dashboardNotice").classList.add("warning");
  } finally {
    button.disabled = false;
    button.textContent = "Create my project";
  }
}

async function loadDomainOrders() {
  const { data, error } = await supabase.from("domain_orders")
    .select("id,domain_name,status,created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });
  const list = $("#domainOrdersList");
  list.replaceChildren();
  if (error) {
    const message = document.createElement("p");
    message.className = "small-muted";
    message.textContent = "Your requests are temporarily unavailable. Please refresh the page.";
    list.append(message);
    return;
  }
  const orders = data || [];
  $("#domainCount").textContent = orders.length;
  if (!orders.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state compact";
    empty.textContent = "You have not submitted a domain request yet.";
    list.append(empty);
    return;
  }
  orders.forEach(order => {
    const card = document.createElement("article");
    card.className = "project-card";
    const name = document.createElement("h3");
    name.textContent = order.domain_name;
    const status = document.createElement("p");
    status.textContent = "Status: " + String(order.status || "pending_payment").replaceAll("_", " ").toUpperCase();
    const date = document.createElement("small");
    date.textContent = order.created_at ? new Date(order.created_at).toLocaleDateString() : "Date not available";
    card.append(name, status, date);
    list.append(card);
  });
}

function normalizeDomain(value) {
  return value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
}

async function submitDomainRequest(event) {
  event.preventDefault();
  const button = $("#domainRequestBtn");
  const message = $("#domainRequestMessage");
  const domainName = normalizeDomain($("#domainName").value);
  const valid = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domainName);
  if (!valid) {
    message.textContent = "Enter a valid domain, for example yourbusiness.com.";
    return;
  }
  button.disabled = true;
  button.textContent = "Submitting...";
  message.textContent = "";
  const { error } = await supabase.from("domain_orders").insert({
    user_id: currentUser.id,
    domain_name: domainName,
    status: "pending_payment"
  });
  button.disabled = false;
  button.textContent = "Request this domain";
  if (error) {
    message.textContent = "We could not submit your request just now. Please try again or contact support.";
    return;
  }
  $("#domainRequestForm").reset();
  message.textContent = "Your request has been received. Our team will review it and contact you with the next steps.";
  await loadDomainOrders();
}


async function loadProfile() {
  const { data, error } = await supabase.from("profiles")
    .select("full_name,phone")
    .eq("id", currentUser.id)
    .maybeSingle();
  if (error) {
    $("#profileMessage").textContent = "Your profile details are temporarily unavailable.";
    $("#profileName").value = currentUser.user_metadata?.full_name || "";
    return;
  }
  $("#profileName").value = data?.full_name || currentUser.user_metadata?.full_name || "";
  $("#profilePhone").value = data?.phone || "";
}

async function saveProfile(event) {
  event.preventDefault();
  const button = $("#saveProfileBtn");
  const message = $("#profileMessage");
  button.disabled = true;
  button.textContent = "Saving...";
  const full_name = $("#profileName").value.trim();
  const phone = $("#profilePhone").value.trim();
  const { error } = await supabase.from("profiles").update({
    full_name,
    phone,
    updated_at: new Date().toISOString()
  }).eq("id", currentUser.id);
  button.disabled = false;
  button.textContent = "Save profile";
  if (error) {
    message.textContent = "We could not save your profile. Please try again or contact support.";
    return;
  }
  message.textContent = "Your profile has been updated.";
  $(".workspace-head h1").textContent = "Welcome, " + full_name;
}

async function loadNotifications() {
  const list = $("#notificationsList");
  list.replaceChildren();
  const { data, error } = await supabase.from("notifications")
    .select("id,title,message,type,is_read,created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) {
    const note = document.createElement("p");
    note.className = "small-muted";
    note.textContent = "Your updates are temporarily unavailable.";
    list.append(note);
    return;
  }
  const notifications = data || [];
  if (!notifications.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state compact";
    empty.textContent = "You do not have any new updates.";
    list.append(empty);
    return;
  }
  notifications.forEach(item => {
    const card = document.createElement("article");
    card.className = "project-card";
    const title = document.createElement("h3");
    title.textContent = item.title || "MENTOR update";
    const message = document.createElement("p");
    message.textContent = item.message || "";
    const date = document.createElement("small");
    date.textContent = item.created_at ? new Date(item.created_at).toLocaleString() : "";
    card.append(title, message, date);
    if (!item.is_read) {
      const mark = document.createElement("button");
      mark.type = "button";
      mark.className = "action-btn";
      mark.textContent = "Mark as read";
      mark.addEventListener("click", async () => {
        const { error: updateError } = await supabase.from("notifications")
          .update({ is_read: true })
          .eq("id", item.id)
          .eq("user_id", currentUser.id);
        if (!updateError) {
          mark.remove();
          card.style.opacity = "0.7";
        }
      });
      card.append(mark);
    }
    list.append(card);
  });
}

async function openProject(project) {
  activeProject = project;
  activePath = `${currentUser.id}/${project.id}/index.html`;
  $("#builderTitle").textContent = project.project_name;
  $("#builder").hidden = false;
  $("#projects").hidden = true;
  $("#domains").hidden = true; $("#plan").hidden = true; $("#support").hidden = true;
  $("#saveStatus").textContent = "Opening project files...";
  $("#htmlEditor").value = starterHtml(project.project_name);
  const { data, error } = await supabase.storage.from("customer-files").download(activePath);
  if (!error && data) $("#htmlEditor").value = await data.text();
  $("#saveStatus").textContent = error && error.message?.toLowerCase().includes("not found") ? "New project · starter page ready" : "Project ready to edit";
  renderPreview();
  window.location.hash = "builder";
}

function renderPreview() {
  $("#projectPreview").srcdoc = $("#htmlEditor").value;
}

async function saveProjectFile() {
  if (!activeProject) return;
  const button = $("#saveProjectBtn");
  button.disabled = true; button.textContent = "Saving...";
  $("#saveStatus").textContent = "Saving your HTML file...";
  const file = new Blob([$("#htmlEditor").value], { type: "text/html;charset=utf-8" });
  const { error } = await supabase.storage.from("customer-files").upload(activePath, file, {
    contentType: "text/html",
    upsert: true,
    cacheControl: "0"
  });
  button.disabled = false; button.textContent = "Save project";
  if (error) {
    $("#saveStatus").textContent = "We could not save your changes. Please try again or contact support.";
    $("#dashboardNotice").textContent = "There was a problem saving your project. Please try again.";
    $("#dashboardNotice").classList.add("warning");
    return;
  }
  $("#saveStatus").textContent = "Saved successfully · private project file";
  renderPreview();
}

function closeBuilder() {
  $("#builder").hidden = true;
  $("#projects").hidden = false; $("#domains").hidden = false; $("#plan").hidden = false; $("#support").hidden = false;
  activeProject = null; window.location.hash = "projects";
}

startDashboard().catch((error) => {
  $("#dashboardNotice").textContent = "We could not open your workspace. Please refresh the page or contact support.";
  $("#dashboardNotice").classList.add("warning");
  document.body.style.visibility = "visible";
});
