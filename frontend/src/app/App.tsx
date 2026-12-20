import { RouterProvider } from "react-router-dom";
import { QueryProvider } from "@/app/QueryProvider";
import { ThemeProvider } from "@/app/ThemeProvider";
import { router } from "@/app/router";

export function App() {
  return (
    <ThemeProvider>
      <QueryProvider>
        <RouterProvider router={router} />
      </QueryProvider>
    </ThemeProvider>
  );
}