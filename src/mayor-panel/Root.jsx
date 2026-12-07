// Panelin istemci giriş noktası (eski Vite main.jsx'in karşılığı).
import { StrictMode } from "react";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { initTheme } from "./lib/theme";
import { BASE_URL } from "./lib/base";

// Tema, ilk render'dan ÖNCE uygulanır (yanlış tema flaşı olmasın).
initTheme();

export default function Root() {
  return (
    <StrictMode>
      <div id="root">
        <BrowserRouter basename={BASE_URL.replace(/\/$/, "")}>
          <App />
        </BrowserRouter>
      </div>
    </StrictMode>
  );
}
