"use client";

import { useEffect, useState } from "react";

/** Línea de color bajo la barra superior que crece al bajar por la página. */
export function ProgresoScroll() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const calc = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    calc();
    window.addEventListener("scroll", calc, { passive: true });
    window.addEventListener("resize", calc);
    return () => {
      window.removeEventListener("scroll", calc);
      window.removeEventListener("resize", calc);
    };
  }, []);
  return <div className="absolute bottom-0 left-0 h-[3px] bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500" style={{ width: `${p * 100}%` }} aria-hidden />;
}
