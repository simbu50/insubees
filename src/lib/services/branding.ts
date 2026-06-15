import "server-only";
import sharp from "sharp";
import type { Creative, CreativeLayout, Profile } from "@/types/database";

/**
 * Server-side creative renderer.
 *
 * Composites an agent's branding (logo, footer with company/contact details,
 * watermark, edited text + CTA) onto a base creative using Sharp. The browser
 * Canvas API powers the *live preview* in the editor; this function produces
 * the final, high-resolution, watermark-correct file for download/share.
 */

export interface BrandingInput {
  fullName?: string | null;
  companyName?: string | null;
  mobile?: string | null;
  email?: string | null;
  website?: string | null;
  logoUrl?: string | null;
}

export interface RenderOptions {
  format?: "png" | "jpeg";
  quality?: number; // jpeg only, 1-100
  applyWatermark?: boolean; // free-tier users keep the watermark
  /** Editor overrides merged over the creative's stored layout. */
  layoutOverrides?: Partial<CreativeLayout>;
}

export function brandingFromProfile(p: Profile): BrandingInput {
  return {
    fullName: p.full_name,
    companyName: p.company_name,
    mobile: p.mobile,
    email: p.email,
    website: p.website,
    logoUrl: p.logo_url,
  };
}

async function fetchBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch asset: ${url} (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}

function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) =>
    ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!,
  );
}

/** Build the SVG branding overlay (footer bar + text + CTA + watermark). */
function buildOverlaySvg(
  width: number,
  height: number,
  layout: CreativeLayout,
  branding: BrandingInput,
  applyWatermark: boolean,
): Buffer {
  const footerH = Math.round(height * 0.12);
  const footer = layout.footer;
  const cta = layout.cta;
  const texts = layout.text ?? [];

  const contactLine = [branding.mobile, branding.email, branding.website]
    .filter(Boolean)
    .join("  •  ");

  const textNodes = texts
    .map(
      (t) =>
        `<text x="${t.x}" y="${t.y}" font-size="${t.fontSize}" fill="${t.color}"
           font-family="${t.fontFamily ?? "Inter, sans-serif"}"
           text-anchor="${t.align === "center" ? "middle" : t.align === "right" ? "end" : "start"}"
           font-weight="600">${escapeXml(t.value)}</text>`,
    )
    .join("");

  const ctaNode = cta
    ? `<g>
         <rect x="${cta.x}" y="${cta.y}" rx="14" ry="14" width="320" height="64" fill="${cta.bg}"/>
         <text x="${cta.x + 160}" y="${cta.y + 42}" font-size="28" fill="${cta.color}"
           font-family="Inter, sans-serif" text-anchor="middle" font-weight="700">
           ${escapeXml(cta.value)}</text>
       </g>`
    : "";

  const footerNode = footer
    ? `<g>
         <rect x="0" y="${height - footerH}" width="${width}" height="${footerH}"
           fill="${footer.bg ?? "#14284B"}" opacity="0.95"/>
         <text x="40" y="${height - footerH + footerH / 2 - 6}" font-size="30"
           fill="#FFFFFF" font-family="Inter, sans-serif" font-weight="700">
           ${escapeXml(branding.companyName ?? "")}</text>
         <text x="40" y="${height - footerH + footerH / 2 + 30}" font-size="22"
           fill="#FFFFFF" font-family="Inter, sans-serif" opacity="0.9">
           ${escapeXml([branding.fullName, contactLine].filter(Boolean).join("  |  "))}</text>
       </g>`
    : "";

  const watermarkNode = applyWatermark
    ? `<text x="${width / 2}" y="${height / 2}" font-size="${Math.round(width / 12)}"
         fill="#000000" opacity="0.12" font-family="Inter, sans-serif"
         text-anchor="middle" transform="rotate(-30 ${width / 2} ${height / 2})"
         font-weight="800">${escapeXml(branding.companyName || "Insubees")}</text>`
    : "";

  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      ${watermarkNode}
      ${footerNode}
      ${textNodes}
      ${ctaNode}
    </svg>`;

  return Buffer.from(svg);
}

export async function renderCreative(
  creative: Pick<Creative, "base_image_url" | "width" | "height" | "layout">,
  branding: BrandingInput,
  opts: RenderOptions = {},
): Promise<{ buffer: Buffer; contentType: string; ext: string }> {
  const {
    format = "png",
    quality = 92,
    applyWatermark = false,
    layoutOverrides = {},
  } = opts;

  const width = creative.width || 1080;
  const height = creative.height || 1080;
  const layout: CreativeLayout = { ...creative.layout, ...layoutOverrides };

  // 1) Base canvas: the creative artwork, normalized to target size.
  const base = sharp(await fetchBuffer(creative.base_image_url))
    .resize(width, height, { fit: "cover" });

  const composites: sharp.OverlayOptions[] = [];

  // 2) Agent logo (if placed in the layout and the agent has one).
  if (layout.logo && branding.logoUrl) {
    const { x, y, w, h } = layout.logo;
    const logo = await sharp(await fetchBuffer(branding.logoUrl))
      .resize(Math.round(w), Math.round(h), { fit: "inside" })
      .png()
      .toBuffer();
    composites.push({ input: logo, left: Math.round(x), top: Math.round(y) });
  }

  // 3) SVG overlay: footer branding, text, CTA, watermark.
  composites.push({
    input: buildOverlaySvg(width, height, layout, branding, applyWatermark),
    left: 0,
    top: 0,
  });

  const composed = base.composite(composites);

  const buffer =
    format === "jpeg"
      ? await composed.jpeg({ quality, mozjpeg: true }).toBuffer()
      : await composed.png({ compressionLevel: 9 }).toBuffer();

  return {
    buffer,
    contentType: format === "jpeg" ? "image/jpeg" : "image/png",
    ext: format === "jpeg" ? "jpg" : "png",
  };
}
