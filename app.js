const reports = document.getElementById("reports");
const timeline = document.getElementById("event-timeline");
const correctionsList = document.getElementById("corrections-list");
const jetReports = document.getElementById("jet-reports");
const jetTag = document.getElementById("jet-tag");
const jetStatus = document.getElementById("jet-status");
const filter = document.getElementById("filter");
const aircraftList = document.getElementById("aircraft-register-list");
const aircraftTag = document.getElementById("aircraft-tag");
const aircraftStatus = document.getElementById("aircraft-status");
const feedStatus = document.getElementById("feed-status");
const feedTag = document.getElementById("feed-tag");
let articles = [];

function formatDate(value) {
  if (!value) return "Date not supplied";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function feedFreshness(value, isReference = false) {
  if (!value) return { label: "Update time not supplied", state: "unknown", detail: "" };
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return { label: "Update time not supplied", state: "unknown", detail: "" };
  const ageHours = Math.max(0, (Date.now() - timestamp) / 3600000);
  const ageLabel = ageHours < 1
    ? Math.max(1, Math.round(ageHours * 60)) + " min ago"
    : ageHours < 48
      ? Math.floor(ageHours) + " hr ago"
      : Math.floor(ageHours / 24) + " days ago";
  if (isReference) return { label: "Reference updated " + ageLabel, state: "reference", detail: formatDate(value) };
  if (ageHours <= 8) return { label: "Fresh · " + ageLabel, state: "fresh", detail: formatDate(value) };
  if (ageHours <= 14) return { label: "Update due · " + ageLabel, state: "due", detail: formatDate(value) };
  return { label: "Older feed · " + ageLabel, state: "stale", detail: formatDate(value) };
}

function publisherName(article) {
  if (article.source) return article.source.trim();
  const parts = (article.title || "").split(" - ");
  return parts.length > 1 ? parts[parts.length - 1].trim() : "Publisher not supplied";
}
function sourceAssessment(article) {
  const publisher = publisherName(article).toLowerCase();
  if (/gov|government|europa|united nations|who|nato|civil aviation authority|faa|easa/.test(publisher)) return "Official publisher";
  if (/reuters|associated press|ap news|bbc|financial times|the guardian|bloomberg|the times|sky news|al jazeera|forbes|wall street journal|cnn|cnbc|the economist/.test(publisher)) return "Established news outlet";
  return "Other / unassessed publisher";
}
function headlineWords(value) {
  return (value || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(word => word.length > 3 && !["billionaire","latest","update","report","reports"].includes(word));
}
function relatedPublisherCount(article) {
  const words = new Set(headlineWords(article.title));
  const publishers = new Set([publisherName(article).toLowerCase()]);
  articles.forEach(other => {
    if (other === article) return;
    const otherWords = new Set(headlineWords(other.title));
    const overlap = [...words].filter(word => otherWords.has(word)).length;
    if (overlap / Math.max(1, Math.min(words.size, otherWords.size)) >= 0.65) publishers.add(publisherName(other).toLowerCase());
  });
  return publishers.size;
}
function render() {
  const selected = filter.value;
  reports.replaceChildren();
  if (timeline) timeline.replaceChildren();
  const visible = articles.filter(article => selected === "all" || article.category === selected);

  if (!visible.length) {
    const message = document.createElement("p");
    message.textContent = articles.length ? "No reports in this topic yet." : "No public reports are available yet. The next scheduled check runs automatically.";
    reports.appendChild(message);
    return;
  }

  visible.forEach(article => {
    const card = document.createElement("article");
    card.className = "report";
    const kind = document.createElement("span");
    kind.className = "kind";
    kind.textContent = article.sourceLabel
      ? (article.sourceLabel + " · " + (article.topic || "Public report"))
      : (article.topic || "Public news");
    const title = document.createElement("h3");
    title.textContent = article.title || "Untitled report";
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = article.dateLabel || (formatDate(article.published) + " · " + publisherName(article));
    const evidence = document.createElement("p");
    evidence.className = "evidence-label";
    evidence.textContent = sourceAssessment(article) + " · similar coverage from " + relatedPublisherCount(article) + " publisher(s)";
    evidence.title = "Publisher classification is a guide, not verification. Similar headlines do not prove independent confirmation.";
    card.append(kind, title, meta, evidence);
    if (article.link) {
      const link = document.createElement("a");
      link.href = article.link;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Read original source";
      card.appendChild(link);
    }
    reports.appendChild(card);
    if (timeline && article.published) {
      const event = document.createElement("article");
      event.className = "timeline-entry";
      const when = document.createElement("time");
      when.textContent = formatDate(article.published);
      const eventTitle = document.createElement("strong");
      eventTitle.textContent = article.title || "Untitled public report";
      const eventMeta = document.createElement("p");
      eventMeta.textContent = (article.sourceLabel || "Public report") + " · " + publisherName(article);
      event.append(when, eventTitle, eventMeta);
      if (article.link) {
        const sourceLink = document.createElement("a");
        sourceLink.href = article.link;
        sourceLink.target = "_blank";
        sourceLink.rel = "noopener noreferrer";
        sourceLink.textContent = "Open source";
        event.appendChild(sourceLink);
      }
      timeline.appendChild(event);
    }
  });
}


const pictureSummary = document.getElementById("picture-summary");
const pictureTag = document.getElementById("picture-tag");
const pictureStatus = document.getElementById("picture-status");

async function loadBiggerPicture() {
  const feeds = [
    { file: "news.json", label: "Latest public news", field: "articles", target: "reports-section" },
    { file: "jets.json", label: "Public aviation reports", field: "articles", target: "jet-watch" },
    { file: "property.json", label: "Property & aviation disclosures", field: "articles", target: "property-aviation" },
    { file: "global-watch.json", label: "Global public signals", field: "articles", target: "global-monitor" },
    { file: "aircraft.json", label: "Aircraft register references", field: "aircraft", target: "aircraft-register" }
  ];
  pictureSummary.replaceChildren();
  const results = await Promise.all(feeds.map(async feed => {
    try {
      const response = await fetch("./" + feed.file + "?overview=" + Date.now(), { cache: "no-store" });
      if (!response.ok) throw new Error("not published");
      const data = await response.json();
      const items = Array.isArray(data[feed.field]) ? data[feed.field] : [];
      return { ...feed, count: items.length, updated: data.updated || null, ok: true };
    } catch {
      return { ...feed, count: 0, updated: null, ok: false };
    }
  }));
  results.forEach(result => {
    const card = document.createElement("a");
    card.className = "picture-card";
    card.href = "#" + result.target;
    card.setAttribute("aria-label", "Jump to " + result.label);
    card.title = "Jump to " + result.label;
    card.addEventListener("click", event => {
      event.preventDefault();
      const destination = document.getElementById(result.target);
      if (destination) destination.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    const heading = document.createElement("h3");
    heading.textContent = result.label;
    const count = document.createElement("strong");
    count.className = "picture-count";
    count.textContent = result.ok ? String(result.count) : "—";
    const detail = document.createElement("p");
    detail.textContent = result.ok
      ? (result.updated ? "Last checked " + formatDate(result.updated) : "Feed available; update time not supplied")
      : "Waiting for this public data feed";
    const freshness = document.createElement("span");
    freshness.className = "freshness";
    if (result.ok) {
      const status = feedFreshness(result.updated, result.file === "aircraft.json");
      freshness.classList.add("freshness-" + status.state);
      freshness.textContent = status.label;
    } else {
      freshness.classList.add("freshness-unknown");
      freshness.textContent = "Unavailable";
    }
    card.append(heading, count, detail, freshness);
    pictureSummary.appendChild(card);
  });
  const available = results.filter(item => item.ok).length;
  const total = results.reduce((sum, item) => sum + (item.ok ? item.count : 0), 0);
  pictureTag.textContent = available + " OF " + feeds.length + " FEEDS";
  const scheduled = results.filter(item => item.ok && item.file !== "aircraft.json");
  const freshCount = scheduled.filter(item => item.updated && (Date.now() - new Date(item.updated).getTime()) <= 8 * 3600000).length;
  pictureStatus.textContent = "Feed health: " + available + " of " + feeds.length + " feeds responding; " + freshCount + " of 4 scheduled feeds updated within 8 hours. " + total + " entries available. Counts are not importance, risk or connections.";
}

async function loadSystemUpdateStatus() {
  const status = document.getElementById("system-update-status");
  if (!status) return;
  try {
    const response = await fetch("./system-status.json?status=" + Date.now(), { cache: "no-store" });
    if (!response.ok) throw new Error("Status file unavailable");
    const data = await response.json();
    status.textContent = data.last_successful_feed_build
      ? "Last successful feed build: " + formatDate(data.last_successful_feed_build) + " · Times shown in your device's local time."
      : "Last successful feed build time is not available.";
    status.classList.toggle("system-update-warning", !data.last_successful_feed_build);
  } catch {
    status.textContent = "Last successful feed build: waiting for the next completed monitor run.";
    status.classList.add("system-update-warning");
  }
}

async function loadHeadlines() {
  const feeds = [
    { file: "news.json", label: "News", field: "articles" },
    { file: "jets.json", label: "Aviation", field: "articles" },
    { file: "property.json", label: "Property", field: "articles" },
    { file: "global-watch.json", label: "Global Watch", field: "articles" }
  ];
  const results = await Promise.all(feeds.map(async feed => {
    try {
      const response = await fetch("./" + feed.file + "?latest=" + Date.now(), { cache: "no-store" });
      if (!response.ok) throw new Error("Feed unavailable");
      const data = await response.json();
      const items = Array.isArray(data[feed.field]) ? data[feed.field] : [];
      return { feed, data, items, ok: true };
    } catch {
      return { feed, data: null, items: [], ok: false };
    }
  }));

  const combined = [];
  results.forEach(result => {
    result.items.forEach(item => {
      combined.push({
        ...item,
        category: item.category || "general",
        sourceLabel: result.feed.label,
        dateLabel: formatDate(item.published) + (item.source ? " · " + item.source : "")
      });
    });
  });

  try {
    const response = await fetch("./aircraft.json?latest=" + Date.now(), { cache: "no-store" });
    if (response.ok) {
      const data = await response.json();
      const references = Array.isArray(data.aircraft) ? data.aircraft : [];
      references.forEach(item => {
        combined.push({
          category: "general",
          topic: item.evidence || "Aircraft register reference",
          title: [item.person, item.aircraft].filter(Boolean).join(" — ") || "Aircraft reference",
          link: item.source || "",
          sourceLabel: "Aircraft register",
          dateLabel: "Reference entry · register updated " + formatDate(data.updated)
        });
      });
    }
  } catch {
    // The four news feeds remain usable if the reference register is unavailable.
  }

  combined.sort((a, b) => {
    const aTime = a.published ? Date.parse(a.published) : NaN;
    const bTime = b.published ? Date.parse(b.published) : NaN;
    if (Number.isNaN(aTime) && Number.isNaN(bTime)) return 0;
    if (Number.isNaN(aTime)) return 1;
    if (Number.isNaN(bTime)) return -1;
    return bTime - aTime;
  });

  articles = combined;
  render();
  const available = results.filter(result => result.ok).length;
  feedTag.textContent = "ALL-FEED REPORTS";
  feedStatus.textContent = combined.length + " entries across " + available + " of 4 report feeds, plus aircraft register references where available. Headlines are leads, not verified findings.";
  loadCorrections();
}
async function loadCorrections() {
  if (!correctionsList) return;
  try {
    const response = await fetch("./corrections.json?updated=" + Date.now(), { cache: "no-store" });
    if (!response.ok) throw new Error("Correction register unavailable");
    const data = await response.json();
    const entries = Array.isArray(data.corrections) ? data.corrections : [];
    correctionsList.replaceChildren();
    if (!entries.length) {
      correctionsList.textContent = "No corrections or withdrawals have been recorded. This does not mean every headline has been independently checked.";
      return;
    }
    entries.forEach(item => {
      const card = document.createElement("article");
      card.className = "report";
      const heading = document.createElement("strong");
      heading.textContent = item.status || "Correction notice";
      const detail = document.createElement("p");
      detail.textContent = item.title || "Report record";
      const note = document.createElement("p");
      note.textContent = [item.date, item.note].filter(Boolean).join(" · ");
      card.append(heading, detail, note);
      if (item.link) {
        const link = document.createElement("a");
        link.href = item.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "View source or correction";
        card.appendChild(link);
      }
      correctionsList.appendChild(card);
    });
  } catch {
    correctionsList.textContent = "Correction register is not available yet.";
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



const globalSummary = document.getElementById("global-summary");
const globalTag = document.getElementById("global-tag");
const globalStatus = document.getElementById("global-status");

async function loadGlobalMonitor() {
  try {
    const response = await fetch("./global-watch.json?updated=" + Date.now(), { cache: "no-store" });
    if (!response.ok) throw new Error("Global public-signal feed is not published yet");
    const data = await response.json();
    const groups = Array.isArray(data.groups) ? data.groups : [];
    globalSummary.replaceChildren();
    if (!groups.length) {
      globalSummary.textContent = "No matching public signal headlines were found in the latest check.";
    } else {
      groups.forEach(group => {
        const card = document.createElement("article");
        card.className = "report";
        const kind = document.createElement("span");
        kind.className = "kind";
        kind.textContent = group.label + " · " + (group.articles || []).length + " reports";
        const title = document.createElement("h3");
        title.textContent = group.headline || "Public reports collected";
        const detail = document.createElement("p");
        detail.textContent = (group.articles || []).slice(0, 3).map(item => item.title).join(" · ");
        const link = document.createElement("a");
        const first = (group.articles || [])[0];
        if (first && first.link) {
          link.href = first.link;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Read a supporting report";
          card.append(kind, title, detail, link);
        } else {
          card.append(kind, title, detail);
        }
        globalSummary.appendChild(card);
      });
    }
    globalTag.textContent = groups.length ? groups.length + " SIGNAL GROUPS" : "NO MATCHES";
    globalStatus.textContent = data.updated ? "Public signal feed checked " + formatDate(data.updated) + ". Coverage is not a threat score." : "Public signal feed connected.";
  } catch (error) {
    globalTag.textContent = "FEED PENDING";
    globalSummary.textContent = "Public global signals will appear after the next scheduled feed check.";
    globalStatus.textContent = error.message || "Global signal feed unavailable";
  }
}

async function loadAircraftRegister() {
  try {
    const response = await fetch("./aircraft.json?updated=" + Date.now(), { cache: "no-store" });
    if (!response.ok) throw new Error("Aircraft register is not published yet");
    const data = await response.json();
    const items = Array.isArray(data.aircraft) ? data.aircraft : [];
    aircraftList.replaceChildren();
    items.forEach(item => {
      const card = document.createElement("article");
      card.className = "report";
      const kind = document.createElement("span");
      kind.className = "kind";
      kind.textContent = item.evidence || "Evidence status not stated";
      const title = document.createElement("h3");
      title.textContent = item.person || "Unspecified individual";
      const detail = document.createElement("p");
      detail.textContent = [item.aircraft, item.relationship].filter(Boolean).join(" · ");
      const note = document.createElement("p");
      note.className = "small";
      note.textContent = item.note || "";
      const link = document.createElement("a");
      link.href = item.source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View supporting source";
      card.append(kind, title, detail, note, link);
      aircraftList.appendChild(card);
    });
    aircraftTag.textContent = "REFERENCE LIST";
    aircraftStatus.textContent = "Register reviewed " + formatDate(data.updated) + ". Entries are not live location information.";
  } catch (error) {
    aircraftTag.textContent = "REGISTER PENDING";
    aircraftList.textContent = "The aircraft register will appear when its data file is published.";
    aircraftStatus.textContent = error.message || "Aircraft register unavailable";
  }
}

filter.addEventListener("change", render);
loadBiggerPicture();
loadSystemUpdateStatus();
loadHeadlines();
loadJetReports();
loadPropertyReports();
loadGlobalMonitor();
loadAircraftRegister();
checkAviationAlerts(false);
window.setInterval(() => checkAviationAlerts(true), 15 * 60 * 1000);

const enable = document.getElementById("enable");
const test = document.getElementById("test");
const permission = document.getElementById("permission");
let aviationAlertBaselineReady = false;
const aviationSeenKey = "bw-alert-seen-links-v2";

function getSeenAviationLinks() {
  try { return new Set(JSON.parse(localStorage.getItem(aviationSeenKey) || "[]")); }
  catch { return new Set(); }
}

function saveSeenAviationLinks(links) {
  try { localStorage.setItem(aviationSeenKey, JSON.stringify([...links].slice(-500))); }
  catch (error) { console.warn("Could not save alert history", error); }
}

function classifyPublicAlert(item, source) {
  const text = ((item.topic || "") + " " + (item.title || "")).toLowerCase();
  const propertyTerms = /property|estate|mansion|home|real estate|land purchase|planning permission/;
  const purchaseTerms = /buy|buys|bought|purchase|purchases|purchased|acquire|acquires|acquired|sale|sells|sold/;
  const aircraftTerms = /aircraft|private jet|jet ownership|plane|gulfstream|bombardier|boeing|airbus|pilatus/;
  const ownershipTerms = /ownership|owns|owned|owner|acquire|acquired|purchase|purchased|buys|bought|register|registration/;

  if (source === "global") return { key: "global", label: "GLOBAL PUBLIC SIGNALS" };
  if (source === "property" && propertyTerms.test(text) && purchaseTerms.test(text)) {
    return { key: "property", label: "PROPERTY NEWS" };
  }
  if (aircraftTerms.test(text) && ownershipTerms.test(text)) {
    return { key: "ownership", label: "AIRCRAFT OWNERSHIP" };
  }
  if (source === "property" && propertyTerms.test(text)) {
    return { key: "property", label: "PROPERTY & OWNERSHIP DISCLOSURE" };
  }
  return { key: "aviation", label: "AVIATION NEWS" };
}

async function checkAviationAlerts(isBackgroundCheck = false) {
  try {
    const [jetsResponse, propertyResponse, globalResponse] = await Promise.all([
      fetch("./jets.json?alertcheck=" + Date.now(), { cache: "no-store" }),
      fetch("./property.json?alertcheck=" + Date.now(), { cache: "no-store" }),
      fetch("./global-watch.json?alertcheck=" + Date.now(), { cache: "no-store" })
    ]);
    if (!jetsResponse.ok || !propertyResponse.ok || !globalResponse.ok) return;
    const [jetsData, propertyData, globalData] = await Promise.all([jetsResponse.json(), propertyResponse.json(), globalResponse.json()]);
    const items = [
      ...(Array.isArray(jetsData.articles) ? jetsData.articles : []).map(item => ({ ...item, alertSource: "jets" })),
      ...(Array.isArray(propertyData.articles) ? propertyData.articles : []).map(item => ({ ...item, alertSource: "property" })),
      ...(Array.isArray(globalData.articles) ? globalData.articles : []).map(item => ({ ...item, alertSource: "global" }))
    ];
    const seen = getSeenAviationLinks();
    const currentLinks = items.map(item => item.link).filter(Boolean);
    if (!aviationAlertBaselineReady) {
      currentLinks.forEach(link => seen.add(link));
      saveSeenAviationLinks(seen);
      aviationAlertBaselineReady = true;
      return;
    }
    const fresh = items.filter(item => item.link && !seen.has(item.link));
    currentLinks.forEach(link => seen.add(link));
    saveSeenAviationLinks(seen);
    if (!isBackgroundCheck || !fresh.length || !("Notification" in window) || Notification.permission !== "granted") return;

    const groups = new Map();
    fresh.forEach(item => {
      const category = classifyPublicAlert(item, item.alertSource);
      if (!groups.has(category.key)) groups.set(category.key, { ...category, items: [] });
      groups.get(category.key).items.push(item);
    });

    const registration = await navigator.serviceWorker.ready;
    for (const group of groups.values()) {
      const firstTitle = group.items[0].title || "A new public report is available.";
      const body = group.items.length === 1
        ? firstTitle
        : group.items.length + " new reports. Latest: " + firstTitle;
      await registration.showNotification("Billionaire Watch — " + group.label, {
        body,
        tag: "bw-" + group.key + "-news",
        data: { url: "./" }
      });
    }
    permission.textContent = fresh.length + " new public report(s) found across " + groups.size + " alert categor" + (groups.size === 1 ? "y." : "ies.");
  } catch (error) {
    console.warn("Public alert check failed", error);
  }
}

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
    if (result === "granted") permission.textContent = "Notifications enabled. New public aviation reports can alert you while this app is open. Background alerts while the app is closed are not enabled.";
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
