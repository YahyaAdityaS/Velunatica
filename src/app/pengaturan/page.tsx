import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { SettingsView } from "@/components/settings/settings-view";

export const metadata: Metadata = {
  title: "Pengaturan",
  description:
    "Atur waktu baca, sinkronisasi antar perangkat, dan tema tampilan ruang baca Velunatica.",
};

export default function SettingsPage() {
  return (
    <SiteShell>
      <SettingsView />
    </SiteShell>
  );
}
