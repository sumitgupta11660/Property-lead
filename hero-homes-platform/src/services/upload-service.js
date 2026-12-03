"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { safeText } = require("../utils/input");

const MIME_EXTENSIONS = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);
function matchesSignature(mime, bytes) {
  if (mime === "image/png")
    return (
      bytes.length >= 8 &&
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  if (mime === "image/jpeg")
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  if (mime === "image/webp")
    return (
      bytes.length >= 12 &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP"
    );
  if (mime === "image/avif")
    return (
      bytes.length >= 12 &&
      bytes.toString("ascii", 4, 8) === "ftyp" &&
      /^(avif|avis)$/.test(bytes.toString("ascii", 8, 12))
    );
  return false;
}
class UploadService {
  constructor(uploadDir, limitBytes) {
    this.uploadDir = uploadDir;
    this.limitBytes = limitBytes;
    fs.mkdirSync(this.uploadDir, { recursive: true });
  }
  saveDataUrl(dataUrl, alt) {
    const match =
      /^data:(image\/(?:png|jpeg|webp|avif));base64,([A-Za-z0-9+/=]+)$/.exec(
        dataUrl || "",
      );
    if (!match)
      throw Object.assign(
        new Error("Choose a PNG, JPEG, WebP, or AVIF image."),
        { statusCode: 400 },
      );
    const bytes = Buffer.from(match[2], "base64");
    if (!bytes.length || bytes.length > this.limitBytes)
      throw Object.assign(new Error("Images must be smaller than 5 MB."), {
        statusCode: 413,
      });
    if (!matchesSignature(match[1], bytes))
      throw Object.assign(
        new Error("The selected file does not match its image type."),
        { statusCode: 400 },
      );
    const extension = MIME_EXTENSIONS.get(match[1]);
    const fileName = `${crypto.randomUUID()}.${extension}`;
    fs.writeFileSync(path.join(this.uploadDir, fileName), bytes, {
      flag: "wx",
      mode: 0o644,
    });
    return {
      url: `/uploads/${fileName}`,
      alt: safeText(alt, 160) || "Project image",
    };
  }
}

module.exports = { UploadService, matchesSignature };
