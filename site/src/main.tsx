import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";

createRoot(findRoot()).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

function findRoot(): HTMLElement {
  const root = document.getElementById("root");
  if (!root) throw new Error("The page has no #root element.");
  return root;
}
