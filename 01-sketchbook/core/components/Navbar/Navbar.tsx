"use client";
import { useLanguage } from "@/core/components/Invitation/Language";
/* eslint-disable react-hooks/set-state-in-effect */

import { SITE } from "@/data/site";
import { Moon, Sun, SunMoon, Globe2, ChevronDown } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export default function Navbar({ title = SITE.name }: { title?: string }) {
  const { text, language, choose } = useLanguage();
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className={`masthead`}>
      <label className={`language-picker`}>
        <Globe2 size={16} aria-hidden={true} />
        <span aria-hidden={true} className={`language-name`}>
          {language === "en" ? "English" : "Bahasa Indonesia"}
        </span>
        <span aria-hidden={true} className={`language-code`}>
          {language.toUpperCase()}
        </span>
        <ChevronDown size={14} aria-hidden={true} />
        <select
          aria-label={text("Language")}
          value={language}
          onChange={(e) => choose(e.target.value === "id" ? "id" : "en")}
        >
          <option lang={`en`} value={`en`}>
            English
          </option>
          <option lang={`id`} value={`id`}>
            Bahasa Indonesia
          </option>
        </select>
      </label>
      <h1 aria-label={title}>
        {title === "Sketchbook" ? (
          <svg
            className={`signature`}
            aria-hidden={true}
            viewBox={`0 0 277 65`}
            fill={`none`}
            stroke={`currentColor`}
            strokeWidth={3}
            strokeLinecap={`round`}
            strokeLinejoin={`round`}
          >
            <path
              pathLength={1}
              d={`M39 15 C48 -5 4 7 8 21 S47 33 37 48 S-4 56 6 44 M57 7 L47 55 M72 29 Q57 35 50 43 Q66 66 79 45 Q100 36 91 30 C80 23 65 64 95 51 L102 44 M115 10 L104 48 Q102 62 122 45 M98 28 L126 25 M142 35 C141 18 115 41 124 51 Q130 61 148 44 M148 54 L160 6 L150 46 C166 21 174 26 169 42 S174 57 183 43 L191 6 L181 52 C209 3 214 53 186 54 M217 29 C201 32 201 63 219 52 C232 43 224 22 216 31 Q218 42 235 34 C222 48 232 64 245 50 C255 36 244 23 235 34 Q241 45 256 36 M264 7 L253 55 M274 28 L256 42 Q267 56 275 53`}
            />
          </svg>
        ) : (
          <span className={`written-name`}>{title}</span>
        )}
        <svg aria-hidden={true} viewBox={`0 0 200 12`}>
          <path
            fill={`currentColor`}
            d={`M2 9Q63 -3 198 5Q83 3 2 11ZM28 10Q122 1 171 9Q109 5 28 10`}
          />
        </svg>
      </h1>
      <button
        aria-label={text("Toggle color theme")}
        type={`button`}
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        className={`ink-button justify-self-end`}
      >
        {mounted ? resolvedTheme === "dark" ? <Sun /> : <Moon /> : <SunMoon />}
      </button>
    </header>
  );
}
