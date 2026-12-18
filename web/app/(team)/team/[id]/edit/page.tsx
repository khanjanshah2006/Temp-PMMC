"use client";

import { useParams } from "next/navigation";
import { MemberForm } from "@/components/member-form";
import { useTeam } from "@/lib/team";

export default function EditMember() {
  const { id } = useParams();
  const { data: team, failed } = useTeam();
  const member = team?.find((one) => one.id === Number(id));

  if (failed || (team && !member)) return <p role="alert" className="m-auto p-4 text-base">This member could not be opened.</p>;
  return member && <MemberForm member={member} />;
}
