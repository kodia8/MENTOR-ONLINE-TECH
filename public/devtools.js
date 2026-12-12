(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const editorArea = () => {
    const textarea = $("#htmlEditor");
    return textarea?.CodeMirror || null;
  };
  const activeFile = () => document.querySelector(".file-item.active")?.dataset.file || "html";
  const fileName = (kind) => ({ html: "index.html", css: "style.css", js: "script.js" })[kind] || "source.txt";
  const currentCode = () => editorArea()?.getValue() ?? $("#htmlEditor")?.value ?? "";
  const showResult = (message, state = "") => {
    const output = $("#codeDiagnostics");
    if (!output) return;
    output.className = "code-diagnostics" + (state ? " " + state : "");
    output.textContent = message;
  };

  function checkCurrentFile() {
    const kind = activeFile();
    const code = currentCode();
    if (!code.trim()) {
      showResult("The active file is empty.", "warning");
      return;
    }
    try {
      if (kind === "html") {
        const parsed = new DOMParser().parseFromString(code, "text/html");
        if (!/<html(?:\s|>)/i.test(code)) throw new Error("Missing <html> document element.");
        if (!parsed.head || !parsed.body) throw new Error("The document needs both <head> and <body> sections.");
        const notes = [];
        if (!parsed.querySelector("title")) notes.push("Consider adding a <title>.");
        if (!parsed.querySelector('meta[name="viewport"]')) notes.push("Add a mobile viewport meta tag.");
        showResult("HTML document structure looks valid." + (notes.length ? " Suggestions: " + notes.join(" ") : ""), notes.length ? "warning" : "success");
        return;
      }
      if (kind === "css") {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(code);
        showResult("CSS parsed successfully. " + sheet.cssRules.length + " top-level rule(s) found.", "success");
        return;
      }
      // Function construction parses JavaScript syntax but does not execute the supplied code.
      new Function(code);
      showResult("JavaScript syntax check passed. Your code was not executed.", "success");
    } catch (error) {
      showResult("Check failed: " + (error.message || "Syntax error"), "error");
    }
  }

  function downloadCurrentFile() {
    const kind = activeFile();
    const code = currentCode();
    const blob = new Blob([code], { type: kind === "html" ? "text/html;charset=utf-8" : kind === "css" ? "text/css;charset=utf-8" : "text/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName(kind);
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showResult(fileName(kind) + " download started.", "success");
  }

  function setDevice(device) {
    const frame = $("#projectPreview");
    if (!frame) return;
    const mobile = device === "mobile";
    frame.classList.toggle("device-mobile", mobile);
    frame.style.width = mobile ? "375px" : "100%";
    frame.style.maxWidth = mobile ? "calc(100% - 20px)" : "100%";
    document.querySelectorAll("[data-device]").forEach((button) => {
      const selected = button.dataset.device === device;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("#checkCodeBtn")?.addEventListener("click", checkCurrentFile);
    $("#downloadFileBtn")?.addEventListener("click", downloadCurrentFile);
    document.querySelectorAll("[data-device]").forEach((button) => {
      button.addEventListener("click", () => setDevice(button.dataset.device));
    });
  });
})();