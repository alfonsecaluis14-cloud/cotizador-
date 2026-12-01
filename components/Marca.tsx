import { LEMA, NOMBRE_APP } from "@/lib/config";

/** Ícono de la marca: "Ox" en negrita sobre el naranja de la app. */
export function IconoMarca({ className = "h-16 w-16 text-2xl" }: { className?: string }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-[28%] bg-gradient-to-b from-orange-500 to-primario font-black tracking-[-0.06em] text-white shadow-lg shadow-orange-600/25 ${className}`}>
      Ox
    </span>
  );
}

/** Nombre "Obrix" en letra fuerte, con el lema opcional debajo. */
export function Marca({ lema = true, centrado = true, grande = false }: { lema?: boolean; centrado?: boolean; grande?: boolean }) {
  return (
    <div className={`flex flex-col ${centrado ? "items-center text-center" : "items-start"}`}>
      <IconoMarca className={grande ? "h-20 w-20 text-[2rem]" : "h-14 w-14 text-2xl"} />
      <p className={`mt-3 font-black leading-none tracking-[-0.04em] text-slate-900 ${grande ? "text-5xl" : "text-4xl"}`}>{NOMBRE_APP}</p>
      {lema && <p className="mt-2 text-[17px] font-semibold text-primario">{LEMA}</p>}
    </div>
  );
}
