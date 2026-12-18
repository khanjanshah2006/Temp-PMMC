import Link from "next/link";
import { type SubmitEvent, useState } from "react";
import { Choice, Labelled, main, Saved, second } from "@/components/form";
import { save } from "@/lib/api";
import { DOMAIN, ROLES, studentId, type TeamMember } from "@/lib/team";

const back = "/team";

/** Adds a member, or changes one. They log in with the Google account at once. */
export function MemberForm({ member, again }: { member?: TeamMember; again?: () => void }) {
  const [values, setValues] = useState({ name: member?.name ?? "", role: member?.role ?? "Core member", id: member ? studentId(member.email) : "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState("");

  async function submit(submitted: SubmitEvent) {
    submitted.preventDefault();
    setSaving(true);
    setProblem("");
    try {
      await save(member ? "PUT" : "POST", member ? `/members/${member.id}` : "/members", { name: values.name, role: values.role, email: values.id.trim() + DOMAIN });
      setSaved(true);
    } catch (error) {
      setProblem((error as Error).message);
    }
    setSaving(false);
  }

  return (
    <main className="w-full p-2 md:p-4">
      <div className="panel mx-auto max-w-[720px] p-4 md:p-5">
        {saved ? (
          <Saved title={`${values.name.trim()} is saved`} detail={`${values.name.trim()} can log in with ${values.id.trim()}${DOMAIN}.`}>
              {again && <button onClick={again} className={second}>Add another</button>}
              <Link href={back} className={main}>Done</Link>
          </Saved>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5 md:gap-4">
            <h1 className="text-xl font-semibold">{member ? `Edit ${member.name}` : "Add member"}</h1>
            <Labelled text="Name"><input required className="field" placeholder="Full name" value={values.name} onChange={({ target }) => setValues({ ...values, name: target.value })} /></Labelled>
            <Choice label="Role" name="role" value={values.role} options={ROLES.map((role) => [role, role])} onChange={({ target }) => setValues({ ...values, role: target.value as TeamMember["role"] })} />
            <Labelled text="Student ID">
              <span className="field flex items-center outline-offset-2 outline-(--ac) focus-within:outline-2">
                <input required inputMode="numeric" pattern="[0-9]+" title="Numbers only" className="size-full min-w-0 bg-transparent outline-none" value={values.id} onChange={({ target }) => setValues({ ...values, id: target.value.replace(DOMAIN, "") })} />
                <span className="shrink-0 text-(--tx2)">{DOMAIN}</span>
              </span>
            </Labelled>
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
