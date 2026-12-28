import { RouterProvider } from "react-router-dom";
import { BackendActivationProvider } from "@/app/BackendActivationProvider";
import { QueryProvider } from "@/app/QueryProvider";
import { ThemeProvider } from "@/app/ThemeProvider";
import { router } from "@/app/router";

export function App() {
  return (
    <ThemeProvider>
      <QueryProvider>
        <BackendActivationProvider>
          <RouterProvider router={router} />
        </BackendActivationProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}