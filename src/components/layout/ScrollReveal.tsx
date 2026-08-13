"use client";

import { useEffect } from "react";

/**
 * Lightweight scroll reveal for template .wow classes (fadeInUp, slideInLeft, etc.)
 */
export function ScrollReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".wow");
    if (!els.length) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      els.forEach((el) => el.classList.add("animated"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const anim = [...el.classList].find((c) =>
            /^(fadeIn|slideIn|zoomIn|bounceIn)/i.test(c)
          );
          if (anim) {
            el.style.animationDuration = "0.8s";
            el.style.animationFillMode = "both";
            el.classList.add("animated", anim);
          } else {
            el.classList.add("animated", "fadeInUp");
          }
          observer.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    els.forEach((el) => {
      el.style.visibility = "hidden";
      observer.observe(el);
    });

    const style = document.createElement("style");
    style.textContent = `
      .wow.animated { visibility: visible !important; }
      @keyframes fadeInUp { from { opacity:0; transform:translate3d(0,24px,0); } to { opacity:1; transform:none; } }
      @keyframes slideInLeft { from { opacity:0; transform:translate3d(-24px,0,0); } to { opacity:1; transform:none; } }
      @keyframes slideInRight { from { opacity:0; transform:translate3d(24px,0,0); } to { opacity:1; transform:none; } }
      .animated.fadeInUp { animation-name: fadeInUp; }
      .animated.slideInLeft { animation-name: slideInLeft; }
      .animated.slideInRight { animation-name: slideInRight; }
    `;
    document.head.appendChild(style);

    return () => {
      observer.disconnect();
      style.remove();
    };
  }, []);

  return null;
}
