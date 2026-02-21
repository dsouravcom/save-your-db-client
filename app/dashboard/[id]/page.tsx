"use client";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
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
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!config) {
        return (
            <div className="flex flex-col items-center justify-center h-screen gap-4">
                <h2 className="text-xl font-semibold">
                    Configuration not found
                </h2>
                <Button onClick={() => router.push("/dashboard")}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-6 container py-6 mx-auto">
            <div className="flex items-center gap-4">
                <Link href="/dashboard">
                    <Button variant="ghost" size="icon">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        {config.label}
                    </h1>
                    <p className="text-muted-foreground capitalize flex items-center gap-2">
                        {config.dbType} •{" "}
                        <span className="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-600 border">
                            {config.connectionMode === "url"
                                ? "Connection URL Mode"
                                : "Fields Mode"}
                        </span>
                    </p>
                </div>
                <div className="ml-auto flex gap-2">
                    <Button onClick={refreshData} variant="outline" size="sm">
                        <RefreshCw className="mr-2 h-4 w-4" /> Refresh
                    </Button>
                    <Button
                        onClick={handleTriggerBackup}
                        disabled={triggeringBackup}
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
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9"
                            >
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem
                                onClick={() =>
                                    router.push(`/dashboard/${configId}/edit`)
                                }
                            >
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={() => setDeleteDialogOpen(true)}
                                className="text-destructive focus:text-destructive"
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Configuration Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        <div className="grid grid-cols-3 gap-1">
                            <span className="font-semibold text-muted-foreground">
                                Type:
                            </span>
                            <span className="col-span-2">{config.dbType}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                            <span className="font-semibold text-muted-foreground">
                                Schedule:
                            </span>
                            <span className="col-span-2">
                                {config.backupSchedule || "Manual Only"}
                            </span>
                        </div>
                        {config.connectionMode === "fields" && (
                            <>
                                <div className="grid grid-cols-3 gap-1">
                                    <span className="font-semibold text-muted-foreground">
                                        Host:
                                    </span>
                                    <span className="col-span-2">
                                        {config.host}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-1">
                                    <span className="font-semibold text-muted-foreground">
                                        Port:
                                    </span>
                                    <span className="col-span-2">
                                        {config.port}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-1">
                                    <span className="font-semibold text-muted-foreground">
                                        Database:
                                    </span>
                                    <span className="col-span-2">
                                        {config.dbName}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-1">
                                    <span className="font-semibold text-muted-foreground">
                                        User:
                                    </span>
                                    <span className="col-span-2">
                                        {config.username}
                                    </span>
                                </div>
                            </>
                        )}
                        {config.connectionMode === "url" && (
                            <div className="grid grid-cols-3 gap-1">
                                <span className="font-semibold text-muted-foreground">
                                    Connection:
                                </span>
                                <span className="col-span-2 text-xs italic text-muted-foreground font-mono bg-slate-50 p-1 rounded border overflow-hidden text-ellipsis whitespace-nowrap block w-full max-w-62.5">
                                    (Hidden secure URL)
                                </span>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Quick Stats</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {configStats ? (
                            <>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="rounded-lg border p-3 bg-slate-50 flex flex-col gap-1">
                                        <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                            Total Backups
                                        </span>
                                        <span className="text-3xl font-bold">
                                            {configStats.totalBackups}
                                        </span>
                                    </div>
                                    <div className="rounded-lg border p-3 bg-green-50 flex flex-col gap-1">
                                        <span className="text-xs text-green-700 font-medium uppercase tracking-wider flex items-center gap-1">
                                            <CheckCircle2 className="h-3 w-3" />
                                            Successful
                                        </span>
                                        <span className="text-3xl font-bold text-green-700">
                                            {configStats.successCount}
                                        </span>
                                    </div>
                                    <div className="rounded-lg border p-3 bg-red-50 flex flex-col gap-1">
                                        <span className="text-xs text-red-600 font-medium uppercase tracking-wider flex items-center gap-1">
                                            <XCircle className="h-3 w-3" />
                                            Failed
                                        </span>
                                        <span className="text-3xl font-bold text-red-600">
                                            {configStats.failedCount}
                                        </span>
                                    </div>
                                    <div className="rounded-lg border p-3 bg-slate-50 flex flex-col gap-1">
                                        <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                            Success Rate
                                        </span>
                                        <span className="text-3xl font-bold">
                                            {configStats.successRate}%
                                        </span>
                                    </div>
                                </div>

                                {/* success rate bar */}
                                <div className="space-y-1">
                                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all"
                                            style={{
                                                width: `${configStats.successRate}%`,
                                                backgroundColor:
                                                    configStats.successRate >=
                                                    80
                                                        ? "#22c55e"
                                                        : configStats.successRate >=
                                                            50
                                                          ? "#f59e0b"
                                                          : "#ef4444",
                                            }}
                                        />
                                    </div>
                                </div>

                                {configStats.lastSuccessfulBackup && (
                                    <div className="text-xs text-muted-foreground border rounded-md p-2 bg-muted/40">
                                        <span className="font-medium">
                                            Last successful:{" "}
                                        </span>
                                        {format(
                                            new Date(
                                                configStats.lastSuccessfulBackup
                                                    .createdAt,
                                            ),
                                            "MMM d, yyyy HH:mm",
                                        )}
                                        {configStats.lastSuccessfulBackup
                                            .fileName && (
                                            <span className="block font-mono mt-0.5 truncate">
                                                {
                                                    configStats
                                                        .lastSuccessfulBackup
                                                        .fileName
                                                }
                                            </span>
                                        )}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1 rounded-lg border p-4 bg-slate-50">
                                    <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                        Total Backups
                                    </span>
                                    <span className="text-3xl font-bold">
                                        {backups.length}
                                    </span>
                                </div>
                                <div className="flex flex-col gap-1 rounded-lg border p-4 bg-slate-50">
                                    <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                        Last Backup
                                    </span>
                                    <span className="text-sm font-medium mt-auto">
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
                    </CardContent>
                </Card>
            </div>

            {/* 30-day activity chart */}
            {configStats &&
                configStats.dailyActivity.some((d) => d.total > 0) && (
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Activity className="h-4 w-4" />
                                30-Day Backup Activity
                            </CardTitle>
                            <CardDescription>
                                Daily backup runs over the past 30 days.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-end gap-0.5 h-16">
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
                                            className="flex-1 flex flex-col items-center group"
                                            title={`${format(new Date(d.date), "MMM d")}: ${d.success} ok${d.failed > 0 ? `, ${d.failed} failed` : ""}`}
                                        >
                                            {d.total === 0 ? (
                                                <div className="w-full h-1 rounded-sm bg-muted/60" />
                                            ) : (
                                                <div
                                                    className="w-full rounded-sm"
                                                    style={{
                                                        height: `${Math.max(pct, 6)}%`,
                                                        backgroundColor:
                                                            d.failed > 0
                                                                ? "#ef4444"
                                                                : "#22c55e",
                                                    }}
                                                />
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="flex justify-between text-[10px] text-muted-foreground mt-1.5">
                                <span>
                                    {format(
                                        new Date(
                                            configStats.dailyActivity[0]
                                                ?.date ?? new Date(),
                                        ),
                                        "MMM d",
                                    )}
                                </span>
                                <div className="flex items-center gap-3">
                                    <span className="flex items-center gap-1">
                                        <span className="w-2 h-2 rounded-sm bg-green-500 inline-block" />
                                        Success
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <span className="w-2 h-2 rounded-sm bg-red-400 inline-block" />
                                        Failed
                                    </span>
                                </div>
                                <span>Today</span>
                            </div>
                        </CardContent>
                    </Card>
                )}

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <History className="h-5 w-5" />
                        Backup History
                    </CardTitle>
                    <CardDescription>
                        List of recent backups for this database. Successfull
                        backups are available for download or restore.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>File Name</TableHead>
                                <TableHead className="w-10" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {backups.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={4}
                                        className="text-center text-muted-foreground h-32"
                                    >
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <Database className="h-8 w-8 opacity-20" />
                                            <p>No backups found yet.</p>
                                            <Button
                                                variant="link"
                                                onClick={handleTriggerBackup}
                                                size="sm"
                                            >
                                                Trigger your first backup
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                backups.map((backup) => (
                                    <TableRow key={backup.id}>
                                        <TableCell className="font-medium whitespace-nowrap">
                                            {format(
                                                new Date(backup.createdAt),
                                                "MMM d, yyyy HH:mm:ss",
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                                                    backup.status === "SUCCESS"
                                                        ? "bg-green-50 text-green-700 border-green-200"
                                                        : backup.status ===
                                                            "FAILED"
                                                          ? "bg-red-50 text-red-700 border-red-200"
                                                          : "bg-yellow-50 text-yellow-700 border-yellow-200"
                                                }`}
                                            >
                                                {backup.status ===
                                                    "SUCCESS" && (
                                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />
                                                )}
                                                {backup.status}
                                            </span>
                                        </TableCell>
                                        <TableCell
                                            className="max-w-50 truncate text-muted-foreground text-xs font-mono"
                                            title={backup.fileName}
                                        >
                                            {backup.fileName}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {backup.status === "SUCCESS" && (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger
                                                        asChild
                                                    >
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8"
                                                        >
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                handleDownload(
                                                                    backup.id,
                                                                )
                                                            }
                                                        >
                                                            <Download className="mr-2 h-4 w-4" />
                                                            Download
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                openRestoreDialog(
                                                                    backup,
                                                                )
                                                            }
                                                            className="text-amber-600 focus:text-amber-600"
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
                </CardContent>
            </Card>

            {/* Restore Dialog */}
            <Dialog
                open={restoreDialogOpen}
                onOpenChange={setRestoreDialogOpen}
            >
                <DialogContent className="sm:max-w-lg overflow-y-auto max-h-[90vh]">
                    <DialogHeader>
                        <DialogTitle>Restore Database</DialogTitle>
                        <DialogDescription>
                            You are about to restore backup from{" "}
                            <strong>
                                {selectedBackup &&
                                    format(
                                        new Date(selectedBackup.createdAt),
                                        "PPP p",
                                    )}
                            </strong>
                            .
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="rounded-md bg-amber-50 p-4 border border-amber-200">
                            <div className="flex">
                                <div className="shrink-0">
                                    <AlertTriangle
                                        className="h-5 w-5 text-amber-600"
                                        aria-hidden="true"
                                    />
                                </div>

                                <div className="ml-3">
                                    <h3 className="text-sm font-medium text-amber-800">
                                        Warning: Data Overwrite
                                    </h3>
                                    <div className="mt-2 text-sm text-amber-700">
                                        <p>
                                            This action will completely{" "}
                                            <strong>overwrite</strong> the
                                            target database with data from the
                                            backup. Ensure you have a current
                                            backup before proceeding. This
                                            cannot be undone.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Target Database to Overwrite</Label>
                            <Select
                                value={targetConfigId}
                                onValueChange={setTargetConfigId}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select target database" />
                                </SelectTrigger>
                                <SelectContent>
                                    {allConfigs.map((c) => (
                                        <SelectItem key={c.id} value={c.id}>
                                            {c.label} ({c.dbType}){" "}
                                            {c.id === configId
                                                ? "(Current)"
                                                : ""}
                                        </SelectItem>
                                    ))}
                                    <SelectSeparator />
                                    <SelectItem value="__new__">
                                        + New database (not in account)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Select an existing database or choose a new one.
                            </p>
                        </div>

                        {/* New database form — only visible when __new__ is selected */}
                        {targetConfigId === "__new__" && (
                            <div className="space-y-3 rounded-md border p-4 bg-muted/30">
                                <p className="text-sm font-medium">
                                    New Database Connection
                                </p>

                                {/* DB Type */}
                                <div className="space-y-1">
                                    <Label className="text-xs">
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
                                        <SelectTrigger className="h-8">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="POSTGRES">
                                                PostgreSQL
                                            </SelectItem>
                                            <SelectItem value="MYSQL">
                                                MySQL
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Connection Mode */}
                                <div className="space-y-1">
                                    <Label className="text-xs">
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
                                        <SelectTrigger className="h-8">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="fields">
                                                Individual fields
                                            </SelectItem>
                                            <SelectItem value="url">
                                                Connection URL
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {newDbTarget.connectionMode === "url" ? (
                                    <div className="space-y-1">
                                        <Label className="text-xs">
                                            Connection URL
                                        </Label>
                                        <Input
                                            className="h-8 text-xs font-mono"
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
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="space-y-1">
                                            <Label className="text-xs">
                                                Host
                                            </Label>
                                            <Input
                                                className="h-8 text-xs"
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
                                        <div className="space-y-1">
                                            <Label className="text-xs">
                                                Port
                                            </Label>
                                            <Input
                                                className="h-8 text-xs"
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
                                        <div className="space-y-1">
                                            <Label className="text-xs">
                                                Database Name
                                            </Label>
                                            <Input
                                                className="h-8 text-xs"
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
                                        <div className="space-y-1">
                                            <Label className="text-xs">
                                                Username
                                            </Label>
                                            <Input
                                                className="h-8 text-xs"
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
                                        <div className="col-span-2 space-y-1">
                                            <Label className="text-xs">
                                                Password
                                            </Label>
                                            <Input
                                                className="h-8 text-xs"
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

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            variant="outline"
                            onClick={() => setRestoreDialogOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleRestore}
                            disabled={restoring}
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
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete Database Configuration</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete{" "}
                            <strong>&quot;{config.label}&quot;</strong>? This
                            will stop all scheduled backups for this database.
                            Existing backups remain in storage.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            variant="outline"
                            onClick={() => setDeleteDialogOpen(false)}
                            disabled={deleting}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={deleting}
                        >
                            {deleting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
