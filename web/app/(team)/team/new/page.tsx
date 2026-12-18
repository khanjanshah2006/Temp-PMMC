"use client";

import { useState } from "react";
import { MemberForm } from "@/components/member-form";

export default function NewMember() {
  const [count, setCount] = useState(0);
  return <MemberForm key={count} again={() => setCount(count + 1)} />; // a new key empties the form
}
