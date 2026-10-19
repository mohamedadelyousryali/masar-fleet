import { Navigation, Pause, Square, WifiOff, type LucideIcon } from "lucide-react";
import type { Movement } from "@/simulator/engine";
import type { BadgeTone } from "@/components/atoms/badge";

// Movement = live telemetry (changes every few seconds). Kept visually
// separate from availability status (active / blocked / in maintenance),
// which is a business decision (D6).
export const movementTone: Record<Movement, BadgeTone> = {
  moving: "success",
  idle: "warning",
  stopped: "neutral",
  offline: "danger",
};

// Every status has its own SHAPE as well as a color, so it still reads
// for color-blind users and on a sunny screen (P2-2).
export const movementIcon: Record<Movement, LucideIcon> = {
  moving: Navigation,
  idle: Pause,
  stopped: Square,
  offline: WifiOff,
};

export const MOVEMENTS: Movement[] = ["moving", "idle", "stopped", "offline"];
