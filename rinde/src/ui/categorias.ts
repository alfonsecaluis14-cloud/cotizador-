import { Bus, HeartPulse, House, Shapes, ShoppingBasket, Smile, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { Categoria } from "../tipos";

export const CATEGORIAS: { id: Categoria; nombre: string; Icono: LucideIcon }[] = [
  { id: "comida", nombre: "Comida", Icono: UtensilsCrossed },
  { id: "mercado", nombre: "Mercado", Icono: ShoppingBasket },
  { id: "transporte", nombre: "Transporte", Icono: Bus },
  { id: "casa", nombre: "Casa", Icono: House },
  { id: "salud", nombre: "Salud", Icono: HeartPulse },
  { id: "familia", nombre: "Familia", Icono: Users },
  { id: "gustos", nombre: "Gustos", Icono: Smile },
  { id: "otro", nombre: "Otro", Icono: Shapes },
];

export const categoria = (id: Categoria) => CATEGORIAS.find((c) => c.id === id)!;
