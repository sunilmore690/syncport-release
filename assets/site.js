import { ASSETS, downloadUrl, detectOS, availability, versionLabel, fetchRelease, assetUrl, buildPayload, submitFeedback } from "./logic.js";

const $ = (s) => document.querySelector(s);
const OS_NAMES = { mac: "macOS", windows: "Windows", linux: "Linux" };

function currentOS() {
  const os = detectOS(navigator.userAgent, navigator.platform);
  // iPadOS reports itself as a Mac.
  if (os === "mac" && navigator.maxTouchPoints > 1) return "mobile";
  return os;
}

function setupHero(os) {
  const hero = $("#hero-download");
  const note = $("#hero-note");
  if (OS_NAMES[os]) {
    const asset = ASSETS[os][0];
    hero.textContent = `⬇ Download for ${OS_NAMES[os]}`;
    hero.href = downloadUrl(asset);
    hero.dataset.asset = asset;
    hero.classList.add("dl");
    document.querySelector(`.dl-card[data-os="${os}"]`)?.classList.add("recommended");
  } else {
    hero.textContent = "See downloads";
    hero.href = "#download";
    if (os === "mobile") {
      note.textContent = "Syncport is a desktop app — download it on your Mac, Windows or Linux computer.";
    }
  }
}

async function setupDownloads() {
  const release = await fetchRelease();
  const avail = availability(release);
  for (const a of document.querySelectorAll("a.dl[data-asset]")) {
    if (avail[a.dataset.asset]) {
      a.href = assetUrl(release, a.dataset.asset);
      continue;
    }
    a.setAttribute("aria-disabled", "true");
    a.removeAttribute("href");
    a.textContent = a.id === "hero-download" ? "Coming soon for your OS" : "Coming soon";
  }
  const label = versionLabel(release);
  const v = $("#version");
  if (v && label) {
    v.textContent = ` · ${label}`;
    v.hidden = false;
  }
}

function setupGallery() {
  const main = $("#gallery-main");
  const source = $("#gallery-source");
  const caption = $("#gallery-caption");
  const lightbox = $("#lightbox");
  const thumbs = [...document.querySelectorAll(".thumb")];
  for (const t of thumbs) {
    t.addEventListener("click", () => {
      const shot = t.dataset.shot;
      source.srcset = `assets/shots/${shot}.webp`;
      main.src = `assets/shots/${shot}.png`;
      main.alt = t.dataset.alt;
      caption.textContent = t.dataset.caption;
      thumbs.forEach((x) => x.removeAttribute("aria-current"));
      t.setAttribute("aria-current", "true");
    });
  }
  $("#gallery-open").addEventListener("click", () => {
    const img = lightbox.querySelector("img");
    img.src = main.src;
    img.alt = main.alt;
    lightbox.showModal();
  });
  // Clicking the dark backdrop (the dialog itself, not the image) closes it.
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) lightbox.close();
  });
}

function setupForm() {
  const form = $("#feedback-form");
  const button = $("#form-submit");
  const status = $("#form-status");
  const show = (text, cls) => { status.textContent = text; status.className = cls; };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (button.disabled) return; // already sending
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const fields = {
      name: data.get("name").trim(),
      email: data.get("email").trim(),
      type: data.get("type"),
      message: data.get("message").trim(),
      os: data.get("os").trim(),
      app_version: data.get("app_version").trim(),
      botcheck: data.get("botcheck") ? "on" : "",
    };
    // Bots tick the hidden box; pretend it worked and send nothing.
    if (fields.botcheck) {
      form.reset();
      show("Thanks! I'll reply soon.", "ok");
      return;
    }
    button.disabled = true;
    button.textContent = "Sending…";
    show("", "");
    const result = await submitFeedback(buildPayload(fields));
    button.disabled = false;
    button.textContent = "Send";
    if (result.ok) form.reset();
    show(result.message, result.ok ? "ok" : "err");
  });
}

setupHero(currentOS());
setupForm();
setupGallery();
setupDownloads();
