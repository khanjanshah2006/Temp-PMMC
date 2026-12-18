import type { ChangeEvent, ReactNode } from "react";
import { Icon } from "@/components/icon";

export const second = "press flex h-11 items-center rounded-full border border-(--line) px-4 font-semibold md:h-10";
export const main = "press-main flex h-11 items-center rounded-full px-5 font-semibold md:h-10";

export function Labelled({ text, optional, children }: { text: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="min-w-0">
      <span className="mb-1 block font-semibold">{text} {optional && <span className="font-normal text-(--tx2)">(optional)</span>}</span>
      {children}
    </label>
  );
}

/** A choice that looks like a button. Its radio or checkbox lies invisible over it. */
export const pill = "press relative flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-(--line) px-4 py-1 md:min-h-9 md:px-3 outline-offset-2 outline-(--ac) has-checked:border-(--ac) has-checked:bg-(--here) has-checked:font-semibold has-focus-visible:outline-2";
export const hidden = "absolute inset-0 cursor-pointer opacity-0";

export type Option = [value: string, text: ReactNode];
type ChoiceProps = { label: string; options: Option[]; name: string; value: string; onChange: (change: ChangeEvent<HTMLInputElement>) => void; required?: boolean };

/** A row of buttons of which one is chosen. */
export function Choice({ label, options, name, value, onChange, required }: ChoiceProps) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([option, text]) => (
          <label key={option} className={pill}>
            <input type="radio" className={hidden} name={name} value={option} checked={value === option} onChange={onChange} required={required} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const round = "press grid size-11 place-items-center rounded-full border border-(--line)";

/** How many, with a button for one less and one more. Never below 1, or above max. */
export function Stepper({ value, set, max = Infinity, children }: { value: number; set: (value: number) => void; max?: number; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="mr-auto">{children}</span>
      <button type="button" onClick={() => set(Math.max(1, value - 1))} aria-label="One less" className={round}><Icon name="minus" /></button>
      <span aria-live="polite" className="min-w-14 text-center"><b>{value}</b>{max < Infinity && ` of ${max}`}</span>
      <button type="button" onClick={() => set(Math.min(max, value + 1))} aria-label="One more" className={round}><Icon name="plus" /></button>
    </div>
  );
}

/** Shown in place of a form once it is saved: what was saved, and where to go next. */
export function Saved({ title, detail, children }: { title: string; detail?: ReactNode; children: ReactNode }) {
  return (
    <div role="status" className="flex flex-col gap-5 md:gap-4">
      <div className="flex items-start gap-3">
        <Icon name="check" className="mt-0.5 size-6 shrink-0 text-(--ac)" />
        <div className="min-w-0">
          <h1 className="text-xl font-semibold">{title}</h1>
          {detail && <p className="mt-1 text-(--tx2)">{detail}</p>}
        </div>
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-(--line) pt-4">{children}</div>
    </div>
  );
}

const open = (dialog: HTMLDialogElement | null) => dialog?.showModal();

/** Asks before deleting something. */
export function Confirm({ title, yes, action, close, children }: { title: string; yes: string; action: () => void; close: () => void; children: ReactNode }) {
  return (
    <dialog ref={open} onClose={close} aria-labelledby="confirm" className="m-auto bg-transparent p-4 text-(--tx) backdrop:bg-black/30 backdrop:backdrop-blur-sm">
      <form method="dialog" className="panel popup max-w-96 p-5">
        <h2 id="confirm" className="text-base font-semibold">{title}</h2>
        <p className="mt-2 text-(--tx2)">{children}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button className={second}>Keep it</button>
          <button onClick={action} className={main}>{yes}</button>
        </div>
      </form>
    </dialog>
  );
}
