/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { SITE } from "@/data/site";
import { Moon, Sun, SunMoon } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export default function Navbar() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div
      className={`relative grid grid-cols-9 w-full items-center justify-center bg-zinc-50 font-sans dark:bg-black px-12 lg:px-32 xl:px-40 py-8 lg:py-16`}
    >
      <div className={`col-span-2`}></div>
      <h1
        className={`col-span-5 text-center uppercase font-bold text-black dark:text-zinc-50`}
      >
        {SITE.name}
      </h1>
      <div className={`col-span-2 flex justify-end`}>
        <button
          aria-label={`Toggle color theme`}
          type={`button`}
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className={`text-black dark:text-zinc-50`}
        >
          {mounted ? (
            resolvedTheme === "dark" ? (
              <Sun />
            ) : (
              <Moon />
            )
          ) : (
            <SunMoon />
          )}
        </button>
      </div>
    </div>
  );
}
