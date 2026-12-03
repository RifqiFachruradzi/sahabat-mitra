"use client";
import { animate, stagger, type AnimationParams } from "animejs";
import { useEffect, useRef, type RefObject } from "react";

/** Animasi masuk bertahap untuk elemen ber-atribut data-anim di dalam container */
export function useStaggerIn<T extends HTMLElement>(deps: unknown[] = []): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!ref.current) return;
    const els = ref.current.querySelectorAll<HTMLElement>("[data-anim]");
    if (!els.length) return;
    const a = animate(els, {
      opacity: [0, 1],
      translateY: [18, 0],
      delay: stagger(55),
      duration: 650,
      ease: "outExpo",
    });
    return () => {
      a.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

export function animateIn(el: Element | null, from: "scale" | "up" | "right" = "up") {
  if (!el) return;
  const params: AnimationParams = { opacity: [0, 1], duration: 420, ease: "outExpo" };
  if (from === "scale") params.scale = [0.94, 1];
  else if (from === "right") params.translateX = [40, 0];
  else params.translateY = [14, 0];
  animate(el, params);
}

export function animateCount(
  el: HTMLElement | null,
  to: number,
  format: (v: number) => string,
  duration = 1200,
) {
  if (!el) return;
  const obj = { v: 0 };
  animate(obj, {
    v: to,
    duration,
    ease: "outExpo",
    onUpdate: () => {
      el.textContent = format(obj.v);
    },
  });
}

export function animateBars(container: Element | null) {
  if (!container) return;
  const els = container.querySelectorAll<HTMLElement>("[data-bar]");
  els.forEach((el, i) => {
    animate(el, {
      width: ["0%", `${Number(el.dataset.bar) || 0}%`],
      delay: i * 70,
      duration: 900,
      ease: "outQuart",
    });
  });
}
