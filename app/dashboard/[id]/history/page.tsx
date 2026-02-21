"use client";

import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { ApiResponse, DbConfig, Pagination, RestoreHistory } from "@/types";
import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Clock,
    Database,
    Globe,
    History,
    Loader2,
    RefreshCw,
    Server,
    XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

const containerVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, ease: "easeOut" as const },
    },
};

const listVariants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
    hidden: { opacity: 0, y: 8 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.3, ease: "easeOut" as const },
    },
};

function TargetTypeBadge({ type }: { type: string }) {
    const map: Record<string, { label: string; cls: string }> = {
        same: {
            label: "Same DB",
            cls: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
        },
        saved: {
            label: "Saved Config",
            cls: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
        },
        adhoc: {
            label: "Ad-hoc",
            cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
        },
    };
    const { label, cls } = map[type] ?? {
        label: type,
        cls: "bg-muted text-muted-foreground",
    };
    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}
        >
            {label}
        </span>
    );
}

function StatusBadge({ status }: { status: string }) {
    return status === "SUCCESS" ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" /> Success
        </span>
    ) : (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-2.5 py-0.5 text-xs font-medium text-red-600 dark:text-red-400">
            <XCircle className="h-3 w-3" /> Failed
        </span>
    );
}

function HistoryEntry({ entry }: { entry: RestoreHistory }) {
    const [expanded, setExpanded] = useState(false);

    const isUrl = entry.targetConnectionMode === "url";

    return (
        <motion.div
            variants={itemVariants}
            className="bg-card/60 backdrop-blur-sm border border-border/50 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200"
        >
            {/* Header row */}
            <button
                onClick={() => setExpanded((v) => !v)}
                className="w-full text-left p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 hover:bg-muted/20 transition-colors"
            >
                <div className="flex items-center justify-between sm:justify-start gap-4 flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div
                            className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${entry.status === "SUCCESS" ? "bg-emerald-500/10" : "bg-red-500/10"}`}
                        >
                            {entry.status === "SUCCESS" ? (
                                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                            ) : (
                                <XCircle className="h-5 w-5 text-red-500" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="font-medium text-sm text-foreground/90 truncate">
                                {entry.backupFileName ??
                                    entry.backupId.slice(0, 12) + "..."}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                                <Clock className="h-3 w-3" />
                                {format(
                                    new Date(entry.restoredAt),
                                    "MMM d, yyyy · hh:mm a",
                                )}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={entry.status} />
                        <TargetTypeBadge type={entry.targetType} />
                    </div>
                </div>
                <div className="shrink-0 text-muted-foreground">
                    {expanded ? (
                        <ChevronUp className="h-4 w-4" />
                    ) : (
                        <ChevronDown className="h-4 w-4" />
                    )}
                </div>
            </button>

            {/* Expanded details */}
            <AnimatePresence initial={false}>
                {expanded && (
                    <motion.div
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                            duration: 0.25,
                            ease: "easeInOut" as const,
                        }}
                        className="overflow-hidden"
                    >
                        <div className="px-5 pb-5 pt-0 border-t border-border/40">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                {/* Backup source */}
                                <DetailCard
                                    icon={<Database className="h-4 w-4" />}
                                    label="Backup File"
                                >
                                    <span className="font-mono text-xs break-all">
                                        {entry.backupFileName ?? "—"}
                                    </span>
                                    {entry.backupCreatedAt && (
                                        <span className="text-xs text-muted-foreground block mt-1">
                                            Created:{" "}
                                            {format(
                                                new Date(entry.backupCreatedAt),
                                                "MMM d, yyyy · hh:mm a",
                                            )}
                                        </span>
                                    )}
                                </DetailCard>

                                {/* Target DB type */}
                                <DetailCard
                                    icon={<Server className="h-4 w-4" />}
                                    label="Target Database"
                                >
                                    <span className="font-medium">
                                        {entry.targetDbType}
                                    </span>
                                    {entry.targetConfigLabel && (
                                        <span className="text-xs text-muted-foreground block mt-1">
                                            Config: {entry.targetConfigLabel}
                                        </span>
                                    )}
                                </DetailCard>

                                {/* Connection details */}
                                {isUrl ? (
                                    <DetailCard
                                        icon={<Globe className="h-4 w-4" />}
                                        label="Connection URL"
                                        className="md:col-span-2"
                                    >
                                        <span className="font-mono text-xs break-all">
                                            {entry.targetConnectionUrl ?? "—"}
                                        </span>
                                    </DetailCard>
                                ) : (
                                    <>
                                        <DetailCard
                                            icon={
                                                <Server className="h-4 w-4" />
                                            }
                                            label="Host / Port"
                                        >
                                            <span className="font-mono text-sm">
                                                {entry.targetHost ?? "—"}
                                                {entry.targetPort
                                                    ? `:${entry.targetPort}`
                                                    : ""}
                                            </span>
                                        </DetailCard>
                                        <DetailCard
                                            icon={
                                                <Database className="h-4 w-4" />
                                            }
                                            label="Database / User"
                                        >
                                            <span className="font-mono text-sm">
                                                {entry.targetDbName ?? "—"}
                                            </span>
                                            <span className="text-xs text-muted-foreground block mt-1">
                                                User:{" "}
                                                {entry.targetUsername ?? "—"}
                                            </span>
                                        </DetailCard>
                                    </>
                                )}

                                {/* Error message if failed */}
                                {entry.status === "FAILED" &&
                                    entry.errorMessage && (
                                        <DetailCard
                                            icon={
                                                <AlertTriangle className="h-4 w-4 text-red-500" />
                                            }
                                            label="Error"
                                            className="md:col-span-2 border-red-300/40 dark:border-red-500/20"
                                        >
                                            <span className="font-mono text-xs text-red-600 dark:text-red-400 break-all">
                                                {entry.errorMessage}
                                            </span>
                                        </DetailCard>
                                    )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

function DetailCard({
    icon,
    label,
    children,
    className = "",
}: {
    icon: React.ReactNode;
    label: string;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={`rounded-xl bg-muted/30 border border-border/40 p-4 space-y-1 ${className}`}
        >
            <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 mb-2">
                {icon} {label}
            </p>
            {children}
        </div>
    );
}

export default function RestoreHistoryPage() {
    const params = useParams();
    const router = useRouter();
    const configId = params.id as string;

    const [config, setConfig] = useState<DbConfig | null>(null);
    const [history, setHistory] = useState<RestoreHistory[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [configRes, historyRes] = await Promise.all([
                api.get<ApiResponse<DbConfig>>(`/configs/${configId}`),
                api.get<ApiResponse<RestoreHistory[]>>(
                    `/configs/${configId}/restore-history?page=${page}&limit=20`,
                ),
            ]);
            setConfig(configRes.data.data);
            setHistory(historyRes.data.data);
            if (historyRes.data.pagination) {
                setPagination(historyRes.data.pagination);
            }
        } catch {
            toast.error("Failed to load restore history");
        } finally {
            setLoading(false);
        }
    }, [configId, page]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary/60" />
            </div>
        );
    }

    if (!config) {
        return (
            <div className="flex flex-col items-center justify-center gap-6 min-h-[60vh]">
                <div className="h-16 w-16 rounded-2xl bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="h-8 w-8 text-destructive" />
                </div>
                <h2 className="text-2xl font-medium tracking-tight">
                    Configuration not found
                </h2>
                <Button
                    onClick={() => router.push("/dashboard")}
                    className="rounded-xl h-11 px-6"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-8 container py-8 mx-auto max-w-5xl">
            {/* Header */}
            <motion.div
                initial="hidden"
                animate="visible"
                variants={containerVariants}
                className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between"
            >
                <div className="flex items-center gap-4">
                    <Link href={`/dashboard/${configId}`}>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-xl h-10 w-10 hover:bg-muted/50"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
                    <div>
                        <div className="flex items-center gap-2">
                            <History className="h-5 w-5 text-primary" />
                            <h1 className="text-2xl font-semibold tracking-tight">
                                Restore History
                            </h1>
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {config.label} &mdash; {config.dbType}
                        </p>
                    </div>
                </div>
                <Button
                    onClick={fetchData}
                    variant="outline"
                    size="sm"
                    className="rounded-xl h-10 shadow-sm border-border/50"
                >
                    <RefreshCw className="mr-2 h-4 w-4" /> Refresh
                </Button>
            </motion.div>

            {/* Stats bar */}
            {pagination && (
                <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={containerVariants}
                    className="flex items-center gap-6 text-sm text-muted-foreground bg-muted/20 rounded-2xl px-5 py-3 border border-border/40"
                >
                    <span className="flex items-center gap-2">
                        <History className="h-4 w-4" />
                        <strong className="text-foreground">
                            {pagination.total}
                        </strong>{" "}
                        total restores
                    </span>
                    <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <strong className="text-foreground">
                            {
                                history.filter((h) => h.status === "SUCCESS")
                                    .length
                            }
                        </strong>{" "}
                        succeeded on this page
                    </span>
                    <span className="flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <strong className="text-foreground">
                            {
                                history.filter((h) => h.status === "FAILED")
                                    .length
                            }
                        </strong>{" "}
                        failed on this page
                    </span>
                </motion.div>
            )}

            {/* History list */}
            {history.length === 0 ? (
                <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={containerVariants}
                    className="flex flex-col items-center justify-center gap-4 py-24 text-center bg-muted/10 rounded-3xl border border-border/40 border-dashed"
                >
                    <div className="h-16 w-16 rounded-2xl bg-primary/5 flex items-center justify-center">
                        <History className="h-8 w-8 text-primary/40" />
                    </div>
                    <div>
                        <p className="text-lg font-medium text-foreground/70">
                            No restore history yet
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                            Restores performed on this database will appear
                            here.
                        </p>
                    </div>
                    <Link href={`/dashboard/${configId}`}>
                        <Button variant="outline" className="rounded-xl mt-2">
                            View Backups
                        </Button>
                    </Link>
                </motion.div>
            ) : (
                <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={listVariants}
                    className="space-y-3"
                >
                    {history.map((entry) => (
                        <HistoryEntry key={entry.id} entry={entry} />
                    ))}
                </motion.div>
            )}

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
                <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={containerVariants}
                    className="flex items-center justify-center gap-3"
                >
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!pagination.hasPrev}
                        onClick={() => setPage((p) => p - 1)}
                        className="rounded-xl"
                    >
                        Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                        Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!pagination.hasNext}
                        onClick={() => setPage((p) => p + 1)}
                        className="rounded-xl"
                    >
                        Next
                    </Button>
                </motion.div>
            )}
        </div>
    );
}
