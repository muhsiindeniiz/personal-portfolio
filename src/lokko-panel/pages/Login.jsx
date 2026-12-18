import { BASE_URL } from "../lib/base";
import { useState } from "react";
import { supabase } from "../lib/supabase";
import { fetchPanelAccess } from "../lib/panelAccess";

export default function Login({ onSuccess }) {
  const [email, setEmail] = useState("yonetim@lokkochocolate.com");
  const [password, setPassword] = useState("demo1234");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { text, kind }

  async function submit(e) {
    e?.preventDefault?.();
    if (!email.trim() || !password) {
      setMsg({ text: "E-posta ve şifre gerekli", kind: "err" });
      return;
    }
    setBusy(true);
    setMsg({ text: "Giriş yapılıyor…", kind: "" });
    try {
      const res = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (res.error) throw new Error("E-posta veya şifre hatalı");
      if (!(await fetchPanelAccess())) {
        // "local": yetkisiz hesabın telefonundaki oturumunu da düşürmesin
        await supabase.auth.signOut({ scope: "local" });
        throw new Error("Bu hesabın panel yetkisi yok");
      }
      onSuccess?.();
    } catch (err) {
      setMsg({ text: err.message, kind: "err" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login" onSubmit={submit}>
        <img
          src={`${BASE_URL}assets/logo-orange.png`}
          alt="Lokko Chocolate World"
          width={120}
          height={105}
          style={{ display: "block", margin: "0 auto 14px" }}
        />
        <h1>Kasa Girişi</h1>
        <p className="sub">Lokko Chocolate World panel hesabınla giriş yap. (Demo: bilgiler hazır, Giriş Yap'a bas.)</p>
        <label htmlFor="email">E-posta</label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label htmlFor="password">Şifre</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "…" : "Giriş Yap"}
        </button>
        {msg && (
          <div className={"status " + (msg.kind || "")}>{msg.text}</div>
        )}
      </form>
    </div>
  );
}
