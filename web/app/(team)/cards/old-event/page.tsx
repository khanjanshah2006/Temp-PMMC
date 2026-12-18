"use client";

import { useState } from "react";
import { OldEventForm } from "@/components/old-event-form";

export default function NewOldEvent() {
  const [count, setCount] = useState(0);
  return <OldEventForm key={count} again={() => setCount(count + 1)} />; // a new key empties the form
}
