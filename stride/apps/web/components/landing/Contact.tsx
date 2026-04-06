"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Mail, ExternalLink } from "lucide-react";
import { STRIDE_DEVELOPER } from "@stride/shared";

const schema = z.object({
  name: z.string().min(1, "Required"),
  email: z.string().email(),
  message: z.string().min(5, "Tell me a bit more"),
});

type Form = z.infer<typeof schema>;

export function Contact() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = (data: Form) => {
    const q = new URLSearchParams({
      subject: `Stride contact from ${data.name}`,
      body: `${data.message}\n\n— ${data.name} <${data.email}>`,
    });
    window.location.href = `mailto:${STRIDE_DEVELOPER.email}?${q.toString()}`;
    toast.success("Message received! I'll get back to you soon.");
    reset();
  };

  return (
    <section id="contact" className="scroll-mt-24 px-4 py-24 md:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-3xl font-bold text-white md:text-4xl">Get in Touch</h2>
        <p className="mt-2 text-center text-slate-400">Have questions, feedback, or just want to say hello?</p>
        <div className="mt-12 grid gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-xl">
            <h3 className="text-lg font-semibold text-white">Built by {STRIDE_DEVELOPER.name}</h3>
            <p className="mt-1 text-sm text-slate-500">
              {STRIDE_DEVELOPER.title} · {STRIDE_DEVELOPER.region}
            </p>
            <a
              href={`mailto:${STRIDE_DEVELOPER.email}`}
              className="mt-6 flex items-center gap-2 text-indigo-300 hover:text-indigo-200 hover:underline"
            >
              <Mail className="h-4 w-4" />
              {STRIDE_DEVELOPER.email}
            </a>
            <a
              href={STRIDE_DEVELOPER.github}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex items-center gap-2 text-slate-400 hover:text-white"
            >
              <ExternalLink className="h-4 w-4" />
              {STRIDE_DEVELOPER.github.replace(/^https?:\/\//, "")}
            </a>
            <a
              href={STRIDE_DEVELOPER.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center gap-2 text-slate-400 hover:text-white"
            >
              <ExternalLink className="h-4 w-4" />
              {STRIDE_DEVELOPER.linkedin.replace(/^https?:\/\//, "")}
            </a>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-xl">
            <label className="block text-sm text-slate-400">
              Full Name
              <input
                {...register("name")}
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white"
              />
              {errors.name && <span className="text-xs text-red-400">{errors.name.message}</span>}
            </label>
            <label className="mt-4 block text-sm text-slate-400">
              Email Address
              <input
                type="email"
                {...register("email")}
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white"
              />
              {errors.email && <span className="text-xs text-red-400">{errors.email.message}</span>}
            </label>
            <label className="mt-4 block text-sm text-slate-400">
              Message
              <textarea
                rows={5}
                {...register("message")}
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white"
              />
              {errors.message && <span className="text-xs text-red-400">{errors.message.message}</span>}
            </label>
            <button
              type="submit"
              className="mt-6 w-full rounded-lg bg-gradient-to-r from-indigo-500 to-violet-600 py-3 font-semibold text-white"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
