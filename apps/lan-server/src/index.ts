import os from 'node:os';
import QRCode from 'qrcode';
import { createPlayCircleServer } from '@playcircle/server';

export function detectLanIpv4Addresses(): string[] {
  const nets = os.networkInterfaces();
  const addresses: string[] = [];
  for (const list of Object.values(nets)) {
    if (!list) continue;
    for (const iface of list) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  return addresses;
}

async function startLanHost() {
  const port = Number(process.env.PORT ?? 3002);
  const server = await createPlayCircleServer({
    host: '0.0.0.0',
    port,
    mode: 'lan',
  });

  const ips = detectLanIpv4Addresses();
  const primaryUrl = ips[0] ? `http://${ips[0]}:${port}` : `http://127.0.0.1:${port}`;

  console.log('');
  console.log('====================================================');
  console.log('  PlayCircle Trusted LAN Host');
  console.log('====================================================');
  console.log(`  Primary URL : ${primaryUrl}`);
  if (ips.length > 1) {
    console.log(`  Other IPs   : ${ips.slice(1).map((ip) => `http://${ip}:${port}`).join(', ')}`);
  }
  console.log('');
  console.log('  WARNING: Ordinary HTTP LAN traffic is unencrypted.');
  console.log('  Use ONLY on trusted private Wi-Fi or phone hotspot.');
  console.log('  Do NOT reuse cloud credentials on LAN.');
  console.log('  Press Ctrl+C to stop the host cleanly.');
  console.log('====================================================');
  console.log('');

  try {
    const qrAscii = await QRCode.toString(primaryUrl, { type: 'terminal', small: true });
    console.log(qrAscii);
  } catch {
    console.log('(QR terminal render unavailable; share the URL above.)');
  }

  const shutdown = async () => {
    console.log('\nStopping PlayCircle LAN host...');
    await server.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

void startLanHost();
