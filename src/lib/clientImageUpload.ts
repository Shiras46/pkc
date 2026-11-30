/**
 * Utility for converting images to WebP format in the browser before upload,
 * providing instant preview, and safely uploading to /api/upload.
 */

export interface WebPConversionResult {
    file: File;
    previewUrl: string;
    originalSize: number;
    webpSize: number;
    savedPercent: number;
}

/**
 * Converts any browser-supported image (JPEG, PNG, HEIC, TIFF, WebP, etc.)
 * into a modern, compressed WebP image in the browser.
 * 
 * - Preserves aspect ratio with max bounds (default 2560px).
 * - Drastically reduces payload size (typically 80-95% smaller) before network transmission.
 * - Prevents Nginx/proxy 413 "Request Entity Too Large" errors.
 */
export async function convertImageToWebP(
    file: File,
    maxWidth = 2048,
    maxHeight = 2048,
    quality = 0.85
): Promise<WebPConversionResult> {
    const originalSize = file.size;

    const isSvg = file.type === 'image/svg+xml' || /\.svgz?$/i.test(file.name);
    const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name);
    const isImage = file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|avif|gif|bmp|tiff|tif|heic|heif|jfif|svg|svgz|ico|raw|cr2|nef|arw|dng|jpe)$/i.test(file.name);

    // If it's SVG (vector) or GIF (animated), preserve original format and allow server to process
    if (isSvg || isGif) {
        return {
            file,
            previewUrl: URL.createObjectURL(file),
            originalSize,
            webpSize: originalSize,
            savedPercent: 0,
        };
    }

    // If it's not an image (e.g. video or other file), bypass conversion
    if (!isImage) {
        return {
            file,
            previewUrl: URL.createObjectURL(file),
            originalSize,
            webpSize: originalSize,
            savedPercent: 0,
        };
    }

    // High performance off-thread bitmap decoding (handles huge DSLR / Sony DSC photos smoothly)
    if (typeof createImageBitmap === 'function') {
        try {
            const bitmap = await createImageBitmap(file);
            let { width, height } = bitmap;
            if (width > maxWidth || height > maxHeight) {
                if (width / maxWidth > height / maxHeight) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                } else {
                    width = Math.round((width * maxHeight) / height);
                    height = maxHeight;
                }
            }

            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, width);
            canvas.height = Math.max(1, height);
            const ctx = canvas.getContext('2d');

            if (ctx) {
                ctx.drawImage(bitmap, 0, 0, width, height);
                bitmap.close();

                const blob = await new Promise<Blob | null>((res) => {
                    canvas.toBlob((b) => {
                        if (b) return res(b);
                        // Fallback to jpeg if webp canvas encoding returns null
                        canvas.toBlob((jb) => res(jb), 'image/jpeg', quality);
                    }, 'image/webp', quality);
                });

                if (blob) {
                    const isWebp = blob.type === 'image/webp';
                    const ext = isWebp ? 'webp' : 'jpg';
                    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
                    const cleanName = baseName.replace(/[^a-zA-Z0-9_-]/g, '') || 'image';
                    const convertedFile = new File([blob], `${cleanName}.${ext}`, { type: blob.type });
                    const previewUrl = URL.createObjectURL(convertedFile);
                    const webpSize = blob.size;
                    const saved = originalSize > 0 ? Math.max(0, Math.round(((originalSize - webpSize) / originalSize) * 100)) : 0;

                    return {
                        file: convertedFile,
                        previewUrl,
                        originalSize,
                        webpSize,
                        savedPercent: saved,
                    };
                }
            }
        } catch (bitmapErr) {
            console.warn('createImageBitmap conversion failed, falling back to standard Image:', bitmapErr);
        }
    }

    // Standard HTMLImageElement fallback
    return new Promise((resolve) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);

        img.onload = () => {
            URL.revokeObjectURL(objectUrl);

            let { width, height } = img;
            if (width > maxWidth || height > maxHeight) {
                if (width / maxWidth > height / maxHeight) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                } else {
                    width = Math.round((width * maxHeight) / height);
                    height = maxHeight;
                }
            }

            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, width);
            canvas.height = Math.max(1, height);
            const ctx = canvas.getContext('2d');

            if (!ctx) {
                return resolve({
                    file,
                    previewUrl: URL.createObjectURL(file),
                    originalSize,
                    webpSize: originalSize,
                    savedPercent: 0,
                });
            }

            // Draw image to canvas
            ctx.drawImage(img, 0, 0, width, height);

            canvas.toBlob(
                (blob) => {
                    if (!blob) {
                        // Fallback to jpeg if webp canvas encoding fails
                        canvas.toBlob((fallbackBlob) => {
                            if (!fallbackBlob) {
                                return resolve({
                                    file,
                                    previewUrl: URL.createObjectURL(file),
                                    originalSize,
                                    webpSize: originalSize,
                                    savedPercent: 0,
                                });
                            }
                            const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
                            const cleanName = baseName.replace(/[^a-zA-Z0-9_-]/g, '') || 'image';
                            const fallbackFile = new File([fallbackBlob], `${cleanName}.jpg`, { type: 'image/jpeg' });
                            return resolve({
                                file: fallbackFile,
                                previewUrl: URL.createObjectURL(fallbackFile),
                                originalSize,
                                webpSize: fallbackBlob.size,
                                savedPercent: originalSize > 0 ? Math.max(0, Math.round(((originalSize - fallbackBlob.size) / originalSize) * 100)) : 0,
                            });
                        }, 'image/jpeg', quality);
                        return;
                    }

                    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
                    const cleanName = baseName.replace(/[^a-zA-Z0-9_-]/g, '') || 'image';
                    const webpFile = new File([blob], `${cleanName}.webp`, { type: 'image/webp' });
                    const previewUrl = URL.createObjectURL(webpFile);
                    const webpSize = blob.size;
                    const saved = originalSize > 0 ? Math.max(0, Math.round(((originalSize - webpSize) / originalSize) * 100)) : 0;

                    resolve({
                        file: webpFile,
                        previewUrl,
                        originalSize,
                        webpSize,
                        savedPercent: saved,
                    });
                },
                'image/webp',
                quality
            );
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve({
                file,
                previewUrl: URL.createObjectURL(file),
                originalSize,
                webpSize: originalSize,
                savedPercent: 0,
            });
        };

        img.src = objectUrl;
    });
}

/**
 * Safely uploads a file to /api/upload.
 * Correctly inspects response status and content-type so HTML errors (413, 502, 504)
 * do not trigger "Unexpected token '<', '<html>' is not valid JSON".
 */
export async function uploadFileSafely(file: File): Promise<{
    url: string;
    format: string;
    originalSize?: number;
    compressedSize?: number;
}> {
    const formData = new FormData();
    formData.set('file', file);

    const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
    });

    const contentType = res.headers.get('content-type') || '';

    if (!res.ok) {
        if (contentType.includes('application/json')) {
            const errJson = await res.json().catch(() => null);
            throw new Error(errJson?.error || errJson?.message || `Upload failed with status ${res.status}`);
        } else {
            // Received non-JSON (e.g. Nginx 413 Request Entity Too Large or 502/504 HTML page)
            if (res.status === 413) {
                throw new Error('The uploaded file exceeds the server size limit. Please choose a smaller image.');
            } else if (res.status === 401) {
                throw new Error('Your admin session has expired. Please refresh the page and log in again.');
            } else if (res.status === 502 || res.status === 504 || res.status === 524) {
                throw new Error('Upload request timed out on the network. The image is now optimized—please click Upload again.');
            } else {
                throw new Error(`Upload failed with server status ${res.status}.`);
            }
        }
    }

    if (!contentType.includes('application/json')) {
        throw new Error('Server returned an unexpected response format. Please try again.');
    }

    const data = await res.json();
    if (!data?.url) {
        throw new Error(data?.error || 'Invalid server response: missing file URL.');
    }

    return data;
}
