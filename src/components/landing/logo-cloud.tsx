"use client";

import { motion } from "framer-motion";

const logos = ["Acme Mfg", "Lumen IT", "Bluewave", "Summit CA", "Northpoint", "Tata Motors"];

export function LogoCloud() {
  return (
    <section className="border-y border-border/60 bg-background/50 py-8 backdrop-blur">
      <div className="container">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Trusted by finance teams at modern companies
        </p>
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4"
        >
          {logos.map((name) => (
            <span
              key={name}
              className="text-sm font-semibold tracking-tight text-muted-foreground/70 transition-colors hover:text-foreground"
            >
              {name}
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
