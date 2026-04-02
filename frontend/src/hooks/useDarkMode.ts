import { useEffect, useState } from "react";

const KEY = "theme-dark";

export function useDarkMode() {
  const [dark, setDark] = useState(() => {
    const s = localStorage.getItem(KEY);
    if (s !== null) return s === "1";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem(KEY, dark ? "1" : "0");
  }, [dark]);

  return { dark, setDark };
}
