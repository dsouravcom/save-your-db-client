"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
                <Loader2 className="w-8 h-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        Dashboard
                    </h1>
                    <p className="text-muted-foreground">
                        Manage your database backups.
                    </p>
                </div>
                <AddDbDialog
                    open={dialogOpen}
                    setOpen={setDialogOpen}
                    onSuccess={fetchDbConfigs}
                />
            </div>

            {/* ── Stats overview ─────────────────────────────────────── */}
            {dashStats && (
                <div className="space-y-4">
                    {/* KPI cards */}
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-lg border bg-card p-4 flex items-start gap-3">
                            <div className="p-2 rounded-md bg-blue-50">
                                <Database className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                    Total Databases
                                </p>
                                <p className="text-2xl font-bold">
                                    {dashStats.totalConfigs}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {dashStats.activeConfigs} active
                                    {dashStats.pausedConfigs > 0 &&
                                        `, ${dashStats.pausedConfigs} paused`}
                                </p>
                            </div>
                        </div>

                        <div className="rounded-lg border bg-card p-4 flex items-start gap-3">
                            <div className="p-2 rounded-md bg-green-50">
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                    Successful Backups
                                </p>
                                <p className="text-2xl font-bold">
                                    {dashStats.successfulBackups}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {dashStats.successfulBackupsLast24h} in last
                                    24h
                                </p>
                            </div>
                        </div>

                        <div className="rounded-lg border bg-card p-4 flex items-start gap-3">
                            <div className="p-2 rounded-md bg-red-50">
                                <XCircle className="h-4 w-4 text-red-500" />
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                    Failed Backups
                                </p>
                                <p className="text-2xl font-bold">
                                    {dashStats.failedBackups}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {dashStats.totalBackups > 0
                                        ? `${Math.round((dashStats.successfulBackups / dashStats.totalBackups) * 100)}% success rate`
                                        : "No backups yet"}
                                </p>
                            </div>
                        </div>

                        <div className="rounded-lg border bg-card p-4 flex items-start gap-3">
                            <div className="p-2 rounded-md bg-purple-50">
                                <ServerCrash className="h-4 w-4 text-purple-600" />
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                    Total Backups
                                </p>
                                <p className="text-2xl font-bold">
                                    {dashStats.totalBackups}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    across all databases
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* 7-day activity chart */}
                    {dashStats.last7dActivity.some((d) => d.total > 0) && (
                        <div className="rounded-lg border bg-card p-4">
                            <div className="flex items-center gap-2 mb-3">
                                <Activity className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-medium">
                                    Last 7 Days Activity
                                </span>
                            </div>
                            <div className="flex items-end gap-1.5 h-14">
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
                                            className="flex-1 flex flex-col items-center gap-0.5 group"
                                            title={`${format(new Date(d.date), "MMM d")}: ${d.success} ok, ${d.failed} failed`}
                                        >
                                            {d.total === 0 ? (
                                                <div className="w-full h-1 rounded-sm bg-muted" />
                                            ) : (
                                                <div
                                                    className="w-full rounded-sm transition-all"
                                                    style={{
                                                        height: `${Math.max(pct, 8)}%`,
                                                        backgroundColor:
                                                            d.failed > 0
                                                                ? "#ef4444"
                                                                : "#22c55e",
                                                    }}
                                                />
                                            )}
                                            <span className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 whitespace-nowrap">
                                                {format(
                                                    new Date(d.date),
                                                    "MM/dd",
                                                )}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <span className="w-2 h-2 rounded-sm bg-green-500 inline-block" />
                                    Success
                                </span>
                                <span className="flex items-center gap-1">
                                    <span className="w-2 h-2 rounded-sm bg-red-400 inline-block" />
                                    Failed
                                </span>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {loading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="h-24 bg-muted animate-pulse rounded-lg"
                        />
                    ))}
                </div>
            ) : dbConfigs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-muted/20 border-2 border-dashed rounded-lg">
                    <Database className="w-16 h-16 text-muted-foreground mb-4 opacity-50" />
                    <h2 className="text-xl font-semibold mb-2">
                        No databases configured
                    </h2>
                    <p className="text-muted-foreground mb-6">
                        Start by adding your first database connection.
                    </p>
                    <Button onClick={() => setDialogOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" /> Add Database
                    </Button>
                </div>
            ) : (
                <>
                    <Card>
                        <CardHeader>
                            <CardTitle>Databases</CardTitle>
                            <div className="text-sm text-muted-foreground">
                                {pagination?.total || 0} configurations found
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {dbConfigs.map((config) => (
                                <div
                                    key={config.id}
                                    className="relative flex items-center border rounded-lg group hover:bg-muted/50 transition-all"
                                >
                                    <Link
                                        href={`/dashboard/${config.id}`}
                                        className="flex items-center gap-4 flex-1 p-4 min-w-0"
                                    >
                                        <div
                                            className={`p-2 rounded-full shrink-0 ${
                                                config.isPaused
                                                    ? "bg-muted"
                                                    : "bg-primary/10"
                                            }`}
                                        >
                                            <Database
                                                className={`w-6 h-6 ${
                                                    config.isPaused
                                                        ? "text-muted-foreground"
                                                        : config.dbType ===
                                                            "POSTGRES"
                                                          ? "text-blue-600"
                                                          : "text-orange-600"
                                                }`}
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="font-semibold text-lg items-center flex gap-2">
                                                {config.label}
                                                {config.isPaused && (
                                                    <span className="text-xs font-medium bg-orange-100 text-orange-700 border border-orange-200 px-2 py-0.5 rounded-full">
                                                        Paused
                                                    </span>
                                                )}
                                                <ArrowRight className="w-4 h-4 opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-muted-foreground" />
                                            </h3>
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1 flex-wrap">
                                                <span className="font-medium bg-muted px-2 py-0.5 rounded text-xs">
                                                    {config.dbType}
                                                </span>
                                                <span>•</span>
                                                <span>
                                                    {config.isPaused
                                                        ? "Backups paused"
                                                        : `Runs ${config.backupSchedule.replace(/_/g, " ").toLowerCase()}`}
                                                </span>
                                                {config.host && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="truncate max-w-50 font-mono text-xs bg-muted px-1 rounded">
                                                            {config.host}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                    <div className="pr-3 shrink-0">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    title="Options"
                                                >
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        router.push(
                                                            `/dashboard/${config.id}/edit`,
                                                        )
                                                    }
                                                >
                                                    <Pencil className="mr-2 h-4 w-4" />
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        handleTogglePause(
                                                            config.id,
                                                        )
                                                    }
                                                    className={
                                                        config.isPaused
                                                            ? "text-green-600 focus:text-green-600"
                                                            : "text-orange-600 focus:text-orange-600"
                                                    }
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
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    {pagination && pagination.totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 pt-8">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setPage((p) => Math.max(1, p - 1))
                                }
                                disabled={!pagination.hasPrev}
                            >
                                Previous
                            </Button>
                            <div className="text-sm text-muted-foreground tabular-nums">
                                Page {pagination.page} of{" "}
                                {pagination.totalPages}
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setPage((p) =>
                                        Math.min(pagination.totalPages, p + 1),
                                    )
                                }
                                disabled={!pagination.hasNext}
                            >
                                Next
                            </Button>
                        </div>
                    )}
                </>
            )}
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
                <Button>
                    <Plus className="mr-2 h-4 w-4" /> Add Database
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md overflow-y-auto max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>Add Database</DialogTitle>
                    <DialogDescription>
                        Configure a new database connection for automated
                        backups.
                    </DialogDescription>
                </DialogHeader>
                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4 py-4"
                >
                    <div className="space-y-2">
                        <Label htmlFor="label">Label</Label>
                        <Input
                            id="label"
                            placeholder="My Production DB"
                            {...form.register("label")}
                        />
                        {form.formState.errors.label && (
                            <p className="text-xs text-destructive">
                                {form.formState.errors.label.message}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Type</Label>
                            <Select
                                value={dbType}
                                onValueChange={(val) =>
                                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                    form.setValue("dbType", val as any)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="POSTGRES">
                                        PostgreSQL
                                    </SelectItem>
                                    <SelectItem value="MYSQL">MySQL</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Schedule</Label>
                            <Select
                                value={backupSchedule}
                                onValueChange={(val) =>
                                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                    form.setValue("backupSchedule", val as any)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Frequency" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="EVERY_HOUR">
                                        Hourly
                                    </SelectItem>
                                    <SelectItem value="EVERY_3_HOURS">
                                        Every 3 Hours
                                    </SelectItem>
                                    <SelectItem value="EVERY_6_HOURS">
                                        Every 6 Hours
                                    </SelectItem>
                                    <SelectItem value="EVERY_DAY">
                                        Daily
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Connection Method</Label>
                        <div className="flex gap-4">
                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                                <input
                                    type="radio"
                                    value="url"
                                    {...form.register("connectionMode")}
                                    className="accent-primary"
                                />
                                Connection String
                            </label>
                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                                <input
                                    type="radio"
                                    value="fields"
                                    {...form.register("connectionMode")}
                                    className="accent-primary"
                                />
                                Manual Fields
                            </label>
                        </div>
                    </div>

                    {connectionMode === "url" ? (
                        <div className="space-y-2">
                            <Label htmlFor="connectionUrl">
                                Connection URL
                            </Label>
                            <Input
                                id="connectionUrl"
                                placeholder="postgresql://user:password@host:5432/dbname"
                                {...form.register("connectionUrl")}
                            />
                            {form.formState.errors.connectionUrl && (
                                <p className="text-xs text-destructive">
                                    {
                                        form.formState.errors.connectionUrl
                                            .message
                                    }
                                </p>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <Label htmlFor="host">Host</Label>
                                    <Input
                                        id="host"
                                        {...form.register("host")}
                                        placeholder="localhost"
                                    />
                                    {form.formState.errors.host && (
                                        <p className="text-xs text-destructive">
                                            {form.formState.errors.host.message}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="port">Port</Label>
                                    <Input
                                        id="port"
                                        type="number"
                                        {...form.register("port", {
                                            valueAsNumber: true,
                                        })}
                                        placeholder="5432"
                                    />
                                    {form.formState.errors.port && (
                                        <p className="text-xs text-destructive">
                                            {form.formState.errors.port.message}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="dbName">Database Name</Label>
                                <Input
                                    id="dbName"
                                    {...form.register("dbName")}
                                    placeholder="mydb"
                                />
                                {form.formState.errors.dbName && (
                                    <p className="text-xs text-destructive">
                                        {form.formState.errors.dbName.message}
                                    </p>
                                )}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <Label htmlFor="username">Username</Label>
                                    <Input
                                        id="username"
                                        {...form.register("username")}
                                        placeholder="postgres"
                                    />
                                    {form.formState.errors.username && (
                                        <p className="text-xs text-destructive">
                                            {
                                                form.formState.errors.username
                                                    .message
                                            }
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="password">Password</Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        {...form.register("password")}
                                        placeholder="******"
                                    />
                                    {form.formState.errors.password && (
                                        <p className="text-xs text-destructive">
                                            {
                                                form.formState.errors.password
                                                    .message
                                            }
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading}>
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
