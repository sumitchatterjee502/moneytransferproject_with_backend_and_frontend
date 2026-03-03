"use client";

import React, { useCallback, useEffect, useState, useMemo } from "react";
import {
    fetchTransactionNotes,
    transactionUpdateNotes,
    type TransactionNote,
} from "@/lib/api/admin/transaction";

export type TransactionTypeApi =
    | "AIRTIME_ELECTRICITY"
    | "SEND_MONEY"
    | (string & {}); // allow future types

export type TransactionTypeInput =
    | TransactionTypeApi
    | number
    | undefined; // accept 1/2 numeric too

function normalizeTxnType(type: TransactionTypeInput): TransactionTypeApi {
    // If user passes number: 1/2 => AIRTIME_ELECTRICITY; else SEND_MONEY
    if (type === 1 || type === 2) return "AIRTIME_ELECTRICITY";
    if (!type) return "SEND_MONEY";
    return (String(type).toUpperCase() as TransactionTypeApi);
}

export type NotesTrailModalProps = {
    /** Control visibility */
    open: boolean;
    /** Session token */
    token: string;
    /** Transaction id (string or number) */
    transactionId: number | string;
    /** Transaction type: accepts 1/2 or a string like "AIRTIME_ELECTRICITY" / "SEND_MONEY" */
    transactionType?: TransactionTypeInput;
    addNote?: (token: string, id: number | string, note: string) => Promise<void>;
    /** Callbacks */
    onClose: () => void;
    onNoteAdded?: () => Promise<void> | void;

    /** UI options */
    title?: string;
    widthClass?: string;   // e.g., "max-w-2xl"
    heightClass?: string;  // e.g., "h-[80%]"
    closeOnOverlay?: boolean; // default true
    showCount?: boolean;   // default true
};

const NotesTrailModal: React.FC<NotesTrailModalProps> = ({
    open,
    token,
    transactionId,
    transactionType,
    onClose,
    onNoteAdded,
    addNote,
    title = "Notes Trail",
    widthClass = "max-w-2xl",
    heightClass = "h-[80%]",
    closeOnOverlay = true,
    showCount = true,
}) => {
    const [loading, setLoading] = useState(true);
    const [notes, setNotes] = useState<TransactionNote[]>([]);
    const [newNote, setNewNote] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const txnIdNumber = useMemo(() => {
        const n = typeof transactionId === "string" ? Number(transactionId) : transactionId;
        return Number.isFinite(n) ? n : undefined;
    }, [transactionId]);

    // lock scroll while open
    useEffect(() => {
        if (!open) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = prev;
        };
    }, [open]);

    const txnTypeNormalized = normalizeTxnType(transactionType);

    const loadNotes = useCallback(async () => {
        if (!open) return;
        setLoading(true);
        setError(null);
        try {
            const list = await fetchTransactionNotes(token, {
                transactionId: String(transactionId),
                transactionType: txnTypeNormalized,
            });
            setNotes(list || []);
        } catch (e) {
            console.error(e);
            setError("Failed to load notes.");
        } finally {
            setLoading(false);
        }
    }, [open, token, transactionId, txnTypeNormalized]);

    useEffect(() => {
        loadNotes();
    }, [loadNotes]);

    const handleAdd = async () => {
        if (!newNote.trim()) return;
        if (addNote) {
            setSubmitting(true);
            setError(null);
            try {
                await addNote(token, transactionId, newNote.trim());
                setNewNote("");
                await loadNotes();
                await onNoteAdded?.();
            } catch (e) {
                console.error(e);
                setError("Failed to add note.");
            } finally {
                setSubmitting(false);
            }
            return;
        }
        if (txnIdNumber === undefined) {
            setError("Invalid transaction id.");
            return;
        }

        setSubmitting(true);
        setError(null);
        try {
            await transactionUpdateNotes(token, {
                transactionId: txnIdNumber, // now guaranteed a number
                notes: newNote.trim(),
            });
            setNewNote("");
            await loadNotes();
            await onNoteAdded?.();
        } catch (e) {
            console.error(e);
            setError("Failed to add note.");
        } finally {
            setSubmitting(false);
        }
    };


    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center">
            <div
                className="absolute inset-0 bg-black/40"
                onClick={closeOnOverlay ? onClose : undefined}
            />
            <div
                className={`relative bg-white w-[96%] ${widthClass} ${heightClass} rounded-xl shadow-2xl p-5 flex flex-col`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="notes-trail-title"
            >
                <button
                    className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 text-2xl leading-none"
                    aria-label="Close"
                    onClick={onClose}
                >
                    ×
                </button>

                {/* <h2 id="notes-trail-title" className="text-lg font-semibold mb-3">
          {title}
        </h2>

        <div className="text-sm text-gray-600 mb-2">
          Transaction ID:{" "}
          <span className="font-medium">{String(transactionId)}</span> · Type:{" "}
          <span className="font-medium">{txnTypeNormalized}</span>
        </div> */}

                <div className="flex-1 border rounded-lg overflow-hidden flex flex-col">
                    <div className="px-3 py-2 border-b bg-gray-50 text-sm">
                        {loading
                            ? "Loading notes…"
                            : showCount
                                ? `${notes.length} note(s)`
                                : "Notes"}
                    </div>

                    <div className="flex-1 overflow-auto p-3 space-y-3">
                        {error && <div className="text-red-600 text-sm">{error}</div>}

                        {!loading && !error && notes.length === 0 && (
                            <div className="text-gray-500 text-sm">No notes yet.</div>
                        )}

                        {notes.map((n) => (
                            <div key={n.id} className="border rounded-md p-3">
                                <div className="text-sm whitespace-pre-wrap">{n.note}</div>
                                <div className="mt-2 text-xs text-gray-500 flex items-center gap-2">
                                    <span>
                                        by {n.addedByUsername} ({n.addedByUserId})
                                    </span>
                                    <span>•</span>
                                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="border-t p-3 space-y-2">
                        <label className="block text-sm text-gray-700">Add a new note</label>
                        <textarea
                            className="w-full border rounded-md p-2 text-sm min-h-[84px] outline-none focus:ring-2 focus:ring-violet-300"
                            value={newNote}
                            onChange={(e) => setNewNote(e.target.value)}
                            placeholder="Type your note…"
                            disabled={submitting}
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                className="px-3 py-2 rounded-lg border"
                                onClick={onClose}
                                disabled={submitting}
                            >
                                Close
                            </button>
                            <button
                                className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white hover:bg-[#4A2379] disabled:opacity-60"
                                onClick={handleAdd}
                                disabled={submitting || !newNote.trim()}
                            >
                                {submitting ? "Saving…" : "Add note"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NotesTrailModal;
