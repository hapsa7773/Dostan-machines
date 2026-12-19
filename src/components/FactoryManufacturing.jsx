import Image from "next/image";

// The plant photo fills the section as its background. The copy sits along
// the bottom on a dark gradient (over the floor area of the photo), so the
// machines and their labels in the middle of the picture stay clear.
export default function FactoryManufacturing() {
  return (
    <div
      id="factory-manufacturing"
      className="relative isolate flex min-h-[48rem] sm:min-h-[max(36rem,min(100svh,62vw))] flex-col justify-end overflow-hidden bg-ink text-surface"
    >
      <Image
        src="/images/factory/FACTORY-PLANT.webp"
        alt="DOSTAN ice cream processing line with ageing vat, plate heat exchanger, homogenizer and pasteurizer mix tank"
        fill
        sizes="100vw"
        className="-z-10 object-cover object-[50%_40%]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/95 via-ink/55 via-35% to-transparent to-65%"
      />

      <div className="px-[2rem] pb-[3.5rem] pt-[10rem] sm:pb-[4.5rem]">
        <h1 className="text-3xl leading-tight sm:text-4xl lg:text-5xl">
          Factory &amp; Manufacturing
        </h1>
        <div className="mt-[1.5rem] flex flex-col gap-4 sm:flex-row sm:gap-16">
          <p className="text-xs leading-relaxed text-surface/90 sm:w-1/2">
            Our manufacturing facilities bring engineering and fabrication
            together under one roof, enabling greater control over machinery
            development, assembly, and finishing.
          </p>
          <p className="text-xs leading-relaxed text-surface/70 sm:w-1/2">
            From individual equipment to integrated production systems, every
            machine is built around practical production requirements, with
            attention to construction, functionality, and installation readiness.
          </p>
        </div>
      </div>
    </div>
  );
}
