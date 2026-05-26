"use client";

import { useState } from "react";
import WelcomeAnimation from "./WelcomeAnimation";
import HomeContent from "./HomeContent";
import Dock from "./Dock";

export default function Portfolio() {
  const [introDone, setIntroDone] = useState(false);

  return (
    <>
      {!introDone && <WelcomeAnimation onFinished={() => setIntroDone(true)} />}

      {/* Main content fades in once the intro has finished. */}
      <div
        className="flex min-h-dvh flex-col transition-opacity duration-500"
        style={{ opacity: introDone ? 1 : 0 }}
      >
        <HomeContent />
        <Dock />
      </div>
    </>
  );
}
