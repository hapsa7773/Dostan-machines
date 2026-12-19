import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUpRight, Download, MessageCircle } from "lucide-react";
import ImageWithSkeleton from "@/components/ImageWithSkeleton";
import SectionLink from "@/components/SectionLink";
import {
  DOSTAN_200,
  DOSTAN_200_COOLING,
  DOSTAN_200_MACHINES,
  DOSTAN_200_PROCESS,
  DOSTAN_200_PROJECT_INFO,
  DOSTAN_200_SUPPORT,
  DOSTAN_200_UTILITIES,
} from "@/data/dostan200";
import { getMachineWhatsAppLink } from "@/lib/whatsapp";

// A static route, so it takes precedence over /machinery/[slug]. Its markup
// follows that page's conventions (section rows, lists, buttons).
const PATH = "/machinery/dostan-200";

export const metadata = {
  title: "DOSTAN 200 | Dostan Machines",
  description: `${DOSTAN_200.title}. ${DOSTAN_200.description}`,
};

const pad = (n) => String(n).padStart(2, "0");

const sectionClasses =
  "grid border-t border-[#DDDDDD] pt-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16";
const eyebrowClasses = "font-mono text-[0.7rem] uppercase tracking-[0.2em] text-accent";
const headingClasses = "text-xl font-medium leading-tight tracking-tight sm:text-2xl";
const subheadingClasses = "mb-4 text-base font-medium sm:text-lg";
const primaryButtonClasses =
  "group flex items-center justify-center gap-2.5 rounded-[0.7rem] bg-ink px-8 py-4 text-sm font-bold uppercase tracking-wide text-surface transition-colors duration-300 hover:bg-accent";
const secondaryButtonClasses =
  "flex items-center justify-center gap-2.5 rounded-[0.7rem] border border-ink/15 px-8 py-4 text-sm font-bold uppercase tracking-wide text-ink transition-colors duration-300 hover:border-ink hover:text-accent";

function QuoteLink() {
  return (
    <Link href="/quotation" className={primaryButtonClasses}>
      Request a Quote
      <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </Link>
  );
}

function BrochureLink() {
  return (
    <a href={DOSTAN_200.brochure.href} download className={secondaryButtonClasses}>
      <Download className="h-4 w-4 shrink-0" />
      <span>
        Brochure <span className="text-ink/50">(PDF, {DOSTAN_200.brochure.size})</span>
      </span>
    </a>
  );
}

// Heading on the left (sticky on wide screens), content on the right.
function Section({ eyebrow, title, children }) {
  return (
    <section className={`${sectionClasses} gap-6`}>
      <div className="flex flex-col gap-2 lg:sticky lg:top-[6.5rem] lg:self-start">
        <p className={eyebrowClasses}>{eyebrow}</p>
        <h2 className={headingClasses}>{title}</h2>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function ItemList({ items }) {
  return (
    <ul className="border-t border-[#E6E6E3]">
      {items.map((item, i) => (
        <li
          key={item}
          className="flex gap-5 border-b border-[#E6E6E3] py-4 text-sm leading-relaxed sm:text-base"
        >
          <span className="pt-0.5 font-mono text-[0.7rem] tracking-wider text-ink/30 sm:pt-1">
            {pad(i + 1)}
          </span>
          {/* The brochure runs these together in one sentence: only the
              display is capitalised, the text stays as printed. */}
          <span className="inline-block text-ink/80 first-letter:uppercase">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function SpecList({ specifications }) {
  return (
    <dl className="border-t border-[#E6E6E3]">
      {specifications.map((spec) => (
        // Labels can repeat ("Accessory"), so the value is part of the key.
        <div
          key={`${spec.label}-${spec.value}`}
          className="grid gap-1 border-b border-[#E6E6E3] py-4 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-6 sm:text-base"
        >
          <dt className="text-ink/50">{spec.label}</dt>
          <dd className="font-medium text-ink sm:text-right">{spec.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function MachineSection({ machine, index }) {
  return (
    <section
      id={machine.id}
      aria-labelledby={`${machine.id}-title`}
      className={`${sectionClasses} scroll-mt-[4.5rem] gap-8`}
    >
      <div className="flex flex-col gap-6 lg:sticky lg:top-[6.5rem] lg:self-start">
        <div>
          <p className={eyebrowClasses}>
            {pad(index)} / {machine.category}
          </p>
          <h2 id={`${machine.id}-title`} className={`mt-3 ${headingClasses}`}>
            {machine.name}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink/60">{machine.description}</p>
        </div>
        <div
          className={`relative aspect-[4/5] w-full max-w-md overflow-hidden rounded-[1.25rem] lg:max-h-[calc(100svh-18rem)] ${
            machine.imageFit === "contain" ? "machine-stage" : "bg-white"
          }`}
        >
          <ImageWithSkeleton
            src={machine.image}
            alt={machine.name}
            fill
            sizes="(min-width: 1024px) 30vw, 448px"
            // The contained photo has a near-white backdrop; the slight lift
            // makes it pure white, so its edges disappear into the tile.
            className={
              machine.imageFit === "contain" ? "object-contain" : "object-cover"
            }
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-12">
        {machine.specGroups.map((group) => (
          <div key={group.title}>
            <h3 className={subheadingClasses}>{group.title}</h3>
            <SpecList specifications={group.specs} />
          </div>
        ))}
        <div className="grid gap-12 sm:grid-cols-2 sm:gap-8">
          <div>
            <h3 className={subheadingClasses}>Applications</h3>
            <ItemList items={machine.applications} />
          </div>
          <div>
            <h3 className={subheadingClasses}>Features</h3>
            <ItemList items={machine.features} />
          </div>
        </div>
      </div>
    </section>
  );
}

function ProcessSteps() {
  return (
    <>
      <ol className="border-t border-[#E6E6E3]">
        {DOSTAN_200_PROCESS.map((step, i) => (
          <li key={step.machine} className="border-b border-[#E6E6E3]">
            <SectionLink
              href={`${PATH}#${step.machine}`}
              className="group flex items-center gap-5 py-4 text-sm transition-colors hover:text-accent sm:text-base"
            >
              <span className="font-mono text-[0.7rem] tracking-wider text-accent">
                {pad(i + 1)}
              </span>
              <span className="flex-1">{step.label}</span>
              <span className="font-medium">{step.value}</span>
              <ArrowDown
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 text-ink/30 transition-colors group-hover:text-accent"
              />
            </SectionLink>
          </li>
        ))}
      </ol>
      <SectionLink
        href={`${PATH}#${DOSTAN_200_COOLING.machine}`}
        className="group mt-8 flex items-end justify-between gap-6 rounded-[0.7rem] bg-ink p-7 text-surface"
      >
        <span>
          <span className="block font-mono text-[0.65rem] uppercase tracking-[0.2em] text-accent">
            {DOSTAN_200_COOLING.label}
          </span>
          <span className="mt-3 block text-lg font-medium leading-snug">
            {DOSTAN_200_COOLING.name}
          </span>
          <span className="mt-2 block text-sm text-surface/60">
            {DOSTAN_200_COOLING.description}
          </span>
        </span>
        <ArrowDown
          aria-hidden="true"
          className="h-4 w-4 shrink-0 transition-colors duration-300 group-hover:text-accent"
        />
      </SectionLink>
    </>
  );
}

export default function Dostan200Page() {
  return (
    <div className="px-[2rem] pt-[6.5rem] pb-[3.5rem] sm:pb-[5rem] lg:pb-[6rem]">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[0.8rem] text-ink/50">
        <Link
          href="/machinery"
          className="group flex items-center gap-1.5 transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
          Machinery
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-ink" aria-current="page">
          {DOSTAN_200.name}
        </span>
      </nav>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-16">
        <div className="relative aspect-[3/2] overflow-hidden rounded-[1.25rem] bg-white">
          <ImageWithSkeleton
            src={DOSTAN_200.image}
            alt="DOSTAN 200 ice cream plant with pasteurizer tank, pump, homogenizer, plate heat exchanger and ageing tank on one frame"
            fill
            preload
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col">
          <p className={eyebrowClasses}>{DOSTAN_200.title}</p>
          <h1 className="mt-4 text-3xl leading-tight sm:text-4xl lg:text-5xl">
            {DOSTAN_200.name}
          </h1>
          <p className="mt-3 text-lg leading-snug">{DOSTAN_200.output}</p>
          <p data-reveal className="mt-5 max-w-md text-base leading-relaxed text-ink/60">
            {DOSTAN_200.tagline}. {DOSTAN_200.description}
          </p>

          <dl className="mt-8 border-t border-[#DDDDDD]">
            {DOSTAN_200.keyFigures.map((figure) => (
              <div
                key={figure.label}
                className="flex items-baseline justify-between gap-6 border-b border-[#DDDDDD] py-4 text-sm"
              >
                <dt className="shrink-0 text-ink/50">{figure.label}</dt>
                <dd className="text-right font-medium text-ink">{figure.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <QuoteLink />
            <BrochureLink />
          </div>
        </div>
      </div>

      <div className="mt-24 flex flex-col gap-24">
        <Section eyebrow="Complete plant" title="How DOSTAN 200 Works">
          <ProcessSteps />
        </Section>

        {DOSTAN_200_MACHINES.map((machine, i) => (
          <MachineSection key={machine.id} machine={machine} index={i + 1} />
        ))}

        <Section eyebrow="Plant engineering" title="Utilities + Site Requirements">
          <SpecList specifications={DOSTAN_200_UTILITIES} />
        </Section>
        <Section eyebrow="Plant engineering" title="Project Information Required">
          <ItemList items={DOSTAN_200_PROJECT_INFO} />
        </Section>
        <Section eyebrow="From enquiry to production" title="Project Support">
          <ol className="border-t border-[#E6E6E3]">
            {DOSTAN_200_SUPPORT.steps.map((step, i) => (
              <li
                key={step.label}
                className="flex gap-5 border-b border-[#E6E6E3] py-4 text-sm leading-relaxed sm:text-base"
              >
                <span className="pt-0.5 font-mono text-[0.7rem] tracking-wider text-ink/30 sm:pt-1">
                  {pad(i + 1)}
                </span>
                <span className="grid flex-1 gap-1 sm:grid-cols-2 sm:gap-6">
                  <span className="font-medium text-ink">{step.label}</span>
                  <span className="text-ink/60">{step.value}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm leading-relaxed text-ink/60">{DOSTAN_200_SUPPORT.note}</p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <QuoteLink />
            <a
              href={getMachineWhatsAppLink(DOSTAN_200.name)}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryButtonClasses}
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Enquiry
            </a>
            <BrochureLink />
          </div>
        </Section>
      </div>
    </div>
  );
}
