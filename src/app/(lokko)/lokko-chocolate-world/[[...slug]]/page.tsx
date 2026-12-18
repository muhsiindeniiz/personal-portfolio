import { PanelClient } from "./client";

// Tek sayfalık uygulama: /lokko-chocolate-world altındaki her yol aynı istemci
// uygulamasını açar, yönlendirmeyi panelin kendi router'ı yapar.
export function generateStaticParams() {
  return [{ slug: [] }];
}

export default function Page() {
  return <PanelClient />;
}
