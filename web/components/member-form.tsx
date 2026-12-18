import Link from "next/link";
import { type SubmitEvent, useState } from "react";
import { Choice, Labelled, main, second } from "@/components/form";
import { save } from "@/lib/api";
import { ROLES, type TeamMember } from "@/lib/team";

const back = "/team";

/** Adds a member, or changes one. They log in with the Google account at once. */
export function MemberForm({ member, again }: { member?: TeamMember; again?: () => void }) {
  const [values, setValues] = useState({ name: member?.name ?? "", role: member?.role ?? "Core member", email: member?.email ?? "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState("");

  async function submit(submitted: SubmitEvent) {
    submitted.preventDefault();
    setSaving(true);
    setProblem("");
    try {
      await save(member ? "PUT" : "POST", member ? `/members/${member.id}` : "/members", values);
      setSaved(true);
    } catch (error) {
      setProblem((error as Error).message);
    }
    setSaving(false);
  }

  return (
    <main className="w-full p-2 md:p-4">
      <div className="panel mx-auto max-w-[608px] p-4 md:p-6">
        {saved ? (
          <div role="status">
            <h1 className="text-base font-semibold">{values.name.trim()} is saved</h1>
            <div className="mt-4 flex flex-wrap gap-2">
              {again && <button onClick={again} className={second}>Add another</button>}
              <Link href={back} className={main}>Done</Link>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5">
            <h1 className="text-xl font-semibold">{member ? `Edit ${member.name}` : "Add member"}</h1>
            <Labelled text="Name"><input required className="field" placeholder="Full name" value={values.name} onChange={({ target }) => setValues({ ...values, name: target.value })} /></Labelled>
            <div>
              <Choice label="Role" name="role" value={values.role} options={ROLES.map((role) => [role, role])} onChange={({ target }) => setValues({ ...values, role: target.value as TeamMember["role"] })} />
              <p className="mt-1 text-xs text-(--tx2)">Shown next to the name. It gives no extra rights.</p>
            </div>
            <div>
              <Labelled text="Google account"><input required type="email" className="field" placeholder="name@gmail.com" value={values.email} onChange={({ target }) => setValues({ ...values, email: target.value })} /></Labelled>
              <p className="mt-1 text-xs text-(--tx2)">They log in with this account{member && ". A new one works at once, and the old one can no longer log in"}</p>
            </div>
            {problem && <p role="alert" className="rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
            <div className="flex flex-wrap justify-end gap-2 border-t border-(--line) pt-4">
              <Link href={back} className={second}>Cancel</Link>
              <button disabled={saving} className={main}>Save member</button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
