"use client";

import { handleAnchorClick } from "@/lib/scrollToHash";

// In-page "#section" link for server-rendered pages: hands the scroll to
// Lenis, the same way the navbar's section links do.
export default function SectionLink({ href, children, ...props }) {
  return (
    <a href={href} onClick={(e) => handleAnchorClick(e, href)} {...props}>
      {children}
    </a>
  );
}
