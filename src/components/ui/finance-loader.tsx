"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Premium financial-themed loader.
 * - Animated candlestick bars (the "market is loading")
 * - A floating ₹ glyph
 * - Subtle ticker line underneath
 *
 * Used by route-level `loading.tsx` files and anywhere we need
 * an inline "crunching numbers" state.
 */
export function FinanceLoader({
  message = "Crunching the numbers…",
  fullscreen = false,
  className,
}: {
  message?: string;
  fullscreen?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid place-items-center",
        fullscreen ? "min-h-screen" : "min-h-[60vh]",
        className,
      )}
    >
      <div className="relative flex flex-col items-center">
        {/* glow */}
        <div className="absolute -inset-10 -z-10 rounded-full bg-gradient-to-br from-primary/20 via-fuchsia-500/20 to-cyan-500/20 blur-3xl" />

        <div className="relative h-20 w-32">
          {/* baseline */}
          <span className="absolute inset-x-0 bottom-0 h-px bg-border" />
          {/* bars */}
          <div className="flex h-full items-end justify-center gap-1.5">
            {[0.5, 0.8, 0.4, 0.95, 0.65, 0.85, 0.55].map((peak, i) => (
              <motion.span
                key={i}
                className="w-2.5 rounded-t-sm bg-gradient-to-t from-primary via-fuchsia-500 to-cyan-500"
                initial={{ height: "20%" }}
                animate={{
                  height: [`${peak * 25}%`, `${peak * 100}%`, `${peak * 35}%`],
                }}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  delay: i * 0.08,
                  ease: "easeInOut",
                }}
              />
            ))}
          </div>

          {/* floating rupee */}
          <motion.div
            className="absolute -top-3 left-1/2 -translate-x-1/2 select-none text-2xl font-bold text-primary drop-shadow-[0_0_10px_hsl(var(--primary))]"
            animate={{
              y: [-3, -10, -3],
              opacity: [0.55, 1, 0.55],
              scale: [0.95, 1.05, 0.95],
            }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            aria-hidden
          >
            ₹
          </motion.div>
        </div>

        {/* ticker line */}
        <div className="mt-6 w-44 overflow-hidden rounded-full bg-secondary">
          <motion.span
            className="block h-1 w-1/3 rounded-full bg-gradient-to-r from-primary via-fuchsia-500 to-cyan-500"
            animate={{ x: ["-100%", "300%"] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        <p className="mt-4 text-sm font-medium tracking-wide text-muted-foreground">
          {message}
        </p>
      </div>
    </div>
  );
}

/** Tiny inline spinner used inside buttons / sidebar links. */
export function FinanceSpinner({ className }: { className?: string }) {
  return (
    <motion.span
      className={cn(
        "inline-block h-3.5 w-3.5 rounded-full border-2 border-primary/30 border-t-primary",
        className,
      )}
      animate={{ rotate: 360 }}
      transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
    />
  );
}
