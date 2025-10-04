import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines multiple Tailwind CSS class values into a single string.
 * Handles conditional classes and merges conflicts intelligently.
 *
 * @param inputs - Class names, arrays, or objects
 * @returns Merged string of class names
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
