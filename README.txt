BILLIONAIRE WATCH — ANDROID PWA PROTOTYPE

What this is:
- A mobile-friendly installable web-app prototype.
- Category filtering for public reports.
- A notification permission and test-notification flow.
- Demo entries are explicitly labelled and are NOT real news.

Important limitations:
- It is not yet connected to live news sources.
- It does not send automatic verified-news alerts.
- Real push alerts require hosting over HTTPS, a push subscription service,
  a scheduled news-ingestion job, source verification and a secure backend.
- Browser notifications require the user to grant permission.
- Android Chrome can install a hosted PWA using its browser menu:
  "Add to Home screen" / "Install app".

Next build stage:
1. Host the PWA on an HTTPS domain.
2. Add a backend that collects public news and official statements.
3. Require source URLs, publication dates and corroboration before alerts.
4. Add Web Push (VAPID) and a user-controlled alert threshold.
5. Test installation and notifications on the target Samsung device.

Safety and privacy:
The app is designed for public reporting only. It must not track private
individual movements, private addresses, bunker entrances or security details.
