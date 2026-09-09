import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./style.css";
class AppRecovery extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main className="empty" role="alert">
          <h1>Let’s get you back to Guild</h1>
          <p>
            This screen couldn’t load. Your saved demo data is still on this
            device.
          </p>
          <button
            className="button"
            onClick={() => {
              location.hash = "/board";
              location.reload();
            }}
          >
            Return to the Board
          </button>
        </main>
      );
    return this.props.children;
  }
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppRecovery>
      <App />
    </AppRecovery>
  </React.StrictMode>,
);
