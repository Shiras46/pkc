"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { 
    RefreshCw, Trash2, Phone, Eye, X, Copy, Check, 
    Calendar, Users, Mail, MapPin, ChevronLeft, ChevronRight,
    ArrowLeftRight
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import styles from "../blog/BlogManagement.module.css";

interface Enquiry {
    id: string;
    _id?: string;
    name: string;
    email?: string;
    phone?: string;
    service?: string;
    eventType?: string;
    eventDate?: string;
    guestCount?: number;
    message?: string;
    date?: string;
    status?: string;
    createdAt?: string;
}

export default function EnquiriesPage() {
    const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
    const [copyStatus, setCopyStatus] = useState("Copy Menu");

    // Scroll state & ref
    const tableRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(true);

    const checkScroll = useCallback(() => {
        if (!tableRef.current) return;
        const { scrollLeft, scrollWidth, clientWidth } = tableRef.current;
        setCanScrollLeft(scrollLeft > 10);
        setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }, []);

    const scrollTable = (direction: 'left' | 'right') => {
        if (!tableRef.current) return;
        const offset = direction === 'left' ? -420 : 420;
        tableRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    };

    const loadEnquiries = useCallback(() => {
        setLoading(true);
        fetch("/api/admin/enquiries")
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    setEnquiries(data);
                }
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, []);

    useEffect(() => {
        loadEnquiries();
    }, [loadEnquiries]);

    useEffect(() => {
        checkScroll();
        window.addEventListener('resize', checkScroll);
        return () => window.removeEventListener('resize', checkScroll);
    }, [checkScroll, enquiries]);

    const handleStatusChange = async (id: string, newStatus: string) => {
        setUpdatingId(id);
        try {
            const res = await fetch("/api/admin/enquiries", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, status: newStatus })
            });
            if (res.ok) {
                setEnquiries(prev => prev.map(item => (item.id === id || item._id === id) ? { ...item, status: newStatus } : item));
                if (selectedEnquiry && (selectedEnquiry.id === id || selectedEnquiry._id === id)) {
                    setSelectedEnquiry(prev => prev ? { ...prev, status: newStatus } : null);
                }
            }
        } catch (e) {
            console.error("Failed to update status", e);
        } finally {
            setUpdatingId(null);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this enquiry?")) return;
        try {
            const res = await fetch(`/api/admin/enquiries?id=${id}`, {
                method: "DELETE"
            });
            if (res.ok) {
                setEnquiries(prev => prev.filter(item => (item.id !== id && item._id !== id)));
                if (selectedEnquiry && (selectedEnquiry.id === id || selectedEnquiry._id === id)) {
                    setSelectedEnquiry(null);
                }
            }
        } catch (e) {
            console.error("Failed to delete enquiry", e);
        }
    };

    const cleanPhoneNumber = (phone: string) => {
        return phone.replace(/[^0-9]/g, '');
    };

    const extractEffectivePhone = (phone?: string, message?: string) => {
        if (phone && phone.trim()) return phone.trim();
        if (message) {
            const labeled = message.match(/(?:Phone|Mobile|Contact|WhatsApp)(?:\s*(?:Number)?)?\s*[:\-]\s*([+\d\s\-()]{7,16})/i);
            if (labeled && labeled[1]) return labeled[1].trim();
            const phoneMatch = message.match(/(?:\+?91[\-\s]?)?[6-9]\d{9}\b/);
            if (phoneMatch) return phoneMatch[0].trim();
        }
        return '';
    };

    // Brand yellow (#FCB318) aligned status styles
    const getStatusStyle = (status: string) => {
        const s = (status || "").toLowerCase();
        if (s === "new") {
            return { background: "#fff9e6", color: "#946200", border: "1.5px solid #FCB318" };
        }
        if (s === "contacted") {
            return { background: "#f8fafc", color: "#334155", border: "1.5px solid #cbd5e1" };
        }
        if (s === "confirmed") {
            return { background: "#ecfdf5", color: "#047857", border: "1.5px solid #86efac" };
        }
        if (s === "cancelled") {
            return { background: "#fff1f2", color: "#be123c", border: "1.5px solid #fecdd3" };
        }
        return { background: "#fdfaf5", color: "#616161", border: "1.5px solid #e5e5e5" };
    };

    const handleCopyDetails = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopyStatus("Copied to Clipboard!");
        } catch {
            setCopyStatus("Copy failed");
        }
        setTimeout(() => setCopyStatus("Copy Menu"), 2000);
    };

    // Phone parsing for active modal
    const modalPhone = selectedEnquiry ? extractEffectivePhone(selectedEnquiry.phone, selectedEnquiry.message) : '';
    const modalDigits = cleanPhoneNumber(modalPhone);
    const modalWaNumber = modalDigits.length === 10 ? `91${modalDigits}` : modalDigits;

    return (
        <div style={{ maxWidth: '100%', overflowX: 'hidden' }}>
            {/* Custom Scrollbar Styles & Pulse Animation */}
            <style jsx global>{`
                .enquiries-table-wrapper {
                    scrollbar-width: thin;
                    scrollbar-color: #FCB318 #fdfaf5;
                }
                .enquiries-table-wrapper::-webkit-scrollbar {
                    height: 10px;
                }
                .enquiries-table-wrapper::-webkit-scrollbar-track {
                    background: #fdfaf5;
                    border-radius: 8px;
                }
                .enquiries-table-wrapper::-webkit-scrollbar-thumb {
                    background: #FCB318;
                    border-radius: 8px;
                    border: 2px solid #fdfaf5;
                }
                .enquiries-table-wrapper::-webkit-scrollbar-thumb:hover {
                    background: #e09e10;
                }
                @keyframes pulseGlow {
                    0% { transform: scale(1); box-shadow: 0 4px 14px rgba(252, 179, 24, 0.4); }
                    50% { transform: scale(1.05); box-shadow: 0 6px 20px rgba(252, 179, 24, 0.7); }
                    100% { transform: scale(1); box-shadow: 0 4px 14px rgba(252, 179, 24, 0.4); }
                }
            `}</style>

            {/* Header with PKC Brand Yellow Button & Badge */}
            <div className={styles.header} style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0, color: '#111111' }}>
                        Enquiries
                    </h1>
                    <span style={{
                        background: '#FCB318',
                        color: '#000000',
                        fontWeight: 800,
                        padding: '4px 14px',
                        borderRadius: '20px',
                        fontSize: '0.85rem',
                        boxShadow: '0 2px 8px rgba(252, 179, 24, 0.3)'
                    }}>
                        {enquiries.length} Total
                    </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {/* Interactive Horizontal Scroll Navigation Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                            type="button"
                            onClick={() => scrollTable('left')}
                            disabled={!canScrollLeft}
                            style={{
                                background: canScrollLeft ? '#ffffff' : '#f5f5f5',
                                color: canScrollLeft ? '#111111' : '#bbbbbb',
                                border: canScrollLeft ? '1.5px solid #FCB318' : '1px solid #e2e8f0',
                                borderRadius: '20px',
                                padding: '8px 14px',
                                fontWeight: 700,
                                fontSize: '0.82rem',
                                cursor: canScrollLeft ? 'pointer' : 'not-allowed',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                boxShadow: canScrollLeft ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                                transition: 'all 0.2s ease'
                            }}
                            title="Scroll Left"
                        >
                            <ChevronLeft size={16} /> Left
                        </button>

                        <button
                            type="button"
                            onClick={() => scrollTable('right')}
                            disabled={!canScrollRight}
                            style={{
                                background: canScrollRight ? '#FCB318' : '#f5f5f5',
                                color: canScrollRight ? '#000000' : '#bbbbbb',
                                border: canScrollRight ? '1.5px solid #e09e10' : '1px solid #e2e8f0',
                                borderRadius: '20px',
                                padding: '8px 16px',
                                fontWeight: 800,
                                fontSize: '0.82rem',
                                cursor: canScrollRight ? 'pointer' : 'not-allowed',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                boxShadow: canScrollRight ? '0 4px 12px rgba(252, 179, 24, 0.35)' : 'none',
                                transition: 'all 0.2s ease'
                            }}
                            title="Scroll Right to view Date, Status & Actions"
                        >
                            Scroll Right <ChevronRight size={16} />
                        </button>
                    </div>

                    <button
                        onClick={loadEnquiries}
                        style={{ 
                            background: '#111111', 
                            color: '#FCB318', 
                            border: '1px solid #111111', 
                            borderRadius: '30px',
                            padding: '9px 20px',
                            fontWeight: 800,
                            fontSize: '0.86rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            transition: 'all 0.2s ease'
                        }}
                        title="Refresh enquiries"
                    >
                        <RefreshCw size={14} className={loading ? styles.rotating : ''} />
                        Refresh
                    </button>
                </div>
            </div>

            {/* Helper Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', fontSize: '0.82rem', color: '#666' }}>
                <span>Showing {enquiries.length} customer enquiries</span>
                <span 
                    onClick={() => scrollTable('right')}
                    style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        color: '#946200', 
                        background: '#fff9e6', 
                        padding: '4px 12px', 
                        borderRadius: '20px', 
                        border: '1px solid #fcd385', 
                        fontWeight: 700,
                        cursor: 'pointer'
                    }}
                >
                    <ArrowLeftRight size={14} color="#FCB318" /> Click "Scroll Right" or swipe right to view Status & Actions →
                </span>
            </div>

            {/* Table Container Wrapper with Relative Positioning for Floating Scroll Effects */}
            <div style={{ position: 'relative', width: '100%', maxWidth: '100%' }}>
                
                {/* Floating Right Side Scroll Indicator Button Effect */}
                {canScrollRight && (
                    <div 
                        onClick={() => scrollTable('right')}
                        style={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                            bottom: '12px',
                            width: '70px',
                            background: 'linear-gradient(to right, transparent, rgba(253, 250, 245, 0.7) 30%, rgba(253, 250, 245, 0.95) 100%)',
                            pointerEvents: 'auto',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderTopRightRadius: '16px',
                            borderBottomRightRadius: '16px',
                            zIndex: 20,
                            transition: 'all 0.2s ease'
                        }}
                        title="Scroll right to view more columns"
                    >
                        <div style={{
                            background: '#FCB318',
                            color: '#000000',
                            borderRadius: '50%',
                            width: '38px',
                            height: '38px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 4px 14px rgba(252, 179, 24, 0.5)',
                            animation: 'pulseGlow 2s infinite'
                        }}>
                            <ChevronRight size={22} strokeWidth={2.5} />
                        </div>
                    </div>
                )}

                {/* Floating Left Side Scroll Indicator Button Effect */}
                {canScrollLeft && (
                    <div 
                        onClick={() => scrollTable('left')}
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            bottom: '12px',
                            width: '70px',
                            background: 'linear-gradient(to left, transparent, rgba(253, 250, 245, 0.7) 30%, rgba(253, 250, 245, 0.95) 100%)',
                            pointerEvents: 'auto',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderTopLeftRadius: '16px',
                            borderBottomLeftRadius: '16px',
                            zIndex: 20,
                            transition: 'all 0.2s ease'
                        }}
                        title="Scroll left"
                    >
                        <div style={{
                            background: '#FCB318',
                            color: '#000000',
                            borderRadius: '50%',
                            width: '38px',
                            height: '38px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 4px 14px rgba(252, 179, 24, 0.5)'
                        }}>
                            <ChevronLeft size={22} strokeWidth={2.5} />
                        </div>
                    </div>
                )}

                {/* The Horizontally Scrolling Container */}
                <div 
                    ref={tableRef}
                    onScroll={checkScroll}
                    className="enquiries-table-wrapper"
                    style={{
                        background: '#ffffff',
                        borderRadius: '16px',
                        border: '1.5px solid rgba(252, 179, 24, 0.3)',
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                        overflowX: 'auto',
                        WebkitOverflowScrolling: 'touch',
                        width: '100%',
                        maxWidth: '100%',
                        marginBottom: '35px'
                    }}
                >
                    <table 
                        style={{
                            width: '100%',
                            minWidth: '1550px',
                            borderCollapse: 'collapse',
                            textAlign: 'left'
                        }}
                    >
                        <thead>
                            <tr style={{ background: '#fdfaf5', borderBottom: '2.5px solid #FCB318' }}>
                                <th style={{ padding: '16px 20px', fontSize: '0.82rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em', width: '180px', minWidth: '180px' }}>Name</th>
                                <th style={{ padding: '16px 20px', fontSize: '0.82rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em', width: '220px', minWidth: '220px' }}>Contact</th>
                                <th style={{ padding: '16px 20px', fontSize: '0.82rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em', width: '320px', minWidth: '320px' }}>Service</th>
                                <th style={{ padding: '16px 20px', fontSize: '0.82rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em', width: '480px', minWidth: '480px' }}>Message & Details</th>
                                <th style={{ padding: '16px 20px', fontSize: '0.82rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em', width: '120px', minWidth: '120px' }}>Date</th>
                                <th style={{ padding: '16px 20px', fontSize: '0.82rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em', width: '130px', minWidth: '130px' }}>Status</th>
                                <th style={{ padding: '16px 20px', fontSize: '0.82rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em', width: '100px', minWidth: '100px', textAlign: 'center' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {enquiries.map((item) => {
                                const enquiryId = item.id || item._id || '';
                                const effectivePhone = extractEffectivePhone(item.phone, item.message);
                                const digits = cleanPhoneNumber(effectivePhone);
                                const waNumber = digits.length === 10 ? `91${digits}` : digits;

                                return (
                                    <tr 
                                        key={enquiryId}
                                        onClick={() => setSelectedEnquiry(item)}
                                        style={{
                                            borderBottom: '1px solid #f2ede4',
                                            cursor: 'pointer',
                                            transition: 'background 0.15s ease'
                                        }}
                                        onMouseEnter={e => (e.currentTarget.style.background = '#fffdfa')}
                                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                                        title="Click anywhere to view full details"
                                    >
                                        {/* 1. Name - Single Line */}
                                        <td style={{ padding: '15px 20px', whiteSpace: 'nowrap', fontWeight: 700, color: '#111111', width: '180px', minWidth: '180px' }}>
                                            {item.name}
                                        </td>

                                        {/* 2. Contact - Single Line */}
                                        <td style={{ padding: '15px 20px', whiteSpace: 'nowrap', width: '220px', minWidth: '220px' }}>
                                            {effectivePhone ? (
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: '#111' }}>
                                                    <span style={{ fontWeight: 600 }}>{effectivePhone}</span>
                                                    <a
                                                        href={`tel:${effectivePhone}`}
                                                        onClick={e => e.stopPropagation()}
                                                        title="Call client"
                                                        style={{ color: '#16a34a', display: 'inline-flex', padding: '2px' }}
                                                    >
                                                        <Phone size={14} />
                                                    </a>
                                                    {digits && (
                                                        <a
                                                            href={`https://wa.me/${waNumber}`}
                                                            onClick={e => e.stopPropagation()}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            title="Chat on WhatsApp"
                                                            style={{ color: '#25D366', display: 'inline-flex', padding: '2px' }}
                                                        >
                                                            <FaWhatsapp size={15} />
                                                        </a>
                                                    )}
                                                </div>
                                            ) : item.email ? (
                                                <a 
                                                    href={`mailto:${item.email}`}
                                                    onClick={e => e.stopPropagation()}
                                                    style={{ color: '#946200', textDecoration: 'none', fontSize: '0.88rem', fontWeight: 600 }}
                                                >
                                                    {item.email}
                                                </a>
                                            ) : (
                                                <span style={{ color: '#aaaaaa', fontSize: '0.82rem', fontStyle: 'italic' }}>
                                                    No contact number
                                                </span>
                                            )}
                                        </td>

                                        {/* 3. Service - Single Line */}
                                        <td 
                                            style={{ 
                                                padding: '15px 20px', 
                                                whiteSpace: 'nowrap', 
                                                overflow: 'hidden', 
                                                textOverflow: 'ellipsis', 
                                                width: '320px',
                                                minWidth: '320px',
                                                maxWidth: '320px',
                                                fontWeight: 600, 
                                                color: '#111111' 
                                            }}
                                            title={item.service || item.eventType || 'General Inquiry'}
                                        >
                                            {item.service || item.eventType || 'General Inquiry'}
                                        </td>

                                        {/* 4. Message & Details - Single Line */}
                                        <td 
                                            style={{ 
                                                padding: '15px 20px', 
                                                whiteSpace: 'nowrap', 
                                                overflow: 'hidden', 
                                                textOverflow: 'ellipsis', 
                                                width: '480px',
                                                minWidth: '480px',
                                                maxWidth: '480px',
                                                color: '#555555', 
                                                fontSize: '0.86rem' 
                                            }}
                                            title={item.message}
                                        >
                                            {item.message || 'No additional message'}
                                        </td>

                                        {/* 5. Date - Single Line */}
                                        <td style={{ padding: '15px 20px', whiteSpace: 'nowrap', color: '#666666', fontSize: '0.86rem', width: '120px', minWidth: '120px' }}>
                                            {item.date}
                                        </td>

                                        {/* 6. Status - PKC Brand Colors */}
                                        <td style={{ padding: '15px 20px', whiteSpace: 'nowrap', width: '130px', minWidth: '130px' }} onClick={e => e.stopPropagation()}>
                                            <select
                                                value={item.status || "New"}
                                                onChange={(e) => handleStatusChange(enquiryId, e.target.value)}
                                                disabled={updatingId === enquiryId}
                                                style={{
                                                    ...getStatusStyle(item.status || "New"),
                                                    padding: '5px 10px',
                                                    borderRadius: '6px',
                                                    fontWeight: 700,
                                                    fontSize: '0.8rem',
                                                    cursor: 'pointer',
                                                    outline: 'none'
                                                }}
                                            >
                                                <option value="New">New</option>
                                                <option value="Contacted">Contacted</option>
                                                <option value="Confirmed">Confirmed</option>
                                                <option value="Cancelled">Cancelled</option>
                                            </select>
                                        </td>

                                        {/* 7. Action - PKC Signature Yellow Button */}
                                        <td style={{ padding: '15px 20px', whiteSpace: 'nowrap', textAlign: 'center', width: '100px', minWidth: '100px' }}>
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedEnquiry(item);
                                                    }}
                                                    style={{
                                                        background: '#FCB318',
                                                        border: '1px solid #e09e10',
                                                        color: '#000000',
                                                        borderRadius: '20px',
                                                        padding: '6px 14px',
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '5px',
                                                        fontSize: '0.8rem',
                                                        fontWeight: 800,
                                                        boxShadow: '0 2px 6px rgba(252, 179, 24, 0.35)',
                                                        transition: 'all 0.15s ease'
                                                    }}
                                                    onMouseEnter={e => (e.currentTarget.style.background = '#e5a216')}
                                                    onMouseLeave={e => (e.currentTarget.style.background = '#FCB318')}
                                                    title="View Complete Enquiry Details"
                                                >
                                                    <Eye size={13} /> View
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDelete(enquiryId);
                                                    }}
                                                    style={{ 
                                                        background: 'none', 
                                                        border: 'none', 
                                                        cursor: 'pointer', 
                                                        padding: '5px', 
                                                        color: '#dc2626',
                                                        display: 'inline-flex',
                                                        alignItems: 'center'
                                                    }}
                                                    title="Delete Enquiry"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {loading && <p style={{ padding: '30px', textAlign: 'center', color: '#666' }}>Loading enquiries...</p>}
                    {!loading && enquiries.length === 0 && <p style={{ padding: '30px', textAlign: 'center', color: '#666' }}>No enquiries found.</p>}
                </div>
            </div>

            {/* FULL DETAILS MODAL - PKC Color Palette */}
            {selectedEnquiry && (
                <div 
                    style={{
                        position: 'fixed',
                        inset: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.65)',
                        backdropFilter: 'blur(3px)',
                        zIndex: 99999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px'
                    }}
                    onClick={() => setSelectedEnquiry(null)}
                >
                    <div 
                        style={{
                            background: '#ffffff',
                            borderRadius: '16px',
                            maxWidth: '740px',
                            width: '100%',
                            maxHeight: '90vh',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
                            overflow: 'hidden',
                            border: '2px solid #FCB318'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div style={{
                            padding: '20px 24px',
                            borderBottom: '2.5px solid #FCB318',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: '#fdfaf5'
                        }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#111111' }}>
                                    Enquiry Full Details
                                </h2>
                                <span style={{ fontSize: '0.82rem', color: '#666666' }}>
                                    Submitted on <strong>{selectedEnquiry.date || 'N/A'}</strong>
                                </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <select
                                    value={selectedEnquiry.status || "New"}
                                    onChange={(e) => handleStatusChange(selectedEnquiry.id || selectedEnquiry._id || '', e.target.value)}
                                    style={{
                                        ...getStatusStyle(selectedEnquiry.status || "New"),
                                        padding: '5px 12px',
                                        borderRadius: '6px',
                                        fontWeight: 800,
                                        fontSize: '0.82rem',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <option value="New">New</option>
                                    <option value="Contacted">Contacted</option>
                                    <option value="Confirmed">Confirmed</option>
                                    <option value="Cancelled">Cancelled</option>
                                </select>
                                <button
                                    onClick={() => setSelectedEnquiry(null)}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        cursor: 'pointer',
                                        color: '#111111',
                                        padding: '4px',
                                        display: 'inline-flex'
                                    }}
                                >
                                    <X size={22} />
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div style={{ padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {/* Client & Event Info Cards */}
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                                gap: '14px'
                            }}>
                                {/* Client Info Box */}
                                <div style={{
                                    background: '#fdfaf5',
                                    border: '1px solid rgba(252, 179, 24, 0.3)',
                                    borderRadius: '12px',
                                    padding: '16px'
                                }}>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#946200', letterSpacing: '0.06em' }}>
                                        Client Information
                                    </span>
                                    <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111111' }}>
                                            {selectedEnquiry.name}
                                        </div>
                                        {modalPhone && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <Phone size={14} color="#16a34a" />
                                                <span style={{ fontWeight: 700, color: '#111111', fontSize: '0.95rem' }}>{modalPhone}</span>
                                                {modalDigits && (
                                                    <a 
                                                        href={`https://wa.me/${modalWaNumber}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        style={{ 
                                                            display: 'inline-flex', 
                                                            alignItems: 'center', 
                                                            gap: '4px',
                                                            background: '#25D366', 
                                                            color: '#fff', 
                                                            padding: '3px 10px', 
                                                            borderRadius: '9999px',
                                                            fontSize: '0.74rem',
                                                            fontWeight: 700,
                                                            textDecoration: 'none'
                                                        }}
                                                    >
                                                        <FaWhatsapp size={12} /> WhatsApp
                                                    </a>
                                                )}
                                                <a 
                                                    href={`tel:${modalPhone}`}
                                                    style={{ 
                                                        display: 'inline-flex', 
                                                        alignItems: 'center', 
                                                        gap: '4px',
                                                        background: '#111111', 
                                                        color: '#FCB318', 
                                                        padding: '3px 10px', 
                                                        borderRadius: '9999px',
                                                        fontSize: '0.74rem',
                                                        fontWeight: 700,
                                                        textDecoration: 'none'
                                                    }}
                                                >
                                                    Call
                                                </a>
                                            </div>
                                        )}
                                        {selectedEnquiry.email && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem' }}>
                                                <Mail size={14} color="#946200" />
                                                <a href={`mailto:${selectedEnquiry.email}`} style={{ color: '#946200', textDecoration: 'none', fontWeight: 600 }}>
                                                    {selectedEnquiry.email}
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Event Requirements Box */}
                                <div style={{
                                    background: '#fdfaf5',
                                    border: '1px solid rgba(252, 179, 24, 0.3)',
                                    borderRadius: '12px',
                                    padding: '16px'
                                }}>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#946200', letterSpacing: '0.06em' }}>
                                        Event Requirements
                                    </span>
                                    <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111111' }}>
                                            {selectedEnquiry.service || selectedEnquiry.eventType || 'General Inquiry'}
                                        </div>
                                        {selectedEnquiry.eventDate && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#333333' }}>
                                                <Calendar size={14} color="#FCB318" />
                                                <span>Workdate: <strong>{selectedEnquiry.eventDate}</strong></span>
                                            </div>
                                        )}
                                        {selectedEnquiry.guestCount && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#333333' }}>
                                                <Users size={14} color="#FCB318" />
                                                <span>Guest Count: <strong>{selectedEnquiry.guestCount} Pax</strong></span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Complete Message & Menu Details Box */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <span style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', color: '#111111', letterSpacing: '0.05em' }}>
                                        Complete Message & Selected Menu
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleCopyDetails(selectedEnquiry.message || '')}
                                        style={{
                                            background: '#FCB318',
                                            border: 'none',
                                            borderRadius: '6px',
                                            padding: '4px 12px',
                                            cursor: 'pointer',
                                            fontSize: '0.76rem',
                                            fontWeight: 800,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '5px',
                                            color: '#000000',
                                            boxShadow: '0 2px 6px rgba(252, 179, 24, 0.3)'
                                        }}
                                    >
                                        <Copy size={12} /> {copyStatus}
                                    </button>
                                </div>

                                <div style={{
                                    background: '#fdfaf5',
                                    border: '1.5px solid rgba(252, 179, 24, 0.35)',
                                    borderRadius: '10px',
                                    padding: '16px',
                                    fontSize: '0.88rem',
                                    lineHeight: 1.6,
                                    color: '#111111',
                                    whiteSpace: 'pre-wrap',
                                    wordBreak: 'break-word',
                                    maxHeight: '340px',
                                    overflowY: 'auto'
                                }}>
                                    {selectedEnquiry.message || 'No additional message provided.'}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div style={{
                            padding: '16px 24px',
                            borderTop: '1px solid #f0ede6',
                            background: '#fdfaf5',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '10px'
                        }}>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                {modalDigits && (
                                    <a
                                        href={`https://wa.me/${modalWaNumber}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                            background: '#25D366',
                                            color: '#ffffff',
                                            padding: '8px 16px',
                                            borderRadius: '30px',
                                            fontSize: '0.85rem',
                                            fontWeight: 700,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            textDecoration: 'none'
                                        }}
                                    >
                                        <FaWhatsapp size={16} /> WhatsApp Client
                                    </a>
                                )}
                                {modalPhone && (
                                    <a
                                        href={`tel:${modalPhone}`}
                                        style={{
                                            background: '#111111',
                                            color: '#FCB318',
                                            padding: '8px 16px',
                                            borderRadius: '30px',
                                            fontSize: '0.85rem',
                                            fontWeight: 700,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            textDecoration: 'none'
                                        }}
                                    >
                                        <Phone size={15} /> Call Client
                                    </a>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedEnquiry(null)}
                                style={{
                                    background: '#e5e0d8',
                                    color: '#111111',
                                    border: 'none',
                                    borderRadius: '30px',
                                    padding: '8px 20px',
                                    fontSize: '0.85rem',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                }}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
