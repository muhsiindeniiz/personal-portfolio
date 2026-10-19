"use client";

import { useEffect } from "react";
import { markPostRead } from "../read-posts";

/** Opening a post clears its "New" badge on this device. */
export default function MarkAsRead({ slug }: { slug: string }) {
  useEffect(() => markPostRead(slug), [slug]);
  return null;
}
