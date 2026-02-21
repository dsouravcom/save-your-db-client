"use client";

import api from "@/lib/api";
import { LoginValues, RegisterValues } from "@/lib/validations/auth";
import { ApiResponse, User } from "@/types";
import axios from "axios";
import { useRouter } from "next/navigation";
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";
import { toast } from "sonner";

// ─── tiny helper so we never need `any` in catch blocks ──────────────────────
function extractMessage(error: unknown, fallback: string): string {
    if (axios.isAxiosError(error)) {
        return (
            error.response?.data?.errors?.[0]?.message ||
            error.response?.data?.message ||
            fallback
        );
    }
    return fallback;
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (data: LoginValues) => Promise<void>;
    register: (data: RegisterValues) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const fetchProfile = useCallback(async () => {
        try {
            const res = await api.get<ApiResponse<User>>("/auth/profile");
            setUser(res.data.data);
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    const login = async (credentials: LoginValues) => {
        try {
            const res = await api.post<ApiResponse<User>>(
                "/auth/login",
                credentials,
            );
            setUser(res.data.data);
            toast.success("Welcome back!");
            router.push("/dashboard");
        } catch (error: unknown) {
            const message = extractMessage(error, "Login failed");
            toast.error(message);
            throw error;
        }
    };

    const register = async (credentials: RegisterValues) => {
        try {
            const res = await api.post<ApiResponse<User>>(
                "/auth/register",
                credentials,
            );
            toast.success(
                res.data.message || "Account created! Please log in.",
            );
            router.push("/login");
        } catch (error: unknown) {
            const message = extractMessage(error, "Registration failed");
            toast.error(message);
            throw error;
        }
    };

    const logout = async () => {
        try {
            await api.post("/auth/logout");
        } catch (error) {
            console.error("Logout failed", error);
        } finally {
            setUser(null);
            toast.success("Logged out successfully");
            router.push("/");
        }
    };

    return (
        <AuthContext.Provider
            value={{ user, loading, login, register, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};
