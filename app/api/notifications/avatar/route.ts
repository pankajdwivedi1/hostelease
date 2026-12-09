import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

const PRIVATE_HOST_REGEX = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[::1\])/i;

function isAllowedImageUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return null;
    if (PRIVATE_HOST_REGEX.test(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const src = req.nextUrl.searchParams.get("src") || "";
  const targetUrl = isAllowedImageUrl(src);
  if (!targetUrl) {
    return NextResponse.redirect(new URL("/icons/icon-192x192.png", req.url));
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(targetUrl.toString(), { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.redirect(new URL("/icons/icon-192x192.png", req.url));
    }

    const inputBuffer = Buffer.from(await res.arrayBuffer());
    const squareAvatar = await sharp(inputBuffer)
      .rotate()
      .resize(192, 192, {
        fit: "cover",
        position: "attention",
      })
      .jpeg({ quality: 85 })
      .toBuffer();

    return new NextResponse(new Uint8Array(squareAvatar), {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch {
    return NextResponse.redirect(new URL("/icons/icon-192x192.png", req.url));
  }
}
