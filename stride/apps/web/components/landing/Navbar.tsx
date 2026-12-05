"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Moon, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <motion.header
        className={cn(
          "fixed top-0 z-[100] w-full backdrop-blur-xl transition-colors",
          scrolled ? "border-b border-indigo-500/30 bg-black/40 shadow-[0_0_24px_rgba(99,102,241,0.15)]" : "border-b border-transparent bg-black/20"
        )}
        initial={{ y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 md:px-6">
          <Link href="/" className="bg-gradient-to-r from-indigo-400 to-violet-500 bg-clip-text text-xl font-black tracking-tight text-transparent">
            STRIDE
          </Link>
          <nav className="hidden items-center gap-8 md:flex">
            <a href="#features" className="hover:text-white">
              Features
            </a>
            <a href="#downloads" className="hover:text-white">
              Downloads
            </a>
            <a href="#contact" className="hover:text-white">
              Contact
            </a>
            <Link href="/demo" className="text-indigo-300 hover:text-indigo-200">
              Try demo
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" type="button" aria-label="Toggle theme" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {!mounted ? <span className="h-5 w-5" /> : theme === "dark" ? <Sun className="h-5 w-5 text-amber-300" /> : <Moon className="h-5 w-5" />}
            </Button>
            <Link href="/app" className="hidden md:block">
              <Button>Open App</Button>
            </Link>
            <Button variant="ghost" size="icon" className="md:hidden" type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>
      </motion.header>
      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="fixed inset-0 top-14 z-[95] flex flex-col gap-6 border-t border-white/10 bg-[#08080f]/95 p-6 pt-8 backdrop-blur-xl md:hidden"
          >
            <a href="#features" className="text-lg" onClick={() => setOpen(false)}>
              Features
            </a>
            <a href="#downloads" className="text-lg" onClick={() => setOpen(false)}>
              Downloads
            </a>
            <a href="#contact" className="text-lg" onClick={() => setOpen(false)}>
              Contact
            </a>
            <Link href="/demo" onClick={() => setOpen(false)} className="text-lg text-indigo-300">
              Try demo
            </Link>
            <Link href="/app" onClick={() => setOpen(false)}>
              <Button className="w-full">Open App</Button>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
