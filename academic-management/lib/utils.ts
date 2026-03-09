import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getRoleBadgeVariant(role: string) {
  switch (role.toLowerCase()) {
    case "admin":
      return "destructive";
    case "teacher":
      return "secondary";
    case "student":
      return "default";
    default:
      return "outline";
  }
}
