"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export function CTA() {
  return (
    <section className="container py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary via-fuchsia-600 to-cyan-600 p-12 text-white shadow-2xl"
      >
        <div className="absolute inset-0 -z-10 grid-bg opacity-20" />
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Ready to retire your inbox?
          </h2>
          <p className="mt-3 text-white/90">
            Spin up FinBridge for your firm in minutes. Free during the
            hackathon — bring as many companies as you like.
          </p>
          <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90">
              <Link href="/signup">
                Create your firm <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-white/40 bg-white/10 text-white hover:bg-white/20">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
