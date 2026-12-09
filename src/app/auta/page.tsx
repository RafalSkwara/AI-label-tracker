"use client";

import CarsApp from "@/features/cars/CarsApp";
import Shell from "@/shell/Shell";

export default function Page() {
  return <Shell need={null}>{() => <CarsApp />}</Shell>;
}
