import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { currentUser, isAdmin } from "@/lib/auth";
import { signOut } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...(process.env.SITE_URL && { metadataBase: new URL(process.env.SITE_URL) }),
  title: { default: "Fergie · The Stone Town on the Bannock", template: "%s · Fergie" },
  description: "Fergie's own front door: what's open, what's on, and what neighbours are saying. No account needed.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en-CA">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="site-header no-print">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden>⛫</span>
            <span><b>Fergie</b><small>The Stone Town on the Bannock</small></span>
          </Link>
          <nav aria-label="Main">
            <Link href="/directory">Directory</Link>
            <Link href="/board">Board</Link>
            <Link href="/needs">Town needs</Link>
            {isAdmin(user) && <Link href="/admin" className="nav-admin">Review queue</Link>}
            {user ? (
              <>
                <Link href="/me" className="nav-me">{user.display_name}</Link>
                <form action={signOut}><button className="linklike">Sign out</button></form>
              </>
            ) : (
              <Link href="/login" className="btn btn-small">Sign in</Link>
            )}
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer no-print">
          <p>
            Fergie&apos;s portal belongs to the town. We send you straight to local businesses, and we don&apos;t track you:{" "}
            <Link href="/privacy">here&apos;s exactly what we count</Link>.
          </p>
          <p className="muted">Fergie is a fictional town. Every business, person and phone number here is made up.</p>
        </footer>
      </body>
    </html>
  );
}
