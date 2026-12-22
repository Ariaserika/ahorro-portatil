import type { Metadata } from "next";
import { Panel } from "./panel";

export const metadata: Metadata = { title: "Panel de usuario · Ahorro Portátil" };

export default function Page() {
  return <Panel />;
}
