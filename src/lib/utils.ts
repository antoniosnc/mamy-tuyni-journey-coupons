import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Texto para comparar en búsquedas: sin tildes, en minúsculas y sin espacios repetidos. */
export const textoBusqueda = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** true si `q` aparece en alguno de los campos (ignora tildes y mayúsculas). */
export const coincideBusqueda = (q: string, ...campos: (string | null | undefined)[]) => {
  const t = textoBusqueda(q);
  return !t || textoBusqueda(campos.filter(Boolean).join(" ")).includes(t);
};
