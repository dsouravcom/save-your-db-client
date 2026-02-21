"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectSeparator,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import api from "@/lib/api";
import { ApiResponse, Backup, ConfigStats, DbConfig } from "@/types";
import { format } from "date-fns";
import {
    Activity,
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    Database,
    Download,
    History,
    Loader2,
    MoreHorizontal,
    Pencil,
    Play,
    RefreshCw,
    RotateCcw,
    Trash2,
    XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export default function DbConfigDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const configId = params.id as string;

    const [config, setConfig] = useState<DbConfig | null>(null);
    const [backups, setBackups] = useState<Backup[]>([]);
    const [allConfigs, setAllConfigs] = useState<DbConfig[]>([]);
    const [configStats, setConfigStats] = useState<ConfigStats | null>(null);

    const [loading, setLoading] = useState(true);
    const [triggeringBackup, setTriggeringBackup] = useState(false);
    const [restoring, setRestoring] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

    // Restore Dialog State
    const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
    const [selectedBackup, setSelectedBackup] = useState<Backup | null>(null);
    const [targetConfigId, setTargetConfigId] = useState<string>("");
    const [newDbTarget, setNewDbTarget] = useState({
        dbType: "POSTGRES" as "POSTGRES" | "MYSQL",
        connectionMode: "fields" as "url" | "fields",
        connectionUrl: "",
        host: "",
        port: 5432,
        dbName: "",
        username: "",
        password: "",
    });
    const updateNewDbTarget = <K extends keyof typeof newDbTarget>(
        field: K,
        value: (typeof newDbTarget)[K],
    ) => setNewDbTarget((prev) => ({ ...prev, [field]: value }));

    const refreshData = useCallback(async () => {
        try {
            setLoading(true);
            const [configRes, backupsRes, statsRes] = await Promise.all([
                api.get<ApiResponse<DbConfig>>(`/configs/${configId}`),
                api.get<ApiResponse<Backup[]>>(
                    `/configs/${configId}/backups?limit=50`,
                ),
                api.get<ApiResponse<ConfigStats>>(`/configs/${configId}/stats`),
            ]);
            setConfig(configRes.data.data);
            setBackups(backupsRes.data.data || []);
            setConfigStats(statsRes.data.data);
        } catch (error) {
            console.error(error);
            toast.error("Failed to refresh data.");
        } finally {
            setLoading(false);
        }
    }, [configId]);

    const fetchAllConfigs = useCallback(async () => {
        try {
            const res =
                await api.get<ApiResponse<DbConfig[]>>("/configs?limit=100");
            setAllConfigs(res.data.data || []);
        } catch (error) {
            console.error(
                "Failed to fetch all configs for restore target list",
                error,
            );
        }
    }, []);

    useEffect(() => {
        refreshData();
        fetchAllConfigs();
    }, [refreshData, fetchAllConfigs]);

    const handleTriggerBackup = async () => {
        try {
            setTriggeringBackup(true);
            await api.post(`/configs/${configId}/backups`);

            toast.success(
                "Backup triggered successfully. It runs in the background.",
            );

            // Refresh list after a short delay to potentially show the new pending backup
            setTimeout(refreshData, 1000);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            const message =
                error.response?.data?.message ||
                error.message ||
                "Failed to trigger backup";
            toast.error(message);
        } finally {
            setTriggeringBackup(false);
        }
    };

    const handleDownload = async (backupId: string) => {
        try {
            const res = await api.get(`/backups/${backupId}/download-url`);
            // Open download URL in new tab
            window.open(res.data.data.url, "_blank");
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            const message =
                error.response?.data?.message ||
                error.message ||
                "Failed to get download URL";
            toast.error(message);
        }
    };

    const openRestoreDialog = (backup: Backup) => {
        setSelectedBackup(backup);
        setTargetConfigId(configId); // Default to current config
        const dbType = config?.dbType ?? "POSTGRES";
        setNewDbTarget({
            dbType,
            connectionMode: "fields",
            connectionUrl: "",
            host: "",
            port: dbType === "MYSQL" ? 3306 : 5432,
            dbName: "",
            username: "",
            password: "",
        });
        setRestoreDialogOpen(true);
    };

    const handleDelete = async () => {
        try {
            setDeleting(true);
            await api.delete(`/configs/${configId}`);
            toast.success(`"${config?.label}" has been deleted.`);
            router.push("/dashboard");
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            toast.error(
                error.response?.data?.message || "Failed to delete database",
            );
        } finally {
            setDeleting(false);
            setDeleteDialogOpen(false);
        }
    };

    const handleRestore = async () => {
        // Safety check - confirm overwriting
        if (!selectedBackup) {
            toast.error("No backup selected.");
            return;
        }

        const isNewDb = targetConfigId === "__new__";

        // Validate new DB fields when ad-hoc target is chosen
        if (isNewDb) {
            if (
                newDbTarget.connectionMode === "url" &&
                !newDbTarget.connectionUrl
            ) {
                toast.error("Please enter a connection URL.");
                return;
            }
            if (
                newDbTarget.connectionMode === "fields" &&
                (!newDbTarget.host ||
                    !newDbTarget.dbName ||
                    !newDbTarget.username ||
                    !newDbTarget.password)
            ) {
                toast.error("Please fill in all connection fields.");
                return;
            }
        }

        const targetLabel = isNewDb
            ? newDbTarget.connectionMode === "url"
                ? newDbTarget.connectionUrl
                : `${newDbTarget.dbName}@${newDbTarget.host}`
            : (allConfigs.find((c) => c.id === targetConfigId)?.label ??
              "Unknown");

        // We already have a modal, but let's be doubly sure with a browser confirm for destructiveness
        if (
            !confirm(
                `Are you sure you want to restore backup from ${format(new Date(selectedBackup.createdAt), "PPP")} into "${targetLabel}"? THIS WILL OVERWRITE EXISTING DATA.`,
            )
        ) {
            return;
        }

        try {
            setRestoring(true);

            const payload = isNewDb
                ? {
                      backupId: selectedBackup.id,
                      newDbConfig: {
                          dbType: newDbTarget.dbType,
                          connectionMode: newDbTarget.connectionMode,
                          ...(newDbTarget.connectionMode === "url"
                              ? { connectionUrl: newDbTarget.connectionUrl }
                              : {
                                    host: newDbTarget.host,
                                    port: Number(newDbTarget.port),
                                    dbName: newDbTarget.dbName,
                                    username: newDbTarget.username,
                                    password: newDbTarget.password,
                                }),
                      },
                  }
                : {
                      backupId: selectedBackup.id,
                      targetConfigId: targetConfigId,
                  };

            await api.post("/restore", payload);

            toast.success("Restore completed successfully.");
            setRestoreDialogOpen(false);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            const message =
                error.response?.data?.message ||
                error.message ||
                "Restore failed";
            toast.error(message);
        } finally {
            setRestoring(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-muted/10">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    </div>
                    <p className="text-sm text-muted-foreground font-medium animate-pulse">
                        Loading configuration...
                    </p>
                </div>
            </div>
        );
    }

    if (!config) {
        return (
            <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] gap-6 bg-muted/10">
                <div className="h-16 w-16 rounded-3xl bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="h-8 w-8 text-destructive" />
                </div>
                <div className="text-center space-y-2">
                    <h2 className="text-2xl font-medium tracking-tight">
                        Configuration not found
                    </h2>
                    <p className="text-muted-foreground font-light">
                        The database configuration you&apos;re looking for
                        doesn&apos;t exist or has been deleted.
                    </p>
                </div>
                <Button
                    onClick={() => router.push("/dashboard")}
                    className="rounded-xl h-11 px-6 shadow-sm"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-8 container py-8 mx-auto max-w-6xl">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                <div className="flex items-center gap-4">
                    <Link href="/dashboard">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-xl h-10 w-10 hover:bg-muted/50"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-3xl font-medium tracking-tight">
                            {config.label}
                        </h1>
                        <div className="flex items-center gap-3 mt-1">
                            <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary capitalize">
                                {config.dbType}
                            </span>
                            <span className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />
                                {config.connectionMode === "url"
                                    ? "Connection URL Mode"
                                    : "Fields Mode"}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        onClick={refreshData}
                        variant="outline"
                        size="sm"
                        className="rounded-xl h-10 shadow-sm border-border/50"
                    >
                        <RefreshCw className="mr-2 h-4 w-4" /> Refresh
                    </Button>
                    <Button
                        onClick={handleTriggerBackup}
                        disabled={triggeringBackup}
                        className="rounded-xl h-10 shadow-sm"
                    >
                        {triggeringBackup ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Play className="mr-2 h-4 w-4" />
                        )}
                        Trigger Backup
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-10 w-10 rounded-xl shadow-sm border-border/50"
                            >
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            align="end"
                            className="rounded-xl border-border/50 shadow-md"
                        >
                            <DropdownMenuItem
                                onClick={() =>
                                    router.push(`/dashboard/${configId}/edit`)
                                }
                                className="rounded-lg cursor-pointer"
                            >
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit Configuration
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() =>
                                    router.push(
                                        `/dashboard/${configId}/history`,
                                    )
                                }
                                className="rounded-lg cursor-pointer"
                            >
                                <History className="mr-2 h-4 w-4" />
                                Restore History
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-border/50" />
                            <DropdownMenuItem
                                onClick={() => setDeleteDialogOpen(true)}
                                className="text-destructive focus:text-destructive focus:bg-destructive/10 rounded-lg cursor-pointer"
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Configuration
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <div className="bg-card border border-border/50 rounded-3xl shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-border/50 bg-muted/10">
                        <h3 className="font-medium flex items-center gap-2">
                            <Database className="h-4 w-4 text-primary" />
                            Configuration Details
                        </h3>
                    </div>
                    <div className="p-6 space-y-4 text-sm">
                        <div className="grid grid-cols-3 gap-2 items-center">
                            <span className="font-medium text-muted-foreground">
                                Type
                            </span>
                            <span className="col-span-2 font-medium">
                                {config.dbType}
                            </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 items-center">
                            <span className="font-medium text-muted-foreground">
                                Schedule
                            </span>
                            <span className="col-span-2 font-medium">
                                {config.backupSchedule || "Manual Only"}
                            </span>
                        </div>
                        {config.connectionMode === "fields" && (
                            <>
                                <div className="grid grid-cols-3 gap-2 items-center">
                                    <span className="font-medium text-muted-foreground">
                                        Host
                                    </span>
                                    <span className="col-span-2 font-medium">
                                        {config.host}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 items-center">
                                    <span className="font-medium text-muted-foreground">
                                        Port
                                    </span>
                                    <span className="col-span-2 font-medium">
                                        {config.port}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 items-center">
                                    <span className="font-medium text-muted-foreground">
                                        Database
                                    </span>
                                    <span className="col-span-2 font-medium">
                                        {config.dbName}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 items-center">
                                    <span className="font-medium text-muted-foreground">
                                        User
                                    </span>
                                    <span className="col-span-2 font-medium">
                                        {config.username}
                                    </span>
                                </div>
                            </>
                        )}
                        {config.connectionMode === "url" && (
                            <div className="grid grid-cols-3 gap-2 items-center">
                                <span className="font-medium text-muted-foreground">
                                    Connection
                                </span>
                                <span className="col-span-2 text-xs italic text-muted-foreground font-mono bg-muted/30 p-2 rounded-xl border border-border/50 overflow-hidden text-ellipsis whitespace-nowrap block w-full">
                                    (Hidden secure URL)
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="bg-card border border-border/50 rounded-3xl shadow-sm overflow-hidden flex flex-col">
                    <div className="p-6 border-b border-border/50 bg-muted/10">
                        <h3 className="font-medium flex items-center gap-2">
                            <Activity className="h-4 w-4 text-primary" />
                            Quick Stats
                        </h3>
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-center">
                        {configStats ? (
                            <div className="space-y-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="rounded-2xl border border-border/50 p-4 bg-muted/10 flex flex-col gap-1.5">
                                        <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                            Total Backups
                                        </span>
                                        <span className="text-3xl font-medium tracking-tight">
                                            {configStats.totalBackups}
                                        </span>
                                    </div>
                                    <div className="rounded-2xl border border-green-200/50 p-4 bg-green-50/30 flex flex-col gap-1.5">
                                        <span className="text-xs text-green-600 font-medium uppercase tracking-wider flex items-center gap-1.5">
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            Successful
                                        </span>
                                        <span className="text-3xl font-medium tracking-tight text-green-600">
                                            {configStats.successCount}
                                        </span>
                                    </div>
                                    <div className="rounded-2xl border border-red-200/50 p-4 bg-red-50/30 flex flex-col gap-1.5">
                                        <span className="text-xs text-red-600 font-medium uppercase tracking-wider flex items-center gap-1.5">
                                            <XCircle className="h-3.5 w-3.5" />
                                            Failed
                                        </span>
                                        <span className="text-3xl font-medium tracking-tight text-red-600">
                                            {configStats.failedCount}
                                        </span>
                                    </div>
                                    <div className="rounded-2xl border border-border/50 p-4 bg-muted/10 flex flex-col gap-1.5">
                                        <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                            Success Rate
                                        </span>
                                        <span className="text-3xl font-medium tracking-tight">
                                            {configStats.successRate}%
                                        </span>
                                    </div>
                                </div>

                                {/* success rate bar */}
                                <div className="space-y-2">
                                    <div className="flex justify-between text-xs font-medium text-muted-foreground">
                                        <span>Reliability Score</span>
                                        <span>{configStats.successRate}%</span>
                                    </div>
                                    <div className="h-2.5 rounded-full bg-muted/50 overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all duration-1000 ease-out"
                                            style={{
                                                width: `${configStats.successRate}%`,
                                                backgroundColor:
                                                    configStats.successRate >=
                                                    80
                                                        ? "var(--color-primary)"
                                                        : configStats.successRate >=
                                                            50
                                                          ? "#f59e0b"
                                                          : "#ef4444",
                                            }}
                                        />
                                    </div>
                                </div>

                                {configStats.lastSuccessfulBackup && (
                                    <div className="text-sm text-muted-foreground border border-border/50 rounded-xl p-3 bg-muted/10 flex items-start gap-3">
                                        <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                                        <div>
                                            <span className="font-medium text-foreground block">
                                                Last successful backup
                                            </span>
                                            <span className="block mt-0.5">
                                                {format(
                                                    new Date(
                                                        configStats
                                                            .lastSuccessfulBackup
                                                            .createdAt,
                                                    ),
                                                    "MMM d, yyyy HH:mm",
                                                )}
                                            </span>
                                            {configStats.lastSuccessfulBackup
                                                .fileName && (
                                                <span className="block font-mono text-xs mt-1 truncate max-w-[200px] sm:max-w-[300px]">
                                                    {
                                                        configStats
                                                            .lastSuccessfulBackup
                                                            .fileName
                                                    }
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1.5 rounded-2xl border border-border/50 p-5 bg-muted/10">
                                    <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                        Total Backups
                                    </span>
                                    <span className="text-3xl font-medium tracking-tight">
                                        {backups.length}
                                    </span>
                                </div>
                                <div className="flex flex-col gap-1.5 rounded-2xl border border-border/50 p-5 bg-muted/10">
                                    <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                        Last Backup
                                    </span>
                                    <span className="text-lg font-medium mt-auto">
                                        {backups.length > 0
                                            ? format(
                                                  new Date(
                                                      backups[0].createdAt,
                                                  ),
                                                  "MMM d, HH:mm",
                                              )
                                            : "Never"}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 30-day activity chart */}
            {configStats &&
                configStats.dailyActivity.some((d) => d.total > 0) && (
                    <div className="bg-card border border-border/50 rounded-3xl shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-border/50 bg-muted/10">
                            <h3 className="font-medium flex items-center gap-2">
                                <Activity className="h-4 w-4 text-primary" />
                                30-Day Backup Activity
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1 font-light">
                                Daily backup runs over the past 30 days.
                            </p>
                        </div>
                        <div className="p-6">
                            <div className="flex items-end gap-1 h-24">
                                {configStats.dailyActivity.map((d) => {
                                    const maxVal = Math.max(
                                        ...configStats.dailyActivity.map(
                                            (x) => x.total,
                                        ),
                                        1,
                                    );
                                    const pct = (d.total / maxVal) * 100;
                                    return (
                                        <div
                                            key={d.date}
                                            className="flex-1 flex flex-col items-center group relative"
                                        >
                                            {/* Tooltip */}
                                            <div className="absolute bottom-full mb-2 hidden group-hover:block z-10">
                                                <div className="bg-popover text-popover-foreground text-xs rounded-lg py-1.5 px-2.5 shadow-md whitespace-nowrap border border-border/50">
                                                    <span className="font-medium block mb-0.5">
                                                        {format(
                                                            new Date(d.date),
                                                            "MMM d, yyyy",
                                                        )}
                                                    </span>
                                                    <span className="text-green-500">
                                                        {d.success} successful
                                                    </span>
                                                    {d.failed > 0 && (
                                                        <span className="text-red-500 ml-2">
                                                            {d.failed} failed
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {d.total === 0 ? (
                                                <div className="w-full h-1.5 rounded-full bg-muted/50" />
                                            ) : (
                                                <div
                                                    className="w-full rounded-t-sm rounded-b-sm transition-all duration-300 group-hover:opacity-80"
                                                    style={{
                                                        height: `${Math.max(pct, 8)}%`,
                                                        backgroundColor:
                                                            d.failed > 0
                                                                ? "#ef4444"
                                                                : "var(--color-primary)",
                                                    }}
                                                />
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="flex justify-between text-xs font-medium text-muted-foreground mt-4 pt-4 border-t border-border/50">
                                <span>
                                    {format(
                                        new Date(
                                            configStats.dailyActivity[0]
                                                ?.date ?? new Date(),
                                        ),
                                        "MMM d",
                                    )}
                                </span>
                                <div className="flex items-center gap-4">
                                    <span className="flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />
                                        Success
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
                                        Failed
                                    </span>
                                </div>
                                <span>Today</span>
                            </div>
                        </div>
                    </div>
                )}

            <div className="bg-card border border-border/50 rounded-3xl shadow-sm overflow-hidden">
                <div className="p-6 border-b border-border/50 bg-muted/10">
                    <h3 className="font-medium flex items-center gap-2">
                        <History className="h-4 w-4 text-primary" />
                        Backup History
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1 font-light">
                        List of recent backups for this database. Successful
                        backups are available for download or restore.
                    </p>
                </div>
                <div className="p-0">
                    <Table>
                        <TableHeader className="bg-muted/5">
                            <TableRow className="hover:bg-transparent border-border/50">
                                <TableHead className="font-medium h-12 px-6">
                                    Date
                                </TableHead>
                                <TableHead className="font-medium h-12">
                                    Status
                                </TableHead>
                                <TableHead className="font-medium h-12">
                                    File Name
                                </TableHead>
                                <TableHead className="w-16 h-12" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {backups.length === 0 ? (
                                <TableRow className="hover:bg-transparent border-border/50">
                                    <TableCell
                                        colSpan={4}
                                        className="text-center text-muted-foreground h-48"
                                    >
                                        <div className="flex flex-col items-center justify-center gap-3">
                                            <div className="h-12 w-12 rounded-2xl bg-muted/30 flex items-center justify-center">
                                                <Database className="h-6 w-6 text-muted-foreground/50" />
                                            </div>
                                            <p className="font-medium">
                                                No backups found yet.
                                            </p>
                                            <Button
                                                variant="outline"
                                                onClick={handleTriggerBackup}
                                                size="sm"
                                                className="rounded-xl mt-2"
                                            >
                                                Trigger your first backup
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                backups.map((backup) => (
                                    <TableRow
                                        key={backup.id}
                                        className="border-border/50 hover:bg-muted/5 transition-colors"
                                    >
                                        <TableCell className="font-medium whitespace-nowrap px-6 py-4">
                                            {format(
                                                new Date(backup.createdAt),
                                                "MMM d, yyyy HH:mm:ss",
                                            )}
                                        </TableCell>
                                        <TableCell className="py-4">
                                            <span
                                                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium border ${
                                                    backup.status === "SUCCESS"
                                                        ? "bg-green-50/50 text-green-600 border-green-200/50"
                                                        : backup.status ===
                                                            "FAILED"
                                                          ? "bg-red-50/50 text-red-600 border-red-200/50"
                                                          : "bg-amber-50/50 text-amber-600 border-amber-200/50"
                                                }`}
                                            >
                                                {backup.status ===
                                                    "SUCCESS" && (
                                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />
                                                )}
                                                {backup.status === "FAILED" && (
                                                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5" />
                                                )}
                                                {backup.status ===
                                                    "PENDING" && (
                                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5 animate-pulse" />
                                                )}
                                                {backup.status}
                                            </span>
                                        </TableCell>
                                        <TableCell
                                            className="max-w-[200px] sm:max-w-[300px] truncate text-muted-foreground text-xs font-mono py-4"
                                            title={backup.fileName}
                                        >
                                            {backup.fileName || "—"}
                                        </TableCell>
                                        <TableCell className="text-right px-6 py-4">
                                            {backup.status === "SUCCESS" && (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger
                                                        asChild
                                                    >
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 rounded-lg hover:bg-muted/50"
                                                        >
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent
                                                        align="end"
                                                        className="rounded-xl border-border/50 shadow-md"
                                                    >
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                handleDownload(
                                                                    backup.id,
                                                                )
                                                            }
                                                            className="rounded-lg cursor-pointer"
                                                        >
                                                            <Download className="mr-2 h-4 w-4" />
                                                            Download
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator className="bg-border/50" />
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                openRestoreDialog(
                                                                    backup,
                                                                )
                                                            }
                                                            className="text-primary focus:text-primary focus:bg-primary/10 rounded-lg cursor-pointer font-medium"
                                                        >
                                                            <RotateCcw className="mr-2 h-4 w-4" />
                                                            Restore
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Restore Dialog */}
            <Dialog
                open={restoreDialogOpen}
                onOpenChange={setRestoreDialogOpen}
            >
                <DialogContent className="sm:max-w-lg overflow-y-auto max-h-[90vh] rounded-3xl border-border/50 p-0 gap-0">
                    <div className="p-6 border-b border-border/50 bg-muted/10">
                        <DialogHeader>
                            <DialogTitle className="text-xl font-medium">
                                Restore Database
                            </DialogTitle>
                            <DialogDescription className="font-light mt-1.5">
                                You are about to restore backup from{" "}
                                <strong className="font-medium text-foreground">
                                    {selectedBackup &&
                                        format(
                                            new Date(selectedBackup.createdAt),
                                            "PPP p",
                                        )}
                                </strong>
                                .
                            </DialogDescription>
                        </DialogHeader>
                    </div>

                    <div className="p-6 space-y-6">
                        <div className="rounded-2xl bg-amber-50/50 p-4 border border-amber-200/50">
                            <div className="flex">
                                <div className="shrink-0 mt-0.5">
                                    <AlertTriangle
                                        className="h-5 w-5 text-amber-600"
                                        aria-hidden="true"
                                    />
                                </div>

                                <div className="ml-3">
                                    <h3 className="text-sm font-medium text-amber-800">
                                        Warning: Data Overwrite
                                    </h3>
                                    <div className="mt-1.5 text-sm text-amber-700/90 font-light leading-relaxed">
                                        <p>
                                            This action will completely{" "}
                                            <strong className="font-medium">
                                                overwrite
                                            </strong>{" "}
                                            the target database with data from
                                            the backup. Ensure you have a
                                            current backup before proceeding.
                                            This cannot be undone.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <Label className="text-sm font-medium">
                                Target Database to Overwrite
                            </Label>
                            <Select
                                value={targetConfigId}
                                onValueChange={setTargetConfigId}
                            >
                                <SelectTrigger className="h-12 rounded-xl bg-muted/30 border-border/50">
                                    <SelectValue placeholder="Select target database" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-border/50">
                                    {allConfigs.map((c) => (
                                        <SelectItem
                                            key={c.id}
                                            value={c.id}
                                            className="rounded-lg"
                                        >
                                            {c.label} ({c.dbType}){" "}
                                            {c.id === configId
                                                ? "(Current)"
                                                : ""}
                                        </SelectItem>
                                    ))}
                                    <SelectSeparator className="bg-border/50" />
                                    <SelectItem
                                        value="__new__"
                                        className="rounded-lg font-medium text-primary"
                                    >
                                        + New database (not in account)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground font-light">
                                Select an existing database or choose a new one.
                            </p>
                        </div>

                        {/* New database form — only visible when __new__ is selected */}
                        {targetConfigId === "__new__" && (
                            <div className="space-y-4 rounded-2xl border border-border/50 p-5 bg-muted/10">
                                <p className="text-sm font-medium flex items-center gap-2">
                                    <Database className="h-4 w-4 text-primary" />
                                    New Database Connection
                                </p>

                                {/* DB Type */}
                                <div className="space-y-2">
                                    <Label className="text-xs font-medium">
                                        Database Type
                                    </Label>
                                    <Select
                                        value={newDbTarget.dbType}
                                        onValueChange={(v) =>
                                            updateNewDbTarget(
                                                "dbType",
                                                v as "POSTGRES" | "MYSQL",
                                            )
                                        }
                                    >
                                        <SelectTrigger className="h-10 rounded-lg bg-background border-border/50">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-border/50">
                                            <SelectItem
                                                value="POSTGRES"
                                                className="rounded-lg"
                                            >
                                                PostgreSQL
                                            </SelectItem>
                                            <SelectItem
                                                value="MYSQL"
                                                className="rounded-lg"
                                            >
                                                MySQL
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Connection Mode */}
                                <div className="space-y-2">
                                    <Label className="text-xs font-medium">
                                        Connection Mode
                                    </Label>
                                    <Select
                                        value={newDbTarget.connectionMode}
                                        onValueChange={(v) =>
                                            updateNewDbTarget(
                                                "connectionMode",
                                                v as "url" | "fields",
                                            )
                                        }
                                    >
                                        <SelectTrigger className="h-10 rounded-lg bg-background border-border/50">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-border/50">
                                            <SelectItem
                                                value="fields"
                                                className="rounded-lg"
                                            >
                                                Individual fields
                                            </SelectItem>
                                            <SelectItem
                                                value="url"
                                                className="rounded-lg"
                                            >
                                                Connection URL
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {newDbTarget.connectionMode === "url" ? (
                                    <div className="space-y-2">
                                        <Label className="text-xs font-medium">
                                            Connection URL
                                        </Label>
                                        <Input
                                            className="h-10 text-xs font-mono rounded-lg bg-background border-border/50"
                                            placeholder={
                                                newDbTarget.dbType ===
                                                "POSTGRES"
                                                    ? "postgresql://user:pass@host/db"
                                                    : "mysql://user:pass@host/db"
                                            }
                                            value={newDbTarget.connectionUrl}
                                            onChange={(e) =>
                                                updateNewDbTarget(
                                                    "connectionUrl",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-2">
                                            <Label className="text-xs font-medium">
                                                Host
                                            </Label>
                                            <Input
                                                className="h-10 text-xs rounded-lg bg-background border-border/50"
                                                placeholder="localhost"
                                                value={newDbTarget.host}
                                                onChange={(e) =>
                                                    updateNewDbTarget(
                                                        "host",
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs font-medium">
                                                Port
                                            </Label>
                                            <Input
                                                className="h-10 text-xs rounded-lg bg-background border-border/50"
                                                type="number"
                                                placeholder={
                                                    newDbTarget.dbType ===
                                                    "MYSQL"
                                                        ? "3306"
                                                        : "5432"
                                                }
                                                value={newDbTarget.port}
                                                onChange={(e) =>
                                                    updateNewDbTarget(
                                                        "port",
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs font-medium">
                                                Database Name
                                            </Label>
                                            <Input
                                                className="h-10 text-xs rounded-lg bg-background border-border/50"
                                                placeholder="mydb"
                                                value={newDbTarget.dbName}
                                                onChange={(e) =>
                                                    updateNewDbTarget(
                                                        "dbName",
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs font-medium">
                                                Username
                                            </Label>
                                            <Input
                                                className="h-10 text-xs rounded-lg bg-background border-border/50"
                                                placeholder="admin"
                                                value={newDbTarget.username}
                                                onChange={(e) =>
                                                    updateNewDbTarget(
                                                        "username",
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="col-span-2 space-y-2">
                                            <Label className="text-xs font-medium">
                                                Password
                                            </Label>
                                            <Input
                                                className="h-10 text-xs rounded-lg bg-background border-border/50"
                                                type="password"
                                                placeholder="••••••••"
                                                value={newDbTarget.password}
                                                onChange={(e) =>
                                                    updateNewDbTarget(
                                                        "password",
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="p-6 border-t border-border/50 bg-muted/5">
                        <DialogFooter className="gap-3 sm:gap-0">
                            <Button
                                variant="outline"
                                onClick={() => setRestoreDialogOpen(false)}
                                className="rounded-xl h-11"
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={handleRestore}
                                disabled={restoring}
                                className="rounded-xl h-11 shadow-sm"
                            >
                                {restoring ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Restoring...
                                    </>
                                ) : (
                                    "I Understand, Restore Data"
                                )}
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent className="sm:max-w-md rounded-3xl border-border/50 p-0 gap-0 overflow-hidden">
                    <div className="p-6 border-b border-border/50 bg-destructive/5">
                        <DialogHeader>
                            <DialogTitle className="text-xl font-medium text-destructive flex items-center gap-2">
                                <AlertTriangle className="h-5 w-5" />
                                Delete Configuration
                            </DialogTitle>
                            <DialogDescription className="font-light mt-2 text-foreground/80">
                                Are you sure you want to delete{" "}
                                <strong className="font-medium text-foreground">
                                    &quot;{config.label}&quot;
                                </strong>
                                ? This will stop all scheduled backups for this
                                database. Existing backups remain in storage.
                            </DialogDescription>
                        </DialogHeader>
                    </div>
                    <div className="p-6 bg-muted/5">
                        <DialogFooter className="gap-3 sm:gap-0">
                            <Button
                                variant="outline"
                                onClick={() => setDeleteDialogOpen(false)}
                                disabled={deleting}
                                className="rounded-xl h-11"
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={handleDelete}
                                disabled={deleting}
                                className="rounded-xl h-11 shadow-sm"
                            >
                                {deleting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Deleting...
                                    </>
                                ) : (
                                    <>
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete Configuration
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
