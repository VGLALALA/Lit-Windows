import { demoLogin, signIn, signUp } from "@/app/actions";
import { ActionForm, Submit } from "@/components/ActionForm";
import { town } from "@/lib/util";

export const metadata = { title: "Sign in" };

const DEMOS = [
  { role: "resident", title: "Demo resident", text: "Post to the board, reply, flag mistakes, claim a business." },
  { role: "owner", title: "Demo business owner", text: "Verified owner of Bannock Bakehouse. Edits go live; see visit counts." },
  { role: "admin", title: "Demo admin", text: "Work the review queue: posts, claims, edits, reports." },
];

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  const t = await town();
  return (
    <>
      <h1>Sign in to Fergie</h1>
      <p className="muted">You don&apos;t need an account to read anything. Sign in to post, reply, or manage your business.</p>

      <section aria-labelledby="demo-h" style={{ margin: "1.5rem 0" }}>
        <h2 id="demo-h">One-click demo logins</h2>
        <div className="demo-logins">
          {DEMOS.map((d) => (
            <form key={d.role} action={demoLogin.bind(null, d.role, next)}>
              <button type="submit" data-demo={d.role}>
                <b>{d.title} →</b>
                <span className="small muted">{d.text}</span>
              </button>
            </form>
          ))}
        </div>
      </section>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        <section className="card">
          <h2>Sign in</h2>
          <ActionForm action={signIn}>
            <input type="hidden" name="next" value={next} />
            <label htmlFor="si-email">Email</label>
            <input id="si-email" name="email" type="email" autoComplete="email" required />
            <label htmlFor="si-pw">Password</label>
            <input id="si-pw" name="password" type="password" autoComplete="current-password" required />
            <div className="row"><Submit>Sign in</Submit></div>
          </ActionForm>
        </section>
        <section className="card">
          <h2>New here? Join Fergie</h2>
          <p className="small muted">We ask for a name, an email and a password, and nothing else. Your neighbourhood is optional. We never show your email to anyone.</p>
          <ActionForm action={signUp}>
            <input type="hidden" name="next" value={next} />
            <label htmlFor="su-name">What should neighbours call you?</label>
            <input id="su-name" name="name" required maxLength={60} autoComplete="nickname" />
            <label htmlFor="su-email">Email</label>
            <input id="su-email" name="email" type="email" required autoComplete="email" />
            <label htmlFor="su-pw">Password (8+ characters)</label>
            <input id="su-pw" name="password" type="password" required minLength={8} autoComplete="new-password" />
            <label htmlFor="su-hood">Neighbourhood (optional)</label>
            <select id="su-hood" name="neighbourhood" defaultValue="">
              <option value="">Prefer not to say</option>
              {t.neighbourhoods.map((n: any) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
            <div className="row"><Submit>Create account</Submit></div>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
