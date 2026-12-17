"use client";

import { useState, useEffect, useCallback } from "react";
import { Star, Plus, Trash2, CheckCircle, XCircle, RefreshCw, AlertTriangle, Save } from "lucide-react";

interface AdminReviewItem {
    id: string;
    _id?: string;
    authorName: string;
    rating: number;
    relativeTime: string;
    text: string;
    publishTime?: string;
    authorUri?: string;
    isActive?: boolean;
}

export default function AdminGoogleReviewsPage() {
    const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
    const [reviewCount, setReviewCount] = useState<string>("478");
    const [rating, setRating] = useState<string>("4.9");
    const [loading, setLoading] = useState(true);
    const [savingMeta, setSavingMeta] = useState(false);
    const [submittingReview, setSubmittingReview] = useState(false);
    const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [liveCheck, setLiveCheck] = useState<{ source: string; error?: string; count?: number } | null>(null);

    // New review form
    const [authorName, setAuthorName] = useState("");
    const [newRating, setNewRating] = useState("5");
    const [relativeTime, setRelativeTime] = useState("Just now");
    const [text, setText] = useState("");
    const [incrementTotalCount, setIncrementTotalCount] = useState(true);

    const loadAdminReviews = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/reviews", { cache: "no-store" });
            if (res.ok) {
                const data = await res.json();
                setReviewCount(String(data.reviewCount ?? 478));
                setRating(String(data.rating ?? 4.9));
                setReviews(Array.isArray(data.reviews) ? data.reviews : []);
            }
        } catch (err) {
            console.error("Failed to fetch admin reviews:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    const checkGoogleLiveStatus = useCallback(async () => {
        try {
            const res = await fetch("/api/google-reviews", { cache: "no-store" });
            if (res.ok) {
                const data = await res.json();
                setLiveCheck({
                    source: data.source,
                    error: data.googleApiError,
                    count: data.reviewCount,
                });
            }
        } catch {
            // ignore
        }
    }, []);

    useEffect(() => {
        loadAdminReviews();
        checkGoogleLiveStatus();
    }, [loadAdminReviews, checkGoogleLiveStatus]);

    const handleSaveMeta = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingMeta(true);
        setStatusMsg(null);
        try {
            const res = await fetch("/api/admin/reviews", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    type: "meta",
                    reviewCount: Number(reviewCount),
                    rating: Number(rating),
                }),
            });
            const data = await res.json();
            if (res.ok) {
                setReviewCount(String(data.reviewCount));
                setRating(String(data.rating));
                setStatusMsg({
                    type: "success",
                    text: `Updated total count to ${data.reviewCount} reviews and rating to ${data.rating}★!`,
                });
            } else {
                setStatusMsg({ type: "error", text: data.error || "Failed to save count & rating." });
            }
        } catch {
            setStatusMsg({ type: "error", text: "Network error while saving settings." });
        } finally {
            setSavingMeta(false);
        }
    };

    const handleAddReview = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!authorName.trim() || !text.trim()) return;
        setSubmittingReview(true);
        setStatusMsg(null);

        try {
            const res = await fetch("/api/admin/reviews", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    authorName: authorName.trim(),
                    rating: Number(newRating),
                    relativeTime: relativeTime.trim() || "Just now",
                    text: text.trim(),
                    publishTime: new Date().toISOString(),
                    incrementTotalCount,
                }),
            });
            const data = await res.json();
            if (res.ok) {
                setAuthorName("");
                setNewRating("5");
                setRelativeTime("Just now");
                setText("");
                if (typeof data.reviewCount === "number") {
                    setReviewCount(String(data.reviewCount));
                }
                setStatusMsg({
                    type: "success",
                    text: "Latest Google review added & will appear first on the homepage!",
                });
                loadAdminReviews();
            } else {
                setStatusMsg({ type: "error", text: data.error || "Failed to add review." });
            }
        } catch {
            setStatusMsg({ type: "error", text: "Error saving review." });
        } finally {
            setSubmittingReview(false);
        }
    };

    const handleToggleActive = async (item: AdminReviewItem) => {
        const id = item.id || item._id || "";
        try {
            const res = await fetch("/api/admin/reviews", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, isActive: !item.isActive }),
            });
            if (res.ok) {
                setReviews(prev =>
                    prev.map(r => (r.id === id || r._id === id ? { ...r, isActive: !item.isActive } : r))
                );
            }
        } catch (err) {
            console.error("Toggle error:", err);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this Google review from your website?")) return;
        try {
            const res = await fetch(`/api/admin/reviews?id=${id}`, { method: "DELETE" });
            if (res.ok) {
                setReviews(prev => prev.filter(r => r.id !== id && r._id !== id));
            }
        } catch (err) {
            console.error("Delete error:", err);
        }
    };

    return (
        <div style={{ padding: "30px", maxWidth: "1100px", margin: "0 auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "15px", marginBottom: "24px" }}>
                <div>
                    <h1 style={{ fontSize: "2rem", fontWeight: 800, margin: "0 0 6px 0", color: "#111" }}>
                        Google Reviews &amp; Total Count
                    </h1>
                    <p style={{ color: "#666", margin: 0 }}>
                        Keep your homepage Google Reviews section up to date with the latest customer reviews and exact total review count.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => { loadAdminReviews(); checkGoogleLiveStatus(); }}
                    style={{
                        background: "#FCB318",
                        color: "#000",
                        border: "none",
                        borderRadius: "30px",
                        padding: "10px 20px",
                        fontWeight: 800,
                        fontSize: "0.86rem",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                    }}
                >
                    <RefreshCw size={15} /> Refresh
                </button>
            </div>

            {liveCheck?.error && liveCheck.source !== "google_live" && (
                <div style={{
                    background: "#fffbeb",
                    border: "1.5px solid #fcb318",
                    borderRadius: "12px",
                    padding: "14px 18px",
                    marginBottom: "22px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "12px",
                    color: "#92400e",
                    fontSize: "0.88rem",
                }}>
                    <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: "2px", color: "#d97706" }} />
                    <div>
                        <strong>Google Places API Auto-Sync Note:</strong> Your Google Cloud API key returned <code>{liveCheck.error}</code>.
                        To enable automatic live fetching from Google, enable <strong>Places API (New)</strong> for your API key in Google Cloud Console.
                        Until then, any reviews and total count saved below appear immediately on your live website!
                    </div>
                </div>
            )}

            {statusMsg && (
                <div style={{
                    padding: "12px 18px",
                    borderRadius: "10px",
                    marginBottom: "20px",
                    fontWeight: 600,
                    fontSize: "0.9rem",
                    background: statusMsg.type === "success" ? "#ecfdf5" : "#fff1f2",
                    color: statusMsg.type === "success" ? "#047857" : "#be123c",
                    border: `1.5px solid ${statusMsg.type === "success" ? "#86efac" : "#fecdd3"}`,
                }}>
                    {statusMsg.text}
                </div>
            )}

            {/* 1. Total Review Count & Overall Rating Card */}
            <div style={{
                background: "#fff",
                borderRadius: "16px",
                padding: "24px",
                boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
                border: "1.5px solid rgba(252,179,24,0.3)",
                marginBottom: "28px",
            }}>
                <h2 style={{ fontSize: "1.15rem", fontWeight: 800, margin: "0 0 16px 0", display: "flex", alignItems: "center", gap: "8px", color: "#111" }}>
                    <Star size={20} color="#FCB318" fill="#FCB318" /> Total Review Count &amp; Star Rating
                </h2>

                <form onSubmit={handleSaveMeta} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", alignItems: "end" }}>
                    <div>
                        <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", color: "#333" }}>
                            Total Google Reviews Count *
                        </label>
                        <input
                            type="number"
                            min="0"
                            required
                            value={reviewCount}
                            onChange={e => setReviewCount(e.target.value)}
                            style={{ width: "100%", padding: "11px 14px", borderRadius: "8px", border: "1px solid #ddd", fontSize: "1rem", fontWeight: 700 }}
                        />
                    </div>

                    <div>
                        <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", color: "#333" }}>
                            Overall Rating (e.g. 4.9) *
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="5"
                            step="0.1"
                            required
                            value={rating}
                            onChange={e => setRating(e.target.value)}
                            style={{ width: "100%", padding: "11px 14px", borderRadius: "8px", border: "1px solid #ddd", fontSize: "1rem", fontWeight: 700 }}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={savingMeta}
                        style={{
                            background: "#111",
                            color: "#FCB318",
                            border: "none",
                            borderRadius: "10px",
                            padding: "12px 22px",
                            fontWeight: 800,
                            fontSize: "0.92rem",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            height: "45px",
                        }}
                    >
                        <Save size={16} />
                        {savingMeta ? "Saving..." : "Save Count & Rating"}
                    </button>
                </form>
            </div>

            {/* 2. Add Latest Google Review */}
            <div style={{
                background: "#fff",
                borderRadius: "16px",
                padding: "24px",
                boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
                border: "1.5px solid rgba(252,179,24,0.3)",
                marginBottom: "28px",
            }}>
                <h2 style={{ fontSize: "1.15rem", fontWeight: 800, margin: "0 0 16px 0", display: "flex", alignItems: "center", gap: "8px", color: "#111" }}>
                    <Plus size={20} color="#FCB318" /> Add Latest Google Review
                </h2>

                <form onSubmit={handleAddReview} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
                        <div>
                            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", color: "#333" }}>
                                Reviewer Name *
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Arjun Menon"
                                value={authorName}
                                onChange={e => setAuthorName(e.target.value)}
                                style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid #ddd", fontSize: "0.95rem" }}
                            />
                        </div>

                        <div>
                            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", color: "#333" }}>
                                Star Rating *
                            </label>
                            <select
                                value={newRating}
                                onChange={e => setNewRating(e.target.value)}
                                style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid #ddd", fontSize: "0.95rem", background: "#fff" }}
                            >
                                <option value="5">5 Stars (★★★★★)</option>
                                <option value="4">4 Stars (★★★★)</option>
                                <option value="3">3 Stars (★★★)</option>
                                <option value="2">2 Stars (★★)</option>
                                <option value="1">1 Star (★)</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", color: "#333" }}>
                                Time Label (Shown under name)
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. 2 days ago, 1 week ago, Just now"
                                value={relativeTime}
                                onChange={e => setRelativeTime(e.target.value)}
                                style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid #ddd", fontSize: "0.95rem" }}
                            />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "6px", color: "#333" }}>
                            Review Text *
                        </label>
                        <textarea
                            required
                            rows={3}
                            placeholder="Paste the exact Google review text here..."
                            value={text}
                            onChange={e => setText(e.target.value)}
                            style={{ width: "100%", padding: "12px 14px", borderRadius: "8px", border: "1px solid #ddd", fontSize: "0.95rem", resize: "vertical" }}
                        />
                    </div>

                    <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "0.88rem", fontWeight: 600, color: "#333", cursor: "pointer" }}>
                        <input
                            type="checkbox"
                            checked={incrementTotalCount}
                            onChange={e => setIncrementTotalCount(e.target.checked)}
                            style={{ width: "16px", height: "16px", accentColor: "#FCB318" }}
                        />
                        Also automatically increase Total Review Count (+1) when saving this review
                    </label>

                    <div>
                        <button
                            type="submit"
                            disabled={submittingReview}
                            style={{
                                background: "#FCB318",
                                color: "#000",
                                border: "none",
                                borderRadius: "30px",
                                padding: "12px 28px",
                                fontWeight: 800,
                                fontSize: "0.95rem",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "8px",
                                boxShadow: "0 4px 12px rgba(252,179,24,0.3)",
                            }}
                        >
                            <Plus size={18} />
                            {submittingReview ? "Adding Review..." : "Add Latest Review"}
                        </button>
                    </div>
                </form>
            </div>

            {/* 3. Stored Latest Reviews List */}
            <div style={{
                background: "#fff",
                borderRadius: "16px",
                padding: "24px",
                boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
                border: "1px solid #eee",
            }}>
                <h2 style={{ fontSize: "1.15rem", fontWeight: 800, margin: "0 0 16px 0", color: "#111" }}>
                    Added Latest Reviews ({reviews.length})
                </h2>

                {loading ? (
                    <p style={{ color: "#666" }}>Loading reviews...</p>
                ) : reviews.length === 0 ? (
                    <p style={{ color: "#666" }}>
                        No custom reviews added yet. Add a review above and it will appear first in the homepage Google Reviews section.
                    </p>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {reviews.map(rev => {
                            const id = rev.id || rev._id || "";
                            return (
                                <div key={id} style={{
                                    padding: "16px",
                                    borderRadius: "12px",
                                    background: "#fdfaf5",
                                    border: "1px solid rgba(252,179,24,0.25)",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "flex-start",
                                    gap: "16px",
                                    flexWrap: "wrap",
                                }}>
                                    <div style={{ flex: 1, minWidth: "240px" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px", flexWrap: "wrap" }}>
                                            <strong style={{ fontSize: "1rem", color: "#111" }}>{rev.authorName}</strong>
                                            <span style={{ color: "#FCB318", fontWeight: 700, fontSize: "0.9rem" }}>
                                                {"★".repeat(rev.rating || 5)}
                                            </span>
                                            <span style={{ fontSize: "0.8rem", color: "#666" }}>({rev.relativeTime})</span>
                                        </div>
                                        <p style={{ margin: 0, color: "#333", fontSize: "0.9rem", lineHeight: 1.5 }}>{rev.text}</p>
                                    </div>

                                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                        <button
                                            type="button"
                                            onClick={() => handleToggleActive(rev)}
                                            style={{
                                                background: "none",
                                                border: "none",
                                                cursor: "pointer",
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: "4px",
                                                color: rev.isActive !== false ? "#10B981" : "#6B7280",
                                                fontWeight: 700,
                                                fontSize: "0.84rem",
                                            }}
                                        >
                                            {rev.isActive !== false ? <CheckCircle size={17} /> : <XCircle size={17} />}
                                            {rev.isActive !== false ? "Visible" : "Hidden"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleDelete(id)}
                                            style={{
                                                background: "#FEE2E2",
                                                color: "#EF4444",
                                                border: "none",
                                                padding: "7px",
                                                borderRadius: "6px",
                                                cursor: "pointer",
                                                display: "inline-flex",
                                            }}
                                            title="Delete Review"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
