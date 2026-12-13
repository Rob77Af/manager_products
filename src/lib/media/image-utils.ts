import type { OutputAspectRatio } from "@/components/studio/graphic-style-workbench";

export function getDimensionsForAspect(aspect: OutputAspectRatio): { w: number; h: number } {
  switch (aspect) {
    case "16:9":
      return { w: 1280, h: 720 };
    case "9:16":
      return { w: 1080, h: 1920 };
    case "4:5":
      return { w: 1080, h: 1350 };
    case "1:1":
      return { w: 1080, h: 1080 };
    default:
      return { w: 1280, h: 720 };
  }
}

export function buildGoogleImageSearchUrl(
  query: string,
  aspectRatio: OutputAspectRatio
): string {
  const orientationParam =
    aspectRatio === "16:9"
      ? "isz:l,iar:w"
      : aspectRatio === "9:16" || aspectRatio === "4:5"
        ? "isz:l,iar:t"
        : aspectRatio === "1:1"
          ? "isz:l,iar:s"
          : "isz:l";

  return `https://www.google.com/search?tbm=isch&tbs=${encodeURIComponent(
    orientationParam
  )}&q=${encodeURIComponent(query)}`;
}

export async function compressDataUrlForAspect(
  sourceDataUrl: string,
  aspect: OutputAspectRatio,
  maxBytes = 850_000
): Promise<string> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Falha ao carregar imagem."));
    img.src = sourceDataUrl;
  });

  const { w, h } = getDimensionsForAspect(aspect);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");

  const scale = Math.max(w / img.width, h / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);

  let quality = 0.84;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);
  while (dataUrl.length > maxBytes && quality > 0.4) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }
  return dataUrl;
}
