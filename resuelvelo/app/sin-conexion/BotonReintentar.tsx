"use client";

import { Button } from "@/components/ui/button";

export function BotonReintentar() {
  return (
    <Button size="lg" className="w-full" onClick={() => window.location.reload()}>
      Intentar de nuevo
    </Button>
  );
}
