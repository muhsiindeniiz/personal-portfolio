import { PanelClient } from "./client";

// Tek sayfalık uygulama: /mayor-cafe-in-pizza altındaki her yol aynı istemci
// uygulamasını açar, yönlendirmeyi panelin kendi router'ı yapar.
export function generateStaticParams() {
  return [{ slug: [] }];
}

export default function Page() {
  return <PanelClient />;
}
