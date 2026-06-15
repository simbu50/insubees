"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Share2, Type, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import type { Creative, CreativeLayout, Profile } from "@/types/database";

/**
 * Creative editor with a Canvas API live preview. The browser preview is a
 * fast approximation; the *final* file is produced server-side by Sharp via
 * /api/render so watermark rules and high-res output stay authoritative.
 */
export function CreativeEditor({
  creative,
  profile,
}: {
  creative: Creative;
  profile: Profile;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [layout, setLayout] = useState<CreativeLayout>(creative.layout ?? {});
  const [headline, setHeadline] = useState(
    layout.text?.[0]?.value ?? creative.title,
  );
  const [ctaText, setCtaText] = useState(layout.cta?.value ?? "Call Now");
  const [accent, setAccent] = useState(layout.cta?.bg ?? "#14284B");
  const [busy, setBusy] = useState(false);

  // --- Live canvas preview -------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = creative.width || 1080;
    const H = creative.height || 1080;
    canvas.width = W;
    canvas.height = H;

    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(img, 0, 0, W, H);

      // Footer brand bar
      const footerH = Math.round(H * 0.12);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.95;
      ctx.fillRect(0, H - footerH, W, footerH);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff";
      ctx.font = "700 30px Inter, sans-serif";
      ctx.fillText(profile.company_name ?? "Your Company", 40, H - footerH / 2 - 6);
      ctx.font = "22px Inter, sans-serif";
      const contact = [profile.mobile, profile.email, profile.website]
        .filter(Boolean)
        .join("  •  ");
      ctx.fillText(contact, 40, H - footerH / 2 + 28);

      // Headline
      ctx.fillStyle = "#0f172a";
      ctx.font = "800 56px Inter, sans-serif";
      ctx.fillText(headline.slice(0, 28), 48, 96);

      // CTA pill
      ctx.fillStyle = accent;
      roundRect(ctx, 48, H - footerH - 96, 320, 64, 14);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "700 28px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ctaText, 48 + 160, H - footerH - 54);
      ctx.textAlign = "left";
    };
    img.onerror = () => {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(0, 0, W, H);
    };
    img.src = creative.base_image_url;
  }, [creative, headline, ctaText, accent, profile]);

  function currentOverrides(): Partial<CreativeLayout> {
    return {
      ...layout,
      cta: { x: 48, y: 0, value: ctaText, bg: accent, color: "#ffffff" },
      text: [
        {
          id: "headline",
          x: 48,
          y: 96,
          value: headline,
          fontSize: 56,
          color: "#0f172a",
          align: "left",
        },
      ],
      footer: { x: 0, y: 0, w: creative.width, h: 0, bg: accent },
    };
  }

  // --- Server render (download / share) -----------------------------------
  async function render(format: "png" | "jpeg", action: string): Promise<Blob | null> {
    setBusy(true);
    try {
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creativeId: creative.id,
          format,
          action,
          layoutOverrides: currentOverrides(),
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      return await res.blob();
    } catch (e) {
      toast.error("Could not generate the creative");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function download(format: "png" | "jpeg") {
    const blob = await render(format, format === "png" ? "download_png" : "download_jpg");
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `insubees-${creative.id}.${format === "png" ? "png" : "jpg"}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded");
  }

  async function share(target: "whatsapp" | "facebook" | "instagram") {
    const blob = await render("jpeg", `share_${target}`);
    if (!blob) return;
    const file = new File([blob], "insubees.jpg", { type: "image/jpeg" });

    // Native share sheet (mobile) supports image sharing directly.
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: creative.title });
      return;
    }
    // Desktop fallback: download + open the web share target.
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "insubees.jpg";
    a.click();
    URL.revokeObjectURL(url);
    const links: Record<string, string> = {
      whatsapp: "https://wa.me/?text=" + encodeURIComponent(creative.title),
      facebook:
        "https://www.facebook.com/sharer/sharer.php?u=" +
        encodeURIComponent(location.origin),
      instagram: "https://www.instagram.com/",
    };
    window.open(links[target], "_blank");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      {/* Live preview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Live Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <canvas
            ref={canvasRef}
            className="aspect-square w-full rounded-lg border bg-muted"
          />
        </CardContent>
      </Card>

      {/* Controls */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Type className="h-4 w-4" /> Content
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="headline">Headline</Label>
              <Input
                id="headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="cta">Call to action</Label>
              <Input
                id="cta"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="accent" className="flex items-center gap-1">
                <Palette className="h-3.5 w-3.5" /> Brand color
              </Label>
              <input
                id="accent"
                type="color"
                value={accent}
                onChange={(e) => setAccent(e.target.value)}
                className="h-9 w-full rounded-md border"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Your logo, company name and contact details are added
              automatically from your profile.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Export</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={() => download("png")}
                disabled={busy}
                className="bg-brand-primary hover:bg-brand-primary/90"
              >
                <Download className="h-4 w-4" /> PNG
              </Button>
              <Button onClick={() => download("jpeg")} disabled={busy} variant="outline">
                <Download className="h-4 w-4" /> JPG
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <Button size="sm" variant="secondary" onClick={() => share("whatsapp")} disabled={busy}>
                <Share2 className="h-3.5 w-3.5" /> WA
              </Button>
              <Button size="sm" variant="secondary" onClick={() => share("facebook")} disabled={busy}>
                <Share2 className="h-3.5 w-3.5" /> FB
              </Button>
              <Button size="sm" variant="secondary" onClick={() => share("instagram")} disabled={busy}>
                <Share2 className="h-3.5 w-3.5" /> IG
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
