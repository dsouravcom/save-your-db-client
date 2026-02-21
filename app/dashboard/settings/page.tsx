"use client";

import { useAuth } from "@/context/auth-context";
import { motion } from "framer-motion";
import { Calendar, Mail, Shield, User } from "lucide-react";

export default function SettingsPage() {
    const { user } = useAuth();

    if (!user) {
        return null;
    }

    const containerVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.4, ease: "easeOut" as const },
        },
    };

    return (
        <div className="max-w-4xl mx-auto p-6 space-y-8">
            <motion.div
                initial="hidden"
                animate="visible"
                variants={containerVariants}
                className="space-y-2"
            >
                <h1 className="text-3xl font-bold tracking-tight text-foreground/90">
                    Settings
                </h1>
                <p className="text-muted-foreground text-lg">
                    Manage your account preferences and profile.
                </p>
            </motion.div>

            <motion.div
                initial="hidden"
                animate="visible"
                variants={containerVariants}
                transition={{ delay: 0.1 }}
                className="bg-card/50 backdrop-blur-xl border border-border/50 rounded-3xl p-8 shadow-sm"
            >
                <div className="flex items-center gap-6 mb-8 pb-8 border-b border-border/50">
                    <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-bold border-4 border-background shadow-lg">
                        {user.name
                            ? user.name[0].toUpperCase()
                            : user.email[0].toUpperCase()}
                    </div>
                    <div>
                        <h2 className="text-2xl font-semibold text-foreground/90">
                            {user.name || "User Profile"}
                        </h2>
                        <p className="text-muted-foreground">{user.email}</p>
                    </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Mail className="w-4 h-4" /> Email Address
                        </label>
                        <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 font-medium text-foreground/80">
                            {user.email}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <User className="w-4 h-4" /> Full Name
                        </label>
                        <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 font-medium text-foreground/80">
                            {user.name || "Not set"}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Shield className="w-4 h-4" /> User ID
                        </label>
                        <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 font-mono text-sm text-foreground/80 break-all">
                            {user.id}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Calendar className="w-4 h-4" /> Joined Date
                        </label>
                        <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 font-medium text-foreground/80">
                            {new Date(user.createdAt).toLocaleDateString(
                                undefined,
                                {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                },
                            )}
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
