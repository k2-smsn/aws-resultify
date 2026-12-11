// Sets the browser tab title of a page. Game and event pages arrive with their title already in the HTML, and the
// app keeps the tab title right as the reader moves between pages.
import { useEffect } from "react";

const SITE_NAME = "Resultify";

export function usePageTitle(title: string | undefined): void {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  }, [title]);
}
