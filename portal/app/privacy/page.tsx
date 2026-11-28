export const metadata = { title: "What we count" };

export default function Privacy() {
  return (
    <article style={{ maxWidth: 720 }}>
      <h1>What we count, and what we don&apos;t</h1>
      <p>There&apos;s no cookie banner on this site because there are no tracking cookies to agree to.</p>
      <h2>What we count</h2>
      <ul>
        <li><b>Searches:</b> the words searched, the day, and whether anything matched. This powers <a href="/needs">What Fergie is missing</a>.</li>
        <li><b>Business pages:</b> a daily count of views, contact clicks (call, website, booking) and shares. Also whether a visit came from a shop-window QR code. Owners see these totals.</li>
      </ul>
      <h2>What we never keep</h2>
      <ul>
        <li>No visitor ID, device fingerprint, IP address or browsing history.</li>
        <li>Nothing that links a search or a visit to a person, even when you&apos;re signed in.</li>
        <li>Businesses see the town as a whole, never individual people.</li>
      </ul>
      <h2>Cookies</h2>
      <p>If you sign in, we set one cookie that keeps you signed in. That&apos;s the only one.</p>
      <h2>Why we chose this</h2>
      <p>The track&apos;s default was an accept-all cookie banner tracking each visitor for six months. We gave that up. Personalised
        recommendations would need it, and we decided a town portal should be useful without knowing who you are. The trade-off: owners get
        totals instead of visitor-level analytics, and nobody gets &ldquo;recommended for you.&rdquo;</p>
      <h2>The old data</h2>
      <p>The seed data came with 90 days of per-visitor tracking. When we import it, we collapse it into the same daily totals and throw
        away every visitor, session and user ID.</p>
    </article>
  );
}
