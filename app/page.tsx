"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { motion } from "framer-motion";
import {
    ArrowRight,
    BellRing,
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
        // Use a small timeout to avoid synchronous state updates in effect
        const timer = setTimeout(() => setMounted(true), 0);
        return () => clearTimeout(timer);
    }, []);

    const fadeIn = {
        initial: { opacity: 0, y: 30 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
    };

    const stagger = {
        animate: {
            transition: {
                staggerChildren: 0.15,
            },
        },
    };

    if (!mounted) return null;

    return (
        <div className="flex flex-col min-h-screen bg-background selection:bg-primary/10 selection:text-primary">
            {/* Hero Section - Asymmetrical Layout */}
            <section className="relative flex-1 flex items-center py-24 lg:py-32 px-6 sm:px-12 lg:px-24 overflow-hidden">
                {/* Subtle background element */}
                <div className="absolute top-0 right-0 -z-10 w-[800px] h-[800px] bg-primary/5 rounded-full blur-3xl translate-x-1/3 -translate-y-1/4 opacity-50" />

                <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
                    <motion.div
                        initial="initial"
                        animate="animate"
                        variants={stagger}
                        className="lg:col-span-7 space-y-10"
                    >
                        <motion.div variants={fadeIn} className="space-y-6">
                            <div className="inline-flex items-center rounded-full border border-primary/10 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-primary/10">
                                <span className="flex h-2 w-2 rounded-full bg-primary mr-2"></span>
                                Simple, secure database backups
                            </div>
                            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-medium tracking-tight text-foreground leading-[1.1]">
                                Protect your data{" "}
                                <br className="hidden sm:block" />
                                <span className="text-muted-foreground">
                                    without the stress.
                                </span>
                            </h1>
                            <p className="text-xl text-muted-foreground max-w-xl leading-relaxed font-light">
                                Set up automated backups in minutes. Restore
                                your database with a single click. We handle the
                                complexity so you can focus on building.
                            </p>
                        </motion.div>

                        <motion.div
                            variants={fadeIn}
                            className="flex flex-col sm:flex-row items-start gap-5 pt-4"
                        >
                            {user ? (
                                <Button
                                    size="lg"
                                    asChild
                                    className="h-14 px-8 text-base rounded-full shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5"
                                >
                                    <Link href="/dashboard">
                                        Go to Dashboard
                                        <ArrowRight className="ml-2 h-5 w-5" />
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        size="lg"
                                        asChild
                                        className="h-14 px-8 text-base rounded-full shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5"
                                    >
                                        <Link href="/register">
                                            Start for free
                                            <ArrowRight className="ml-2 h-5 w-5" />
                                        </Link>
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="lg"
                                        asChild
                                        className="h-14 px-8 text-base rounded-full border-border hover:bg-muted/50 transition-all duration-300"
                                    >
                                        <Link href="/login">Sign in</Link>
                                    </Button>
                                </>
                            )}
                        </motion.div>
                    </motion.div>

                    {/* Abstract visual representation for the right side */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{
                            duration: 1,
                            delay: 0.2,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className="lg:col-span-5 hidden lg:block relative h-[500px]"
                    >
                        <div className="absolute inset-0 bg-gradient-to-tr from-muted/50 to-muted/20 rounded-[2.5rem] border border-border/50 shadow-2xl overflow-hidden flex items-center justify-center">
                            <div className="w-full max-w-sm space-y-4 p-8">
                                {[1, 2, 3].map((i) => (
                                    <motion.div
                                        key={i}
                                        initial={{ x: 50, opacity: 0 }}
                                        animate={{ x: 0, opacity: 1 }}
                                        transition={{
                                            delay: 0.4 + i * 0.1,
                                            duration: 0.8,
                                            ease: "easeOut",
                                        }}
                                        className="bg-background/80 backdrop-blur-sm p-4 rounded-2xl border border-border/50 shadow-sm flex items-center gap-4"
                                    >
                                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                                            <Database className="h-5 w-5 text-primary" />
                                        </div>
                                        <div className="flex-1 space-y-2">
                                            <div className="h-2 w-1/2 bg-muted-foreground/20 rounded-full"></div>
                                            <div className="h-2 w-3/4 bg-muted-foreground/10 rounded-full"></div>
                                        </div>
                                        <div className="h-6 w-16 rounded-full bg-green-500/10 flex items-center justify-center">
                                            <span className="text-[10px] font-medium text-green-600 dark:text-green-400">
                                                Done
                                            </span>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Features Section - Whitespace & Minimalist */}
            <section className="py-32 px-6 sm:px-12 lg:px-24 bg-muted/30">
                <div className="max-w-7xl mx-auto">
                    <div className="max-w-2xl mb-20">
                        <h2 className="text-3xl sm:text-4xl font-medium tracking-tight mb-6">
                            Everything you need.{" "}
                            <br className="hidden sm:block" />
                            <span className="text-muted-foreground">
                                Nothing you don&apos;t.
                            </span>
                        </h2>
                        <p className="text-lg text-muted-foreground font-light">
                            We stripped away the complexity of database
                            management to give you a clean, reliable backup
                            solution that just works.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-16">
                        <FeatureCard
                            icon={<Clock className="h-6 w-6" />}
                            title="Set and forget"
                            description="Choose your schedule once. We handle the automated backups quietly in the background."
                        />
                        <FeatureCard
                            icon={<ShieldCheck className="h-6 w-6" />}
                            title="Secure by default"
                            description="Your data is encrypted and stored safely. We prioritize security at every step."
                        />
                        <FeatureCard
                            icon={<RefreshCw className="h-6 w-6" />}
                            title="One-click restore"
                            description="When things go wrong, restore your database to any previous state instantly."
                        />
                        <FeatureCard
                            icon={<Database className="h-6 w-6" />}
                            title="Multiple databases"
                            description="Connect PostgreSQL, MySQL, and more. Manage all your databases in one place."
                        />
                        <FeatureCard
                            icon={<Server className="h-6 w-6" />}
                            title="Flexible hosting"
                            description="Use our managed cloud service or deploy alongside your own infrastructure."
                        />
                        <FeatureCard
                            icon={<BellRing className="h-6 w-6" />}
                            title="Smart alerts"
                            description="Only get notified when it matters. We'll alert you immediately if a backup fails."
                        />
                    </div>
                </div>
            </section>

            {/* Footer - Clean & Simple */}
            <footer className="py-12 px-6 sm:px-12 lg:px-24 border-t border-border/40">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-md bg-primary flex items-center justify-center">
                            <Database className="h-3 w-3 text-primary-foreground" />
                        </div>
                        <span className="font-medium tracking-tight">
                            SaveYourDB
                        </span>
                    </div>

                    <div className="flex space-x-8">
                        <Link
                            href="#"
                            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Privacy
                        </Link>
                        <Link
                            href="#"
                            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Terms
                        </Link>
                        <Link
                            href="#"
                            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Contact
                        </Link>
                    </div>

                    <p className="text-sm text-muted-foreground font-light">
                        &copy; {new Date().getFullYear()} SaveYourDB. All rights
                        reserved.
                    </p>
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
            whileHover={{ y: -4 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="group flex flex-col"
        >
            <div className="mb-6 h-12 w-12 rounded-2xl bg-background border border-border/50 shadow-sm flex items-center justify-center text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                {icon}
            </div>
            <h3 className="text-xl font-medium mb-3 tracking-tight">{title}</h3>
            <p className="text-muted-foreground font-light leading-relaxed">
                {description}
            </p>
        </motion.div>
    );
}
