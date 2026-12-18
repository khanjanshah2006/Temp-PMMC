"use client";

import { useParams } from "next/navigation";
import { EquipmentForm } from "@/components/equipment-form";
import { useEquipment } from "@/lib/equipment";

export default function EditItem() {
  const { id } = useParams();
  const { data: items, failed } = useEquipment();
  const item = items?.find((one) => one.id === Number(id));

  if (failed || (items && !item)) return <p role="alert" className="m-auto p-4 text-base">Couldn't open this item. It may have been deleted.</p>;
  return item && <EquipmentForm item={item} />;
}
