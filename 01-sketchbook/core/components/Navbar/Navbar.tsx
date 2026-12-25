"use client";

import { useTheme } from "next-themes";

export default function Navbar() {
  const { theme, setTheme, resolvedTheme } = useTheme();

  return (
    <div
      className={`relative flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black`}
    >
      <h1 className={`font-bold`}>SKETCHBOOK</h1>
      <div className={`absolute right-0`}>
        <button type={`button`}></button>
      </div>
    </div>
  );
}
