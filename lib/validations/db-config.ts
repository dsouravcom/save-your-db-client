import * as z from "zod";

export const dbConfigSchema = z
    .object({
        label: z.string().min(1, "Label is required"),
        dbType: z.enum(["POSTGRES", "MYSQL"]),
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
            if (!data.port) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Port is required",
                    path: ["port"],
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
            if (!data.password || data.password.trim() === "") {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Password is required",
                    path: ["password"],
                });
            }
        }
    });

export type DbConfigValues = z.infer<typeof dbConfigSchema>;
