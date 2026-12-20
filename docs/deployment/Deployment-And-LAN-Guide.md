# PlayCircle V1.0 — Deployment, Local Production & LAN Guide

- **Author:** Deepak P
- **Budget:** Strictly ₹0

## 1. Local Production Build & Start
```powershell
pnpm install --frozen-lockfile
pnpm build
pnpm start
```
Serves compiled `apps/web/dist`, `/health`, and Socket.IO from one Node.js HTTP server (`PORT=3001` default).

## 2. Trusted Private Wi-Fi / Hotspot LAN Host
- **Windows:** Double-click `scripts\Start-PlayCircle.bat` or run `pnpm lan`.
- **macOS:** Double-click `scripts/Start-PlayCircle.command`.
- **Linux:** Run `./scripts/start-playcircle.sh` or `pnpm lan`.

Displays local IPv4 address + terminal QR code. Ordinary HTTP LAN traffic is unencrypted — use ONLY on trusted private Wi-Fi/hotspot and press `Ctrl+C` when finished.

## 3. Free Cloud Deployment (Render Free Web Service — Pending Approval)
Do **not** deploy externally without owner approval or enter payment details.
When approved:
- Build command: `pnpm install --frozen-lockfile && pnpm build`
- Start command: `pnpm start`
- Health check path: `/health`
- Environment variables: `PORT` (assigned by Render), `MAX_ROOMS=100`
- Remember: free tier sleeps after inactivity (~15 min) and in-memory rooms vanish on restart. Offline and LAN play remain unaffected.

## 4. Rollback Procedure
1. Pause new room creation / notify active players if planned.
2. Redeploy previous tested revision tag.
3. Preserve IndexedDB schema compatibility (never downgrade destructively).
4. Re-verify `/health`, manifest, offline reload, and a trial room.
