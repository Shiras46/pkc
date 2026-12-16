"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { 
    RefreshCw, Trash2, Phone, Eye, X, Copy, Check, 
    Calendar, Users, Mail, MapPin, ChevronLeft, ChevronRight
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
    assignedTo?: string;
    createdAt?: string;
}

const ASSIGNED_PERSONS = [
    "Sarath",
    "Smishad",
    "Hari",
    "Abhay",
    "Soorya",
    "Vineetha",
    "Gopika"
];

export default function EnquiriesPage() {
    const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
    const [copyStatus, setCopyStatus] = useState("Copy Menu");

    const tableRef = useRef<HTMLDivElement>(null);
    const modalOverlayRef = useRef<HTMLDivElement>(null);
    const modalDialogRef = useRef<HTMLDivElement>(null);
    const modalScrollRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const checkScroll = useCallback(() => {
        if (!tableRef.current) return;
        const { scrollLeft, scrollWidth, clientWidth } = tableRef.current;
        setCanScrollLeft(scrollLeft > 5);
        setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
    }, []);

    const scrollTable = (direction: 'left' | 'right') => {
        if (!tableRef.current) return;
        const offset = direction === 'left' ? -350 : 350;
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

    // Ensure table scroll starts at 0 (left-aligned) & monitor scroll position
    useEffect(() => {
        const el = tableRef.current;
        if (el) {
            el.scrollLeft = 0;
            checkScroll();
            el.addEventListener('scroll', checkScroll, { passive: true });
            window.addEventListener('resize', checkScroll);
            return () => {
                el.removeEventListener('scroll', checkScroll);
                window.removeEventListener('resize', checkScroll);
            };
        }
    }, [checkScroll, enquiries]);

    // Handle modal scrolling (mouse wheel anywhere inside modal, trackpad gestures, keyboard)
    useEffect(() => {
        if (!selectedEnquiry) return;

        // Prevent background body from scrolling while modal is active
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const overlay = modalOverlayRef.current;
        const dialog = modalDialogRef.current;
        const scrollBody = modalScrollRef.current;

        // Focus scroll body so Up/Down arrow and PageUp/PageDown keys scroll immediately
        if (scrollBody) {
            scrollBody.focus({ preventScroll: true });
        }

        const handleWheel = (e: WheelEvent) => {
            if (!scrollBody) return;
            if (Math.abs(e.deltaY) > 0) {
                e.preventDefault();
                e.stopPropagation();
                const delta = e.deltaMode === 1 
                    ? e.deltaY * 36 
                    : e.deltaMode === 2 
                    ? e.deltaY * scrollBody.clientHeight 
                    : e.deltaY;
                scrollBody.scrollTop += delta;
            }
        };

        if (dialog) {
            dialog.addEventListener('wheel', handleWheel, { passive: false });
        }
        if (overlay) {
            overlay.addEventListener('wheel', handleWheel, { passive: false });
        }

        return () => {
            document.body.style.overflow = originalOverflow;
            if (dialog) {
                dialog.removeEventListener('wheel', handleWheel);
            }
            if (overlay) {
                overlay.removeEventListener('wheel', handleWheel);
            }
        };
    }, [selectedEnquiry]);

    const handleEnquiryFieldUpdate = async (
        id: string,
        field: "status" | "assignedTo",
        newValue: string
    ) => {
        setUpdatingId(id);
        try {
            const res = await fetch("/api/admin/enquiries", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, [field]: newValue })
            });
            if (res.ok) {
                setEnquiries(prev =>
                    prev.map(item =>
                        (item.id === id || item._id === id)
                            ? { ...item, [field]: newValue }
                            : item
                    )
                );
                if (selectedEnquiry && (selectedEnquiry.id === id || selectedEnquiry._id === id)) {
                    setSelectedEnquiry(prev => prev ? { ...prev, [field]: newValue } : null);
                }
            }
        } catch (e) {
            console.error(`Failed to update ${field}`, e);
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

    const getAssignedStyle = (assignedTo?: string) => {
        if (assignedTo && assignedTo.trim()) {
            return { background: "#fff9e6", color: "#946200", border: "1.5px solid #FCB318" };
        }
        return { background: "#f8fafc", color: "#64748b", border: "1.5px solid #cbd5e1" };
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
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
            {/* Custom Scrollbar & Table Responsive Styles */}
            <style jsx global>{`
                .enquiries-table-wrapper {
                    scrollbar-width: thin;
                    scrollbar-color: #FCB318 #fdfaf5;
                }
                .enquiries-table-wrapper::-webkit-scrollbar {
                    height: 8px;
                }
                .enquiries-table-wrapper::-webkit-scrollbar-track {
                    background: #fdfaf5;
                    border-radius: 6px;
                }
                .enquiries-table-wrapper::-webkit-scrollbar-thumb {
                    background: #FCB318;
                    border-radius: 6px;
                }
                .enquiries-table-wrapper::-webkit-scrollbar-thumb:hover {
                    background: #e09e10;
                }
                .enquiries-table {
                    width: 100%;
                    border-collapse: collapse;
                    text-align: left;
                    table-layout: fixed;
                }
                @media (max-width: 1024px) {
                    .enquiries-table {
                        min-width: 980px;
                        table-layout: auto;
                    }
                }

                /* Modal Unified Scrollbar */
                .modal-scroll-body {
                    scrollbar-width: thin;
                    scrollbar-color: #FCB318 #fdfaf5;
                }
                .modal-scroll-body::-webkit-scrollbar {
                    width: 8px;
                }
                .modal-scroll-body::-webkit-scrollbar-track {
                    background: #fdfaf5;
                    border-radius: 6px;
                }
                .modal-scroll-body::-webkit-scrollbar-thumb {
                    background: #FCB318;
                    border-radius: 6px;
                }
                .modal-scroll-body::-webkit-scrollbar-thumb:hover {
                    background: #e09e10;
                }
            `}</style>

            {/* Header with PKC Brand Yellow Button, Scroll Controls & Badge */}
            <div className={styles.header} style={{ marginBottom: '22px' }}>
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

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {(canScrollLeft || canScrollRight) && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <button
                                type="button"
                                onClick={() => scrollTable('left')}
                                disabled={!canScrollLeft}
                                style={{
                                    background: canScrollLeft ? '#FCB318' : '#f5efe4',
                                    color: canScrollLeft ? '#000000' : '#b5ad9e',
                                    border: 'none',
                                    borderRadius: '20px',
                                    padding: '8px 14px',
                                    fontWeight: 800,
                                    fontSize: '0.8rem',
                                    cursor: canScrollLeft ? 'pointer' : 'default',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    boxShadow: canScrollLeft ? '0 2px 6px rgba(252, 179, 24, 0.3)' : 'none',
                                    transition: 'all 0.15s ease'
                                }}
                                title="Scroll table left"
                            >
                                <ChevronLeft size={15} /> Left
                            </button>
                            <button
                                type="button"
                                onClick={() => scrollTable('right')}
                                disabled={!canScrollRight}
                                style={{
                                    background: canScrollRight ? '#FCB318' : '#f5efe4',
                                    color: canScrollRight ? '#000000' : '#b5ad9e',
                                    border: 'none',
                                    borderRadius: '20px',
                                    padding: '8px 14px',
                                    fontWeight: 800,
                                    fontSize: '0.8rem',
                                    cursor: canScrollRight ? 'pointer' : 'default',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    boxShadow: canScrollRight ? '0 2px 6px rgba(252, 179, 24, 0.3)' : 'none',
                                    transition: 'all 0.15s ease'
                                }}
                                title="Scroll table right"
                            >
                                Right <ChevronRight size={15} />
                            </button>
                        </div>
                    )}

                    <button
                        onClick={loadEnquiries}
                        style={{ 
                            background: '#FCB318', 
                            color: '#000000', 
                            border: 'none', 
                            borderRadius: '30px',
                            padding: '10px 24px',
                            fontWeight: 800,
                            fontSize: '0.88rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            boxShadow: '0 4px 14px rgba(252, 179, 24, 0.35)',
                            transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#e5a216')}
                        onMouseLeave={e => (e.currentTarget.style.background = '#FCB318')}
                        title="Refresh enquiries"
                    >
                        <RefreshCw size={15} className={loading ? styles.rotating : ''} />
                        Refresh
                    </button>
                </div>
            </div>

            {/* Full-Screen Table Container (Fits screen 100%, scrolls smoothly on small screens) */}
            <div 
                ref={tableRef}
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
                <table className="enquiries-table">
                    <thead>
                        <tr style={{ background: '#fdfaf5', borderBottom: '2.5px solid #FCB318' }}>
                            <th style={{ padding: '14px 12px', fontSize: '0.8rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', width: '12%' }}>Name</th>
                            <th style={{ padding: '14px 10px', fontSize: '0.8rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', width: '15%' }}>Contact</th>
                            <th style={{ padding: '14px 10px', fontSize: '0.8rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', width: '17%' }}>Service</th>
                            <th style={{ padding: '14px 10px', fontSize: '0.8rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', width: '19%' }}>Message & Details</th>
                            <th style={{ padding: '14px 8px', fontSize: '0.8rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', width: '9%' }}>Date</th>
                            <th style={{ padding: '14px 6px', fontSize: '0.8rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', width: '10%', textAlign: 'center' }}>Assigned</th>
                            <th style={{ padding: '14px 6px', fontSize: '0.8rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', width: '9%', textAlign: 'center' }}>Status</th>
                            <th style={{ padding: '14px 6px', fontSize: '0.8rem', fontWeight: 800, color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', width: '9%', textAlign: 'center' }}>Action</th>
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
                                    title="Click anywhere to view complete details"
                                >
                                    {/* 1. Name */}
                                    <td 
                                        style={{ 
                                            padding: '13px 12px', 
                                            whiteSpace: 'nowrap', 
                                            fontWeight: 700, 
                                            color: '#111111', 
                                            overflow: 'hidden', 
                                            textOverflow: 'ellipsis' 
                                        }}
                                        title={item.name}
                                    >
                                        {item.name}
                                    </td>

                                    {/* 2. Contact */}
                                    <td style={{ padding: '13px 10px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {effectivePhone ? (
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.86rem', color: '#111' }}>
                                                <span style={{ fontWeight: 600 }}>{effectivePhone}</span>
                                                <a
                                                    href={`tel:${effectivePhone}`}
                                                    onClick={e => e.stopPropagation()}
                                                    title="Call client"
                                                    style={{ color: '#16a34a', display: 'inline-flex', padding: '2px' }}
                                                >
                                                    <Phone size={13} />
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
                                                        <FaWhatsapp size={14} />
                                                    </a>
                                                )}
                                            </div>
                                        ) : item.email ? (
                                            <a 
                                                href={`mailto:${item.email}`}
                                                onClick={e => e.stopPropagation()}
                                                style={{ color: '#946200', textDecoration: 'none', fontSize: '0.84rem', fontWeight: 600, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                                title={item.email}
                                            >
                                                {item.email}
                                            </a>
                                        ) : (
                                            <span style={{ color: '#aaaaaa', fontSize: '0.82rem', fontStyle: 'italic' }}>
                                                No contact
                                            </span>
                                        )}
                                    </td>

                                    {/* 3. Service */}
                                    <td 
                                        style={{ 
                                            padding: '13px 10px', 
                                            whiteSpace: 'nowrap', 
                                            overflow: 'hidden', 
                                            textOverflow: 'ellipsis', 
                                            fontWeight: 600, 
                                            color: '#111111',
                                            fontSize: '0.86rem' 
                                        }}
                                        title={item.service || item.eventType || 'General Inquiry'}
                                    >
                                        {item.service || item.eventType || 'General Inquiry'}
                                    </td>

                                    {/* 4. Message & Details */}
                                    <td 
                                        style={{ 
                                            padding: '13px 10px', 
                                            whiteSpace: 'nowrap', 
                                            overflow: 'hidden', 
                                            textOverflow: 'ellipsis', 
                                            color: '#555555', 
                                            fontSize: '0.84rem' 
                                        }}
                                        title={item.message}
                                    >
                                        {item.message || 'No additional message'}
                                    </td>

                                    {/* 5. Date */}
                                    <td 
                                        style={{ 
                                            padding: '13px 8px', 
                                            whiteSpace: 'nowrap', 
                                            overflow: 'hidden', 
                                            textOverflow: 'ellipsis', 
                                            color: '#666666', 
                                            fontSize: '0.84rem' 
                                        }}
                                        title={item.date}
                                    >
                                        {item.date}
                                    </td>

                                    {/* 6. Assigned Person */}
                                    <td style={{ padding: '13px 6px', whiteSpace: 'nowrap', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                                        <select
                                            aria-label={`Assign enquiry ${item.name} to a team member`}
                                            value={item.assignedTo || ""}
                                            onChange={(e) => handleEnquiryFieldUpdate(enquiryId, "assignedTo", e.target.value)}
                                            disabled={updatingId === enquiryId}
                                            style={{
                                                ...getAssignedStyle(item.assignedTo),
                                                padding: '4px 6px',
                                                borderRadius: '6px',
                                                fontWeight: 700,
                                                fontSize: '0.76rem',
                                                cursor: 'pointer',
                                                outline: 'none',
                                                maxWidth: '100%',
                                                boxSizing: 'border-box'
                                            }}
                                        >
                                            <option value="">Select Person</option>
                                            {ASSIGNED_PERSONS.map(person => (
                                                <option key={person} value={person}>
                                                    {person}
                                                </option>
                                            ))}
                                        </select>
                                    </td>

                                    {/* 7. Status */}
                                    <td style={{ padding: '13px 6px', whiteSpace: 'nowrap', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                                        <select
                                            aria-label={`Status for ${item.name}`}
                                            value={item.status || "New"}
                                            onChange={(e) => handleEnquiryFieldUpdate(enquiryId, "status", e.target.value)}
                                            disabled={updatingId === enquiryId}
                                            style={{
                                                ...getStatusStyle(item.status || "New"),
                                                padding: '4px 6px',
                                                borderRadius: '6px',
                                                fontWeight: 700,
                                                fontSize: '0.76rem',
                                                cursor: 'pointer',
                                                outline: 'none',
                                                maxWidth: '100%',
                                                boxSizing: 'border-box'
                                            }}
                                        >
                                            <option value="New">New</option>
                                            <option value="Contacted">Contacted</option>
                                            <option value="Confirmed">Confirmed</option>
                                            <option value="Cancelled">Cancelled</option>
                                        </select>
                                    </td>

                                    {/* 8. Action */}
                                    <td style={{ padding: '13px 6px', whiteSpace: 'nowrap', textAlign: 'center' }}>
                                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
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
                                                    borderRadius: '16px',
                                                    padding: '4px 10px',
                                                    cursor: 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '3px',
                                                    fontSize: '0.76rem',
                                                    fontWeight: 800,
                                                    boxShadow: '0 2px 5px rgba(252, 179, 24, 0.3)',
                                                    transition: 'all 0.15s ease'
                                                }}
                                                onMouseEnter={e => (e.currentTarget.style.background = '#e5a216')}
                                                onMouseLeave={e => (e.currentTarget.style.background = '#FCB318')}
                                                title="View Complete Enquiry Details"
                                            >
                                                <Eye size={12} /> View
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
                                                    padding: '3px', 
                                                    color: '#dc2626',
                                                    display: 'inline-flex',
                                                    alignItems: 'center'
                                                }}
                                                title="Delete Enquiry"
                                            >
                                                <Trash2 size={14} />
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

            {/* FULL DETAILS MODAL - PKC Color Palette */}
            {selectedEnquiry && (
                <div 
                    ref={modalOverlayRef}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.7)',
                        backdropFilter: 'blur(4px)',
                        zIndex: 99999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px'
                    }}
                    onClick={() => setSelectedEnquiry(null)}
                >
                    <div 
                        ref={modalDialogRef}
                        style={{
                            background: '#ffffff',
                            borderRadius: '16px',
                            maxWidth: '780px',
                            width: '100%',
                            height: '88vh',
                            maxHeight: '88vh',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.4)',
                            border: '2.5px solid #FCB318',
                            overflow: 'hidden',
                            position: 'relative'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* 1. Modal Header - Always fixed at top */}
                        <div style={{
                            flexShrink: 0,
                            padding: '16px 22px',
                            borderBottom: '2.5px solid #FCB318',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: '#fdfaf5'
                        }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#111111' }}>
                                    Enquiry Full Details
                                </h2>
                                <span style={{ fontSize: '0.82rem', color: '#666666' }}>
                                    Submitted on <strong>{selectedEnquiry.date || 'N/A'}</strong>
                                </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                <select
                                    aria-label="Assigned Person"
                                    value={selectedEnquiry.assignedTo || ""}
                                    onChange={(e) => handleEnquiryFieldUpdate(selectedEnquiry.id || selectedEnquiry._id || '', "assignedTo", e.target.value)}
                                    style={{
                                        ...getAssignedStyle(selectedEnquiry.assignedTo),
                                        padding: '5px 10px',
                                        borderRadius: '6px',
                                        fontWeight: 800,
                                        fontSize: '0.82rem',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <option value="">Assign Person</option>
                                    {ASSIGNED_PERSONS.map(person => (
                                        <option key={person} value={person}>
                                            {person}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    aria-label="Enquiry Status"
                                    value={selectedEnquiry.status || "New"}
                                    onChange={(e) => handleEnquiryFieldUpdate(selectedEnquiry.id || selectedEnquiry._id || '', "status", e.target.value)}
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

                        {/* 2. Modal Body - Single Smooth Scroll Container */}
                        <div 
                            ref={modalScrollRef}
                            tabIndex={0}
                            className="modal-scroll-body"
                            style={{ 
                                flex: 1,
                                minHeight: 0,
                                overflowY: 'auto', 
                                overscrollBehavior: 'contain',
                                WebkitOverflowScrolling: 'touch',
                                outline: 'none',
                                padding: '20px 22px 60px 22px', 
                                display: 'flex', 
                                flexDirection: 'column', 
                                gap: '18px'
                            }}
                        >
                            {/* Client & Event Info Cards */}
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                                gap: '12px'
                            }}>
                                {/* Client Info Box */}
                                <div style={{
                                    background: '#fdfaf5',
                                    border: '1px solid rgba(252, 179, 24, 0.3)',
                                    borderRadius: '12px',
                                    padding: '14px 16px'
                                }}>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#946200', letterSpacing: '0.06em' }}>
                                        Client Information
                                    </span>
                                    <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111111' }}>
                                            {selectedEnquiry.name}
                                        </div>
                                        {modalPhone && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <Phone size={14} color="#16a34a" />
                                                <span style={{ fontWeight: 700, color: '#111111', fontSize: '0.92rem' }}>{modalPhone}</span>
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
                                                            padding: '2px 8px', 
                                                            borderRadius: '9999px',
                                                            fontSize: '0.72rem',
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
                                                        padding: '2px 8px', 
                                                        borderRadius: '9999px',
                                                        fontSize: '0.72rem',
                                                        fontWeight: 700,
                                                        textDecoration: 'none'
                                                    }}
                                                >
                                                    Call
                                                </a>
                                            </div>
                                        )}
                                        {selectedEnquiry.email && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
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
                                    padding: '14px 16px'
                                }}>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#946200', letterSpacing: '0.06em' }}>
                                        Event Requirements
                                    </span>
                                    <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111111' }}>
                                            {selectedEnquiry.service || selectedEnquiry.eventType || 'General Inquiry'}
                                        </div>
                                        {selectedEnquiry.eventDate && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#333333' }}>
                                                <Calendar size={14} color="#FCB318" />
                                                <span>Workdate: <strong>{selectedEnquiry.eventDate}</strong></span>
                                            </div>
                                        )}
                                        {selectedEnquiry.guestCount && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#333333' }}>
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
                                    padding: '18px 20px',
                                    fontSize: '0.9rem',
                                    lineHeight: 1.65,
                                    color: '#111111',
                                    whiteSpace: 'pre-wrap',
                                    wordBreak: 'break-word',
                                    marginBottom: '10px'
                                }}>
                                    {selectedEnquiry.message || 'No additional message provided.'}
                                </div>
                            </div>
                        </div>

                        {/* 3. Modal Footer - Always fixed at bottom */}
                        <div style={{
                            flexShrink: 0,
                            padding: '14px 22px',
                            borderTop: '1.5px solid #f0ede6',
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
                                            padding: '7px 16px',
                                            borderRadius: '30px',
                                            fontSize: '0.84rem',
                                            fontWeight: 700,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            textDecoration: 'none'
                                        }}
                                    >
                                        <FaWhatsapp size={15} /> WhatsApp Client
                                    </a>
                                )}
                                {modalPhone && (
                                    <a
                                        href={`tel:${modalPhone}`}
                                        style={{
                                            background: '#111111',
                                            color: '#FCB318',
                                            padding: '7px 16px',
                                            borderRadius: '30px',
                                            fontSize: '0.84rem',
                                            fontWeight: 700,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            textDecoration: 'none'
                                        }}
                                    >
                                        <Phone size={14} /> Call Client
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
                                    padding: '7px 20px',
                                    fontSize: '0.84rem',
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
