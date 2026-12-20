# Physical Device Verification Checklist — PlayCircle V0.1

> **Status:** PENDING — Do not mark V0.1 device exit complete until observed on a real phone and recorded below.

---

## Safe, Free HTTPS Testing Procedure (Android Phone, ₹0)

Browsers require **HTTPS** (or `localhost`) for Service Worker installation and **Install App / Add to Home Screen**. A plain `http://192.168.x.x` LAN address works for browsing, but **will not** enable offline PWA installation on Android Chrome.

### Option A: USB Port Forwarding via Chrome DevTools (Recommended, ₹0, No External Hosting)

This keeps everything 100% local with zero public exposure and gives Android Chrome `http://localhost:4173`, which is treated as a **secure context** for Service Worker + PWA install!

1. **Build and start the production preview on your PC:**
   ```powershell
   pnpm build
   node apps/web/node_modules/vite/bin/vite.js preview apps/web --host 127.0.0.1 --port 4173 --strictPort
   ```
2. **Connect your Android phone** via USB with **USB Debugging** enabled.
3. On your PC, open Chrome and go to `chrome://inspect/#devices`.
4. Click **Port forwarding…** and add:
   - Port: `4173`
   - IP address and port: `127.0.0.1:4173`
   - Check **Enable port forwarding** and click **Done**.
5. On your Android phone, open Chrome and navigate to:
   ```
   http://localhost:4173
   ```
6. Wait until the top badge reads **Offline Ready** (verifies active service worker + required cached files).
7. Tap the **Install app** button (or Chrome menu `⋮` → **Install app** / **Add to Home screen**).
8. Open **PlayCircle** from the home screen, edit your nickname (e.g., `Deepak`), switch theme to **Light**, and write a **Local test save** in Settings.
9. **Close** PlayCircle completely (swipe away from Recents).
10. **Enable Airplane Mode** on the phone (Wi-Fi + mobile data OFF).
11. **Reopen PlayCircle** from the home screen icon.
12. Stop the preview server on your PC (`Ctrl+C`) when finished.

> **Do NOT deploy externally or add paid services/tunnels without explicit approval.**

---

## Acceptance Checklist (Record Observed Results)

| # | Check | Expected | Observed | Pass/Fail |
| --- | --- | --- | --- | --- |
| 1 | Fresh open over secure context | App loads, no errors | _Pending_ | _Pending_ |
| 2 | Offline readiness check | Badge shows **Offline Ready** after cache verification | _Pending_ | _Pending_ |
| 3 | Install prompt / Add to Home Screen | PlayCircle icon + name appear on home screen | _Pending_ | _Pending_ |
| 4 | Save nickname, avatar & theme | Changes persist on reload while online | _Pending_ | _Pending_ |
| 5 | Write test save & simulate failure | Honest warning appears; retry preserves/saves cleanly | _Pending_ | _Pending_ |
| 6 | Close app + enable Airplane Mode + reopen | App launches cleanly offline; shows **Offline** + **Offline Ready** | _Pending_ | _Pending_ |
| 7 | Recover guest state offline | Same nickname, avatar, Light theme, and Resume test save visible | _Pending_ | _Pending_ |
| 8 | Touch targets & small width | Comfortable taps, no horizontal scrolling | _Pending_ | _Pending_ |
| 9 | Manual TalkBack screen reader check | Headings, nav, switches, live announcements, and dialog focus return readable | _Pending_ | _Pending_ |

---

## Device Evidence Log

- **Tester:** _Pending_
- **Phone Model / OS Version:** _Pending_
- **Browser Version:** _Pending_
- **Date Tested:** _Pending_
- **Build Identifier:** `playcircle@0.1.0`
- **Issues Found:** _None recorded yet_
