"use client";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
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
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!config) return null;

    return (
        <div className="max-w-2xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
            <div className="flex items-center gap-4">
                <Link href={`/dashboard/${configId}`}>
                    <Button variant="ghost" size="icon">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Edit Configuration
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        Updating:{" "}
                        <span className="font-medium">{config.label}</span>
                    </p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Database Details</CardTitle>
                    <CardDescription>
                        Update the connection details for this database.
                        Credentials are stored encrypted. Leave password /
                        connection URL blank to keep the existing value.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form
                        onSubmit={form.handleSubmit(onSubmit)}
                        className="space-y-5"
                    >
                        {/* Label */}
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

                        {/* DB Type (read-only) */}
                        <div className="space-y-2">
                            <Label>Database Type</Label>
                            <div className="flex items-center h-10 px-3 rounded-md border bg-muted text-sm text-muted-foreground">
                                {config.dbType}
                                <span className="ml-2 text-xs opacity-60">
                                    (cannot be changed)
                                </span>
                            </div>
                        </div>

                        {/* Schedule */}
                        <div className="space-y-2">
                            <Label>Backup Schedule</Label>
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

                        {/* Connection Mode toggle */}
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
                                    placeholder={
                                        config.connectionMode === "url"
                                            ? "Re-enter to update (hidden for security)"
                                            : "postgresql://user:password@host:5432/dbname"
                                    }
                                    {...form.register("connectionUrl")}
                                />
                                {config.connectionMode === "url" && (
                                    <p className="text-xs text-muted-foreground">
                                        Your stored URL is encrypted. Leave
                                        blank to keep the existing one (only
                                        possible if not switching modes).
                                    </p>
                                )}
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
                                                {
                                                    form.formState.errors.host
                                                        .message
                                                }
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
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="dbName">
                                        Database Name
                                    </Label>
                                    <Input
                                        id="dbName"
                                        {...form.register("dbName")}
                                        placeholder="mydb"
                                    />
                                    {form.formState.errors.dbName && (
                                        <p className="text-xs text-destructive">
                                            {
                                                form.formState.errors.dbName
                                                    .message
                                            }
                                        </p>
                                    )}
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="space-y-1">
                                        <Label htmlFor="username">
                                            Username
                                        </Label>
                                        <Input
                                            id="username"
                                            {...form.register("username")}
                                            placeholder="postgres"
                                        />
                                        {form.formState.errors.username && (
                                            <p className="text-xs text-destructive">
                                                {
                                                    form.formState.errors
                                                        .username.message
                                                }
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="password">
                                            Password{" "}
                                            <span className="text-xs text-muted-foreground font-normal">
                                                (leave blank to keep existing)
                                            </span>
                                        </Label>
                                        <Input
                                            id="password"
                                            type="password"
                                            {...form.register("password")}
                                            placeholder="Leave blank to keep existing"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                    router.push(`/dashboard/${configId}`)
                                }
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSaving}>
                                {isSaving ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <Save className="mr-2 h-4 w-4" />
                                )}
                                Save Changes
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
