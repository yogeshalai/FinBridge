"use client";

import { motion } from "framer-motion";

const QUOTES = [
  {
    quote:
      "Our accountants close the books a full week faster. The Claude extraction is uncanny — handles handwritten bills better than our junior analysts.",
    name: "Priya R.",
    role: "Partner, Summit CA",
  },
  {
    quote:
      "We finally stopped emailing PDFs back and forth. Every bill goes into FinBridge, every approval is logged. Compliance loves it.",
    name: "Karan M.",
    role: "CFO, Acme Manufacturing",
  },
  {
    quote:
      "The dashboards are the cleanest I've seen in this space. Felt like Stripe meets QuickBooks meets ChatGPT.",
    name: "Anjali S.",
    role: "Finance Lead, Lumen IT",
  },
];

export function Testimonials() {
  return (
    <section className="border-y border-border/50 bg-muted/20 py-24">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Loved by firms and their clients.
          </h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {QUOTES.map((q, i) => (
            <motion.figure
              key={q.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              className="rounded-xl border bg-card p-6"
            >
              <blockquote className="text-sm leading-relaxed text-foreground/90">
                “{q.quote}”
              </blockquote>
              <figcaption className="mt-5 text-sm">
                <span className="font-semibold">{q.name}</span>
                <span className="text-muted-foreground"> · {q.role}</span>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
