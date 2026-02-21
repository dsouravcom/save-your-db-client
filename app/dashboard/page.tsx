"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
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
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/context/auth-context";
import api from "@/lib/api";
import { dbConfigSchema, DbConfigValues } from "@/lib/validations/db-config";
import { ApiResponse, DashboardStats, DbConfig, Pagination } from "@/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { motion } from "framer-motion";
import {
    Activity,
    ArrowRight,
    CheckCircle2,
    Database,
    Loader2,
    MoreHorizontal,
    PauseCircle,
    Pencil,
    PlayCircle,
    Plus,
    ServerCrash,
    XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

export default function DashboardPage() {
    const { user, loading: authLoading } = useAuth();
    const [dbConfigs, setDbConfigs] = useState<DbConfig[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [page, setPage] = useState(1);
    const [dashStats, setDashStats] = useState<DashboardStats | null>(null);
    const limit = 10;
    const router = useRouter();

    // Protect route
    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        }
    }, [user, authLoading, router]);

    const fetchDbConfigs = useCallback(
        async (p: number = 1) => {
            try {
                setLoading(true);
                const offset = (p - 1) * limit;
                const res = await api.get<ApiResponse<DbConfig[]>>("/configs", {
                    params: { limit, offset },
                });
                setDbConfigs(res.data.data);
                setPagination(res.data.pagination || null);
            } catch (error) {
                console.error(error);
                toast.error("Failed to load databases");
            } finally {
                setLoading(false);
            }
        },
        [limit],
    );

    const fetchStats = useCallback(async () => {
        try {
            const res =
                await api.get<ApiResponse<DashboardStats>>("/configs/stats");
            setDashStats(res.data.data);
        } catch {
            // stats are supplementary — silently ignore failures
        }
    }, []);

    useEffect(() => {
        if (user) {
            fetchDbConfigs(page);
            fetchStats();
        }
    }, [user, fetchDbConfigs, fetchStats, page]);

    const handleTogglePause = async (configId: string) => {
        try {
            const res = await api.patch<ApiResponse<DbConfig>>(
                `/configs/${configId}/pause`,
            );
            const updated = res.data.data;
            setDbConfigs((prev) =>
                prev.map((c) => (c.id === configId ? updated : c)),
            );
            toast.success(
                updated.isPaused
                    ? "Scheduled backups paused."
                    : "Scheduled backups resumed.",
            );
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            toast.error(
                error.response?.data?.message || "Failed to update status",
            );
        }
    };

    if (authLoading || !user) {
        return (
            <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    const containerVariants = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
            },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        show: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.4, ease: "easeOut" as const },
        },
    };

    return (
        <div className="max-w-7xl mx-auto p-6 sm:p-12 lg:p-24 space-y-16">
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6"
            >
                <div className="space-y-2">
                    <h1 className="text-4xl font-medium tracking-tight">
                        Dashboard
                    </h1>
                    <p className="text-lg text-muted-foreground font-light">
                        Manage your database backups and monitor activity.
                    </p>
                </div>
                <AddDbDialog
                    open={dialogOpen}
                    setOpen={setDialogOpen}
                    onSuccess={fetchDbConfigs}
                />
            </motion.div>

            {/* ── Stats overview ─────────────────────────────────────── */}
            {dashStats && (
                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="show"
                    className="space-y-8"
                >
                    {/* KPI cards */}
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        <motion.div
                            variants={itemVariants}
                            className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 flex flex-col gap-4 shadow-sm hover:shadow-md transition-all duration-300"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground font-medium tracking-wide">
                                    Total Databases
                                </p>
                                <div className="p-2 rounded-xl bg-blue-500/10">
                                    <Database className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                </div>
                            </div>
                            <div>
                                <p className="text-4xl font-medium tracking-tight">
                                    {dashStats.totalConfigs}
                                </p>
                                <p className="text-sm text-muted-foreground mt-1 font-light">
                                    {dashStats.activeConfigs} active
                                    {dashStats.pausedConfigs > 0 &&
                                        `, ${dashStats.pausedConfigs} paused`}
                                </p>
                            </div>
                        </motion.div>

                        <motion.div
                            variants={itemVariants}
                            className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 flex flex-col gap-4 shadow-sm hover:shadow-md transition-all duration-300"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground font-medium tracking-wide">
                                    Successful Backups
                                </p>
                                <div className="p-2 rounded-xl bg-green-500/10">
                                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                                </div>
                            </div>
                            <div>
                                <p className="text-4xl font-medium tracking-tight">
                                    {dashStats.successfulBackups}
                                </p>
                                <p className="text-sm text-muted-foreground mt-1 font-light">
                                    {dashStats.successfulBackupsLast24h} in last
                                    24h
                                </p>
                            </div>
                        </motion.div>

                        <motion.div
                            variants={itemVariants}
                            className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 flex flex-col gap-4 shadow-sm hover:shadow-md transition-all duration-300"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground font-medium tracking-wide">
                                    Failed Backups
                                </p>
                                <div className="p-2 rounded-xl bg-red-500/10">
                                    <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                                </div>
                            </div>
                            <div>
                                <p className="text-4xl font-medium tracking-tight">
                                    {dashStats.failedBackups}
                                </p>
                                <p className="text-sm text-muted-foreground mt-1 font-light">
                                    {dashStats.totalBackups > 0
                                        ? `${Math.round((dashStats.successfulBackups / dashStats.totalBackups) * 100)}% success rate`
                                        : "No backups yet"}
                                </p>
                            </div>
                        </motion.div>

                        <motion.div
                            variants={itemVariants}
                            className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 flex flex-col gap-4 shadow-sm hover:shadow-md transition-all duration-300"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground font-medium tracking-wide">
                                    Total Backups
                                </p>
                                <div className="p-2 rounded-xl bg-purple-500/10">
                                    <ServerCrash className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                                </div>
                            </div>
                            <div>
                                <p className="text-4xl font-medium tracking-tight">
                                    {dashStats.totalBackups}
                                </p>
                                <p className="text-sm text-muted-foreground mt-1 font-light">
                                    across all databases
                                </p>
                            </div>
                        </motion.div>
                    </div>

                    {/* 7-day activity chart */}
                    {dashStats.last7dActivity.some((d) => d.total > 0) && (
                        <motion.div
                            variants={itemVariants}
                            className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-8 shadow-sm"
                        >
                            <div className="flex items-center gap-3 mb-8">
                                <div className="p-2 rounded-xl bg-primary/10">
                                    <Activity className="h-4 w-4 text-primary" />
                                </div>
                                <span className="text-lg font-medium tracking-tight">
                                    Activity Overview
                                </span>
                            </div>
                            <div className="flex items-end gap-3 h-32">
                                {dashStats.last7dActivity.map((d) => {
                                    const maxVal = Math.max(
                                        ...dashStats.last7dActivity.map(
                                            (x) => x.total,
                                        ),
                                        1,
                                    );
                                    const pct = (d.total / maxVal) * 100;
                                    return (
                                        <div
                                            key={d.date}
                                            className="flex-1 flex flex-col items-center gap-2 group relative"
                                        >
                                            {/* Tooltip */}
                                            <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-popover text-popover-foreground text-xs py-1 px-2 rounded-md shadow-md whitespace-nowrap pointer-events-none z-10 border border-border/50">
                                                {format(
                                                    new Date(d.date),
                                                    "MMM d",
                                                )}
                                                : {d.success} ok, {d.failed}{" "}
                                                failed
                                            </div>

                                            {d.total === 0 ? (
                                                <div className="w-full h-2 rounded-full bg-muted/50" />
                                            ) : (
                                                <div
                                                    className="w-full rounded-full transition-all duration-500 ease-out group-hover:opacity-80"
                                                    style={{
                                                        height: `${Math.max(pct, 10)}%`,
                                                        backgroundColor:
                                                            d.failed > 0
                                                                ? "var(--color-destructive)"
                                                                : "var(--color-primary)",
                                                    }}
                                                />
                                            )}
                                            <span className="text-xs text-muted-foreground font-light">
                                                {format(new Date(d.date), "EE")}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </motion.div>
                    )}
                </motion.div>
            )}

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
            >
                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div
                                key={i}
                                className="h-24 bg-muted/50 animate-pulse rounded-2xl"
                            />
                        ))}
                    </div>
                ) : dbConfigs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-32 bg-muted/10 border border-dashed border-border/50 rounded-3xl">
                        <div className="h-20 w-20 rounded-full bg-primary/5 flex items-center justify-center mb-6">
                            <Database className="w-10 h-10 text-primary/40" />
                        </div>
                        <h2 className="text-2xl font-medium tracking-tight mb-3">
                            No databases configured
                        </h2>
                        <p className="text-muted-foreground font-light mb-8 max-w-md text-center">
                            Start by adding your first database connection to
                            enable automated backups.
                        </p>
                        <Button
                            onClick={() => setDialogOpen(true)}
                            size="lg"
                            className="rounded-full px-8"
                        >
                            <Plus className="mr-2 h-5 w-5" /> Add Database
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-medium tracking-tight">
                                Configurations
                            </h2>
                            <div className="text-sm text-muted-foreground font-light">
                                {pagination?.total || 0} total
                            </div>
                        </div>

                        <div className="grid gap-4">
                            {dbConfigs.map((config) => (
                                <motion.div
                                    key={config.id}
                                    whileHover={{ scale: 1.005 }}
                                    transition={{ duration: 0.2 }}
                                    className="relative flex items-center border border-border/50 rounded-2xl bg-card/30 hover:bg-card/80 transition-colors shadow-sm hover:shadow-md"
                                >
                                    <Link
                                        href={`/dashboard/${config.id}`}
                                        className="flex items-center gap-6 flex-1 p-6 min-w-0"
                                    >
                                        <div
                                            className={`p-4 rounded-2xl shrink-0 transition-colors ${
                                                config.isPaused
                                                    ? "bg-muted/50"
                                                    : "bg-primary/5"
                                            }`}
                                        >
                                            <Database
                                                className={`w-6 h-6 ${
                                                    config.isPaused
                                                        ? "text-muted-foreground"
                                                        : config.dbType ===
                                                            "POSTGRES"
                                                          ? "text-blue-600 dark:text-blue-400"
                                                          : "text-orange-600 dark:text-orange-400"
                                                }`}
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <h3 className="font-medium text-xl tracking-tight truncate">
                                                    {config.label}
                                                </h3>
                                                {config.isPaused && (
                                                    <span className="text-xs font-medium bg-orange-500/10 text-orange-600 dark:text-orange-400 px-2.5 py-1 rounded-full">
                                                        Paused
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-3 text-sm text-muted-foreground font-light flex-wrap">
                                                <span className="font-medium bg-muted/50 px-2.5 py-1 rounded-md text-xs tracking-wide">
                                                    {config.dbType}
                                                </span>
                                                <span className="text-border">
                                                    •
                                                </span>
                                                <span>
                                                    {config.isPaused
                                                        ? "Backups paused"
                                                        : `Runs ${config.backupSchedule.replace(/_/g, " ").toLowerCase()}`}
                                                </span>
                                                {config.host && (
                                                    <>
                                                        <span className="text-border">
                                                            •
                                                        </span>
                                                        <span className="truncate max-w-[200px] font-mono text-xs bg-muted/30 px-2 py-1 rounded-md">
                                                            {config.host}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                        <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-primary/5 text-primary opacity-0 group-hover:opacity-100 transition-all -translate-x-4 group-hover:translate-x-0">
                                            <ArrowRight className="w-5 h-5" />
                                        </div>
                                    </Link>
                                    <div className="pr-6 shrink-0">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-10 w-10 rounded-full hover:bg-muted"
                                                    title="Options"
                                                >
                                                    <MoreHorizontal className="h-5 w-5" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent
                                                align="end"
                                                className="w-48 rounded-xl p-2"
                                            >
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        router.push(
                                                            `/dashboard/${config.id}/edit`,
                                                        )
                                                    }
                                                    className="rounded-lg cursor-pointer py-2.5"
                                                >
                                                    <Pencil className="mr-2 h-4 w-4" />
                                                    Edit Configuration
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator className="my-1" />
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        handleTogglePause(
                                                            config.id,
                                                        )
                                                    }
                                                    className={`rounded-lg cursor-pointer py-2.5 ${
                                                        config.isPaused
                                                            ? "text-green-600 focus:text-green-600 focus:bg-green-500/10"
                                                            : "text-orange-600 focus:text-orange-600 focus:bg-orange-500/10"
                                                    }`}
                                                >
                                                    {config.isPaused ? (
                                                        <PlayCircle className="mr-2 h-4 w-4" />
                                                    ) : (
                                                        <PauseCircle className="mr-2 h-4 w-4" />
                                                    )}
                                                    {config.isPaused
                                                        ? "Resume Backups"
                                                        : "Pause Backups"}
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {pagination && pagination.totalPages > 1 && (
                            <div className="flex items-center justify-center gap-4 pt-12">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setPage((p) => Math.max(1, p - 1))
                                    }
                                    disabled={!pagination.hasPrev}
                                    className="rounded-full px-6"
                                >
                                    Previous
                                </Button>
                                <div className="text-sm text-muted-foreground font-medium tabular-nums">
                                    {pagination.page} / {pagination.totalPages}
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setPage((p) =>
                                            Math.min(
                                                pagination.totalPages,
                                                p + 1,
                                            ),
                                        )
                                    }
                                    disabled={!pagination.hasNext}
                                    className="rounded-full px-6"
                                >
                                    Next
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </motion.div>
        </div>
    );
}

function AddDbDialog({
    open,
    setOpen,
    onSuccess,
}: {
    open: boolean;
    setOpen: (open: boolean) => void;
    onSuccess: () => void;
}) {
    const [isLoading, setIsLoading] = useState(false);

    // Define all default values to prevent uncontrolled input warnings
    const form = useForm<DbConfigValues>({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        resolver: zodResolver(dbConfigSchema) as any,
        defaultValues: {
            connectionMode: "url",
            dbType: "POSTGRES",
            backupSchedule: "EVERY_DAY",
            label: "",
            connectionUrl: "",
            // Provide empty strings for field mode as well
            host: "",
            port: 5432,
            dbName: "",
            username: "",
            password: "",
        },
    });

    const connectionMode = form.watch("connectionMode");
    const dbType = form.watch("dbType");
    const backupSchedule = form.watch("backupSchedule");

    // Reset form when dialog opens/closes
    useEffect(() => {
        if (!open) {
            form.reset();
        }
    }, [open, form]);

    const onSubmit = async (data: DbConfigValues) => {
        setIsLoading(true);
        try {
            // Clean the data before sending to server
            // Ensure only the relevant connection mode fields are present
            const { connectionMode, ...rest } = data;
            const payload: Record<string, unknown> = {
                label: rest.label,
                dbType: rest.dbType,
                backupSchedule: rest.backupSchedule,
            };

            if (connectionMode === "url") {
                payload.connectionUrl = rest.connectionUrl;
            } else {
                payload.host = rest.host;
                payload.port = rest.port;
                payload.dbName = rest.dbName;
                payload.username = rest.username;
                payload.password = rest.password;
            }

            await api.post("/configs", payload);
            toast.success("Database added successfully");
            setOpen(false);
            onSuccess();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            const message =
                error.response?.data?.message || "Failed to add database";
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    size="lg"
                    className="rounded-full px-6 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5"
                >
                    <Plus className="mr-2 h-5 w-5" /> Add Database
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg overflow-y-auto max-h-[90vh] rounded-3xl p-8">
                <DialogHeader className="mb-6">
                    <DialogTitle className="text-2xl font-medium tracking-tight">
                        Add Database
                    </DialogTitle>
                    <DialogDescription className="text-base font-light">
                        Configure a new database connection for automated
                        backups.
                    </DialogDescription>
                </DialogHeader>
                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-6"
                >
                    <div className="space-y-3">
                        <Label htmlFor="label" className="text-sm font-medium">
                            Label
                        </Label>
                        <Input
                            id="label"
                            placeholder="e.g. Production PostgreSQL"
                            className="h-12 rounded-xl bg-muted/30 border-border/50 focus-visible:ring-primary/20"
                            {...form.register("label")}
                        />
                        {form.formState.errors.label && (
                            <p className="text-xs text-destructive font-medium">
                                {form.formState.errors.label.message}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <Label className="text-sm font-medium">
                                Database Type
                            </Label>
                            <Select
                                value={dbType}
                                onValueChange={(val) =>
                                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                    form.setValue("dbType", val as any)
                                }
                            >
                                <SelectTrigger className="h-12 rounded-xl bg-muted/30 border-border/50 focus:ring-primary/20">
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem
                                        value="POSTGRES"
                                        className="rounded-lg py-2.5"
                                    >
                                        PostgreSQL
                                    </SelectItem>
                                    <SelectItem
                                        value="MYSQL"
                                        className="rounded-lg py-2.5"
                                    >
                                        MySQL
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-3">
                            <Label className="text-sm font-medium">
                                Backup Schedule
                            </Label>
                            <Select
                                value={backupSchedule}
                                onValueChange={(val) =>
                                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                    form.setValue("backupSchedule", val as any)
                                }
                            >
                                <SelectTrigger className="h-12 rounded-xl bg-muted/30 border-border/50 focus:ring-primary/20">
                                    <SelectValue placeholder="Frequency" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem
                                        value="EVERY_HOUR"
                                        className="rounded-lg py-2.5"
                                    >
                                        Hourly
                                    </SelectItem>
                                    <SelectItem
                                        value="EVERY_3_HOURS"
                                        className="rounded-lg py-2.5"
                                    >
                                        Every 3 Hours
                                    </SelectItem>
                                    <SelectItem
                                        value="EVERY_6_HOURS"
                                        className="rounded-lg py-2.5"
                                    >
                                        Every 6 Hours
                                    </SelectItem>
                                    <SelectItem
                                        value="EVERY_DAY"
                                        className="rounded-lg py-2.5"
                                    >
                                        Daily
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-4 pt-2">
                        <Label className="text-sm font-medium">
                            Connection Method
                        </Label>
                        <div className="flex gap-6 p-1">
                            <label className="flex items-center gap-3 text-sm cursor-pointer group">
                                <div className="relative flex items-center justify-center">
                                    <input
                                        type="radio"
                                        value="url"
                                        {...form.register("connectionMode")}
                                        className="peer sr-only"
                                    />
                                    <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 peer-checked:border-primary peer-checked:bg-primary transition-all"></div>
                                    <div className="absolute w-2 h-2 rounded-full bg-background opacity-0 peer-checked:opacity-100 transition-opacity"></div>
                                </div>
                                <span className="font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                                    Connection String
                                </span>
                            </label>
                            <label className="flex items-center gap-3 text-sm cursor-pointer group">
                                <div className="relative flex items-center justify-center">
                                    <input
                                        type="radio"
                                        value="fields"
                                        {...form.register("connectionMode")}
                                        className="peer sr-only"
                                    />
                                    <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 peer-checked:border-primary peer-checked:bg-primary transition-all"></div>
                                    <div className="absolute w-2 h-2 rounded-full bg-background opacity-0 peer-checked:opacity-100 transition-opacity"></div>
                                </div>
                                <span className="font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                                    Manual Fields
                                </span>
                            </label>
                        </div>
                    </div>

                    <div className="bg-muted/10 p-6 rounded-2xl border border-border/30">
                        {connectionMode === "url" ? (
                            <div className="space-y-3">
                                <Label
                                    htmlFor="connectionUrl"
                                    className="text-sm font-medium"
                                >
                                    Connection URL
                                </Label>
                                <Input
                                    id="connectionUrl"
                                    placeholder="postgresql://user:password@host:5432/dbname"
                                    className="h-12 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20 font-mono text-sm"
                                    {...form.register("connectionUrl")}
                                />
                                {form.formState.errors.connectionUrl && (
                                    <p className="text-xs text-destructive font-medium">
                                        {
                                            form.formState.errors.connectionUrl
                                                .message
                                        }
                                    </p>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-5">
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="col-span-2 space-y-2">
                                        <Label
                                            htmlFor="host"
                                            className="text-xs font-medium text-muted-foreground"
                                        >
                                            Host
                                        </Label>
                                        <Input
                                            id="host"
                                            {...form.register("host")}
                                            placeholder="localhost"
                                            className="h-11 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20 font-mono text-sm"
                                        />
                                        {form.formState.errors.host && (
                                            <p className="text-xs text-destructive font-medium">
                                                {
                                                    form.formState.errors.host
                                                        .message
                                                }
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label
                                            htmlFor="port"
                                            className="text-xs font-medium text-muted-foreground"
                                        >
                                            Port
                                        </Label>
                                        <Input
                                            id="port"
                                            type="number"
                                            {...form.register("port", {
                                                valueAsNumber: true,
                                            })}
                                            placeholder="5432"
                                            className="h-11 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20 font-mono text-sm"
                                        />
                                        {form.formState.errors.port && (
                                            <p className="text-xs text-destructive font-medium">
                                                {
                                                    form.formState.errors.port
                                                        .message
                                                }
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="dbName"
                                        className="text-xs font-medium text-muted-foreground"
                                    >
                                        Database Name
                                    </Label>
                                    <Input
                                        id="dbName"
                                        {...form.register("dbName")}
                                        placeholder="mydb"
                                        className="h-11 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20 font-mono text-sm"
                                    />
                                    {form.formState.errors.dbName && (
                                        <p className="text-xs text-destructive font-medium">
                                            {
                                                form.formState.errors.dbName
                                                    .message
                                            }
                                        </p>
                                    )}
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label
                                            htmlFor="username"
                                            className="text-xs font-medium text-muted-foreground"
                                        >
                                            Username
                                        </Label>
                                        <Input
                                            id="username"
                                            {...form.register("username")}
                                            placeholder="postgres"
                                            className="h-11 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20 font-mono text-sm"
                                        />
                                        {form.formState.errors.username && (
                                            <p className="text-xs text-destructive font-medium">
                                                {
                                                    form.formState.errors
                                                        .username.message
                                                }
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label
                                            htmlFor="password"
                                            className="text-xs font-medium text-muted-foreground"
                                        >
                                            Password
                                        </Label>
                                        <Input
                                            id="password"
                                            type="password"
                                            {...form.register("password")}
                                            placeholder="••••••••"
                                            className="h-11 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20 font-mono text-sm"
                                        />
                                        {form.formState.errors.password && (
                                            <p className="text-xs text-destructive font-medium">
                                                {
                                                    form.formState.errors
                                                        .password.message
                                                }
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="pt-4">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setOpen(false)}
                            className="rounded-full px-6"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="rounded-full px-8 shadow-sm"
                        >
                            {isLoading && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Save Configuration
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
