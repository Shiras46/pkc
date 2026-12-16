declare global {
    interface Window {
        dataLayer: unknown[];
    }
}

export const trackEvent = (eventName: string, eventParams: Record<string, unknown> = {}) => {
    if (typeof window !== "undefined" && window.dataLayer) {
        window.dataLayer.push({
            event: eventName,
            ...eventParams,
        });
    }
};

export const trackContactClick = (method: 'whatsapp' | 'phone' | 'email' | 'quote', location: string) => {
    trackEvent('contact_click', {
        method,
        location
    });
};

export const isWhatsAppUrl = (url: string): boolean => {
    const normalized = url.toLowerCase();
    return (
        normalized.includes('wa.me/') ||
        normalized.includes('api.whatsapp.com/') ||
        normalized.startsWith('whatsapp://')
    );
};

export const recordWhatsAppClick = (location = 'website', page?: string) => {
    if (typeof window === "undefined") return;
    const currentPage = page ?? window.location.pathname;
    if (currentPage.startsWith('/admin')) return;

    const payload = JSON.stringify({
        location,
        page: currentPage,
    });

    try {
        if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
            const blob = new Blob([payload], { type: "application/json" });
            const queued = navigator.sendBeacon("/api/analytics/whatsapp-click", blob);
            if (queued) return;
        }
    } catch {
        // Fallback to fetch keepalive below
    }

    fetch("/api/analytics/whatsapp-click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
    }).catch(() => { });
};
