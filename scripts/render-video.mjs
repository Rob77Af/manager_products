import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const BASE_URL = (process.env.MANAGER_URL || "https://manager-products-five.vercel.app").replace(/\/+$/, "");
const CRON_SECRET = process.env.CRON_SECRET?.trim();
const POST_ID = process.env.SOCIAL_POST_ID?.trim();
const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim();

if (!CRON_SECRET || !POST_ID) {
  console.error("Missing CRON_SECRET or SOCIAL_POST_ID");
  process.exit(1);
}

const workDir = path.resolve("tmp_render");
fs.mkdirSync(workDir, { recursive: true });
const fontsDir = path.resolve("assets/fonts");

function runFfprobe(args) {
  return execFileSync("ffprobe", args, { encoding: "utf8" }).trim();
}

function getMediaDurationSec(filePath, fallback = 30) {
  try {
    const out = runFfprobe([
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ]);
    const parsed = Number(out);
    if (Number.isFinite(parsed) && parsed > 0.5) return parsed;
  } catch (err) {
    console.warn(`ffprobe duration failed for ${filePath}:`, err?.message || err);
  }
  return fallback;
}

function hasAudioStream(filePath) {
  try {
    const out = runFfprobe([
      "-v",
      "error",
      "-select_streams",
      "a",
      "-show_entries",
      "stream=index",
      "-of",
      "csv=p=0",
      filePath,
    ]);
    return out.length > 0;
  } catch {
    return false;
  }
}

async function fetchPostAndConfig() {
  const res = await fetch(`${BASE_URL}/api/v1/social/${encodeURIComponent(POST_ID)}`, {
    headers: { Authorization: `Bearer ${CRON_SECRET}` },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch social post: HTTP ${res.status}`);
  }
  return await res.json();
}

async function saveMediaAssetToFile(source, outBasePath) {
  if (typeof source !== "string" || !source.trim()) return null;
  const trimmed = source.trim();

  if (trimmed.startsWith("data:")) {
    const commaIdx = trimmed.indexOf(",");
    if (commaIdx === -1) return null;
    const header = trimmed.slice(5, commaIdx);
    const base64 = trimmed.slice(commaIdx + 1);
    const ext = header.includes("png")
      ? "png"
      : header.includes("webp")
        ? "webp"
        : header.includes("mp3") || header.includes("mpeg")
          ? "mp3"
          : header.includes("wav")
            ? "wav"
            : "bin";
    const fullPath = `${outBasePath}.${ext}`;
    fs.writeFileSync(fullPath, Buffer.from(base64, "base64"));
    return fullPath;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    const res = await fetch(trimmed);
    if (!res.ok) {
      throw new Error(`Download failed (${res.status}) for ${trimmed.slice(0, 90)}`);
    }
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    const urlPath = new URL(trimmed).pathname.toLowerCase();
    let ext = "bin";
    if (urlPath.endsWith(".mp4") || contentType.includes("mp4")) ext = "mp4";
    else if (urlPath.endsWith(".mp3") || contentType.includes("mpeg")) ext = "mp3";
    else if (urlPath.endsWith(".m4a") || contentType.includes("m4a")) ext = "m4a";
    else if (urlPath.endsWith(".wav") || contentType.includes("wav")) ext = "wav";
    else if (urlPath.endsWith(".png") || contentType.includes("png")) ext = "png";
    else if (urlPath.endsWith(".jpg") || urlPath.endsWith(".jpeg") || contentType.includes("jpeg"))
      ext = "jpg";
    else if (urlPath.endsWith(".webp") || contentType.includes("webp")) ext = "webp";

    const buf = Buffer.from(await res.arrayBuffer());
    const fullPath = `${outBasePath}.${ext}`;
    fs.writeFileSync(fullPath, buf);
    return fullPath;
  }

  return null;
}

async function generateSceneImage(prompt, outPath, sceneIndex, aspectLabel) {
  if (!GEMINI_API_KEY) {
    console.warn(`[scene ${sceneIndex}] GEMINI_API_KEY missing, using fallback image.`);
    return false;
  }

  const modelsToTry = ["gemini-nano-banana-2.1", "gemini-3.1-flash-lite-image"];
  for (const model of modelsToTry) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Create a high-contrast ${aspectLabel} editorial Formula 1 photograph in dark broadcast noir style with subtle gold rim lighting, zero text, zero watermark: ${prompt}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ["TEXT", "IMAGE"],
            },
          }),
        }
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.warn(
          `[scene ${sceneIndex}] Model ${model} failed (HTTP ${res.status}): ${errText.slice(0, 180)}`
        );
        continue;
      }
      const data = await res.json();
      const imgPart = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      if (!imgPart?.inlineData?.data) {
        console.warn(`[scene ${sceneIndex}] Model ${model} returned no inlineData image.`);
        continue;
      }
      fs.writeFileSync(outPath, Buffer.from(imgPart.inlineData.data, "base64"));
      console.log(`[scene ${sceneIndex}] Generated image via ${model}`);
      return true;
    } catch (err) {
      console.warn(`[scene ${sceneIndex}] Model ${model} exception:`, err?.message || err);
    }
  }
  return false;
}

function createFallbackImage(outPath, width, height) {
  const barHeight = Math.max(16, Math.round(height * 0.012));
  execFileSync("ffmpeg", [
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=0x0A0A0A:s=${width}x${height}:d=1`,
    "-vf",
    `drawbox=x=0:y=0:w=${width}:h=${barHeight}:color=0xF5C518:t=fill,drawbox=x=0:y=${height - barHeight}:w=${width}:h=${barHeight}:color=0xF5C518:t=fill`,
    "-frames:v",
    "1",
    "-update",
    "1",
    outPath,
  ]);
}

function parseSrtTime(raw) {
  const m = raw.trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{1,3})$/);
  if (!m) return 0;
  return (
    Number(m[1]) * 3600 +
    Number(m[2]) * 60 +
    Number(m[3]) +
    Number(m[4].padEnd(3, "0")) / 1000
  );
}

function parseSrtBlocks(srt) {
  const chunks = String(srt || "")
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/\n\s*\n/);
  const blocks = [];
  for (const chunk of chunks) {
    const lines = chunk.split("\n").map((l) => l.trimEnd()).filter(Boolean);
    if (lines.length < 2) continue;
    const timingLineIdx = lines[1].includes("-->") ? 1 : lines[0].includes("-->") ? 0 : -1;
    if (timingLineIdx === -1) continue;
    const [rawStart, rawEnd] = lines[timingLineIdx].split("-->").map((s) => s.trim());
    const text = lines.slice(timingLineIdx + 1).join("\\N").trim();
    if (!text) continue;
    blocks.push({
      startSec: parseSrtTime(rawStart),
      endSec: parseSrtTime(rawEnd),
      text,
    });
  }
  return blocks;
}

function formatAssTime(totalSec) {
  const clamped = Math.max(0, totalSec);
  const csTotal = Math.round(clamped * 100);
  const h = Math.floor(csTotal / 360000);
  const m = Math.floor((csTotal % 360000) / 6000);
  const s = Math.floor((csTotal % 6000) / 100);
  const cs = csTotal % 100;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function hexToAssColor(hex, opacity = 1) {
  const clean = /^#[0-9a-fA-F]{6}$/.test(String(hex || "").trim())
    ? String(hex).trim().slice(1)
    : "FFFFFF";
  const r = clean.slice(0, 2);
  const g = clean.slice(2, 4);
  const b = clean.slice(4, 6);
  const alphaByte = Math.round((1 - Math.min(1, Math.max(0, opacity))) * 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
  return `&H${alphaByte}${b}${g}${r}`.toUpperCase();
}

function buildAssSubtitles({ srt, audioDurationSec, style, width, height }) {
  const rawBlocks = parseSrtBlocks(srt);
  if (rawBlocks.length === 0) return "";

  // Proportionally align subtitle timings if they drift past or stop far short of real audio
  const lastEnd = rawBlocks[rawBlocks.length - 1].endSec || audioDurationSec;
  const needsRescale = lastEnd > audioDurationSec + 0.5 || lastEnd < audioDurationSec * 0.72;
  const scaleFactor = needsRescale && lastEnd > 0 ? audioDurationSec / lastEnd : 1;

  const primaryColour = hexToAssColor(style.primaryColor || "#FFFFFF", 1);
  const outlineColour = hexToAssColor(style.outlineColor || "#000000", 1);
  const backColour = style.boxEnabled
    ? hexToAssColor(style.boxColor || "#000000", style.boxOpacity ?? 0.72)
    : "&H80000000";
  const borderStyle = style.boxEnabled ? 3 : 1;
  const outline = style.boxEnabled ? Math.max(8, Number(style.outlineWidth) || 3) : Number(style.outlineWidth) || 3;
  const shadow = style.boxEnabled ? 0 : 1;
  const alignment = style.alignment === "top" ? 8 : style.alignment === "middle" ? 5 : 2;
  const boldFlag = style.bold === false ? 0 : -1;
  const fontName = style.fontFamily || "Play";
  const fontSize = Math.round(Number(style.fontSize) || 56);
  const marginV = Math.round(Number(style.marginV) || 340);

  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Default,${fontName},${fontSize},${primaryColour},${primaryColour},${outlineColour},${backColour},${boldFlag},0,0,0,100,100,0,0,${borderStyle},${outline},${shadow},${alignment},70,70,${marginV},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  const events = rawBlocks.map((b) => {
    const start = formatAssTime(b.startSec * scaleFactor);
    const end = formatAssTime(Math.min(audioDurationSec, Math.max(b.startSec * scaleFactor + 0.35, b.endSec * scaleFactor)));
    return `Dialogue: 0,${start},${end},Default,,0,0,0,,${b.text}`;
  });

  return [...header, ...events, ""].join("\n");
}

function escapeFilterPath(p) {
  return p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

function normalizeBumperClip(inputPath, outClipPath, width, height, durationSec) {
  const isVideo = inputPath.endsWith(".mp4") || inputPath.endsWith(".mov") || inputPath.endsWith(".webm");
  const scaleCrop = `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},fps=30,setsar=1,format=yuv420p`;

  if (isVideo) {
    if (hasAudioStream(inputPath)) {
      execFileSync("ffmpeg", [
        "-y",
        "-i",
        inputPath,
        "-vf",
        scaleCrop,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-c:a",
        "aac",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-b:a",
        "192k",
        outClipPath,
      ]);
    } else {
      execFileSync("ffmpeg", [
        "-y",
        "-i",
        inputPath,
        "-f",
        "lavfi",
        "-i",
        "anullsrc=channel_layout=stereo:sample_rate=48000",
        "-vf",
        scaleCrop,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-c:a",
        "aac",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-b:a",
        "192k",
        "-shortest",
        outClipPath,
      ]);
    }
    return;
  }

  execFileSync("ffmpeg", [
    "-y",
    "-loop",
    "1",
    "-t",
    String(durationSec),
    "-i",
    inputPath,
    "-f",
    "lavfi",
    "-t",
    String(durationSec),
    "-i",
    "anullsrc=channel_layout=stereo:sample_rate=48000",
    "-vf",
    scaleCrop,
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-c:a",
    "aac",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-b:a",
    "192k",
    "-shortest",
    outClipPath,
  ]);
}

async function main() {
  const { post, resolvedVideoConfig } = await fetchPostAndConfig();
  if (!post.audioDataUrl) {
    throw new Error("This social post does not have TTS audio yet.");
  }

  const profileMeta = resolvedVideoConfig?.profileMeta || {
    width: 1080,
    height: 1920,
    aspectLabel: "9:16",
  };
  const width = Number(profileMeta.width) || 1080;
  const height = Number(profileMeta.height) || 1920;
  const aspectLabel = profileMeta.aspectLabel || "9:16";

  const narrationPath = await saveMediaAssetToFile(post.audioDataUrl, path.join(workDir, "narration_raw"));
  if (!narrationPath) {
    throw new Error("Could not decode narration audioDataUrl.");
  }
  const normalizedVoicePath = path.join(workDir, "voice_48k.wav");
  execFileSync("ffmpeg", ["-y", "-i", narrationPath, "-ar", "48000", "-ac", "2", normalizedVoicePath]);
  const realAudioDuration = getMediaDurationSec(normalizedVoicePath, 30);
  console.log(`[audio] Real narration duration: ${realAudioDuration.toFixed(2)}s`);

  // Mix optional background soundtrack from Cloudflare R2 / configured trackUrl
  let finalMainAudioPath = normalizedVoicePath;
  const soundtrack = resolvedVideoConfig?.soundtrack;
  if (soundtrack?.enabled && soundtrack.trackUrl) {
    try {
      const musicFile = await saveMediaAssetToFile(
        soundtrack.trackUrl,
        path.join(workDir, "soundtrack_raw")
      );
      if (musicFile) {
        const musicVol = Math.min(0.8, Math.max(0.02, Number(soundtrack.volume) || 0.14));
        const fadeSec = Math.min(realAudioDuration * 0.4, Math.max(0.3, Number(soundtrack.fadeOutSec) || 1.5));
        const fadeStart = Math.max(0, realAudioDuration - fadeSec);
        const mixedPath = path.join(workDir, "audio_mixed.wav");
        const filterComplex = `[1:a]volume=${musicVol},afade=t=out:st=${fadeStart.toFixed(2)}:d=${fadeSec.toFixed(2)}[bg];[0:a][bg]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[aout]`;

        execFileSync("ffmpeg", [
          "-y",
          "-i",
          normalizedVoicePath,
          "-stream_loop",
          "-1",
          "-i",
          musicFile,
          "-filter_complex",
          filterComplex,
          "-map",
          "[aout]",
          "-ar",
          "48000",
          "-ac",
          "2",
          "-t",
          realAudioDuration.toFixed(3),
          mixedPath,
        ]);
        finalMainAudioPath = mixedPath;
        console.log(`[audio] Mixed soundtrack "${soundtrack.trackLabel || "custom"}" at volume ${musicVol}`);
      }
    } catch (err) {
      console.warn("[audio] Soundtrack mix failed, falling back to narration only:", err?.message || err);
    }
  }

  // Audio-First Scene Timeline: scale every scene proportionally so ALL scenes render inside realAudioDuration
  const rawScenes =
    Array.isArray(post.scenesJson) && post.scenesJson.length > 0
      ? post.scenesJson
      : [{ startSec: 0, endSec: realAudioDuration, visualPrompt: post.title }];

  const sceneWeights = rawScenes.map((s) => Math.max(1, (Number(s.endSec) || 8) - (Number(s.startSec) || 0)));
  const totalWeight = sceneWeights.reduce((acc, w) => acc + w, 0);
  const sceneDurations = sceneWeights.map((w) =>
    Math.max(1.2, Number(((w / totalWeight) * realAudioDuration).toFixed(3)))
  );

  const concatLines = [];
  for (let i = 0; i < rawScenes.length; i++) {
    const scene = rawScenes[i];
    const imgPath = path.join(workDir, `scene_${i}.png`);
    let ok = false;

    if (typeof scene.imageDataUrl === "string" && scene.imageDataUrl.trim()) {
      try {
        const downloadedOrRaw = await saveMediaAssetToFile(
          scene.imageDataUrl,
          path.join(workDir, `scene_${i}_input`)
        );
        if (downloadedOrRaw) {
          execFileSync("ffmpeg", ["-y", "-i", downloadedOrRaw, "-frames:v", "1", "-update", "1", imgPath]);
          console.log(`[scene ${i + 1}] Loaded user-selected image (${sceneDurations[i]}s)`);
          ok = true;
        }
      } catch (err) {
        console.warn(`[scene ${i + 1}] Failed reading uploaded/URL image:`, err?.message || err);
      }
    }

    if (!ok) {
      ok = await generateSceneImage(scene.visualPrompt || post.title, imgPath, i + 1, aspectLabel);
    }
    if (!ok) {
      createFallbackImage(imgPath, width, height);
    }

    concatLines.push(`file '${imgPath.replace(/'/g, "'\\''")}'`);
    concatLines.push(`duration ${sceneDurations[i]}`);
  }
  const lastImg = path.join(workDir, `scene_${rawScenes.length - 1}.png`);
  concatLines.push(`file '${lastImg.replace(/'/g, "'\\''")}'`);

  const listPath = path.join(workDir, "scenes.txt");
  fs.writeFileSync(listPath, concatLines.join("\n"), "utf8");

  // Prepare ASS subtitles if enabled
  const subtitleStyle = resolvedVideoConfig?.subtitles || { enabled: true };
  const assPath = path.join(workDir, "subtitles.ass");
  let hasAssSubtitles = false;
  if (subtitleStyle.enabled !== false && post.subtitlesSrt && post.subtitlesSrt.trim()) {
    const assText = buildAssSubtitles({
      srt: post.subtitlesSrt,
      audioDurationSec: realAudioDuration,
      style: subtitleStyle,
      width,
      height,
    });
    if (assText.trim()) {
      fs.writeFileSync(assPath, assText, "utf8");
      hasAssSubtitles = true;
    }
  }

  // Optional Watermark Logo overlay
  const branding = resolvedVideoConfig?.branding;
  let watermarkPath = null;
  if (branding?.useWatermark && branding.watermarkUrl) {
    try {
      const wmRaw = await saveMediaAssetToFile(branding.watermarkUrl, path.join(workDir, "watermark_raw"));
      if (wmRaw) {
        watermarkPath = wmRaw;
      }
    } catch (err) {
      console.warn("[branding] Watermark load failed:", err?.message || err);
    }
  }

  const mainClipPath = path.join(workDir, "main_body.mp4");
  const baseFilters = [
    `scale=${width}:${height}:force_original_aspect_ratio=increase`,
    `crop=${width}:${height}`,
    "fps=30",
    "setsar=1",
  ];

  const ffmpegArgs = ["-y", "-f", "concat", "-safe", "0", "-i", listPath, "-i", finalMainAudioPath];
  if (watermarkPath) {
    ffmpegArgs.push("-i", watermarkPath);
    const wmWidth = Math.round(Number(branding.watermarkWidthPx) || 160);
    const wmAlpha = Math.min(1, Math.max(0.1, Number(branding.watermarkOpacity) || 0.88));
    const pad = 42;
    const overlayXY =
      branding.watermarkPosition === "top-left"
        ? `x=${pad}:y=${pad + 80}`
        : branding.watermarkPosition === "bottom-right"
          ? `x=W-w-${pad}:y=H-h-340`
          : `x=W-w-${pad}:y=${pad + 80}`;
    const postOverlayFilters = hasAssSubtitles
      ? `,ass='${escapeFilterPath(assPath)}':fontsdir='${escapeFilterPath(fontsDir)}'`
      : "";
    const filterGraph = `[0:v]${baseFilters.join(",")}[base];[2:v]scale=${wmWidth}:-1,format=rgba,colorchannelmixer=aa=${wmAlpha}[wm];[base][wm]overlay=${overlayXY}${postOverlayFilters}[vout]`;

    ffmpegArgs.push("-filter_complex", filterGraph, "-map", "[vout]", "-map", "1:a");
  } else {
    if (hasAssSubtitles) {
      baseFilters.push(`ass='${escapeFilterPath(assPath)}':fontsdir='${escapeFilterPath(fontsDir)}'`);
    }
    ffmpegArgs.push("-vf", baseFilters.join(","));
  }

  ffmpegArgs.push(
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-b:a",
    "192k",
    "-t",
    realAudioDuration.toFixed(3),
    "-movflags",
    "+faststart",
    mainClipPath
  );

  execFileSync("ffmpeg", ffmpegArgs, { stdio: "inherit" });

  // Concatenate optional Intro / Outro bumpers
  const finalSegments = [];
  if (branding?.useIntro && branding.introUrl) {
    try {
      const introFile = await saveMediaAssetToFile(branding.introUrl, path.join(workDir, "intro_raw"));
      if (introFile) {
        const introNorm = path.join(workDir, "intro_norm.mp4");
        normalizeBumperClip(introFile, introNorm, width, height, Number(branding.introDurationSec) || 2.5);
        finalSegments.push(introNorm);
      }
    } catch (err) {
      console.warn("[branding] Intro bumper failed, skipping:", err?.message || err);
    }
  }

  finalSegments.push(mainClipPath);

  if (branding?.useOutro && branding.outroUrl) {
    try {
      const outroFile = await saveMediaAssetToFile(branding.outroUrl, path.join(workDir, "outro_raw"));
      if (outroFile) {
        const outroNorm = path.join(workDir, "outro_norm.mp4");
        normalizeBumperClip(outroFile, outroNorm, width, height, Number(branding.outroDurationSec) || 2.5);
        finalSegments.push(outroNorm);
      }
    } catch (err) {
      console.warn("[branding] Outro bumper failed, skipping:", err?.message || err);
    }
  }

  const outMp4 = path.join(workDir, `ts1-short-${POST_ID.slice(0, 8)}.mp4`);
  if (finalSegments.length === 1) {
    fs.copyFileSync(mainClipPath, outMp4);
  } else {
    const segListPath = path.join(workDir, "segments.txt");
    fs.writeFileSync(
      segListPath,
      finalSegments.map((s) => `file '${s.replace(/'/g, "'\\''")}'`).join("\n"),
      "utf8"
    );
    execFileSync(
      "ffmpeg",
      ["-y", "-f", "concat", "-safe", "0", "-i", segListPath, "-c", "copy", "-movflags", "+faststart", outMp4],
      { stdio: "inherit" }
    );
  }

  console.log(`Rendered MP4 successfully: ${outMp4}`);

  let finalMediaUrl = "";
  const r2AccountId = process.env.R2_ACCOUNT_ID?.trim();
  const r2AccessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const r2SecretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const r2Bucket = process.env.R2_BUCKET_NAME?.trim();
  const r2PublicUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, "");

  if (r2AccountId && r2AccessKeyId && r2SecretAccessKey && r2Bucket && r2PublicUrl) {
    const s3 = new S3Client({
      region: "auto",
      endpoint: `https://${r2AccountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: r2AccessKeyId,
        secretAccessKey: r2SecretAccessKey,
      },
    });
    const key = `videos/ts1-short-${POST_ID.slice(0, 8)}-${Date.now()}.mp4`;
    await s3.send(
      new PutObjectCommand({
        Bucket: r2Bucket,
        Key: key,
        Body: fs.readFileSync(outMp4),
        ContentType: "video/mp4",
      })
    );
    finalMediaUrl = `${r2PublicUrl}/${key}`;
    console.log(`Uploaded MP4 to Cloudflare R2: ${finalMediaUrl}`);
  } else {
    console.error(
      "Missing Cloudflare R2 secrets (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL). Video rendered only as GitHub Artifact; mediaUrl not updated."
    );
    process.exitCode = 1;
  }

  if (finalMediaUrl) {
    const patchRes = await fetch(`${BASE_URL}/api/v1/social/${encodeURIComponent(POST_ID)}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${CRON_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ mediaUrl: finalMediaUrl }),
    });
    if (!patchRes.ok) {
      throw new Error(`Failed to update mediaUrl in Manager: HTTP ${patchRes.status}`);
    }
    console.log(`Saved R2 mediaUrl to Manager Products post ${POST_ID}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
