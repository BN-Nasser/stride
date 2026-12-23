// F06: focus sounds engine. The noise is generated here with WebAudio, so the app
// ships no audio files and streams nothing from the network. One sound at a time;
// stopping, unmounting and the sleep timer all go through the same teardown.
import { useCallback, useEffect, useRef, useState } from "react";
import { clampAmbientVolume } from "@stride/shared";

const BUFFER_SECONDS = 4;

/** Loopable noise buffer for the requested colour. pink = Paul Kellet's filter, brown = leaky integrator. */
function noiseBuffer(ctx, kind) {
  const frames = Math.floor(ctx.sampleRate * BUFFER_SECONDS);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  if (kind === "white") {
    for (let i = 0; i < frames; i++) out[i] = Math.random() * 2 - 1;
    return buffer;
  }
  if (kind === "pink") {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < frames; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    return buffer;
  }
  let last = 0;
  for (let i = 0; i < frames; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02;
    out[i] = last * 3.5;
  }
  return buffer;
}

export function useAmbient(initialVolume) {
  const [playing, setPlaying] = useState(null);
  const [volume, setVolumeState] = useState(() => clampAmbientVolume(initialVolume));
  const ctxRef = useRef(null);
  const chainRef = useRef(null);
  const timerRef = useRef(null);

  const teardown = useCallback(() => {
    const chain = chainRef.current;
    chainRef.current = null;
    if (chain) {
      try { chain.source.stop(); } catch {}
      try { chain.source.disconnect(); } catch {}
      try { chain.gain.disconnect(); } catch {}
      if (chain.filter) { try { chain.filter.disconnect(); } catch {} }
      if (chain.lfo) { try { chain.lfo.stop(); } catch {} try { chain.lfo.disconnect(); } catch {} }
      if (chain.lfoGain) { try { chain.lfoGain.disconnect(); } catch {} }
    }
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    setPlaying(null);
  }, []);

  const stop = useCallback(() => teardown(), [teardown]);

  const play = useCallback((id, sleepMinutes = 0) => {
    const Ctor = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;
    if (!Ctor) return false;
    teardown();
    let ctx = ctxRef.current;
    if (!ctx) {
      try { ctx = new Ctor(); } catch { return false; }
      ctxRef.current = ctx;
    }
    if (ctx.state === "suspended") { try { ctx.resume(); } catch {} }
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx, id === "rain" ? "pink" : id);
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    let filter = null, lfo = null, lfoGain = null;
    if (id === "rain") {
      // rain reads as pink noise through a band-pass with a slow swell, not as a flat hiss
      filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1400;
      filter.Q.value = 0.5;
      lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08;
      lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.12;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      source.connect(filter);
      filter.connect(gain);
      lfo.start();
    } else {
      source.connect(gain);
    }
    gain.connect(ctx.destination);
    source.start();
    chainRef.current = { source, gain, filter, lfo, lfoGain };
    setPlaying(id);
    if (sleepMinutes > 0) timerRef.current = setTimeout(() => teardown(), sleepMinutes * 60000);
    return true;
  }, [teardown, volume]);

  const setVolume = useCallback((value) => {
    const next = clampAmbientVolume(value);
    setVolumeState(next);
    const chain = chainRef.current;
    if (chain) {
      try { chain.gain.gain.setTargetAtTime(next, chain.gain.context.currentTime, 0.05); }
      catch { chain.gain.gain.value = next; }
    }
    return next;
  }, []);

  useEffect(() => () => {
    teardown();
    const ctx = ctxRef.current;
    ctxRef.current = null;
    if (ctx) { try { ctx.close(); } catch {} }
  }, [teardown]);

  return { playing, play, stop, volume, setVolume };
}
