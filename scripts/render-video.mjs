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

async function fetchPost() {
  const res = await fetch(`${BASE_URL}/api/v1/social/${encodeURIComponent(POST_ID)}`, {
    headers: { Authorization: `Bearer ${CRON_SECRET}` },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch social post: HTTP ${res.status}`);
  }
  const json = await res.json();
  return json.post;
}

async function generateSceneImage(prompt, outPath, sceneIndex) {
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
                    text: `Create a high-contrast vertical 9:16 editorial Formula 1 photograph in dark broadcast noir style with subtle gold rim lighting, zero text, zero watermark: ${prompt}`,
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
        console.warn(`[scene ${sceneIndex}] Model ${model} failed (HTTP ${res.status}): ${errText.slice(0, 200)}`);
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

function createFallbackImage(outPath) {
  execFileSync("ffmpeg", [
    "-y",
    "-f",
    "lavfi",
    "-i",
    "color=c=0x0A0A0A:s=1080x1920:d=1",
    "-vf",
    "drawbox=x=0:y=0:w=1080:h=24:color=0xF5C518:t=fill,drawbox=x=0:y=1896:w=1080:h=24:color=0xF5C518:t=fill",
    "-frames:v",
    "1",
    "-update",
    "1",
    outPath,
  ]);
}

async function main() {
  const post = await fetchPost();
  if (!post.audioDataUrl) {
    throw new Error("This social post does not have TTS audio yet.");
  }

  const audioBase64 = post.audioDataUrl.replace(/^data:audio\/[^;]+;base64,/, "");
  const audioPath = path.join(workDir, "narration.wav");
  fs.writeFileSync(audioPath, Buffer.from(audioBase64, "base64"));

  const srtPath = path.join(workDir, "subtitles.srt");
  fs.writeFileSync(srtPath, post.subtitlesSrt || "", "utf8");

  const scenes = Array.isArray(post.scenesJson) && post.scenesJson.length > 0
    ? post.scenesJson
    : [{ startSec: 0, endSec: 30, visualPrompt: post.title }];

  const concatLines = [];
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const imgPath = path.join(workDir, `scene_${i}.png`);
    let ok = false;
    if (typeof scene.imageDataUrl === "string" && scene.imageDataUrl.startsWith("data:image/")) {
      const base64 = scene.imageDataUrl.replace(/^data:image\/[^;]+;base64,/, "");
      const rawPath = path.join(workDir, `scene_${i}_upload`);
      fs.writeFileSync(rawPath, Buffer.from(base64, "base64"));
      execFileSync("ffmpeg", ["-y", "-i", rawPath, "-frames:v", "1", "-update", "1", imgPath]);
      console.log(`[scene ${i + 1}] Using image uploaded in Manager Products`);
      ok = true;
    }
    if (!ok) {
      ok = await generateSceneImage(scene.visualPrompt || post.title, imgPath, i + 1);
    }
    if (!ok) {
      createFallbackImage(imgPath);
    }
    const duration = Math.max(3, (Number(scene.endSec) || 8) - (Number(scene.startSec) || 0));
    concatLines.push(`file '${imgPath.replace(/'/g, "'\\''")}'`);
    concatLines.push(`duration ${duration}`);
  }
  const lastImg = path.join(workDir, `scene_${scenes.length - 1}.png`);
  concatLines.push(`file '${lastImg.replace(/'/g, "'\\''")}'`);

  const listPath = path.join(workDir, "scenes.txt");
  fs.writeFileSync(listPath, concatLines.join("\n"), "utf8");

  const outMp4 = path.join(workDir, `ts1-short-${POST_ID.slice(0, 8)}.mp4`);
  const vfFilters = [
    "scale=1080:1920:force_original_aspect_ratio=increase",
    "crop=1080:1920",
    "fps=30",
  ];
  if (post.subtitlesSrt && post.subtitlesSrt.trim()) {
    const escapedSrt = srtPath.replace(/\\/g, "/").replace(/:/g, "\\:");
    vfFilters.push(
      `subtitles='${escapedSrt}':force_style='FontName=DejaVu Sans,FontSize=14,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Alignment=2,MarginV=120'`
    );
  }

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      listPath,
      "-i",
      audioPath,
      "-vf",
      vfFilters.join(","),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-shortest",
      "-movflags",
      "+faststart",
      outMp4,
    ],
    { stdio: "inherit" }
  );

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
