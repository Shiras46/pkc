"use client";

import { useSyncExternalStore } from "react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";

const emptySubscribe = () => () => {};

interface SafeEmailProps {
    user?: string;
    domain?: string;
    email?: string;
    subject?: string;
    plainText?: boolean;
    className?: string;
    style?: CSSProperties;
    ariaLabel?: string;
    title?: string;
    onClick?: () => void;
    children?: ReactNode;
}

/**
 * Renders an email address and/or mailto link without exposing contiguous
 * `mailto:` or `user@domain` tokens in initial SSR HTML, preventing Cloudflare's
 * Email Address Obfuscation from injecting broken `/cdn-cgi/l/email-protection` links.
 */
export default function SafeEmail({
    user,
    domain,
    email,
    subject,
    plainText = false,
    className,
    style,
    ariaLabel,
    title,
    onClick,
    children,
}: SafeEmailProps) {
    const mounted = useSyncExternalStore(
        emptySubscribe,
        () => true,
        () => false
    );

    let resolvedUser = user || "";
    let resolvedDomain = domain || "";
    if ((!resolvedUser || !resolvedDomain) && email && email.includes("@")) {
        const parts = email.trim().split("@");
        resolvedUser = parts[0] || "";
        resolvedDomain = parts.slice(1).join("@") || "";
    }

    const fullEmail = resolvedUser && resolvedDomain ? `${resolvedUser}@${resolvedDomain}` : email || "";
    const mailtoHref = fullEmail
        ? `mailto:${fullEmail}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`
        : "#contact";

    const emailDisplay =
        resolvedUser && resolvedDomain ? (
            <>
                <span>{resolvedUser}</span>
                <span>@</span>
                <span>{resolvedDomain}</span>
            </>
        ) : (
            fullEmail
        );

    if (plainText) {
        return (
            <span className={className} style={style}>
                {children ?? emailDisplay}
            </span>
        );
    }

    const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
        if (onClick) onClick();
        if (!mounted && mailtoHref.startsWith("mailto:")) {
            e.preventDefault();
            window.location.href = mailtoHref;
        }
    };

    return (
        <a
            href={mounted ? mailtoHref : "#contact"}
            className={className}
            style={style}
            aria-label={mounted ? ariaLabel : ariaLabel ? "Email us" : undefined}
            title={mounted ? title : title ? "Email us" : undefined}
            onClick={handleClick}
        >
            {children ?? emailDisplay}
        </a>
    );
}
