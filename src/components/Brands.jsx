import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

// `scale` enlarges a logo whose artwork has more empty margin than the rest.
const LOGOS = [
  { name: "Madhuvan Ice Cream", src: "/images/brands/brand_01.webp" },
  { name: "SnowFlakes Ice Cream", src: "/images/brands/brand_02.webp" },
  { name: "Fantasy Choice", src: "/images/brands/brand_03.webp" },
  { name: "MilkoBites Ice Cream", src: "/images/brands/brand_04.webp" },
  { name: "Creamora Ice Cream", src: "/images/brands/brand_05.webp" },
  { name: "Dhenuka Ice Cream", src: "/images/brands/brand_06.webp", scale: 1.25 },
  { name: "Freeze Brothers", src: "/images/brands/brand_07.webp" },
  { name: "Frost Magic Ice Cream", src: "/images/brands/brand_08.webp" },
  { name: "Guppeee", src: "/images/brands/brand_09.webp" },
  { name: "Heaven's Cold Ice Cream", src: "/images/brands/brand_10.webp" },
  { name: "Mewar Treats", src: "/images/brands/brand_11.webp" },
  { name: "Puresh Daily", src: "/images/brands/brand_12.webp" },
];

const GRID_LINE = "1px solid color-mix(in oklab, var(--color-line) 40%, transparent)";

const FADE_MASK =
  "linear-gradient(to right, transparent, black 12%, black 88%,  transparent)";

// Pure CSS columns, so the server-rendered layout is already right for the
// screen (no switch after hydration). 12 logos fill 2, 3, 4 or 6 columns
// exactly, so no row is ever left part-empty.
const COLUMNS = "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6";

// Each logo is fitted (object-contain) inside a box inset from its cell, so
// square and wide logos alike keep their proportions and never leave the
// cell, whatever its size.
const LOGO_INSET = 0.18;

const pad = (n) => String(n).padStart(2, "0");

export default function Brands() {
  return (
    <section aria-labelledby="brands-heading" className="px-[2rem] py-[3.5rem] sm:py-[5rem] lg:py-[6rem]">
      <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div>
          <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-ink/55">
            <span aria-hidden="true" className="size-1.5 bg-accent" />
            Trusted partners
          </p>
          <h1 id="brands-heading" className="mt-5 max-w-3xl text-3xl leading-tight sm:text-4xl lg:text-5xl">
            Trusted By The Industry&apos;s Leading Brands.
          </h1>
        </div>

        <div className="flex flex-col gap-6 lg:pb-2">
          <p className="text-sm opacity-70">
            Ice cream and dairy brands across India produce on DOSTAN
            machinery, from growing regional names to established producers,
            supported by our team from installation onwards.
          </p>
          <div data-reveal-skip className="flex flex-wrap items-center gap-x-4 gap-y-2 whitespace-nowrap border-t border-ink/10 pt-4 font-mono text-[0.65rem] uppercase tracking-[0.16em] text-ink/50 sm:text-[0.7rem] sm:tracking-[0.2em]">
            <span>
              <span className="text-accent">{pad(LOGOS.length)}</span> featured brands
            </span>
            <span aria-hidden="true" className="h-3 w-px bg-ink/15" />
            <span>Ice cream &amp; dairy</span>
          </div>
        </div>
      </div>

      <div className="relative mt-[2.5rem] sm:mt-[4rem]">
        {/* Faded grid lines — decorative layer, kept separate so the fade
            never touches the logo images themselves. */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 grid ${COLUMNS}`}
          style={{ gridAutoRows: "1fr", maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK }}
        >
          {/* Inline borders: the top and left edge of every cell draw the
              horizontal and vertical grid lines. */}
          {LOGOS.map((brand) => (
            <div key={brand.src} style={{ borderTop: GRID_LINE, borderLeft: GRID_LINE }} />
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
          style={{ background: "var(--color-line)", opacity: 0.4, maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK }}
        />

        <ul className={`grid ${COLUMNS}`}>
          {LOGOS.map((brand) => {
            const inset = `${(LOGO_INSET / (brand.scale ?? 1)) * 100}%`;
            return (
              <li key={brand.src} className="relative aspect-[3/2]">
                <div className="absolute" style={{ inset }}>
                  <Image
                    src={brand.src}
                    alt={brand.name}
                    fill
                    sizes="(min-width: 1024px) 160px, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
                    className="object-contain"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-[2rem] flex justify-center sm:mt-[3rem]">
        <Link
          href="/quotation"
          className="flex items-center gap-[0.4rem] text-sm font-medium text-accent transition-[gap,opacity] hover:gap-[0.6rem] hover:opacity-70"
        >
          Make your brand the next one
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
