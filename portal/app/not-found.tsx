import Link from "next/link";
import { EmptyStorefront } from "@/components/Storefront";

export default function NotFound() {
  return (
    <div style={{ textAlign: "center", padding: "2rem 0" }}>
      <div style={{ width: 160, margin: "0 auto" }}><EmptyStorefront query="this page" n={1} /></div>
      <h1>Nothing at this address</h1>
      <p className="muted">It may have moved, closed, or never been here.</p>
      <p><Link className="btn" href="/">Back to Main Street</Link> <Link className="btn btn-ghost" href="/directory">Search the directory</Link></p>
    </div>
  );
}
