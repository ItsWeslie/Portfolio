import { useLayoutEffect, useState } from "react";

export function getInitialTheme() {
  try {
    return localStorage.getItem("sw-theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export default function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("sw-theme", theme);
    } catch {
      // The theme remains usable if storage is blocked.
    }
  }, [theme]);

  return [theme, setTheme];
}
