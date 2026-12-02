// Hardware & Browser Device Fingerprinting Utility
// Generates a deterministic SHA-256 Device ID (the web equivalent of a MAC address)

let cachedFingerprint = null;

export async function getDeviceFingerprint() {
  if (cachedFingerprint) {
    return cachedFingerprint;
  }

  const stored = localStorage.getItem("device_fingerprint");
  if (stored && stored.length === 64) {
    cachedFingerprint = stored;
    return stored;
  }

  const components = [];

  // 1. WebGL GPU Hardware & Renderer
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (gl) {
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      if (debugInfo) {
        components.push(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || "");
        components.push(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || "");
      } else {
        components.push(gl.getParameter(gl.VENDOR) || "");
        components.push(gl.getParameter(gl.RENDERER) || "");
      }
    } else {
      components.push("no-webgl");
    }
  } catch (e) {
    components.push("webgl-error");
  }

  // 2. Canvas 2D Cryptographic Signature
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 60;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.textBaseline = "top";
      ctx.font = "14px 'Arial', sans-serif";
      ctx.fillStyle = "#f60";
      ctx.fillRect(125, 1, 62, 20);
      ctx.fillStyle = "#069";
      ctx.fillText("SmartPOS-DevSig 2026 🔒", 2, 15);
      ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
      ctx.fillText("SmartPOS-DevSig 2026 🔒", 4, 17);
      components.push(canvas.toDataURL());
    } else {
      components.push("no-2d-canvas");
    }
  } catch (e) {
    components.push("canvas-error");
  }

  // 3. Screen Geometry & Color Depth
  try {
    components.push(window.screen.width || 0);
    components.push(window.screen.height || 0);
    components.push(window.screen.colorDepth || 0);
    components.push(window.screen.pixelDepth || 0);
    components.push(window.devicePixelRatio || 1);
  } catch (e) {
    components.push("screen-error");
  }

  // 4. Hardware Concurrency (CPU Cores) & RAM
  try {
    components.push(navigator.hardwareConcurrency || "cores-unknown");
    components.push(navigator.deviceMemory || "ram-unknown");
    components.push(navigator.maxTouchPoints || 0);
  } catch (e) {
    components.push("hw-error");
  }

  // 5. Operating System Platform, Language & Timezone
  try {
    components.push(navigator.platform || "");
    components.push(navigator.language || "");
    components.push(Intl.DateTimeFormat().resolvedOptions().timeZone || "");
  } catch (e) {
    components.push("env-error");
  }

  // Generate SHA-256 Hash
  const rawString = components.join("###");
  let hashHex = "";

  try {
    const msgBuffer = new TextEncoder().encode(rawString);
    const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    // Fallback simple 64-char hash if subtle crypto fails
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < rawString.length; i++) {
      const ch = rawString.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
    h2 = Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    const part = (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
    hashHex = (part + part + part + part).slice(0, 64);
  }

  cachedFingerprint = hashHex;
  try {
    localStorage.setItem("device_fingerprint", hashHex);
  } catch (e) {}

  return hashHex;
}
