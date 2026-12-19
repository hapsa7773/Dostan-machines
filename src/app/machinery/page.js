import Link from "next/link";
import ImageWithSkeleton from "@/components/ImageWithSkeleton";
import { MACHINES } from "@/data/machines";

export const metadata = {
  title: "Machinery | Dostan Machines",
};

// Renders every machine in the centralized catalog, in GALLERY-NN.webp
// image order — the grid is a direct view of MACHINES rather than a
// separately maintained caption list, so a card's name/purpose/link can
// never drift out of sync with its own detail page again.
function galleryNumber(machine) {
  return parseInt(machine.image.match(/GALLERY-(\d+)/)[1], 10);
}

const MACHINE_IMAGES = [...MACHINES].sort(
  (a, b) => galleryNumber(a) - galleryNumber(b)
);

// The photos are not 3:2 (portrait, near-square or very wide), so inside the
// 3:2 card object-contain left the card background showing as side bands.
// Each card uses a 3:2 version of its photo (public/images/machines/Machines/
// extended/, built from the same file): the original sits unscaled in the
// centre and its own studio wall/floor is continued out to the card edges.
function cardImage(machine) {
  return machine.image
    .replace('/images/machines/Machines/', '/images/machines/Machines/extended/')
    .replace(/\.(png|webp)$/, '.webp');
}

function MachineCard({ machine }) {
  return (
    <Link href={`/machinery/${machine.slug}`}>
      <div className="group relative aspect-[3/2] machine-stage">
        <ImageWithSkeleton
          src={cardImage(machine)}
          alt={machine.name}
          fill
          sizes="(min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 flex items-center justify-center bg-ink/50 opacity-0 backdrop-blur-sm transition-opacity duration-300 ease-out group-hover:opacity-100">
          <span className="text-sm font-bold uppercase tracking-wide text-surface">
            View
          </span>
        </div>
      </div>
      {/* Name and purpose side by side from sm up; stacked on phones, where
          the cards are too narrow for both on one row. */}
      <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <p className="text-xs sm:shrink-0">{machine.name}</p>
        <p className="text-xs opacity-70 sm:max-w-[70%] sm:text-justify">
          {machine.purpose}
        </p>
      </div>
    </Link>
  );
}

export default function MachineryPage() {
  return (
    <div className="px-[2rem] pt-[6.5rem] pb-[3.5rem] sm:pb-[5rem] lg:pb-[6rem]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <h1 className="text-3xl leading-tight sm:text-4xl lg:text-5xl">
          Machinery
        </h1>
        <p className="max-w-xs text-xs opacity-70 sm:text-right">
          Explore DOSTAN&apos;s range of processing and production machinery,
          engineered for efficient, hygienic, and reliable performance across
          diverse food manufacturing applications.
        </p>
      </div>

      <div className="mt-[4rem] grid grid-cols-1 gap-x-4 gap-y-[3rem] sm:grid-cols-2">
        {MACHINE_IMAGES.map((machine) => (
          <MachineCard key={machine.slug} machine={machine} />
        ))}
      </div>
    </div>
  );
}
