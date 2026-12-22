import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import useTheme from "@/hooks/useTheme.js";
import "./studio-frame.css";

export default function StudioFrame({ children }) {
  const [theme, setTheme] = useTheme();
  const isDark = theme === "dark";
  const target = isDark ? "light" : "dark";

  return (
    <div className="studio-frame">
      <header className="studio-frame-header">
        <span className="studio-frame-wordmark">Weslie <span>Studio</span></span>
        <Button type="button" variant="ghost" size="icon" onClick={() => setTheme(target)}
          aria-label={"Switch to " + target + " theme"}>
          {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </Button>
      </header>
      <main className="studio-frame-content" id="studio-content">
        {children}
      </main>
    </div>
  );
}
