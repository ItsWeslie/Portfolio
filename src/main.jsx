import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { getInitialTheme } from "./hooks/useTheme.js";

document.documentElement.dataset.theme = getInitialTheme();

createRoot(document.getElementById("root")).render(<App />);
