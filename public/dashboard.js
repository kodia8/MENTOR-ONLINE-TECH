import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const $ = (selector) => document.querySelector(selector);
const starterHtml = (name) => [
  '<!doctype html>',
  '<html lang="en">',
  '<head>',
  '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<title>' + escapeHtml(name) + '</title>',
  '<link rel="stylesheet" href="style.css">',
  '</head>',
  '<body>',
  '<header class="site-header"><nav><strong>' + escapeHtml(name) + '</strong><a href="#contact">Contact</a></nav></header>',
  '<main class="hero">',
  '<p class="eyebrow">YOUR NEW WEBSITE</p>',
  '<h1>Build something amazing.</h1>',
  '<p>This is your starter website. Change the HTML, CSS and JavaScript files to make it yours.</p>',
  '<button id="helloButton" type="button">Test my website</button>',
  '<p id="message" aria-live="polite"></p>',
  '</main>',
  '<footer id="contact">Add your contact information here.</footer>',
  '<script src="script.js"><\/script>',
  '</body>',
  '</html>'
].join("\n");
const starterCss = '*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#183047;background:#f4f7fb}.site-header{background:#092b52;color:#fff;padding:20px 7%}.site-header nav{display:flex;justify-content:space-between;align-items:center}.site-header a{color:#fff;text-decoration:none}.hero{max-width:850px;margin:12vh auto;padding:35px 24px;text-align:center}.eyebrow{color:#1769a8;font-weight:700;letter-spacing:.15em;font-size:12px}.hero h1{font-size:clamp(36px,7vw,68px);margin:15px 0}.hero p{line-height:1.8;color:#53677b}.hero button{background:#1769a8;color:#fff;border:0;border-radius:6px;padding:14px 22px;font-weight:700;cursor:pointer}footer{text-align:center;padding:28px;background:#092b52;color:#fff}';
const starterJs = 'const button = document.querySelector("#helloButton");\nif (button) {\n button.addEventListener("click", () => { document.querySelector("#message").textContent = "Your JavaScript is working!"; });\n}\n';
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}

let supabase;
let currentUser;
let activeProject;
let activePath;
let projectFiles = { html: '', css: '', js: '' };
let activeFile = 'html';
let codeEditor = null;
function getEditorValue() { return codeEditor ? codeEditor.getValue() : $("#htmlEditor").value; }
function setEditorValue(value) { if (codeEditor) codeEditor.setValue(value || ""); else $("#htmlEditor").value = value || ""; }
function setEditorMode(file) { const mode = file === "html" ? "htmlmixed" : file === "css" ? "css" : "javascript"; if (codeEditor) codeEditor.setOption("mode", mode); $("#editorLanguage").textContent = file === "html" ? "HTML" : file === "css" ? "CSS" : "JAVASCRIPT"; }
function updateEditorCursor() { if (!codeEditor) return; const p = codeEditor.getCursor(); $("#editorCursor").textContent = `Ln ${p.line + 1}, Col ${p.ch + 1}`; }
function setupCodeEditor() {
 const textarea = $("#htmlEditor"); if (!window.CodeMirror || !textarea) return;
 codeEditor = window.CodeMirror.fromTextArea(textarea, {mode:"htmlmixed",theme:"material-darker",lineNumbers:true,lineWrapping:false,tabSize:2,indentUnit:2,indentWithTabs:false,autoCloseBrackets:true,matchBrackets:true,viewportMargin:30,extraKeys:{"Tab":cm=>cm.execCommand("indentMore"),"Shift-Tab":cm=>cm.execCommand("indentLess"),"Ctrl-S":()=>saveProjectFile(),"Cmd-S":()=>saveProjectFile(),"Ctrl-Enter":()=>{renderPreview();$("#saveStatus").textContent="Preview refreshed · save to keep your changes";},"Cmd-Enter":()=>{renderPreview();$("#saveStatus").textContent="Preview refreshed · save to keep your changes";},"Ctrl-F":"find","Cmd-F":"find"}});
 codeEditor.setSize("100%","530px");
 codeEditor.on("change",()=>{projectFiles[activeFile]=getEditorValue();$("#saveStatus").textContent="Unsaved changes · Ctrl+S to save";renderPreview();updateEditorCursor();}); codeEditor.on("cursorActivity",updateEditorCursor);
}
function publishLog(message,kind="info") { const output=$("#deploymentLog"); if(!output)return; const line=document.createElement("div");line.className="deployment-log-line "+kind;const time=document.createElement("time");time.textContent=new Date().toLocaleTimeString();const span=document.createElement("span");span.textContent=message;line.append(time,span);output.append(line);output.scrollTop=output.scrollHeight; }
function setDeploymentProgress(percent,label) { $("#deploymentProgressBar").style.width=Math.max(0,Math.min(100,percent))+"%";if(label)$("#deploymentStatus").textContent=label; }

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
  setupCodeEditor();
  $("#clearDeploymentLog").addEventListener("click",()=>{$("#deploymentLog").replaceChildren();publishLog("Log view cleared. This does not change the published website.");});
  $("#newProjectBtn").addEventListener("click", openCreateModal);
  $("#closeProjectModal").addEventListener("click", closeCreateModal);
  $("#newProjectModal").addEventListener("click", (event) => { if (event.target.id === "newProjectModal") closeCreateModal(); });
  $("#newProjectForm").addEventListener("submit", createProject);
  $("#backToProjects").addEventListener("click", closeBuilder);
  $("#previewBtn").addEventListener("click", renderPreview);
  $("#saveProjectBtn").addEventListener("click", saveProjectFile);
  $("#publishProjectBtn").addEventListener("click", publishProject);
  $("#copyProjectDetails").addEventListener("click", copyProjectDetails);
  document.querySelectorAll("[data-file]").forEach(tab => tab.addEventListener("click", () => switchEditorFile(tab.dataset.file)));
  if (!codeEditor) {
    $("#htmlEditor").addEventListener("input",()=>{projectFiles[activeFile]=getEditorValue();$("#saveStatus").textContent="Unsaved changes · Ctrl+S to save";renderPreview();});
    $("#htmlEditor").addEventListener("keydown",handleEditorKeydown);
  }
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s" && activeProject) {
      event.preventDefault();
      saveProjectFile();
    }
  });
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
  const { data, error } = await supabase.from("projects").select("id,project_name,project_type,description,status,created_at,published_url").eq("user_id", currentUser.id).order("created_at", { ascending: false });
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
    const status = document.createElement("small"); status.textContent = (project.status || "draft").toUpperCase() + (project.published_url ? " · LIVE" : " · NOT PUBLISHED");
    const projectId = document.createElement("small"); projectId.className = "project-card-id"; projectId.textContent = "PROJECT ID: " + project.id;
    const open = document.createElement("button"); open.className = "action-btn primary-action"; open.type = "button"; open.textContent = "Open builder";
    open.addEventListener("click", () => openProject(project));
    card.append(type, title, description, status, projectId);
    if (project.published_url) { const live = document.createElement("a"); live.href = project.published_url; live.target = "_blank"; live.rel = "noopener"; live.className = "project-live-link"; live.textContent = "Open live website ↗"; card.append(live); }
    card.append(open); list.append(card);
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
    // Save the starter files immediately so a new project is recoverable
    // even if the customer leaves before pressing Save.
    await saveProjectFile();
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
  activePath = currentUser.id + "/" + project.id;
  projectFiles = { html: starterHtml(project.project_name), css: starterCss, js: starterJs };
  $("#builderTitle").textContent = project.project_name;
  $("#builderProjectId").textContent = project.id;
  $("#publishedDetails").hidden = true;
  $("#publishedLink").textContent = "";
  $("#builder").hidden = false; $("#projects").hidden = true;
  $("#domains").hidden = true; $("#plan").hidden = true; $("#support").hidden = true;
  $("#saveStatus").textContent = "Loading your project files...";
  for (const file of [{key:"html",name:"index.html"},{key:"css",name:"style.css"},{key:"js",name:"script.js"}]) {
    const result = await supabase.storage.from("customer-files").download(activePath + "/" + file.name);
    if (!result.error && result.data) projectFiles[file.key] = await result.data.text();
  }
  activeFile = "html";
  switchEditorFile("html"); $("#saveStatus").textContent = "Project ready · HTML, CSS and JavaScript";
  renderPreview(); window.location.hash = "builder";
}

function handleEditorKeydown(event) {
  const editor = $("#htmlEditor");
  if (codeEditor) return;
  if (event.key === "Tab") {
    event.preventDefault();
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.setRangeText("  ", start, end, "end");
    editor.dispatchEvent(new Event("input", { bubbles: true }));
  }
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    renderPreview();
    $("#saveStatus").textContent = "Preview refreshed · remember to save your changes";
  }
}

function switchEditorFile(file) {
  if (!["html","css","js"].includes(file)) return;
  projectFiles[activeFile] = getEditorValue(); activeFile = file;
  setEditorValue(projectFiles[file] || "");
  setEditorMode(file);
  $("#activeFileLabel").textContent = file === "html" ? "index.html" : file === "css" ? "style.css" : "script.js";
  $("#htmlEditor").setAttribute("aria-label", file === "html" ? "HTML code editor" : file === "css" ? "CSS code editor" : "JavaScript code editor");
  document.querySelectorAll("[data-file]").forEach(tab => tab.classList.toggle("active", tab.dataset.file === file));
}

function renderPreview() {
  projectFiles[activeFile] = getEditorValue();
  const doc = new DOMParser().parseFromString(projectFiles.html, "text/html");
  const style = doc.createElement("style"); style.textContent = projectFiles.css; doc.head.append(style);
  const script = doc.createElement("script"); script.textContent = projectFiles.js; doc.body.append(script);
  $("#projectPreview").srcdoc = "<!doctype html>\n" + doc.documentElement.outerHTML;
}

async function uploadProjectFiles(bucket, onProgress) {
  projectFiles[activeFile] = getEditorValue();
  const files = [{name:"index.html",content:projectFiles.html,type:"text/html;charset=utf-8"},{name:"style.css",content:projectFiles.css,type:"text/css;charset=utf-8"},{name:"script.js",content:projectFiles.js,type:"text/javascript;charset=utf-8"}];
  for (const file of files) {
    if (onProgress) onProgress("Uploading " + file.name + "...");
    const result = await supabase.storage.from(bucket).upload(activePath + "/" + file.name, new Blob([file.content], {type:file.type}), {contentType:file.type,upsert:true,cacheControl:"60"});
    if (result.error) throw result.error;
    if (onProgress) onProgress("Uploaded " + file.name + ".", "success");
  }
}

async function saveProjectFile() {
  if (!activeProject) return;
  const button = $("#saveProjectBtn"); button.disabled = true; button.textContent = "Saving...";
  $("#saveStatus").textContent = "Saving HTML, CSS and JavaScript...";
  try { await uploadProjectFiles("customer-files"); $("#saveStatus").textContent = "All three project files saved privately."; renderPreview(); }
  catch (error) { console.error("Project save failed:", error); $("#saveStatus").textContent = "Save failed: " + (error.message || "Check project file permissions."); }
  finally { button.disabled = false; button.textContent = "Save project"; }
}

async function publishProject() {
  if (!activeProject) return;
  const button = $("#publishProjectBtn");
  $("#deploymentConsole").hidden = false;
  $("#deploymentLog").replaceChildren();
  setDeploymentProgress(3,"Starting deployment");
  publishLog("Starting static website deployment for project " + activeProject.id);
  button.disabled = true;
  button.textContent = "Publishing...";
  $("#saveStatus").textContent = "Saving and uploading your website...";
  $("#publishedDetails").hidden = true;
  $("#publishedLink").textContent = "";
  try {
    projectFiles[activeFile] = getEditorValue();
    if (!projectFiles.html.trim() || !/<html[\s>]/i.test(projectFiles.html)) {
      throw new Error("Your index.html needs a valid HTML document before it can be published.");
    }
    publishLog("HTML document check passed.","success");
    const totalBytes = new Blob([projectFiles.html, projectFiles.css, projectFiles.js]).size;
    publishLog("Total upload size: " + (totalBytes/1024).toFixed(1) + " KB across 3 files.");
    if (totalBytes > 5 * 1024 * 1024) {
      throw new Error("This static-site release supports up to 5 MB across the three website files.");
    }
    setDeploymentProgress(15,"Uploading website files");
    await uploadProjectFiles("published-sites",(message,kind)=>publishLog(message,kind));
    setDeploymentProgress(65,"Verifying public website");
    const result = supabase.storage.from("published-sites").getPublicUrl(activePath + "/index.html");
    const url = result.data && result.data.publicUrl;
    if (!url || !/^https:\/\//.test(url)) throw new Error("The public website URL could not be generated.");
    publishLog("Public URL generated: " + url,"success");
    // Verify that the uploaded entry page is publicly reachable before marking it live.
    const liveCheck = await fetch(url, { method: "GET", cache: "no-store" });
    publishLog("Public URL check returned HTTP " + liveCheck.status + ".");
    if (!liveCheck.ok) throw new Error("The website files were uploaded, but the public page could not be opened (HTTP " + liveCheck.status + "). Check the published-sites bucket permissions and try again.");
    const servedHtml = await liveCheck.text();
    if (!servedHtml.trim() || !/<html[\s>]/i.test(servedHtml)) {
      throw new Error("The public URL responded, but did not return the expected HTML page.");
    }
    publishLog("Public HTML response verified.","success");
    setDeploymentProgress(85,"Recording publication");
    const { data: updatedProject, error: updateError } = await supabase.from("projects")
      .update({ status: "published", published_url: url, published_at: new Date().toISOString() })
      .eq("id", activeProject.id).eq("user_id", currentUser.id)
      .select("id,published_url,status").single();
    if (updateError) throw new Error("Files uploaded, but publication could not be recorded. Run the latest project publishing SQL, then publish again. " + updateError.message);
    if (!updatedProject || updatedProject.published_url !== url) throw new Error("The publication record could not be verified.");
    publishLog("Publication record saved to the project.","success");
    activeProject = { ...activeProject, status: "published", published_url: url };
    $("#publishedProjectId").textContent = activeProject.id;
    const link = $("#publishedUrl"); link.href = url; link.textContent = url;
    $("#publishedDetails").hidden = false;
    setDeploymentProgress(100,"Deployment successful");
    publishLog("DEPLOYMENT COMPLETE — website is publicly reachable.","success");
    $("#saveStatus").textContent = "Published and recorded · public website is online.";
    $("#dashboardNotice").classList.remove("warning");
    $("#dashboardNotice").textContent = "Your website has been uploaded and marked as published. Open the live URL to verify it.";
    await loadProjects();
  } catch (error) {
    publishLog("DEPLOYMENT FAILED — " + (error.message || "Unknown error"),"error");
    $("#deploymentStatus").textContent = "Deployment failed";
    console.error("Website publishing failed:", error);
    $("#saveStatus").textContent = "Publishing failed: " + (error.message || "Please check the setup.");
    $("#dashboardNotice").classList.add("warning");
    $("#dashboardNotice").textContent = error.message || "Publishing failed. Check the setup and try again.";
  } finally {
    button.disabled = false;
    button.textContent = "Publish website ↗";
  }
}

async function copyProjectDetails() {
  if (!activeProject || !$("#publishedUrl").href) return;
  const details = "Project ID: " + activeProject.id + "\nProject name: " + activeProject.project_name + "\nLive website: " + $("#publishedUrl").href;
  try {
    await navigator.clipboard.writeText(details);
    $("#copyProjectDetails").textContent = "Copied!";
  } catch (error) {
    $("#publishedLink").textContent = "Clipboard unavailable. Select and copy the project ID and URL above.";
  }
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
