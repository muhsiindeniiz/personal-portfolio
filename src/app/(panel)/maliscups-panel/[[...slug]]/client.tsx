"use client";

import dynamic from "next/dynamic";

// Panel tamamen tarayıcıda çalışır (bellek içi demo verisi, localStorage,
// react-router) — sunucuda prerender edilmez.
const PanelRoot = dynamic(() => import("@/maliscups-panel/Root"), {
  ssr: false,
  loading: () => (
    <div className="loading">
      <div className="spinner" />
    </div>
  ),
});

export function PanelClient() {
  return <PanelRoot />;
}
