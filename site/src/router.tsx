// The pages of the site. Home loads with the app. Game and Event pages are separate chunks, loaded on first visit.
import { createBrowserRouter } from "react-router";
import { eventLoader, gameLoader, homeLoader } from "./content/loaders";
import { importOrReload } from "./content/import-or-reload";
import { Layout } from "./pages/Layout";
import { HomePage } from "./pages/HomePage";
import { RouteError } from "./pages/RouteError";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PageLoading } from "./pages/PageLoading";

export const router = createBrowserRouter([
  {
    Component: Layout,
    ErrorBoundary: RouteError,
    children: [
      {
        // Errors of a page show inside the frame, so the site name stays on screen. While the first page of a visit
        // reads its data, the frame shows with an empty page, which also keeps React Router from warning that no
        // fallback was given.
        ErrorBoundary: RouteError,
        HydrateFallback: PageLoading,
        children: [
          { index: true, loader: homeLoader, Component: HomePage },
          {
            path: "game/:id",
            loader: gameLoader,
            lazy: () => importOrReload(() => import("./pages/GamePage")).then((page) => ({ Component: page.GamePage })),
          },
          {
            path: "event/:id",
            loader: eventLoader,
            lazy: () =>
              importOrReload(() => import("./pages/EventPage")).then((page) => ({ Component: page.EventPage })),
          },
          { path: "*", Component: NotFoundPage },
        ],
      },
    ],
  },
]);
