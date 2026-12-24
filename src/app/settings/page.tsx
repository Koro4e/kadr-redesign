import SettingsView from "@/components/SettingsView";
import { getSources } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Настройки — KADR" };

export default async function SettingsPage() {
  return <SettingsView sources={await getSources()} />;
}
