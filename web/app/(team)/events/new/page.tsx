"use client";

import { useState } from "react";
import { EventForm } from "@/components/event-form";

export default function NewEvent() {
  const [start, setStart] = useState({ count: 0, fest: "", day: "" });
  // A new key empties the form, and loads the fests again.
  return <EventForm key={start.count} start={start} again={(fest, day) => setStart({ count: start.count + 1, fest, day })} />;
}
