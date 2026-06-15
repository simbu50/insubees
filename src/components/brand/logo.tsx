import { cn } from "@/lib/utils";

/**
 * Insubees logo mark — a self-contained SVG recreation of the hexagon + bee
 * emblem in the brand palette (navy #14284B, teal #14829B, bright teal #2DBBCB).
 *
 * To use the official artwork instead, drop it at `public/logo.svg` and swap
 * `<LogoMark />` for `<img src="/logo.svg" />` where desired.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("h-8 w-8", className)}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Insubees"
    >
      <path
        d="M32 3 L56.5 17.5 L56.5 46.5 L32 61 L7.5 46.5 L7.5 17.5 Z"
        stroke="#14829B"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M32 11 L49.5 21.5 L49.5 42.5 L32 53 L14.5 42.5 L14.5 21.5 Z"
        stroke="#2DBBCB"
        strokeWidth="1.4"
        strokeLinejoin="round"
        opacity="0.55"
      />
      <path
        d="M30.5 22 L27.5 17.5 M33.5 22 L36.5 17.5"
        stroke="#14284B"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="23" r="3" fill="#14284B" />
      <path
        d="M28 30 C18 25 13 31 17.5 38 C22 43 28 38.5 28 33 Z"
        fill="#EAF4F5"
        stroke="#14284B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M36 30 C46 25 51 31 46.5 38 C42 43 36 38.5 36 33 Z"
        fill="#EAF4F5"
        stroke="#14284B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M27 28 Q27 26 32 26 Q37 26 37 28 L37 40 L32 47 L27 40 Z"
        fill="#14284B"
      />
      <path
        d="M28 31.5 L32 33.5 L36 31.5 M28.5 35.5 L32 37.5 L35.5 35.5 M29.5 39.5 L32 41 L34.5 39.5"
        stroke="#2DBBCB"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Logo mark + wordmark lockup. */
export function Logo({
  className,
  markClassName,
  showWordmark = true,
}: {
  className?: string;
  markClassName?: string;
  showWordmark?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <LogoMark className={markClassName} />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="text-base font-bold tracking-tight text-brand-primary">
            Insubees
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wide text-brand-secondary">
            Financial Services
          </span>
        </span>
      )}
    </span>
  );
}
