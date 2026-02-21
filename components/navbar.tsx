"use client";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import Link from "next/link";

export function Navbar() {
    const { user, logout, loading } = useAuth();

    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
            <div className="container flex h-14 items-center justify-between">
                <div className="mr-4 md:flex">
                    <Link href="/" className="mr-6 flex items-center space-x-2">
                        <span className="hidden font-bold sm:inline-block">
                            SaveYourDB
                        </span>
                    </Link>
                    <nav className="flex items-center space-x-6 text-sm font-medium">
                        <Link
                            href="/dashboard"
                            className="transition-colors hover:text-foreground/80 text-foreground/60"
                        >
                            Dashboard
                        </Link>
                    </nav>
                </div>
                <div className="flex items-center justify-between space-x-2 md:justify-end">
                    <div className="w-full flex-1 md:w-auto md:flex-none">
                        {/* Search or extra items here */}
                    </div>
                    <nav className="flex items-center space-x-2">
                        {!loading && user ? (
                            <>
                                <span className="text-sm text-muted-foreground mr-2 hidden md:inline-block">
                                    {user.email}
                                </span>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => logout()}
                                >
                                    Logout
                                </Button>
                            </>
                        ) : (
                            !loading && (
                                <>
                                    <Link href="/login">
                                        <Button variant="ghost" size="sm">
                                            Login
                                        </Button>
                                    </Link>
                                    <Link href="/register">
                                        <Button size="sm">Get Started</Button>
                                    </Link>
                                </>
                            )
                        )}
                        <ThemeToggle />
                    </nav>
                </div>
            </div>
        </header>
    );
}
