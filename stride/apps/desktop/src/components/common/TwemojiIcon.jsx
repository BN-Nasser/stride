import React, { useState } from "react";

/**
 * Renders a user-chosen emoji as an offline SVG (Twemoji, bundled in dist/twemoji).
 * The stored emoji value is never changed. If the emoji has no bundled graphic
 * (for example it is newer than Emoji 15.0) or the file is missing, the original
 * text emoji is shown instead.
 */
const segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

export function twemojiFileName(emoji) {
  const cps = Array.from(String(emoji)).map((c) => c.codePointAt(0));
  const hasZwj = cps.includes(0x200d);
  const kept = hasZwj ? cps : cps.filter((cp) => cp !== 0xfe0f);
  return kept.map((cp) => cp.toString(16)).join("-");
}

export function isSingleEmoji(value) {
  if (typeof value !== "string" || !value) return false;
  if (!segmenter) return Array.from(value).length <= 8;
  return Array.from(segmenter.segment(value)).length === 1;
}

export const TwemojiIcon = ({ emoji, size = 18, className = "", style = {} }) => {
  const [failed, setFailed] = useState(false);
  if (failed || !isSingleEmoji(emoji)) {
    return (
      <span className={`flex items-center justify-center ${className}`} style={{ width: size, height: size, fontSize: size * 0.8, ...style }}>
        {emoji}
      </span>
    );
  }
  return (
    <img
      src={`./twemoji/${twemojiFileName(emoji)}.svg`}
      alt={emoji}
      width={size}
      height={size}
      draggable={false}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
      style={{ display: "inline-block", objectFit: "contain", ...style }}
    />
  );
};

export default TwemojiIcon;
