"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import api from "@/lib/api";
import { ApiResponse, DbConfig } from "@/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

// Edit schema — password and connectionUrl are optional (only re-sent if changed)
const editDbConfigSchema = z
    .object({
        label: z.string().min(1, "Label is required"),
        backupSchedule: z.enum([
            "EVERY_HOUR",
            "EVERY_3_HOURS",
            "EVERY_6_HOURS",
            "EVERY_DAY",
        ]),
        connectionMode: z.enum(["url", "fields"]),
        connectionUrl: z.string().optional(),
        host: z.string().optional(),
        port: z.coerce.number().optional(),
        dbName: z.string().optional(),
        username: z.string().optional(),
        password: z.string().optional(),
    })
    .superRefine((data, ctx) => {
        if (data.connectionMode === "url") {
            if (!data.connectionUrl || data.connectionUrl.trim() === "") {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Connection URL is required",
                    path: ["connectionUrl"],
                });
            }
        } else {
            if (!data.host || data.host.trim() === "") {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Host is required",
                    path: ["host"],
                });
            }
            if (!data.dbName || data.dbName.trim() === "") {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Database Name is required",
                    path: ["dbName"],
                });
            }
            if (!data.username || data.username.trim() === "") {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Username is required",
                    path: ["username"],
                });
            }
        }
    });

type EditDbConfigValues = z.infer<typeof editDbConfigSchema>;

export default function EditDbConfigPage() {
    const params = useParams();
    const router = useRouter();
    const configId = params.id as string;

    const [config, setConfig] = useState<DbConfig | null>(null);
    const [loadingConfig, setLoadingConfig] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const form = useForm<EditDbConfigValues>({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        resolver: zodResolver(editDbConfigSchema) as any,
        defaultValues: {
            label: "",
            backupSchedule: "EVERY_DAY",
            connectionMode: "url",
            connectionUrl: "",
            host: "",
            port: 5432,
            dbName: "",
            username: "",
            password: "",
        },
    });

    const connectionMode = form.watch("connectionMode");
    const backupSchedule = form.watch("backupSchedule");

    useEffect(() => {
        const fetch = async () => {
            try {
                setLoadingConfig(true);
                const res = await api.get<ApiResponse<DbConfig>>(
                    `/configs/${configId}`,
                );
                const data = res.data.data;
                setConfig(data);
                // Pre-fill the form with existing values
                form.reset({
                    label: data.label,
                    backupSchedule: data.backupSchedule,
                    connectionMode: data.connectionMode,
                    // Connection credentials are not returned for security.
                    // User must re-enter them to change.
                    connectionUrl: "",
                    host: data.host || "",
                    port: data.port || 5432,
                    dbName: data.dbName || "",
                    username: data.username || "",
                    password: "",
                });
            } catch (error) {
                console.error(error);
                toast.error("Failed to load configuration");
                router.push("/dashboard");
            } finally {
                setLoadingConfig(false);
            }
        };

        fetch();
    }, [configId, form, router]);

    const onSubmit = async (data: EditDbConfigValues) => {
        setIsSaving(true);
        try {
            const { connectionMode: mode, ...rest } = data;
            const payload: Record<string, unknown> = {
                label: rest.label,
                backupSchedule: rest.backupSchedule,
            };

            if (mode === "url") {
                // Only send connectionUrl if the user typed something
                if (rest.connectionUrl && rest.connectionUrl.trim() !== "") {
                    payload.connectionUrl = rest.connectionUrl;
                }
            } else {
                // Fields mode
                if (rest.host) payload.host = rest.host;
                if (rest.port) payload.port = rest.port;
                if (rest.dbName) payload.dbName = rest.dbName;
                if (rest.username) payload.username = rest.username;
                // Only include password if the user typed a new one
                if (rest.password && rest.password.trim() !== "") {
                    payload.password = rest.password;
                }
                // Signal to server we're in fields mode if no other field data
                // by ensuring at least host is passed when it already existed
                if (!payload.host && config?.host) {
                    payload.host = config.host;
                }
            }

            await api.patch(`/configs/${configId}`, payload);
            toast.success("Configuration updated successfully.");
            router.push(`/dashboard/${configId}`);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            const message =
                error.response?.data?.message ||
                "Failed to update configuration";
            toast.error(message);
        } finally {
            setIsSaving(false);
        }
    };

    if (loadingConfig) {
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

    if (!config) return null;

    return (
        <div className="max-w-3xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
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
                    <h1 className="text-3xl font-medium tracking-tight">
                        Edit Configuration
                    </h1>
                    <p className="text-muted-foreground font-light mt-1">
                        Updating:{" "}
                        <span className="font-medium text-foreground">
                            {config.label}
                        </span>
                    </p>
                </div>
            </div>

            <div className="bg-card border border-border/50 rounded-3xl shadow-sm overflow-hidden">
                <div className="p-6 border-b border-border/50 bg-muted/10">
                    <h2 className="text-lg font-medium">Database Details</h2>
                    <p className="text-sm text-muted-foreground font-light mt-1">
                        Update the connection details for this database.
                        Credentials are stored encrypted. Leave password /
                        connection URL blank to keep the existing value.
                    </p>
                </div>
                <div className="p-6 sm:p-8">
                    <form
                        onSubmit={form.handleSubmit(onSubmit)}
                        className="space-y-6"
                    >
                        {/* Label */}
                        <div className="space-y-2">
                            <Label
                                htmlFor="label"
                                className="text-sm font-medium"
                            >
                                Label
                            </Label>
                            <Input
                                id="label"
                                placeholder="My Production DB"
                                className="h-12 rounded-xl bg-muted/30 border-border/50 focus-visible:ring-primary/20"
                                {...form.register("label")}
                            />
                            {form.formState.errors.label && (
                                <p className="text-xs text-destructive font-medium">
                                    {form.formState.errors.label.message}
                                </p>
                            )}
                        </div>

                        {/* DB Type (read-only) */}
                        <div className="space-y-2">
                            <Label className="text-sm font-medium">
                                Database Type
                            </Label>
                            <div className="flex items-center h-12 px-4 rounded-xl border border-border/50 bg-muted/30 text-sm text-muted-foreground font-medium">
                                {config.dbType}
                                <span className="ml-2 text-xs font-light opacity-70">
                                    (cannot be changed)
                                </span>
                            </div>
                        </div>

                        {/* Schedule */}
                        <div className="space-y-2">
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
                                <SelectTrigger className="h-12 rounded-xl bg-muted/30 border-border/50">
                                    <SelectValue placeholder="Frequency" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-border/50">
                                    <SelectItem
                                        value="EVERY_HOUR"
                                        className="rounded-lg"
                                    >
                                        Hourly
                                    </SelectItem>
                                    <SelectItem
                                        value="EVERY_3_HOURS"
                                        className="rounded-lg"
                                    >
                                        Every 3 Hours
                                    </SelectItem>
                                    <SelectItem
                                        value="EVERY_6_HOURS"
                                        className="rounded-lg"
                                    >
                                        Every 6 Hours
                                    </SelectItem>
                                    <SelectItem
                                        value="EVERY_DAY"
                                        className="rounded-lg"
                                    >
                                        Daily
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Connection Mode toggle */}
                        <div className="space-y-3 pt-2">
                            <Label className="text-sm font-medium">
                                Connection Method
                            </Label>
                            <div className="flex gap-6 p-4 rounded-xl border border-border/50 bg-muted/10">
                                <label className="flex items-center gap-3 text-sm font-medium cursor-pointer group">
                                    <div className="relative flex items-center justify-center">
                                        <input
                                            type="radio"
                                            value="url"
                                            {...form.register("connectionMode")}
                                            className="peer sr-only"
                                        />
                                        <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 peer-checked:border-primary peer-checked:bg-primary transition-all"></div>
                                        <div className="absolute w-2 h-2 rounded-full bg-white opacity-0 peer-checked:opacity-100 transition-opacity"></div>
                                    </div>
                                    <span className="group-hover:text-primary transition-colors">
                                        Connection String
                                    </span>
                                </label>
                                <label className="flex items-center gap-3 text-sm font-medium cursor-pointer group">
                                    <div className="relative flex items-center justify-center">
                                        <input
                                            type="radio"
                                            value="fields"
                                            {...form.register("connectionMode")}
                                            className="peer sr-only"
                                        />
                                        <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 peer-checked:border-primary peer-checked:bg-primary transition-all"></div>
                                        <div className="absolute w-2 h-2 rounded-full bg-white opacity-0 peer-checked:opacity-100 transition-opacity"></div>
                                    </div>
                                    <span className="group-hover:text-primary transition-colors">
                                        Manual Fields
                                    </span>
                                </label>
                            </div>
                        </div>

                        <div className="p-5 rounded-2xl border border-border/50 bg-muted/5 space-y-4">
                            {connectionMode === "url" ? (
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="connectionUrl"
                                        className="text-sm font-medium"
                                    >
                                        Connection URL
                                    </Label>
                                    <Input
                                        id="connectionUrl"
                                        className="h-12 rounded-xl bg-background border-border/50 font-mono text-sm focus-visible:ring-primary/20"
                                        placeholder={
                                            config.connectionMode === "url"
                                                ? "Re-enter to update (hidden for security)"
                                                : "postgresql://user:password@host:5432/dbname"
                                        }
                                        {...form.register("connectionUrl")}
                                    />
                                    {config.connectionMode === "url" && (
                                        <p className="text-xs text-muted-foreground font-light mt-1.5">
                                            Your stored URL is encrypted. Leave
                                            blank to keep the existing one (only
                                            possible if not switching modes).
                                        </p>
                                    )}
                                    {form.formState.errors.connectionUrl && (
                                        <p className="text-xs text-destructive font-medium">
                                            {
                                                form.formState.errors
                                                    .connectionUrl.message
                                            }
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="space-y-2 sm:col-span-2">
                                            <Label
                                                htmlFor="host"
                                                className="text-sm font-medium"
                                            >
                                                Host
                                            </Label>
                                            <Input
                                                id="host"
                                                className="h-12 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20"
                                                {...form.register("host")}
                                                placeholder="localhost"
                                            />
                                            {form.formState.errors.host && (
                                                <p className="text-xs text-destructive font-medium">
                                                    {
                                                        form.formState.errors
                                                            .host.message
                                                    }
                                                </p>
                                            )}
                                        </div>
                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="port"
                                                className="text-sm font-medium"
                                            >
                                                Port
                                            </Label>
                                            <Input
                                                id="port"
                                                type="number"
                                                className="h-12 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20"
                                                {...form.register("port", {
                                                    valueAsNumber: true,
                                                })}
                                                placeholder="5432"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label
                                            htmlFor="dbName"
                                            className="text-sm font-medium"
                                        >
                                            Database Name
                                        </Label>
                                        <Input
                                            id="dbName"
                                            className="h-12 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20"
                                            {...form.register("dbName")}
                                            placeholder="mydb"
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
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="username"
                                                className="text-sm font-medium"
                                            >
                                                Username
                                            </Label>
                                            <Input
                                                id="username"
                                                className="h-12 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20"
                                                {...form.register("username")}
                                                placeholder="postgres"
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
                                                className="text-sm font-medium flex items-center justify-between"
                                            >
                                                <span>Password</span>
                                                <span className="text-[10px] text-muted-foreground font-light uppercase tracking-wider">
                                                    Optional
                                                </span>
                                            </Label>
                                            <Input
                                                id="password"
                                                type="password"
                                                className="h-12 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20"
                                                {...form.register("password")}
                                                placeholder="Leave blank to keep existing"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-6 border-t border-border/50">
                            <Button
                                type="button"
                                variant="outline"
                                className="h-12 rounded-xl px-6"
                                onClick={() =>
                                    router.push(`/dashboard/${configId}`)
                                }
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSaving}
                                className="h-12 rounded-xl px-8 shadow-sm"
                            >
                                {isSaving ? (
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                ) : (
                                    <Save className="mr-2 h-5 w-5" />
                                )}
                                Save Changes
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
