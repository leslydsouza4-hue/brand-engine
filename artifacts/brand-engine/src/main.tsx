import { createRoot } from "react-dom/client";
import { engineArrival } from "@/components/brand/uiTheme";
import App from "./App";
import "./index.css";

engineArrival("Brand Engine");
createRoot(document.getElementById("root")!).render(<App />);
