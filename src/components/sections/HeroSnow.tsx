"use client";

import { useEffect, useRef } from "react";
import styles from "./Hero.module.css";

interface Flake {
    x: number;
    y: number;
    radius: number;
    speed: number;
    sway: number;
    phase: number;
    alpha: number;
}

/** Decorative snowfall. Pauses while the hero is off screen and is skipped for reduced motion. */
export default function HeroSnow() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        let width = 0;
        let height = 0;
        let frame = 0;
        let last = 0;
        let flakes: Flake[] = [];

        const createFlake = (): Flake => {
            const depth = Math.random();
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                radius: 1 + depth * depth * 3.5,
                speed: 25 + depth * 55,
                sway: 8 + Math.random() * 18,
                phase: Math.random() * Math.PI * 2,
                alpha: 0.4 + depth * 0.5,
            };
        };

        const resize = () => {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            width = canvas.clientWidth;
            height = canvas.clientHeight;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            const count = width < 768 ? 55 : 130;
            flakes = Array.from({ length: count }, createFlake);
        };

        const draw = (now: number) => {
            const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
            last = now;
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = "#fff";
            for (const flake of flakes) {
                flake.y += flake.speed * delta;
                flake.phase += delta;
                flake.x += Math.sin(flake.phase) * flake.sway * delta;
                if (flake.y - flake.radius > height) {
                    flake.y = -flake.radius;
                    flake.x = Math.random() * width;
                }
                ctx.globalAlpha = flake.alpha;
                ctx.beginPath();
                ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
                ctx.fill();
            }
            frame = requestAnimationFrame(draw);
        };

        const stop = () => {
            cancelAnimationFrame(frame);
            frame = 0;
        };

        resize();
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);
        const visibilityObserver = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !frame) {
                last = 0;
                frame = requestAnimationFrame(draw);
            } else if (!entry.isIntersecting) {
                stop();
            }
        });
        visibilityObserver.observe(canvas);

        return () => {
            stop();
            resizeObserver.disconnect();
            visibilityObserver.disconnect();
        };
    }, []);

    return <canvas ref={canvasRef} className={styles.snow} aria-hidden="true" />;
}
