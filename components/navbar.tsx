"use client";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/auth-context";
import { Database, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Navbar() {
    const { user, logout, loading } = useAuth();
    const pathname = usePathname();

    const isAuthPage =
        pathname?.startsWith("/login") || pathname?.startsWith("/register");

    return (
        <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/60 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
            <div className="max-w-7xl mx-auto px-6 sm:px-12 lg:px-24 flex h-16 items-center justify-between">
                <div className="flex items-center gap-8">
                    <Link href="/" className="flex items-center gap-2 group">
                        <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-all duration-300 shadow-sm">
                            <Database className="h-5 w-5 text-primary transition-colors duration-300" />
                        </div>
                        <span className="font-bold tracking-tight text-xl bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                            SaveYourDB
                        </span>
                    </Link>

                    {!isAuthPage && (
                        <nav className="hidden md:flex items-center space-x-1">
                            {user && (
                                <Link
                                    href="/dashboard"
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                                        pathname === "/dashboard"
                                            ? "bg-primary/10 text-primary"
                                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                    }`}
                                >
                                    Dashboard
                                </Link>
                            )}
                        </nav>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <ThemeToggle />

                    <div className="h-4 w-px bg-border mx-2 hidden sm:block"></div>

                    {!loading && (
                        <>
                            {user ? (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            className="relative h-10 w-10 rounded-full ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ml-1 p-0 hover:bg-transparent"
                                        >
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 text-primary font-semibold border border-primary/10 shadow-sm">
                                                {user.name
                                                    ? user.name[0].toUpperCase()
                                                    : user.email[0].toUpperCase()}
                                            </div>
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        className="w-56 mt-2"
                                        align="end"
                                        forceMount
                                    >
                                        <DropdownMenuLabel className="font-normal">
                                            <div className="flex flex-col space-y-1">
                                                <p className="text-sm font-medium leading-none">
                                                    {user.name || "User"}
                                                </p>
                                                <p className="text-xs leading-none text-muted-foreground truncate">
                                                    {user.email}
                                                </p>
                                            </div>
                                        </DropdownMenuLabel>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem asChild>
                                            <Link
                                                href="/dashboard/settings"
                                                className="cursor-pointer w-full flex items-center"
                                            >
                                                <Settings className="mr-2 h-4 w-4" />
                                                <span>Settings</span>
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            className="text-red-500 focus:text-red-500 cursor-pointer w-full flex items-center"
                                            onClick={() => logout()}
                                        >
                                            <LogOut className="mr-2 h-4 w-4" />
                                            <span>Log out</span>
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <Link href="/login">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="rounded-full hover:bg-muted/50 font-medium"
                                        >
                                            Sign in
                                        </Button>
                                    </Link>
                                    <Link href="/register">
                                        <Button
                                            size="sm"
                                            className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm hover:shadow-md transition-all font-medium px-5"
                                        >
                                            Get Started
                                        </Button>
                                    </Link>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
