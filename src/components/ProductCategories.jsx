import Link from "next/link";
import ImageWithSkeleton from "./ImageWithSkeleton";
import { CornerDownRight } from "lucide-react";
import ViewCursor from "./ViewCursor";
import { MACHINES, findMachineByImage } from "@/data/machines";

// The first six gallery photos, in file order. Each card's name, purpose,
// and link are looked up from the catalog by this image (never
// hardcoded), so the label and the single-product page it opens always
// describe the same machine as the photo.
const CATEGORY_IMAGES = [
  "/images/machines/Machines/GALLERY-01.webp",
  "/images/machines/Machines/GALLERY-02.webp",
  "/images/machines/Machines/GALLERY-03.webp",
  "/images/machines/Machines/GALLERY-04.webp",
  "/images/machines/Machines/GALLERY-05.webp",
  "/images/machines/Machines/GALLERY-06.webp",
];

// Tiles are 3:4 — the exact ratio of these six photos — and the photo
// fills its tile, so no backdrop shows around it.
//
// Desktop layout (from the reference): a 4-column grid of tiles with
// one empty column per row, staggered — row 1 fills columns 1, 2, 4 and
// row 2 fills 1, 3, 4. Smaller screens use a plain 2-column grid.
const LG_COLUMNS = ["lg:col-start-1", "lg:col-start-2", "lg:col-start-4", "lg:col-start-1", "lg:col-start-3", "lg:col-start-4"];

// The caption (name + purpose) always sits under the tile, below a hairline:
// side by side from sm up, stacked on narrow phones.
const captionClasses =
  "mt-3 flex flex-col gap-1 border-t border-ink/10 pt-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4";

const pad = (n) => String(n).padStart(2, "0");

function CategoryCard({ image, className = "" }) {
  // The card's name, purpose, and link always come from whichever machine
  // actually owns this photo in the catalog — never hardcoded — so this
  // card and the page it opens can never disagree about identity.
  const matchedMachine = findMachineByImage(image);
  const Wrapper = matchedMachine ? Link : "div";
  const wrapperProps = matchedMachine
    ? { href: `/machinery/${matchedMachine.slug}` }
    : {};
  const name = matchedMachine?.name ?? "Dostan Machine";

  return (
    <Wrapper {...wrapperProps} className={`group block outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${className}`}>
      <div className={`relative aspect-[3/4] overflow-hidden ${matchedMachine ? "[@media(hover:hover)]:cursor-none" : ""}`}>
        {/* On hover the photo softly blurs (scaled a touch so the blurred
            edges stay outside the tile). */}
        <div className="absolute inset-0 transition-[filter,scale] duration-500 ease-out group-hover:scale-[1.05] group-hover:blur-[3px]">
          <ImageWithSkeleton
            src={image}
            alt={name}
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="object-cover"
          />
        </div>

        {/* A red "View Machines" button follows the mouse over the photo. */}
        {matchedMachine && <ViewCursor />}
      </div>
      <div className={captionClasses}>
        <p className="flex shrink-0 items-center gap-2 text-xs font-medium">
          <span aria-hidden="true" className="size-1.5 bg-accent transition-transform duration-300 group-hover:rotate-45" />
          {name}
        </p>
        <p className="text-[0.7rem] leading-snug opacity-70 sm:max-w-[55%]">
          {matchedMachine?.purpose}
        </p>
      </div>
    </Wrapper>
  );
}

export default function ProductCategories() {
  return (
    <div id="product-categories" className="px-[2rem] py-[3.5rem] sm:py-[5rem] lg:py-[6rem]">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-ink/55">
            <span aria-hidden="true" className="size-1.5 bg-accent" />
            Our machinery
          </p>
          <h1 className="mt-5 text-3xl leading-tight sm:text-4xl lg:text-5xl">
            Product Categories
          </h1>
        </div>
        <p data-reveal-skip className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-ink/50 sm:pb-2">
          <span className="text-accent">{pad(CATEGORY_IMAGES.length)}</span> of {pad(MACHINES.length)} machines
        </p>
      </div>

      <div className="mt-[2rem] grid grid-cols-2 sm:mt-[3rem] gap-x-4 gap-y-[2.5rem] sm:gap-x-5 lg:mt-[5rem] lg:grid-cols-4 lg:gap-y-[4.5rem]">
        {CATEGORY_IMAGES.map((image, index) => (
          <CategoryCard key={image} image={image} className={LG_COLUMNS[index]} />
        ))}
      </div>

      <div className="mt-[2.5rem] flex justify-center sm:mt-[4rem]">
        <Link
          className="flex items-center gap-[0.4rem] text-sm font-medium text-accent transition-[gap,opacity] hover:gap-[0.6rem] hover:opacity-70"
          href="/machinery"
        >
          View All Machines <CornerDownRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
