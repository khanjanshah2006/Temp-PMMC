const colors = ["#3a66b5", "#a83f78", "#287a70", "#7350ae", "#a3552a", "#4c752c", "#5d6673"];

/** A round badge with the first letter of a name. The same name always gets the same colour. */
export function Face({ name }: { name: string }) {
  const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return (
    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold text-white" style={{ background: colors[sum % colors.length] }}>
      {name[0].toUpperCase()}
    </span>
  );
}
