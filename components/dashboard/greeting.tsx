"use client";

import { useEffect, useState } from "react";

/**
 * The greeting depends on the viewer's local time, so it is worked out in the browser.
 * Until then (and on the server) it shows a neutral "Welcome back".
 */
export function Greeting({ name }: { name: string }) {
  const [text, setText] = useState("Welcome back");

  useEffect(() => {
    const hour = new Date().getHours();
    const part = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    setText(part);
  }, []);

  return (
    <h1 className="text-base font-extrabold leading-tight tracking-tight text-[#14122B] sm:truncate sm:text-xl">
      {text}, {name} <span aria-hidden>👋</span>
    </h1>
  );
}
