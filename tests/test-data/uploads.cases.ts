export const allowedMimeTypes = ["image/png", "image/jpeg", "image/webp"];

export const invalidUploadFiles = [
    { name: "unsupported MIME type", mimeType: "text/plain", buffer: Buffer.from("text") },
    { name: "empty file", mimeType: "image/png", buffer: Buffer.alloc(0) },
    { name: "file over 5 MB", mimeType: "image/png", buffer: Buffer.alloc(5 * 1024 * 1024 + 1) },
  ];

export const invalidImageUrls = ["", " ", null, 123];

export const unsafeImageFilenames = ["missing.png", "file.txt", "..%5C..%5C.env", "%2e%2e%2f.env"];
