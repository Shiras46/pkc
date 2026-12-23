"use client";

import { useRef, useEffect, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, AnimatePresence } from "framer-motion";
import { getImageProps } from "next/image";
import styles from "./Hero.module.css";
import HeroSnow from "./HeroSnow";
import { trackContactClick } from "@/lib/tracking";
import QuoteModal from "@/components/ui/QuoteModal";

gsap.registerPlugin(ScrollTrigger);
if (typeof window !== "undefined") {
    ScrollTrigger.config({ ignoreMobileResize: true });
}

const heroImages = [
    { desktop: "/image/hero-christmas.webp", mobile: "/image/hero-christmas-mobile.webp" },
    { desktop: "/image/hero-snow-cabin.webp", mobile: "/image/hero-snow-cabin-mobile.webp" },
    { desktop: "/image/hero-fireworks.webp", mobile: "/image/hero-fireworks-mobile.webp" }
];

/** Wide artwork on desktop, tall artwork on phones, so neither gets cropped to a strip. */
function HeroPicture({ image, first }: { image: (typeof heroImages)[number]; first: boolean }) {
    const common = {
        alt: "Christmas and New Year celebration scene with festive lights, gifts and decorations",
        fill: true,
        sizes: "100vw",
        quality: 60,
        loading: first ? ("eager" as const) : ("lazy" as const),
        fetchPriority: first ? ("high" as const) : ("auto" as const),
        className: styles.festiveImage,
    };
    const { props: mobile } = getImageProps({ ...common, src: image.mobile });
    const { props: desktop } = getImageProps({ ...common, src: image.desktop });

    return (
        <picture>
            <source media="(max-width: 768px)" srcSet={mobile.srcSet} sizes={mobile.sizes} />
            <img {...desktop} alt={common.alt} />
        </picture>
    );
}

export default function Hero() {
    const sectionRef = useRef<HTMLDivElement>(null);
    const backgroundRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % heroImages.length);
        }, 9000);
        return () => clearInterval(timer);
    }, []);

    useGSAP(() => {
        if (typeof window === "undefined") return;
        const isMobile = window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (isMobile || reduceMotion || !backgroundRef.current) return;

        const timer = setTimeout(() => {
            if (backgroundRef.current && sectionRef.current) {
                gsap.to(backgroundRef.current, {
                    yPercent: 10,
                    ease: "none",
                    scrollTrigger: {
                        trigger: sectionRef.current,
                        start: "top top",
                        end: "bottom top",
                        scrub: true,
                    }
                });
            }
        }, 150);

        return () => clearTimeout(timer);
    }, { scope: sectionRef, dependencies: [] });

    return (
        <section ref={sectionRef} className={styles.hero}>
            <div ref={backgroundRef} className={styles.videoContainer}>
                <AnimatePresence initial={false}>
                    <motion.div
                        key={currentIndex}
                        className={styles.carouselImage}
                        initial={false}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0.8 }}
                        transition={{ duration: 1.5, ease: "easeInOut" }}
                    >
                        <HeroPicture image={heroImages[currentIndex]} first={currentIndex === 0} />
                    </motion.div>
                </AnimatePresence>
                <div className={styles.overlay}></div>
            </div>
            <HeroSnow />

            <div ref={contentRef} className={styles.contentContainer}>
                <div className={`container ${styles.gridContainer}`}>
                    
                    <div className={styles.textContent}>

                        <div className="hero-reveal">
                            <h1 className={styles.heading}>
                                <span className={styles.capWord}>
                                    Event
                                    <svg className={styles.santaCap} viewBox="0 0 120 90" aria-hidden="true" focusable="false">
                                        <path d="M22 66C24 34 42 8 70 8c24 0 38 16 40 40-10-10-18-14-26-13 8 9 12 19 13 31z" fill="#d4182d" />
                                        <path d="M84 35c-8-7-17-9-26-6 14 4 24 17 27 37h12c-1-12-5-22-13-31z" fill="#9c0f20" />
                                        <rect x="12" y="60" width="94" height="22" rx="11" fill="#fff" />
                                        <path d="M20 76q39 7 78 0" stroke="#d5dee8" strokeWidth="3" fill="none" strokeLinecap="round" />
                                        <circle cx="109" cy="53" r="10" fill="#fff" />
                                    </svg>
                                </span> Management in Thrissur <br />
                                <span className={styles.goldTextNormal}>for Weddings and Corporate Events</span>
                            </h1>
                        </div>
                        <div className="hero-reveal">
                            <p className={styles.subtext}>
                                Your Celebrations, Our Premium Touch
                            </p>
                        </div>
                        <div className="hero-reveal">
                            <button
                                className={styles.heroConsultationBtn}
                                onClick={() => {
                                    trackContactClick('quote', 'hero');
                                    setIsQuoteModalOpen(true);
                                }}
                                aria-label="Book Your Consultation"
                            >
                                BOOK YOUR CONSULTATION
                            </button>
                        </div>
                        <div className={`hero-reveal ${styles.googleReview}`}>
                            <div className={styles.reviewContent}>
                                <div className={styles.stars}>
                                    <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                                    <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                                    <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                                    <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                                    <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                                </div>
                                <span className={styles.ratingText}>4.9/5 Rating</span>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
            <QuoteModal isOpen={isQuoteModalOpen} onClose={() => setIsQuoteModalOpen(false)} />
        </section>
    );
}
