// Panel üst başlığı — solda bulunulan sayfa, sağda şube seçici.
//
// Şube seçimi tarayıcıda hatırlanır. Seçilen şubeye göre paneldeki tüm veriler
// (analiz, müdavimler, kullanıcılar, bildirim kitleleri, kayıp tahmini, personel…)
// o şubenin verisiyle yeniden yüklenir; "Tüm Şubeler" zincirin toplamını gösterir.
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Building2, Check, ChevronDown, MapPin, Store } from "lucide-react";
import { PANEL_MODULES } from "../lib/panelAccess";
import { BRANCHES, OPEN_BRANCHES, CURRENT_BRANCH, currentBranch, setBranch } from "../mock/util";
import { ALL_CUSTOMERS } from "../mock/customers";

const EXTRA_TITLES = [
  { path: "/akilli-moduller", label: "Akıllı Modüller", group: "Sistem" },
  { path: "/uygulama-sagligi/sorun", label: "Sorun Detayı", group: "Uygulama Sağlığı" },
];

function pageOf(pathname) {
  const extra = EXTRA_TITLES.find((t) => pathname.startsWith(t.path));
  if (extra) return extra;
  const mods = [...PANEL_MODULES].sort((a, b) => b.path.length - a.path.length);
  return mods.find((m) => (m.path === "/" ? pathname === "/" : pathname.startsWith(m.path))) || PANEL_MODULES[0];
}

const memberCount = (key) => ALL_CUSTOMERS.filter((c) => (key === "all" ? true : c.branch === key)).length;
const fmt = (n) => n.toLocaleString("tr-TR");

export default function PanelHeader() {
  const { pathname } = useLocation();
  const page = pageOf(pathname);
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(null);
  const ref = useRef(null);
  const sel = currentBranch();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (key) => {
    setOpen(false);
    if (key === CURRENT_BRANCH) return;
    const b = OPEN_BRANCHES.find((x) => x.key === key);
    setSwitching(b ? b.name : "Tüm Şubeler");
    // Kısa geçiş animasyonu görünsün, sonra o şubenin verisiyle yeniden kur.
    setTimeout(() => setBranch(key), 350);
  };

  const cities = [...new Set(BRANCHES.map((b) => b.city))];

  return (
    <>
      <header className="panel-header">
        <div className="ph-title">
          <span className="ph-crumb">
            Lokko Chocolate World <span aria-hidden>›</span> {sel ? sel.name : "Tüm Şubeler"}
          </span>
          <b>{page.label}</b>
        </div>

        {OPEN_BRANCHES.length === 1 ? (
          <div className="ph-branch">
            <div className="ph-branch-btn ph-branch-static">
              <span className="ph-branch-ic"><MapPin size={18} /></span>
              <span className="ph-branch-txt">
                <small>{OPEN_BRANCHES[0].district} / {OPEN_BRANCHES[0].city}</small>
                <b>{OPEN_BRANCHES[0].name}</b>
              </span>
            </div>
          </div>
        ) : (
        <div className="ph-branch" ref={ref}>
          <button
            type="button"
            className={"ph-branch-btn" + (open ? " open" : "")}
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="listbox"
            aria-expanded={open}
          >
            <span className="ph-branch-ic">{sel ? <MapPin size={18} /> : <Building2 size={18} />}</span>
            <span className="ph-branch-txt">
              <small>Şube</small>
              <b>{sel ? sel.name : "Tüm Şubeler"}</b>
            </span>
            <ChevronDown size={18} className="ph-chev" aria-hidden />
          </button>

          {open && (
            <div className="ph-menu" role="listbox" aria-label="Şube seç">
              <button
                type="button"
                role="option"
                aria-selected={!sel}
                className={"ph-opt ph-opt-all" + (!sel ? " on" : "")}
                onClick={() => choose("all")}
              >
                <span className="ph-opt-ic"><Building2 size={18} /></span>
                <span className="ph-opt-txt">
                  <b>Tüm Şubeler</b>
                  <small>{OPEN_BRANCHES.length} şube · {fmt(memberCount("all"))} üye · zincir toplamı</small>
                </span>
                {!sel && <Check size={18} className="ph-check" />}
              </button>
              {cities.map((city) => (
                <div key={city} className="ph-group">
                  <div className="ph-group-title">{city}</div>
                  {BRANCHES.filter((b) => b.city === city).map((b) => (
                    <button
                      key={b.key}
                      type="button"
                      role="option"
                      aria-selected={sel?.key === b.key}
                      disabled={b.soon}
                      className={"ph-opt" + (sel?.key === b.key ? " on" : "")}
                      onClick={() => choose(b.key)}
                    >
                      <span className="ph-opt-ic"><Store size={17} /></span>
                      <span className="ph-opt-txt">
                        <b>
                          {b.name}
                          {b.tag && <em className={b.soon ? "soon" : ""}>{b.tag}</em>}
                        </b>
                        <small>
                          {b.district}
                          {b.soon ? " · açılış hazırlığında" : ` · ${fmt(memberCount(b.key))} üye`}
                        </small>
                      </span>
                      {sel?.key === b.key && <Check size={18} className="ph-check" />}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
        )}
      </header>

      {switching && (
        <div className="ph-switching" role="status">
          <div className="spinner" />
          <span><b>{switching}</b> verileri yükleniyor…</span>
        </div>
      )}
    </>
  );
}
