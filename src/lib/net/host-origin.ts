import os from "os";

/**
 * Resolves the host machine's private LAN IPv4 origin (e.g. http://192.168.1.101:3000)
 * so audience phones scanning the QR code on local Wi-Fi reach the live DJ server
 * instead of failing on http://localhost.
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
