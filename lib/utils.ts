import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export function won(n: number | bigint) {
  return n.toLocaleString("ko-KR") + "원";
}
