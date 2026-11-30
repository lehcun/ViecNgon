const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const CROP_HOLE_RATIO = 0.78;
const OUTPUT_SIZE_PX = 512;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;
export const ZOOM_STEP = 0.1;

export function validateAvatarImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return "Chỉ hỗ trợ ảnh định dạng JPG, PNG, WEBP hoặc GIF.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Dung lượng ảnh tối đa là 5MB.";
  }
  return null;
}

export function getNormalizedImageRatio(
  width: number,
  height: number,
): { normW: number; normH: number } {
  if (width <= 0 || height <= 0) {
    return { normW: 1, normH: 1 };
  }
  const aspect = width / height;
  if (aspect >= 1) {
    return { normW: aspect, normH: 1 };
  }
  return { normW: 1, normH: 1 / aspect };
}

export function clampPanOffset(
  panX: number,
  panY: number,
  zoom: number,
  naturalWidth: number,
  naturalHeight: number,
): { x: number; y: number } {
  const { normW, normH } = getNormalizedImageRatio(naturalWidth, naturalHeight);
  const maxX = Math.max(0, (normW * zoom - 1) / 2);
  const maxY = Math.max(0, (normH * zoom - 1) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, panX)),
    y: Math.min(maxY, Math.max(-maxY, panY)),
  };
}

export function exportCroppedImageFile(params: {
  imageElement: HTMLImageElement;
  originalFile: File;
  zoom: number;
  pan: { x: number; y: number };
}): Promise<File> {
  return new Promise((resolve, reject) => {
    const { imageElement, originalFile, zoom, pan } = params;
    const natW = imageElement.naturalWidth;
    const natH = imageElement.naturalHeight;
    if (!natW || !natH) {
      reject(new Error("Ảnh chưa sẵn sàng để cắt, vui lòng thử lại."));
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE_PX;
    canvas.height = OUTPUT_SIZE_PX;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Trình duyệt không hỗ trợ xử lý ảnh Canvas."));
      return;
    }

    const { normW, normH } = getNormalizedImageRatio(natW, natH);
    const drawW = normW * zoom * OUTPUT_SIZE_PX;
    const drawH = normH * zoom * OUTPUT_SIZE_PX;
    const centerX = OUTPUT_SIZE_PX / 2 + pan.x * OUTPUT_SIZE_PX;
    const centerY = OUTPUT_SIZE_PX / 2 + pan.y * OUTPUT_SIZE_PX;

    const keepAlpha =
      originalFile.type === "image/png" || originalFile.type === "image/webp";
    const outputMime = keepAlpha ? "image/png" : "image/jpeg";
    const ext = keepAlpha ? "png" : "jpg";

    if (!keepAlpha) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, OUTPUT_SIZE_PX, OUTPUT_SIZE_PX);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      imageElement,
      centerX - drawW / 2,
      centerY - drawH / 2,
      drawW,
      drawH,
    );

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Không thể tạo tệp ảnh đã cắt."));
          return;
        }
        const baseName = originalFile.name.replace(/\.[^.]+$/, "") || "avatar";
        resolve(
          new File([blob], `${baseName}-cropped.${ext}`, { type: outputMime }),
        );
      },
      outputMime,
      keepAlpha ? undefined : 0.92,
    );
  });
}
