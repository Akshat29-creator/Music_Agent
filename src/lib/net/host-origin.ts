import os from "os";

/**
 * Resolves the host machine's private LAN IPv4 origin (e.g. http://192.168.1.101:3000)
 * so audience phones on local Wi-Fi reach the live DJ server.
 */
export function getLanOrigin(port = process.env.PORT || "3000"): string | null {
  try {
    const nets = os.networkInterfaces();
    const candidates: string[] = [];

    for (const [name, list] of Object.entries(nets)) {
      if (!list) continue;
      if (/vEthernet|WSL|Docker|Loopback|VirtualBox|VMware/i.test(name)) {
        continue;
      }
      for (const iface of list) {
        if (iface.family === "IPv4" && !iface.internal) {
          candidates.push(iface.address);
        }
      }
    }

    const preferred =
      candidates.find((ip) => ip.startsWith("192.168.")) ??
      candidates.find((ip) => ip.startsWith("10.")) ??
      candidates[0];

    return preferred ? `http://${preferred}:${port}` : null;
  } catch {
    return null;
  }
}

/**
 * Queries the running Docker `cueclub-tunnel` cloudflared metrics endpoint
 * for its active public HTTPS URL so QR codes work on any mobile network / AP-isolated Wi-Fi.
 */
export async function getPublicTunnelOrigin(): Promise<string | null> {
  const hosts = ["http://127.0.0.1:20241", "http://cueclub-tunnel:20241"];

  for (const base of hosts) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 350);
      const readyRes = await fetch(`${base}/ready`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!readyRes.ok) {
        clearTimeout(timer);
        continue;
      }
      const readyJson = (await readyRes.json()) as {
        status?: number;
        readyConnections?: number;
      };
      if ((readyJson.readyConnections ?? 0) < 1 && readyJson.status !== 200) {
        clearTimeout(timer);
        continue;
      }

      const res = await fetch(`${base}/quicktunnel`, {
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = (await res.json()) as { hostname?: string };
      if (data.hostname && /^[a-z0-9.-]+\.trycloudflare\.com$/i.test(data.hostname)) {
        return `https://${data.hostname}`;
      }
    } catch {
      // Tunnel container not active on this host; continue fallback
    }
  }

  return null;
}
