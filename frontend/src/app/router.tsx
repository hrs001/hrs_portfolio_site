import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PortfolioPage } from "@/pages/PortfolioPage";
import { ProjectArchivePage } from "@/pages/ProjectArchivePage";

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <PortfolioPage /> },
      { path: "projects", element: <ProjectArchivePage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);