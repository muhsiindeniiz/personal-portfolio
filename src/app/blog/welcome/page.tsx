import type { Metadata } from "next";
import Link from "next/link";
import styles from "./welcome.module.css";

export const metadata: Metadata = {
  title: "Welcome",
  description: "A first hello from the other side of the screen.",
};

export default function WelcomePage() {
  return (
    <div className={styles.wrapper}>
      <div className={styles.nav}>
        <Link href="/blog" className={styles.back}>
          Back
        </Link>
      </div>

      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.text}>
            <div className={styles.header}>
              <p>Welcome</p>
            </div>

            <p>
              Hi. If you&apos;re reading this, you found the blog. That
              means it&apos;s real now — and I have to actually write in it.
            </p>

            <p>
              I&apos;ve been meaning to have a place like this for a while.
              Not to publish polished essays, but to think out loud. About
              things I&apos;m building, patterns I&apos;m noticing, ideas
              that feel half-formed but worth keeping somewhere.
            </p>

            <p>
              Some posts will be technical. Some won&apos;t. All of them
              will be honest.
            </p>

            <p>Glad you&apos;re here. More soon.</p>

            <div className={styles.footer}>
              <p className={styles.date}>Planted May &apos;25</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
