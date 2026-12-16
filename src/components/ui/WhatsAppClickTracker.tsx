"use client";

import { useEffect } from "react";
import { isWhatsAppUrl, recordWhatsAppClick } from "@/lib/tracking";

/**
 * Globally listens for clicks on any WhatsApp anchor link/icon across public pages
 * so every click (floating button, mobile bar, page CTAs, blog CTAs, etc.) is counted reliably.
 */
export default function WhatsAppClickTracker() {
    useEffect(() => {
        const handleInteraction = (e: MouseEvent) => {
            if (e.type === "auxclick" && e.button !== 1) return;
            if (window.location.pathname.startsWith("/admin")) return;

            const target = e.target as HTMLElement | null;
            const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
            if (!anchor) return;

            const href = anchor.getAttribute("href") || "";
            if (!isWhatsAppUrl(href)) return;

            const location =
                anchor.getAttribute("data-wa-location") ||
                anchor.getAttribute("aria-label") ||
                anchor.textContent?.trim() ||
                "whatsapp_link";

            recordWhatsAppClick(location, window.location.pathname);
        };

        document.addEventListener("click", handleInteraction, true);
        document.addEventListener("auxclick", handleInteraction, true);

        return () => {
            document.removeEventListener("click", handleInteraction, true);
            document.removeEventListener("auxclick", handleInteraction, true);
        };
    }, []);

    return null;
}
