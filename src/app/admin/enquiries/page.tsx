"use client";

import { useEffect, useState, useCallback } from "react";
import { 
    RefreshCw, Trash2, Phone, Eye, X, Copy, Check, 
    Calendar, Users, Mail, MapPin, MessageSquare 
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
    const [copyStatus, setCopyStatus] = useState("Copy Text");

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

    const getStatusStyle = (status: string) => {
        const s = (status || "").toLowerCase();
        if (s === "new") {
            return { background: "#E3F2FD", color: "#1976D2", border: "1px solid #BBDEFB" };
        }
        if (s === "contacted") {
            return { background: "#FFF3E0", color: "#E65100", border: "1px solid #FFE0B2" };
        }
        if (s === "confirmed") {
            return { background: "#E8F5E9", color: "#2E7D32", border: "1px solid #C8E6C9" };
        }
        if (s === "cancelled") {
            return { background: "#FFEBEE", color: "#C62828", border: "1px solid #FFCDD2" };
        }
        return { background: "#F5F5F5", color: "#616161", border: "1px solid #E0E0E0" };
    };

    const handleCopyDetails = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopyStatus("Copied!");
        } catch {
            setCopyStatus("Copy failed");
        }
        setTimeout(() => setCopyStatus("Copy Text"), 2000);
    };

    // Calculate phone for modal if active
    const modalPhone = selectedEnquiry ? extractEffectivePhone(selectedEnquiry.phone, selectedEnquiry.message) : '';
    const modalDigits = cleanPhoneNumber(modalPhone);
    const modalWaNumber = modalDigits.length === 10 ? `91${modalDigits}` : modalDigits;

    return (
        <div>
            <div className={styles.header}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <h1 style={{ fontSize: '2rem', fontWeight: 700, margin: 0 }}>Enquiries</h1>
                    <span style={{
                        background: '#F3E5F5',
                        color: '#7B1FA2',
                        fontWeight: 700,
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '0.85rem'
                    }}>
                        {enquiries.length} Total
                    </span>
                </div>
                <button
                    onClick={loadEnquiries}
                    className={styles.addBtn}
                    style={{ background: '#f5f5f5', color: '#333', border: '1px solid #ddd', cursor: 'pointer' }}
                    title="Refresh enquiries"
                >
                    <RefreshCw size={16} className={loading ? styles.rotating : ''} />
                    Refresh
                </button>
            </div>

            <div className={styles.tableWrapper}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th style={{ width: '13%' }}>Name</th>
                            <th style={{ width: '16%' }}>Contact</th>
                            <th style={{ width: '22%' }}>Service</th>
                            <th style={{ width: '28%' }}>Message & Details</th>
                            <th style={{ width: '9%' }}>Date</th>
                            <th style={{ width: '8%' }}>Status</th>
                            <th style={{ width: '4%' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {enquiries.map((item) => {
                            const enquiryId = item.id || item._id || '';
                            const effectivePhone = extractEffectivePhone(item.phone, item.message);
                            const digits = cleanPhoneNumber(effectivePhone);
                            const waNumber = digits.length === 10 ? `91${digits}` : digits;

                            return (
                                <tr key={enquiryId}>
                                    <td style={{ fontWeight: 600, color: '#111' }}>
                                        {item.name}
                                    </td>
                                    <td>
                                        {item.email && (
                                            <div>
                                                <a href={`mailto:${item.email}`} style={{ color: '#1976D2', textDecoration: 'none' }}>
                                                    {item.email}
                                                </a>
                                            </div>
                                        )}
                                        {effectivePhone ? (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', fontSize: '0.9em', color: '#333' }}>
                                                <span style={{ fontWeight: 500 }}>{effectivePhone}</span>
                                                <a
                                                    href={`tel:${effectivePhone}`}
                                                    title="Call client"
                                                    style={{ color: '#2E7D32', display: 'inline-flex' }}
                                                >
                                                    <Phone size={14} />
                                                </a>
                                                {digits && (
                                                    <a
                                                        href={`https://wa.me/${waNumber}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        title="Chat on WhatsApp"
                                                        style={{ color: '#25D366', display: 'inline-flex' }}
                                                    >
                                                        <FaWhatsapp size={14} />
                                                    </a>
                                                )}
                                            </div>
                                        ) : (
                                            !item.email && (
                                                <span style={{ color: '#999', fontSize: '0.82rem', fontStyle: 'italic' }}>
                                                    No contact number
                                                </span>
                                            )
                                        )}
                                    </td>

                                    {/* Service Column — wrapped to avoid abrupt truncation */}
                                    <td style={{ whiteSpace: 'normal', minWidth: '180px', maxWidth: '280px', lineHeight: 1.45 }}>
                                        <div style={{ fontWeight: 600, color: '#1a202c' }}>
                                            {item.service || item.eventType || 'General Inquiry'}
                                        </div>
                                        {(item.eventDate || item.guestCount) && (
                                            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '3px', display: 'flex', gap: '8px' }}>
                                                {item.guestCount ? <span>👥 {item.guestCount} Pax</span> : null}
                                                {item.eventDate ? <span>📅 {item.eventDate}</span> : null}
                                            </div>
                                        )}
                                    </td>

                                    {/* Message Column — 2-line preview + Click to view full details */}
                                    <td style={{ whiteSpace: 'normal', minWidth: '220px', maxWidth: '320px' }}>
                                        <div style={{
                                            display: '-webkit-box',
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: 'vertical',
                                            overflow: 'hidden',
                                            fontSize: '0.85rem',
                                            color: '#475569',
                                            lineHeight: 1.45
                                        }}>
                                            {item.message || 'No additional message'}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedEnquiry(item)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: '#2563eb',
                                                fontSize: '0.78rem',
                                                fontWeight: 700,
                                                cursor: 'pointer',
                                                padding: '3px 0 0 0',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '4px'
                                            }}
                                        >
                                            <Eye size={12} /> View Full Details
                                        </button>
                                    </td>

                                    <td style={{ whiteSpace: 'nowrap', color: '#64748b', fontSize: '0.88rem' }}>
                                        {item.date}
                                    </td>

                                    <td>
                                        <select
                                            value={item.status || "New"}
                                            onChange={(e) => handleStatusChange(enquiryId, e.target.value)}
                                            disabled={updatingId === enquiryId}
                                            style={{
                                                ...getStatusStyle(item.status || "New"),
                                                padding: '4px 8px',
                                                borderRadius: '6px',
                                                fontWeight: 600,
                                                fontSize: '0.82rem',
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

                                    <td style={{ whiteSpace: 'nowrap' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedEnquiry(item)}
                                                style={{
                                                    background: '#EFF6FF',
                                                    border: '1px solid #BFDBFE',
                                                    color: '#1D4ED8',
                                                    borderRadius: '6px',
                                                    padding: '5px 8px',
                                                    cursor: 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    fontSize: '0.78rem',
                                                    fontWeight: 600
                                                }}
                                                title="View Full Details"
                                            >
                                                <Eye size={13} /> View
                                            </button>
                                            <button
                                                onClick={() => handleDelete(enquiryId)}
                                                className={styles.deleteBtn}
                                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '5px', color: '#dc2626' }}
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
                {loading && <p className={styles.loading}>Loading enquiries...</p>}
                {!loading && enquiries.length === 0 && <p className={styles.loading}>No enquiries found.</p>}
            </div>

            {/* FULL DETAILS MODAL */}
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
                            maxWidth: '720px',
                            width: '100%',
                            maxHeight: '90vh',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                            overflow: 'hidden'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div style={{
                            padding: '20px 24px',
                            borderBottom: '1px solid #e2e8f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: '#f8fafc'
                        }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>
                                    Enquiry Full Details
                                </h2>
                                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                    Submitted on {selectedEnquiry.date || 'N/A'}
                                </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <select
                                    value={selectedEnquiry.status || "New"}
                                    onChange={(e) => handleStatusChange(selectedEnquiry.id || selectedEnquiry._id || '', e.target.value)}
                                    style={{
                                        ...getStatusStyle(selectedEnquiry.status || "New"),
                                        padding: '4px 10px',
                                        borderRadius: '6px',
                                        fontWeight: 600,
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
                                        color: '#64748b',
                                        padding: '4px',
                                        borderRadius: '6px'
                                    }}
                                >
                                    <X size={20} />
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
                                    background: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '12px',
                                    padding: '16px'
                                }}>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em' }}>
                                        Client Information
                                    </span>
                                    <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                                            {selectedEnquiry.name}
                                        </div>
                                        {modalPhone && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Phone size={14} color="#16a34a" />
                                                <span style={{ fontWeight: 600, color: '#334155', fontSize: '0.92rem' }}>{modalPhone}</span>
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
                                                        background: '#16a34a', 
                                                        color: '#fff', 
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
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem' }}>
                                                <Mail size={14} color="#2563eb" />
                                                <a href={`mailto:${selectedEnquiry.email}`} style={{ color: '#2563eb', textDecoration: 'none' }}>
                                                    {selectedEnquiry.email}
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Event Info Box */}
                                <div style={{
                                    background: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '12px',
                                    padding: '16px'
                                }}>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em' }}>
                                        Event Requirements
                                    </span>
                                    <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>
                                            {selectedEnquiry.service || selectedEnquiry.eventType || 'General Inquiry'}
                                        </div>
                                        {selectedEnquiry.eventDate && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#334155' }}>
                                                <Calendar size={14} color="#f59e0b" />
                                                <span>Workdate: <strong>{selectedEnquiry.eventDate}</strong></span>
                                            </div>
                                        )}
                                        {selectedEnquiry.guestCount && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#334155' }}>
                                                <Users size={14} color="#8b5cf6" />
                                                <span>Guest Count: <strong>{selectedEnquiry.guestCount} Pax</strong></span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Full Menu & Message Box */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: '#475569', letterSpacing: '0.05em' }}>
                                        Complete Message & Menu Selection
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleCopyDetails(selectedEnquiry.message || '')}
                                        style={{
                                            background: '#f1f5f9',
                                            border: '1px solid #cbd5e1',
                                            borderRadius: '6px',
                                            padding: '4px 10px',
                                            cursor: 'pointer',
                                            fontSize: '0.76rem',
                                            fontWeight: 600,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '5px',
                                            color: '#334155'
                                        }}
                                    >
                                        <Copy size={12} /> {copyStatus}
                                    </button>
                                </div>

                                <div style={{
                                    background: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '10px',
                                    padding: '16px',
                                    fontSize: '0.88rem',
                                    lineHeight: 1.6,
                                    color: '#1e293b',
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
                            borderTop: '1px solid #e2e8f0',
                            background: '#f8fafc',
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
                                            borderRadius: '8px',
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
                                            background: '#16a34a',
                                            color: '#ffffff',
                                            padding: '8px 16px',
                                            borderRadius: '8px',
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
                                    background: '#e2e8f0',
                                    color: '#334155',
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '8px 18px',
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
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
