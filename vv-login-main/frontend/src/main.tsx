import { createRoot } from "react-dom/client";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { EditAccountPage } from "./pages/EditAccountPage";
import "../../public/style.css";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Missing React root element.");

const path = window.location.pathname.toLowerCase();
const Page = path.endsWith("/dashboard.html")
  ? DashboardPage
  : path.endsWith("/edit-account.html")
    ? EditAccountPage
    : AuthPage;

createRoot(rootElement).render(<Page />);
