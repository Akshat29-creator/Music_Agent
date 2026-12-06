import QRCode from "qrcode";

export async function generateQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    margin: 1,
    width: 180,
    color: {
      dark: "#f6f6fb",
      light: "#07070b",
    },
  });
}

export async function generateQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    margin: 1,
    width: 240,
    color: {
      dark: "#07070b",
      light: "#f6f6fb",
    },
  });
}
