"use client";

import { useEffect, useState } from "react";
import styles from "./WelcomeAnimation.module.css";

const VISIBLE_MS = 4000; // intro stays on screen for 5s
const FADE_MS = 500; // matches the opacity transition duration

// Must match the "lite mode" media query in WelcomeAnimation.module.css.
const LITE_QUERY = "(max-width: 1024px), (hover: none) and (pointer: coarse)";

function formatTime(date: Date) {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

export default function WelcomeAnimation({
  onFinished,
}: {
  onFinished?: () => void;
}) {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  // Empty on the server and the first client render so SSR markup matches;
  // the real time is filled in client-side via the effect below.
  const [time, setTime] = useState("");
  // The 1080p window-reflection video (3D transform + mask + blend) is too
  // heavy for mobile Safari, so it is only mounted on desktop. Starts false so
  // SSR markup matches and mobile never even downloads it.
  const [showWindowVideo, setShowWindowVideo] = useState(false);

  useEffect(() => {
    setShowWindowVideo(!window.matchMedia(LITE_QUERY).matches);
  }, []);

  // Live clock for the destination overlay.
  useEffect(() => {
    setTime(formatTime(new Date()));
    const id = setInterval(() => setTime(formatTime(new Date())), 1000);
    return () => clearInterval(id);
  }, []);

  // After 5s, fade out, then unmount and notify the parent.
  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), VISIBLE_MS);
    const removeTimer = setTimeout(() => {
      setVisible(false);
      onFinished?.();
    }, VISIBLE_MS + FADE_MS);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [onFinished]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 transition-opacity duration-500"
      style={{ opacity: fading ? 0 : 1 }}
      aria-hidden="true"
    >
      <div className={styles.container} style={{ "--perspective": "750px" } as React.CSSProperties}>
        <div className={styles.transformContainer}>
          <div className={styles.bumpContainer}>
            <div className={styles.touchContainer}>
              <div className={styles.sideBar} />
              <div className={styles.sideBarHighlight} />
              <div className={styles.topBar} />
              <div className={styles.ceiling} />
              <div className={styles.windowFrame}>
                <div className={styles.contents}>
                  <div className={styles.windowFrameInnerHighlight} />
                  <div className={styles.windowFrameInner} />
                  <div className={styles.windowInset} />
                  <div className={styles.windowFrameOuter} />
                  <div className={styles.windowFrameLedge} />
                  <div className={styles.blackBorder} />
                  <div className={styles.windowScene}>
                    <div className={styles.contents}>
                      <video
                        muted
                        autoPlay
                        loop
                        playsInline
                        className={styles.clouds}
                        src="/videos/clouds.mp4"
                      />
                      {showWindowVideo && (
                        <video
                          muted
                          autoPlay
                          loop
                          playsInline
                          className={styles.video}
                          src="/videos/window.mp4"
                        />
                      )}
                      <div className={styles.verticalBeams} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.grain} />
        <div className={styles.grain2} />
        <div className={styles.light} />
        <div className={styles.circularLight} />
        <div className={styles.artifactTop} />
        <div className={styles.circularLightArtifact} />
        <div className={styles.tinyCircularLight} />
        <div className={styles.gradientAdjustment} />
        <div className={styles.sunrise} />
        <div className={styles.colorGrade} />
        <div className={styles.contrast} />
        <div className={styles.contrast2} />
        <div className={styles.yummyColorGrading} />
        <div className={styles.warmth} />
        <div className={styles.whiteOverlay} />

        <div className={styles.timeContainer} style={{ opacity: 1 }}>
          <div className={styles.destinationContainer}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.trainIcon} src="/images/train.svg" alt="Train" />
            <p>Train to San Francisco</p>
          </div>
          <p className={styles.time}>{time}</p>
        </div>
        <div className={styles.infoContainer} style={{ opacity: 0, filter: "blur(4px)" }}>
          <p>what does it feel like to be lost to wonder on your local daily commute?</p>
          <p>hop on, enjoy the skies today :-)</p>
          <div />
          <p>handmade in the browser with divs, gradients, &amp; perlin noise for generating bumpy motions</p>
        </div>
      </div>
    </div>
  );
}
