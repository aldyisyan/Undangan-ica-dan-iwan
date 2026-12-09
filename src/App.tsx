import { useEffect, useState } from "react";
import { browserApi, registerApi } from "@/lib/api";
import { registerDecorDefaults } from "@/lib/art";
import { getBus } from "@/lib/audio";
import InviteApp from "@/components/App";
import AdminApp from "@/components/admin/AdminApp";
import flora from "./assets/decor/flora-corner.webp";
import vine from "./assets/decor/vine-vertical.webp";
import garland from "./assets/decor/garland.webp";
import birds from "./assets/decor/birds-hearts.webp";

/**
 * Entry versi Vite (HTML tunggal):
 *  - data lewat browserApi (Supabase langsung / penyimpanan lokal),
 *  - dekorasi di-inline ke dalam HTML,
 *  - routing sederhana: "#/admin" → panel admin, selain itu → undangan.
 */
registerApi(browserApi);
registerDecorDefaults({ flora, vine, garland, birds });

const isAdminRoute = () => window.location.hash.startsWith("#/admin");

export default function App() {
  const [admin, setAdmin] = useState(isAdminRoute);

  useEffect(() => {
    const onHash = () => setAdmin(isAdminRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (admin) getBus().shutdown();
    window.scrollTo({ top: 0 });
  }, [admin]);

  return admin ? <AdminApp /> : <InviteApp />;
}
