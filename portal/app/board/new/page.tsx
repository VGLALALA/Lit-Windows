import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createPost } from "@/app/actions";
import { ActionForm, Submit } from "@/components/ActionForm";
import { POST_KINDS, town } from "@/lib/util";

export const metadata = { title: "New post" };

export default async function NewPost() {
  await requireUser("/board/new");
  const t = await town();
  return (
    <>
      <p className="small"><Link href="/board">← Board</Link></p>
      <h1>Post to the Fergie board</h1>
      <p className="card">An admin reads every post before it goes public, usually within a few hours. For anything urgent or dangerous, call 911. Please don&apos;t include phone numbers, emails or anyone&apos;s address: neighbours can reply to your post instead.</p>
      <ActionForm action={createPost}>
        <label htmlFor="kind">What kind of post?</label>
        <select id="kind" name="kind" defaultValue="general">
          {Object.entries(POST_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <label htmlFor="title">Title</label>
        <input id="title" name="title" required maxLength={120} placeholder="e.g. Lost dog: Biscuit, near Mill Pond" />
        <label htmlFor="body">Details</label>
        <textarea id="body" name="body" required maxLength={1500} />
        <label htmlFor="hood">Where in town? (optional)</label>
        <select id="hood" name="neighbourhood" defaultValue="">
          <option value="">Anywhere / not specific</option>
          {t.neighbourhoods.map((n: any) => <option key={n.id} value={n.id}>{n.name}</option>)}
        </select>
        <div className="row"><Submit>Send for review</Submit></div>
      </ActionForm>
    </>
  );
}
