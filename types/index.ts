export interface User {
    id: string;
    email: string;
    name?: string;
    createdAt: string;
}

export type DbType = "POSTGRES" | "MYSQL";
export type BackupStatus = "PENDING" | "IN_PROGRESS" | "SUCCESS" | "FAILED";
export type BackupSchedule =
    | "EVERY_HOUR"
    | "EVERY_3_HOURS"
    | "EVERY_6_HOURS"
    | "EVERY_DAY";

export interface DbConfig {
    id: string;
    userId: string;
    label: string;
    dbType: DbType;
    host?: string;
    port?: number;
    dbName?: string;
    username?: string;
    // encryptedPassword generally not sent
    // encryptedConnectionUrl generally not sent
    connectionUrl?: string; // For client display if needed, or input
    connectionMode: "url" | "fields";
    isPaused: boolean;
    backupSchedule: BackupSchedule;
    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;
    _count?: {
        backups: number;
    };
}

export interface Backup {
    id: string;
    configId: string;
    status: BackupStatus;
    s3Url?: string;
    fileName?: string;
    errorMessage?: string;
    createdAt: string;
    updatedAt: string;
}

export interface ApiError {
    success: boolean;
    message: string;
    errors?: { field: string; message: string }[];
}

export interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}

export interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data: T;
    pagination?: Pagination;
}

// ─── Analytics / Stats types ──────────────────────────────────────────────────

export interface DailyActivity {
    date: string; // YYYY-MM-DD
    total: number;
    success: number;
    failed: number;
}

/** Per-config analytics — returned by GET /api/configs/:id/stats */
export interface ConfigStats {
    totalBackups: number;
    successCount: number;
    failedCount: number;
    inProgressCount: number;
    successRate: number; // 0-100
    lastBackup: {
        id: string;
        status: BackupStatus;
        fileName?: string;
        errorMessage?: string;
        createdAt: string;
    } | null;
    lastSuccessfulBackup: {
        id: string;
        fileName?: string;
        createdAt: string;
    } | null;
    dailyActivity: DailyActivity[]; // last 30 days
}

/** Per-config summary inside dashboard stats */
export interface ConfigSummary {
    id: string;
    label: string;
    dbType: DbType;
    isPaused: boolean;
    backupSchedule: BackupSchedule;
    totalBackups: number;
    successfulBackups: number;
    failedBackups: number;
    successRate: number; // 0-100
    lastBackup: { status: BackupStatus; createdAt: string } | null;
}

/** Dashboard-level summary — returned by GET /api/configs/stats */
export interface DashboardStats {
    totalConfigs: number;
    activeConfigs: number;
    pausedConfigs: number;
    totalBackups: number;
    successfulBackups: number;
    failedBackups: number;
    successfulBackupsLast24h: number;
    last7dActivity: DailyActivity[];
    configSummaries: ConfigSummary[];
}

export type RestoreStatus = "SUCCESS" | "FAILED";
export type RestoreTargetType = "same" | "saved" | "adhoc";

export interface RestoreHistory {
    id: string;
    configId: string;
    backupId: string;
    backupFileName?: string | null;
    backupCreatedAt?: string | null;
    targetType: RestoreTargetType;
    targetConfigId?: string | null;
    targetConfigLabel?: string | null;
    targetDbType: string;
    targetConnectionMode: string;
    targetConnectionUrl?: string | null;
    targetHost?: string | null;
    targetPort?: number | null;
    targetDbName?: string | null;
    targetUsername?: string | null;
    status: RestoreStatus;
    errorMessage?: string | null;
    restoredAt: string;
}
