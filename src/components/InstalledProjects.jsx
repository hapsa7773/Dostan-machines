"use client";

import { useEffect, useRef, useState } from "react";
import ImageWithSkeleton from "./ImageWithSkeleton";
import { CornerDownRight } from "lucide-react";

// Square (1:1) versions of the machine photos, to match the square tiles:
// each original sits unscaled with its own studio wall/floor continued out
// to the edges (public/images/machines/Machines/extended-1x1/), so the tiles
// show the whole machine with no grey bands and nothing cropped.
const SMALL_IMAGES = [
  "/images/machines/Machines/extended-1x1/GALLERY-21.webp",
  "/images/machines/Machines/extended-1x1/GALLERY-11.webp",
  "/images/machines/Machines/extended-1x1/GALLERY-01.webp",
];

const LARGE_IMAGES = [
  "/images/machines/Machines/extended-1x1/GALLERY-14.webp",
  "/images/machines/Machines/extended-1x1/GALLERY-27.webp",
];

// Site clips from real installations. Titles describe what each clip shows;
// posters are frames from the clips, so the tiles are never blank before
// the video loads.
const VIDEOS = [
  {
    src: "/videos/installed/video_01.mp4",
    poster: "/videos/installed/video_01-poster.webp",
    title: "Cone & Cup Filling Line",
    detail: "Ice cream cones filled and finished in line",
  },
  {
    src: "/videos/installed/video_02.mp4",
    poster: "/videos/installed/video_02-poster.webp",
    title: "Cup Filling & Sealing",
    detail: "Cups filled, sealed and ready to pack",
  },
  {
    src: "/videos/installed/video_3.mp4",
    poster: "/videos/installed/video_3-poster.webp",
    title: "Cold Storage Room",
    detail: "Insulated room, evaporators and condensing unit",
  },
  {
    src: "/videos/installed/video_4.mp4",
    poster: "/videos/installed/video_4-poster.webp",
    title: "200 Ltr Plant, Sri Lanka",
    detail: "Complete ice cream plant installation",
  },
];

export default function InstalledProjects() {
  const videoRefs = useRef([]);
  // Chrome fetches the entire file for these even with preload="metadata"
  // once a <video> has a src, regardless of scroll position — so the src
  // itself is only attached once a video is about to enter the viewport,
  // instead of relying on preload to hold it back.
  const [loadedVideos, setLoadedVideos] = useState(() => VIDEOS.map(() => false));

  useEffect(() => {
    const videos = videoRefs.current.filter(Boolean);
    if (videos.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          const index = Number(video.dataset.index);
          if (entry.isIntersecting) {
            // Already-loaded videos were paused when they scrolled out, so
            // resume them here — the state update below is a no-op for them.
            if (video.getAttribute("src")) {
              video.play().catch(() => {});
            }
            // Attaching src (below) is async via React state — actually
            // playing happens once that commits, in the effect below.
            setLoadedVideos((prev) => {
              if (prev[index]) return prev;
              const next = [...prev];
              next[index] = true;
              return next;
            });
          } else {
            video.pause();
          }
        });
      },
      { rootMargin: "200px 0px" }
    );

    videos.forEach((video) => observer.observe(video));
    return () => observer.disconnect();
  }, []);

  // Plays newly-loaded videos once their src has actually committed to the
  // DOM (can't call .play() in the observer above — at that point the src
  // from the state update hasn't rendered yet).
  useEffect(() => {
    loadedVideos.forEach((loaded, index) => {
      if (!loaded) return;
      const video = videoRefs.current[index];
      if (video && video.paused) {
        video.play().catch(() => {});
      }
    });
  }, [loadedVideos]);

  return (
    <div id="installed-projects" className="px-[2rem] py-[3.5rem] sm:py-[5rem] lg:py-[6rem]">
      <h1 className="text-3xl sm:text-4xl lg:text-5xl leading-tight">
        Installed Projects
      </h1>

      <div className="mt-[2rem] flex flex-col gap-8 sm:mt-[3rem] sm:flex-row sm:gap-16">
        <p className="text-sm text-justify opacity-70 sm:w-1/2">
          Explore DOSTAN MACHINES installations across ice cream, dairy, and
          food-processing environments, where engineered equipment is
          integrated around specific production requirements.
        </p>
        <p className="text-sm text-justify opacity-70 sm:w-1/2">
          From individual machinery to complete processing setups, each
          installation brings together engineering, manufacturing,
          commissioning, and technical support for dependable day-to-day
          operations.
        </p>
      </div>

      <div className="mt-[2.5rem] grid grid-cols-1 gap-8 sm:mt-[4rem] sm:grid-cols-3 sm:gap-6">
        {SMALL_IMAGES.map((image, index) => (
          <div key={index}>
            <div className="relative aspect-square machine-stage">
              <ImageWithSkeleton
                src={image}
                alt=""
                fill
                sizes="(min-width: 640px) 33vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-[2.5rem] grid grid-cols-1 gap-8 sm:mt-[4rem] sm:grid-cols-2 sm:gap-6">
        <div>
          <div className="relative aspect-square machine-stage">
            <ImageWithSkeleton
              src={LARGE_IMAGES[0]}
              alt=""
              fill
              sizes="(min-width: 640px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
        <div>
          <div className="relative aspect-square machine-stage">
            <ImageWithSkeleton
              src={LARGE_IMAGES[1]}
              alt=""
              fill
              sizes="(min-width: 640px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </div>

      {/* On-site clips */}
      <div className="mt-[3.5rem] sm:mt-[6rem]">
        <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-ink/55">
          <span aria-hidden="true" className="size-1.5 bg-accent" />
          On site
        </p>
        <h2 className="mt-4 text-2xl leading-tight sm:text-3xl">Installations in motion</h2>
      </div>

      <ul data-reveal-skip className="mt-[2.5rem] grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {VIDEOS.map((video, index) => (
          <li key={video.src} className="group relative aspect-[9/16] overflow-hidden bg-ink">
            <video
              ref={(el) => (videoRefs.current[index] = el)}
              data-index={index}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              src={loadedVideos[index] ? video.src : undefined}
              poster={video.poster}
              aria-label={video.title}
              autoPlay
              loop
              muted
              playsInline
              disablePictureInPicture
              preload="none"
            />

            {/* Shade so the caption reads over any footage. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/90 via-ink/40 to-transparent"
            />

            <div className="absolute inset-x-0 bottom-0 p-3 text-surface sm:p-4">
              <p className="text-sm leading-tight sm:text-base">{video.title}</p>
              <p className="mt-1 hidden text-[0.7rem] leading-snug text-surface/70 sm:block">{video.detail}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-[2.5rem] flex justify-center sm:mt-[4rem]">
        <a
          className="flex items-center gap-[0.4rem] text-sm font-medium text-accent transition-[gap,opacity] hover:gap-[0.6rem] hover:opacity-70"
          href="#installed-projects"
        >
          View all projects <CornerDownRight className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}
