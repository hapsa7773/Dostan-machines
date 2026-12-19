"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export default function DostanAdvantage() {
  const videoContainerRef = useRef(null);
  const videoInnerRef = useRef(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.fromTo(
        videoInnerRef.current,
        { yPercent: -8 },
        {
          yPercent: 8,
          ease: "none",
          scrollTrigger: {
            trigger: videoContainerRef.current,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    }, videoContainerRef);

    return () => ctx.revert();
  }, []);

  // Video only starts downloading/playing once it's about to enter the
  // viewport, instead of autoplaying (and fetching) as soon as the page
  // loads — this is the single largest asset on the homepage.
  useEffect(() => {
    const video = videoInnerRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { rootMargin: "200px 0px" }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <div id="dostan-advantage" className="px-[2rem] py-[3.5rem] sm:py-[5rem] lg:py-[6rem]">
      <div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl leading-tight">Why Dostan Machines</h1>
        <p data-reveal className="mt-[2rem] max-w-2xl text-left sm:text-justify text-[1.5rem] leading-[2rem] opacity-70 tracking-tight">
          We engineer machinery and processing solutions for ice cream, dairy, and food manufacturing — from individual equipment to complete production systems, supported by precision engineering, advanced manufacturing, seamless installation, and dedicated after-sales support.
        </p>
      </div>

      <div className="mt-[2.5rem] flex flex-col sm:mt-[5rem] items-start gap-8 sm:flex-row sm:items-center sm:justify-between">
        <Image
          src="/logos/logo-01.svg"
          alt="Dostan Machines logo mark"
          width={80}
          height={77}
          className="h-24 w-auto shrink-0 sm:h-32 lg:h-[12rem]"
        />

        <p className="max-w-sm text-justify text-sm leading-relaxed opacity-70 tracking-tight">
          Designed around your production requirements, our solutions bring together machinery, engineering, execution, and technical support — enabling a seamless transition from initial requirements to dependable operations.
        </p>
      </div>

      <div
        ref={videoContainerRef}
        className="relative mt-[2.5rem] aspect-video sm:mt-[5rem] w-full overflow-hidden bg-neutral-300"
      >
        <video
          ref={videoInnerRef}
          className="absolute inset-0 h-full w-full scale-125 object-cover"
          src="/videos/hero/dostan-video.mp4"
          loop
          muted
          playsInline
          preload="none"
        />
      </div>
    </div>
  )
}
