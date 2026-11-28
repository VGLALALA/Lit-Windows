"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

type Action = (prev: unknown, f: FormData) => Promise<{ error?: string } | void>;

/** A form that shows the server action's validation error inline. */
export function ActionForm({ action, children, className = "form" }: { action: Action; children: React.ReactNode; className?: string }) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {state && (state as any).error && <p className="error" role="alert">{(state as any).error}</p>}
      {children}
    </form>
  );
}

export function Submit({ children, className = "btn" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? "Working…" : children}</button>;
}
