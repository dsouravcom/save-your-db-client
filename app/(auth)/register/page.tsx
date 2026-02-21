"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/auth-context";
import { registerSchema, RegisterValues } from "@/lib/validations/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Database, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

export default function RegisterPage() {
    const { register: registerAuth } = useAuth();
    const [isLoading, setIsLoading] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
    });

    const onSubmit = async (data: RegisterValues) => {
        setIsLoading(true);
        try {
            await registerAuth(data);
        } catch {
            // Handled
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-muted/10">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="w-full max-w-md"
            >
                <div className="bg-card border border-border/50 rounded-3xl shadow-sm p-8 sm:p-10">
                    <div className="flex flex-col items-center text-center mb-8">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                            <Database className="h-6 w-6 text-primary" />
                        </div>
                        <h1 className="text-2xl font-medium tracking-tight">
                            Create an account
                        </h1>
                        <p className="text-muted-foreground font-light mt-2">
                            Enter your details below to get started.
                        </p>
                    </div>

                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="space-y-5"
                    >
                        <div className="space-y-2">
                            <Label
                                htmlFor="name"
                                className="text-sm font-medium"
                            >
                                Name
                            </Label>
                            <Input
                                id="name"
                                placeholder="John Doe"
                                className="h-12 rounded-xl bg-muted/30 border-border/50 focus-visible:ring-primary/20"
                                {...register("name")}
                            />
                            {errors.name && (
                                <p className="text-xs text-destructive font-medium">
                                    {errors.name.message}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label
                                htmlFor="email"
                                className="text-sm font-medium"
                            >
                                Email
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="name@example.com"
                                className="h-12 rounded-xl bg-muted/30 border-border/50 focus-visible:ring-primary/20"
                                {...register("email")}
                            />
                            {errors.email && (
                                <p className="text-xs text-destructive font-medium">
                                    {errors.email.message}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label
                                htmlFor="password"
                                className="text-sm font-medium"
                            >
                                Password
                            </Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="••••••••"
                                className="h-12 rounded-xl bg-muted/30 border-border/50 focus-visible:ring-primary/20"
                                {...register("password")}
                            />
                            {errors.password && (
                                <p className="text-xs text-destructive font-medium">
                                    {errors.password.message}
                                </p>
                            )}
                        </div>
                        <Button
                            className="w-full h-12 rounded-xl text-base shadow-sm hover:shadow-md transition-all mt-2"
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading && (
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            )}
                            Sign up
                        </Button>
                    </form>

                    <div className="mt-8 text-center">
                        <p className="text-sm text-muted-foreground font-light">
                            Already have an account?{" "}
                            <Link
                                href="/login"
                                className="text-primary font-medium hover:underline"
                            >
                                Sign in
                            </Link>
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
