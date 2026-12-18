"use client";

import { useState } from "react";
import { EquipmentForm } from "@/components/equipment-form";

export default function NewEquipment() {
  const [count, setCount] = useState(0);
  return <EquipmentForm key={count} again={() => setCount(count + 1)} />; // a new key empties the form
}
