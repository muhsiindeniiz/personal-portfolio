// Tüm demo alanlarını (tablolar + RPC + edge function) tek istemcide birleştirir.
// Her alan modülü şunu döner:
//   export default { tables: { tablo: [satırlar] }, rpc: { ad: (args, ctx) => data },
//                    functions: { ad: (body, ctx) => data }, tableHooks: { tablo: (op, rows, db) => {} } }
// Aynı tablo birden çok alanda tanımlanırsa satırlar birleştirilir.
import { createMockClient } from "./client";
import core from "./areas/core";
import customers from "./areas/customers";
import content from "./areas/content";
import growth from "./areas/growth";
import settings from "./areas/settings";
import health from "./areas/health";

const AREAS = [core, customers, content, growth, settings, health];

export function buildClient(opts) {
  const tables = {};
  const rpc = {};
  const functions = {};
  const tableHooks = {};
  for (const a of AREAS) {
    for (const [t, rows] of Object.entries(a.tables || {})) tables[t] = [...(tables[t] || []), ...rows];
    Object.assign(rpc, a.rpc || {});
    Object.assign(functions, a.functions || {});
    Object.assign(tableHooks, a.tableHooks || {});
  }
  // Aynı anahtarlı satırlar (app_settings.section, id) tekilleştirilir — sonraki alan kazanır.
  for (const [t, rows] of Object.entries(tables)) {
    const key = t === "app_settings" ? "section" : "id";
    const seen = new Map();
    for (const r of rows) seen.set(r[key] ?? Symbol(), r);
    tables[t] = [...seen.values()];
  }
  return createMockClient({ tables, rpc, functions, tableHooks, ...opts });
}
