"use client";
import { useState } from "react";

/** Share without trackers: plain links to each app's own share URL, plus copy-to-clipboard. */
export function ShareButtons({ url, title, countUrl }: { url: string; title: string; countUrl?: string }) {
  const [copied, setCopied] = useState(false);
  const ping = (how: string) => { if (countUrl) navigator.sendBeacon?.(`${countUrl}?how=${how}`); };
  const enc = encodeURIComponent;
  return (
    <div className="share-row">
      <button className="btn btn-ghost btn-small" type="button" onClick={async () => {
        ping("copy_link");
        try {
          if (navigator.share) { await navigator.share({ title, url }); return; }
          await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000);
        } catch { /* user cancelled */ }
      }}>{copied ? "✓ Link copied" : "Share / copy link"}</button>
      <a className="btn btn-ghost btn-small" onClick={() => ping("text_message")} href={`sms:?&body=${enc(`${title} ${url}`)}`}>Text</a>
      <a className="btn btn-ghost btn-small" onClick={() => ping("email")} href={`mailto:?subject=${enc(title)}&body=${enc(url)}`}>Email</a>
      <a className="btn btn-ghost btn-small" onClick={() => ping("facebook")} target="_blank" rel="noopener noreferrer"
        href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`}>Facebook</a>
    </div>
  );
}

export function PrintButton({ label = "Print" }: { label?: string }) {
  return <button className="btn no-print" type="button" onClick={() => window.print()}>{label}</button>;
}
