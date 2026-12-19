"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { handleAnchorClick } from "@/lib/scrollToHash";

// Two layouts on one background, switched at `lg`:
// - DesktopFooter (lg and up): the original footer design, unchanged.
// - CompactFooter (below lg): follows the mobile reference design.
// The hidden one is display:none, so only one is ever laid out or read.

const INSTAGRAM_URL = "https://www.instagram.com/dostanmachines/";
const YOUTUBE_URL = "https://www.youtube.com/@DostanMachines";

const linkClasses = "transition-colors hover:text-accent";
const desktopLinkClasses = "text-sm transition-colors hover:text-accent";

const NAV_LINKS = [
  { label: "About", href: "/about" },
  { label: "Products", href: "/machinery" },
  { label: "Contact Us", href: "/contact" },
];

// Instagram and YouTube have profile URLs; the others stay plain labels
// until their links are provided.
const SOCIAL_LINKS = [
  { label: "Instagram", href: INSTAGRAM_URL },
  { label: "LinkedIn" },
  { label: "Youtube", href: YOUTUBE_URL },
  { label: "Facebook" },
];

const LEGAL_LINKS = ["Privacy Policy", "Terms Of Service", "Cookie Policy"];

function HomeLink({ className }) {
  return (
    <Link href="/#home" onClick={(e) => handleAnchorClick(e, "/#home")} className={className}>
      Home
    </Link>
  );
}

function SocialLink({ link, className }) {
  if (!link.href) return <a className={className}>{link.label}</a>;
  return (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={className}>
      {link.label}
    </a>
  );
}

function DesktopFooter() {
  return (
    <div className="hidden lg:block">
      <div
        data-reveal-group
        className="flex flex-col gap-12 sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="flex flex-col gap-8 sm:flex-row sm:gap-16">
          <div className="flex flex-col gap-6">
            <h2 className="text-xl font-semibold">Navigate</h2>
            <div className="flex flex-col items-start gap-2">
              <HomeLink className={desktopLinkClasses} />
              {NAV_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className={desktopLinkClasses}>
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="flex flex-col items-start gap-2">
              {LEGAL_LINKS.map((label) => (
                <a key={label} className={desktopLinkClasses}>
                  {label}
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <h2 className="text-xl font-semibold">Social</h2>
            <div className="flex flex-col items-start gap-2">
              {SOCIAL_LINKS.map((link) => (
                <SocialLink key={link.label} link={link} className={desktopLinkClasses} />
              ))}
            </div>
          </div>
        </div>

        <div
          data-reveal
          className="flex flex-col items-center gap-2 text-center text-sm font-semibold"
        >
          DOSTAN MACHINES
          <p className="max-w-xs font-normal">
            DOSTAN engineers reliable machinery and complete production
            solutions—built for precision and performance.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          <h2 className="text-xl font-semibold">Contact Us</h2>
          <div className="flex flex-col items-start gap-4 text-sm">
            <a
              href="tel:+919266767144"
              className="flex items-center gap-2 underline transition-colors hover:text-accent"
            >
              <Phone className="h-4 w-4 shrink-0" />
              +91 9266767144
            </a>
            <a
              href="mailto:dostanmachines@gmail.com"
              className="flex items-center gap-2 transition-colors hover:text-accent"
            >
              <Mail className="h-4 w-4 shrink-0" />
              dostanmachines@gmail.com
            </a>
            <span data-reveal className="max-w-xs underline">
              Plot No. 181, Udyog Kendra-1, Ecotech-III, Greater Noida, Gautam
              Buddha Nagar, Uttar Pradesh – 201306
            </span>
            <p className="opacity-70">&copy; 2024 Dostan Machines</p>
          </div>
        </div>
      </div>

      <div className="mt-[3.5rem] -mx-[2rem] sm:mt-[6rem] flex items-center justify-center overflow-hidden px-4 pb-[4vw] sm:pb-[2vw]">
        <h2
          data-reveal="chars"
          className="whitespace-nowrap text-[9vw] font-bold leading-none tracking-tight"
        >
          DOSTAN MACHINES
        </h2>
      </div>
    </div>
  );
}

function Column({ title, children, className = "" }) {
  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      <h2 className="text-xl font-normal">{title}</h2>
      {children}
    </div>
  );
}

// Below lg: link columns, then contact details, then the centred brand
// statement and the full-width wordmark. Below 480px the legal links wrap
// under the two link columns.
function CompactFooter() {
  return (
    <div className="lg:hidden">
      <div
        data-reveal-group
        className="grid grid-cols-2 gap-x-8 gap-y-14 min-[480px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
      >
        <Column title="Navigate">
          <div className="flex flex-col items-start gap-1 text-base leading-snug">
            <HomeLink className={linkClasses} />
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={linkClasses}>
                {link.label}
              </Link>
            ))}
          </div>
        </Column>

        <Column title="Social">
          <div className="flex flex-col items-start gap-1 text-base leading-snug">
            {SOCIAL_LINKS.map((link) => (
              <SocialLink key={link.label} link={link} className={linkClasses} />
            ))}
          </div>
        </Column>

        <div className="col-span-2 flex flex-col items-start gap-2 text-sm min-[480px]:col-span-1 min-[480px]:col-start-3 min-[480px]:row-start-1 min-[480px]:pt-1">
          {LEGAL_LINKS.map((label) => (
            <a key={label} className={linkClasses}>
              {label}
            </a>
          ))}
          <p className="mt-4 text-white/60">&copy; 2024 Dostan Machines</p>
        </div>

        <Column title="Contact Us" className="col-span-2 min-[480px]:col-span-3">
          <div className="flex flex-col items-start gap-4 text-base leading-snug">
            <a href="tel:+919266767144" className={`underline underline-offset-2 ${linkClasses}`}>
              +91 9266767144
            </a>
            <a href="mailto:dostanmachines@gmail.com" className={`break-all ${linkClasses}`}>
              dostanmachines@gmail.com
            </a>
            <p data-reveal className="max-w-[15rem] underline underline-offset-2">
              Plot No. 181, Udyog Kendra-1, Ecotech-III, Greater Noida, Gautam
              Buddha Nagar, Uttar Pradesh – 201306
            </p>
          </div>
        </Column>
      </div>

      <div className="mx-auto mt-[3.5rem] flex max-w-md flex-col items-center gap-3 text-center sm:mt-[8rem]">
        <h2 className="text-3xl font-normal sm:text-4xl">DOSTAN</h2>
        <p className="text-lg leading-snug sm:text-xl">
          DOSTAN engineers reliable machinery and complete production
          solutions—built for precision and performance.
        </p>
      </div>

      <div className="-mx-[2rem] mt-[2.5rem] flex items-center justify-center overflow-hidden px-4 pb-[4vw] sm:mt-[6rem] sm:pb-[2vw]">
        <h2
          data-reveal="chars"
          className="whitespace-nowrap text-[9vw] font-normal leading-none tracking-tight"
        >
          DOSTAN MACHINES
        </h2>
      </div>
    </div>
  );
}

// Fixed reveal: the footer is sticky to the bottom of the viewport, behind
// <main> (negative z-index; <main> is positioned and opaque), so the page
// scrolls over it and the last section uncovers it in place. The document
// height is unchanged, so Lenis and ScrollTrigger see the same page.
// (<body> is `isolate` so the negative z-index stays above the body for
// clicks.) A footer taller than the viewport (the compact layout on phones)
// is pinned by its top instead: its first screenful is uncovered the same
// way, then the rest scrolls up normally, so all of it can still be reached.
export default function Footer() {
  const ref = useRef(null);

  useEffect(() => {
    const footer = ref.current;
    const update = () => {
      const overflow = footer.offsetHeight - window.innerHeight;
      footer.style.bottom = `${Math.min(0, -overflow)}px`;
      footer.setAttribute("data-sticky", "");
    };
    // Being sticky, the footer is painted (covered) behind the page from
    // the very top, so browsers counted it as the page's largest paint
    // (LCP ~7 s) and painted it all the time. It stays transparent until the
    // end of the page is within ~1.5 screens: opacity 0 is ignored by LCP
    // but, unlike visibility, keeps the links focusable — and focusing one
    // reveals the footer straight away.
    const sentinel = document.createElement("div");
    sentinel.setAttribute("aria-hidden", "true");
    footer.before(sentinel);
    const show = (on) => {
      footer.style.opacity = on ? "" : "0";
    };
    // Shown while the end of the page is near: within 1.5 screens below, or
    // up to 3 screens above (a footer taller than the screen, on phones, is
    // read by scrolling on beyond its start). One margin covering both keeps
    // every change an intersection change, so the observer always reports it.
    const near = new IntersectionObserver(([entry]) => show(entry.isIntersecting), {
      rootMargin: "300% 0px 150% 0px",
    });
    // Hidden before it first becomes sticky (no frame shows it covered);
    // the observer reveals it at once if the page end is already near.
    show(false);
    near.observe(sentinel);
    const onFocus = () => show(true);
    footer.addEventListener("focusin", onFocus);

    const observer = new ResizeObserver(update);
    observer.observe(footer);
    window.addEventListener("resize", update);
    update();

    return () => {
      observer.disconnect();
      near.disconnect();
      sentinel.remove();
      footer.removeEventListener("focusin", onFocus);
      window.removeEventListener("resize", update);
      footer.removeAttribute("data-sticky");
      footer.style.bottom = "";
      footer.style.opacity = "";
    };
  }, []);

  return (
    <footer
      ref={ref}
      id="contact"
      // Already in place underneath the page, so it is uncovered as-is
      // rather than given its own entrance (the site-wide text reveal
      // skips it).
      data-reveal-skip
      className="relative overflow-hidden bg-cover bg-center px-[2rem] pt-[3.5rem] text-white data-[sticky]:sticky data-[sticky]:-z-10 sm:pt-[6rem]"
      style={{ backgroundImage: "url(/images/background/footerbg.webp)" }}
    >
      <DesktopFooter />
      <CompactFooter />
    </footer>
  );
}
