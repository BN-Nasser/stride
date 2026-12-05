import Link from "next/link";
import { Mail, ExternalLink } from "lucide-react";
import { STRIDE_COPYRIGHT_SUFFIX, STRIDE_DEVELOPER } from "@stride/shared/constants/developer";

export function Footer() {
  return (
    <footer className="border-t border-indigo-500/20 bg-[#05050a] px-4 py-16 md:px-6">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-4">
        <div>
          <div className="bg-gradient-to-r from-indigo-400 to-violet-500 bg-clip-text text-xl font-black text-transparent">STRIDE</div>
          <p className="mt-2 text-sm text-slate-500">Stride — Organize everything.</p>
        </div>
        <div>
          <div className="text-sm font-semibold text-white">Product</div>
          <ul className="mt-3 space-y-2 text-sm text-slate-500">
            <li>
              <Link href="/app" className="hover:text-white">
                Web app
              </Link>
            </li>
            <li>
              <a href="#downloads" className="hover:text-white">
                Downloads
              </a>
            </li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-semibold text-white">Developer</div>
          <ul className="mt-3 space-y-2 text-sm text-slate-500">
            <li>
              <a href={STRIDE_DEVELOPER.githubRepo} target="_blank" rel="noreferrer" className="hover:text-white">
                GitHub
              </a>
            </li>
            <li>
              <a href="#contact" className="hover:text-white">
                Contact
              </a>
            </li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-semibold text-white">Legal</div>
          <ul className="mt-3 space-y-2 text-sm text-slate-500">
            <li>
              <Link href="/privacy" className="hover:text-white">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-white">
                Terms
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-12 flex max-w-6xl flex-col items-center justify-between gap-4 border-t border-white/5 pt-8 text-sm text-slate-500 md:flex-row">
        <p>
          © {new Date().getFullYear()} {STRIDE_DEVELOPER.name} · {STRIDE_COPYRIGHT_SUFFIX}
        </p>
        <div className="flex items-center gap-4">
          <a href={`mailto:${STRIDE_DEVELOPER.email}`} className="flex items-center gap-1 hover:text-indigo-300">
            <Mail className="h-4 w-4" /> Email
          </a>
          <a href={STRIDE_DEVELOPER.github} target="_blank" rel="noreferrer" className="hover:text-white" aria-label="GitHub">
            <ExternalLink className="h-5 w-5" />
          </a>
          <a href={STRIDE_DEVELOPER.linkedin} target="_blank" rel="noreferrer" className="hover:text-white" aria-label="LinkedIn">
            <ExternalLink className="h-5 w-5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
