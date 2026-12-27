const reports = document.getElementById("reports");
const jetReports = document.getElementById("jet-reports");
const jetTag = document.getElementById("jet-tag");
const jetStatus = document.getElementById("jet-status");
const filter = document.getElementById("filter");
const feedStatus = document.getElementById("feed-status");
const feedTag = document.getElementById("feed-tag");
let articles = [];

function formatDate(value) {
  if (!value) return "Date not supplied";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function render() {
  const selected = filter.value;
  reports.replaceChildren();
  const visible = articles.filter(article => selected === "all" || article.category === selected);

  if (!visible.length) {
    const message = document.createElement("p");
    message.textContent = articles.length ? "No headlines in this topic yet." : "No headlines are available yet. The next scheduled check runs automatically.";
    reports.appendChild(message);
    return;
  }

  visible.forEach(article => {
    const card = document.createElement("article");
    card.className = "report";
    const kind = document.createElement("span");
    kind.className = "kind";
    kind.textContent = article.topic || "Public news";
    const title = document.createElement("h3");
    title.textContent = article.title || "Untitled report";
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = formatDate(article.published);
    const link = document.createElement("a");
    link.href = article.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Read original article";
    card.append(kind, title, meta, link);
    reports.appendChild(card);
  });
}

async function loadHeadlines() {
  try {
    const response = await fetch("./news.json?updated=" + Date.now(), { cache: "no-store" });
    if (!response.ok) throw new Error("News feed not published yet");
    const data = await response.json();
    articles = Array.isArray(data.articles) ? data.articles : [];
    render();
    feedTag.textContent = "PUBLIC HEADLINES";
    feedStatus.textContent = data.updated ? "Feed updated " + formatDate(data.updated) : "Feed connected";
  } catch (error) {
    articles = [];
    render();
    feedTag.textContent = "FEED PENDING";
    feedStatus.textContent = "Waiting for the first published headline file";
  }
}

async function loadJetReports() {
  try {
    const response = await fetch("./jets.json?updated=" + Date.now(), { cache: "no-store" });
    if (!response.ok) throw new Error("Aviation report feed is not published yet");
    const data = await response.json();
    const items = Array.isArray(data.articles) ? data.articles : [];
    jetReports.replaceChildren();
    if (!items.length) {
      jetReports.textContent = "No public aviation reports found in the latest check.";
    } else {
      items.forEach(item => {
        const card = document.createElement("article");
        card.className = "report";
        const kind = document.createElement("span");
        kind.className = "kind";
        kind.textContent = "Public aviation reporting";
        const title = document.createElement("h3");
        title.textContent = item.title || "Untitled report";
        const meta = document.createElement("div");
        meta.className = "meta";
        meta.textContent = formatDate(item.published) + (item.source ? " · " + item.source : "");
        const link = document.createElement("a");
        link.href = item.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Read original report";
        card.append(kind, title, meta, link);
        jetReports.appendChild(card);
      });
    }
    jetTag.textContent = "PUBLIC REPORTS";
    jetStatus.textContent = data.updated ? "Aviation feed checked " + formatDate(data.updated) : "Aviation feed connected";
  } catch (error) {
    jetTag.textContent = "FEED PENDING";
    jetReports.textContent = "Public aviation reports will appear after the next scheduled feed check.";
    jetStatus.textContent = error.message || "Aviation feed unavailable";
  }
}


const propertyReports = document.getElementById("property-reports");
const propertyTag = document.getElementById("property-tag");
const propertyStatus = document.getElementById("property-status");

async function loadPropertyReports() {
  try {
    const response = await fetch("./property.json?updated=" + Date.now(), { cache: "no-store" });
    if (!response.ok) throw new Error("Public disclosure feed is not published yet");
    const data = await response.json();
    const items = Array.isArray(data.articles) ? data.articles : [];
    propertyReports.replaceChildren();
    if (!items.length) {
      propertyReports.textContent = "No matching public disclosure reports found in the latest check.";
    } else {
      items.forEach(item => {
        const card = document.createElement("article");
        card.className = "report";
        const kind = document.createElement("span");
        kind.className = "kind";
        kind.textContent = item.topic || "Public disclosure";
        const title = document.createElement("h3");
        title.textContent = item.title || "Untitled report";
        const meta = document.createElement("div");
        meta.className = "meta";
        meta.textContent = formatDate(item.published) + (item.source ? " · " + item.source : "");
        const link = document.createElement("a");
        link.href = item.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Read original report";
        card.append(kind, title, meta, link);
        propertyReports.appendChild(card);
      });
    }
    propertyTag.textContent = "PUBLIC DISCLOSURES";
    propertyStatus.textContent = data.updated ? "Disclosure feed checked " + formatDate(data.updated) : "Disclosure feed connected";
  } catch (error) {
    propertyTag.textContent = "FEED PENDING";
    propertyReports.textContent = "Public property and aviation disclosure reports will appear after the next scheduled feed check.";
    propertyStatus.textContent = error.message || "Disclosure feed unavailable";
  }
}

filter.addEventListener("change", render);
loadHeadlines();
loadJetReports();
loadPropertyReports();

const enable = document.getElementById("enable");
const test = document.getElementById("test");
const permission = document.getElementById("permission");

function updatePermission() {
  if (!("Notification" in window)) {
    permission.textContent = "This browser does not support notifications.";
    test.disabled = true;
    return;
  }
  permission.textContent = "Notification permission: " + Notification.permission;
  test.disabled = Notification.permission !== "granted";
}

enable.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    permission.textContent = "Notifications are not supported in this browser.";
    return;
  }
  try {
    const result = await Notification.requestPermission();
    updatePermission();
    if (result === "granted") permission.textContent = "Notifications enabled. You can now send a test alert.";
  } catch (error) {
    permission.textContent = "Could not request permission: " + (error.message || error.name);
  }
});

test.addEventListener("click", async () => {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    updatePermission();
    return;
  }
  test.disabled = true;
  permission.textContent = "Sending test notification…";
  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.register("./sw.js");
      await navigator.serviceWorker.ready;
      await registration.showNotification("Billionaire Watch", {
        body: "Test alert: notifications are working. This is not a news alert."
      });
    } else {
      new Notification("Billionaire Watch", {
        body: "Test alert: notifications are working. This is not a news alert."
      });
    }
    permission.textContent = "Test alert sent. Check your phone's notification shade.";
  } catch (error) {
    permission.textContent = "Test alert failed: " + (error.message || error.name || "Unknown error");
  } finally {
    test.disabled = Notification.permission !== "granted";
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      permission.textContent = "Service worker setup failed: " + (error.message || error.name);
    });
  });
}
updatePermission();
