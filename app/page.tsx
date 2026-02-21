"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { motion } from "framer-motion";
import {
    ArrowRight,
    Clock,
    Database,
    RefreshCw,
    Server,
    ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function Home() {
    const { user } = useAuth();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMounted(true);
    }, []);

    const fadeIn = {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.5 },
    };

    const stagger = {
        animate: {
            transition: {
                staggerChildren: 0.1,
            },
        },
    };

    if (!mounted) return null;

    return (
        <div className="flex flex-col min-h-screen">
            {/* Hero Section */}
            <section className="relative flex-1 flex flex-col items-center justify-center py-20 px-4 sm:px-6 lg:px-8 overflow-hidden bg-background">
                <div className="absolute inset-0 -z-10 h-full w-full bg-white dark:bg-black bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px]">
                    <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary/20 opacity-20 blur-[100px]" />
                </div>

                <motion.div
                    initial="initial"
                    animate="animate"
                    variants={stagger}
                    className="text-center max-w-4xl mx-auto space-y-8"
                >
                    <motion.div variants={fadeIn} className="space-y-4">
                        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/60 dark:to-primary/40 pb-2">
                            SaveYourDB
                        </h1>
                        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                            Production-grade database backups made simple.
                            Secure, automated, and ready to restore in seconds.
                        </p>
                    </motion.div>

                    <motion.div
                        variants={fadeIn}
                        className="flex flex-col sm:flex-row items-center justify-center gap-4"
                    >
                        {user ? (
                            <Button
                                size="lg"
                                asChild
                                className="h-12 px-8 text-lg"
                            >
                                <Link href="/dashboard">
                                    Go to Dashboard{" "}
                                    <ArrowRight className="ml-2 h-5 w-5" />
                                </Link>
                            </Button>
                        ) : (
                            <>
                                <Button
                                    size="lg"
                                    asChild
                                    className="h-12 px-8 text-lg"
                                >
                                    <Link href="/register">
                                        Get Started Free{" "}
                                        <ArrowRight className="ml-2 h-5 w-5" />
                                    </Link>
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="lg"
                                    asChild
                                    className="h-12 px-8 text-lg shadow-sm border"
                                >
                                    <Link href="/login">Login</Link>
                                </Button>
                            </>
                        )}
                    </motion.div>
                </motion.div>
            </section>

            {/* Features Section */}
            <section className="py-20 bg-muted/30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold tracking-tight">
                            Everything you need to sleep soundly
                        </h2>
                        <p className="mt-4 text-lg text-muted-foreground">
                            Robust features designed for developers and
                            businesses.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <FeatureCard
                            icon={<Clock className="h-10 w-10 text-blue-500" />}
                            title="Automated Everything"
                            description="Set your cron schedule once and forget it. We handle the backups automatically."
                        />
                        <FeatureCard
                            icon={
                                <ShieldCheck className="h-10 w-10 text-green-500" />
                            }
                            title="Secure Storage"
                            description="Backups are encrypted and stored safely in your preferred cloud provider (S3)."
                        />
                        <FeatureCard
                            icon={
                                <RefreshCw className="h-10 w-10 text-purple-500" />
                            }
                            title="One-Click Restore"
                            description="Disaster recovery made simple. Restore any database version with a single command."
                        />
                        <FeatureCard
                            icon={
                                <Database className="h-10 w-10 text-orange-500" />
                            }
                            title="Multi-DB Support"
                            description="Currently supporting PostgreSQL, with MySQL and MongoDB support coming soon."
                        />
                        <FeatureCard
                            icon={
                                <Server className="h-10 w-10 text-gray-500" />
                            }
                            title="Self-Hosted Friendly"
                            description="Deploy our agent alongside your database or use our managed cloud service."
                        />
                        <FeatureCard
                            icon={
                                <ArrowRight className="h-10 w-10 text-pink-500" />
                            }
                            title="Notification Alerts"
                            description="Get notified immediately via Email or Slack if a backup job fails."
                        />
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-10 border-t bg-background">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center bg-transparent">
                    <div className="mb-4 md:mb-0">
                        <p className="text-sm text-muted-foreground">
                            &copy; {new Date().getFullYear()} SaveYourDB Inc.
                            All rights reserved.
                        </p>
                    </div>
                    <div className="flex space-x-6">
                        <Link
                            href="#"
                            className="text-sm text-muted-foreground hover:text-foreground"
                        >
                            Privacy Policy
                        </Link>
                        <Link
                            href="#"
                            className="text-sm text-muted-foreground hover:text-foreground"
                        >
                            Terms of Service
                        </Link>
                        <Link
                            href="#"
                            className="text-sm text-muted-foreground hover:text-foreground"
                        >
                            Contact
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}

function FeatureCard({
    icon,
    title,
    description,
}: {
    icon: React.ReactNode;
    title: string;
    description: string;
}) {
    return (
        <motion.div
            whileHover={{ y: -5 }}
            className="p-6 rounded-2xl bg-card border shadow-sm transition-shadow hover:shadow-md"
        >
            <div className="mb-4 inline-flex items-center justify-center rounded-lg bg-muted p-3">
                {icon}
            </div>
            <h3 className="text-xl font-semibold mb-2">{title}</h3>
            <p className="text-muted-foreground">{description}</p>
        </motion.div>
    );
}
