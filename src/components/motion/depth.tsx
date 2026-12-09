"use client";

import { type ReactNode, useRef } from "react";

import { gsap, useGSAP } from "@/lib/gsap";
import { DEPTH_3D_QUERY, EASE, FULL_MOTION_QUERY } from "@/lib/motion";

/**
 * The tilt a section starts from as it rises out of the night, scrubbed with the scroll.
 * It leans back (negative rotateX about the top edge) and sits deeper: everything only
 * recedes, so no part is magnified past the viewport and nothing scrolls sideways.
 */
const ENTER_3D = { rotationX: -8, z: -140, y: 48, opacity: 0.35 } as const;

/**
 * Phones and tablets: the same rise, flat. A 3D-transformed layer cannot be tiled by WebKit,
 * so a tall section (the stacked certificates, at 3x on an iPhone Pro Max under iOS 26) gets
 * one oversized texture that iOS draws at a tiny resolution: the section and everything after
 * it turn into blurred blobs. A 2D transform stays tiled and sharp.
 */
const ENTER_FLAT = { y: 48, opacity: 0.35 } as const;

type DepthProps = {
  children: ReactNode;
  className?: string;
};

/**
 * A section's content enters in perspective: tilted back and set deeper, it comes upright
 * as its top travels up the viewport. CSS 3D transforms only, inside the parent's
 * `.scene-space`, and only on large screens with a fine pointer (see ENTER_FLAT). Vertical
 * only, so it needs no RTL handling; still under reduced motion.
 */
export function Depth({ children, className }: DepthProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const element = ref.current;
      if (!element) return;
      const mm = gsap.matchMedia();
      mm.add({ full: FULL_MOTION_QUERY, depth: DEPTH_3D_QUERY }, (context) => {
        const { full, depth } = context.conditions ?? {};
        if (!full) return;
        const enter = depth ? ENTER_3D : ENTER_FLAT;
        const settle = depth ? { rotationX: 0, z: 0, y: 0, opacity: 1 } : { y: 0, opacity: 1 };
        const clear = () => gsap.set(element, { clearProps: "transform,opacity" });
        gsap.fromTo(
          element,
          { ...enter, transformOrigin: "50% 0%" },
          {
            ...settle,
            ease: EASE.linear,
            // No 3D layer at all on small screens, even mid-scrub.
            force3D: depth ? "auto" : false,
            // Below the viewport the section keeps its natural state (nobody sees it there, and
            // dimmed text would read as low contrast); the tilt takes over as its top enters.
            immediateRender: false,
            scrollTrigger: {
              trigger: element,
              start: "top bottom",
              end: "top 55%",
              scrub: true,
              // Upright and past: drop the transform so the section is a plain layer again.
              onLeave: clear,
              onLeaveBack: clear,
            },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
