import { NavLink, useLocation } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import {
    LayoutDashboard,
    ShieldCheck,
    FileText,
    Users,
    UserCog,
    AlertTriangle,
    Package,
    Briefcase,
    Settings,
    ClipboardList,
    ChevronDown,
    FileSearch,
    ClipboardCheck,
    AlertOctagon,
    Flame,
    BookOpen,
    BookOpenCheck,
    Radar,
    Milestone,
    Upload,
    RotateCcw,
    GraduationCap,
    Wand2,
    ShieldAlert,
    HardDrive,
    FileBarChart,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { toast } from 'sonner';
import type { LucideIcon } from 'lucide-react';

interface NavItem {
    name: string;
    href: string;
    icon: LucideIcon;
    adminOnly?: boolean;
}

interface NavSection {
    label?: string;          // undefined = no header (Dashboard)
    items: NavItem[];
}

const navSections: NavSection[] = [
    {
        items: [
            { name: 'Dashboard', href: '/', icon: LayoutDashboard },
        ],
    },
    {
        label: 'ISMS Core',
        items: [
            { name: 'Controls', href: '/controls', icon: ShieldCheck },
            { name: 'Evidence', href: '/evidence', icon: FileSearch },
            { name: 'Risks', href: '/risks', icon: AlertTriangle },
            { name: 'Assets', href: '/assets', icon: Package },
            { name: 'Documents', href: '/documents', icon: FileText },
            { name: 'SoA', href: '/soa', icon: ClipboardList },
        ],
    },
    {
        label: 'Organization',
        items: [
            { name: 'People', href: '/people', icon: Users },
            { name: 'Vendors', href: '/vendors', icon: Briefcase },
            { name: 'Training', href: '/training', icon: BookOpenCheck },
        ],
    },
    {
        label: 'Audit & Compliance',
        items: [
            { name: 'Audits', href: '/audits', icon: ClipboardCheck },
            { name: 'Non-Conformities', href: '/non-conformities', icon: AlertOctagon },
            { name: 'Incidents', href: '/incidents', icon: Flame },
            { name: 'Business Continuity', href: '/business-continuity', icon: ShieldAlert },
            { name: 'Management Reviews', href: '/management-reviews', icon: BookOpen },
            { name: 'Gap Analysis', href: '/gap-analysis', icon: Radar },
            { name: 'Timeline', href: '/timeline', icon: Milestone },
        ],
    },
    {
        label: 'Tools',
        items: [
            { name: 'Policy Drafter', href: '/policy-drafter', icon: Wand2 },
            { name: 'Reports', href: '/reports', icon: FileBarChart },
            { name: 'Knowledge Base', href: '/guide', icon: GraduationCap },
        ],
    },
];

const settingsSubNav = [
    { name: 'General', href: '/settings/general' },
    { name: 'Integrations', href: '/settings/integrations', adminOnly: true },
    { name: 'Security', href: '/settings/security', adminOnly: true },
    { name: 'User Management', href: '/users', adminOnly: true },
    { name: 'Risk Categories', href: '/settings/risk-categories' },
    { name: 'Risk Owners', href: '/settings/risk-owners' },
    { name: 'CSV Import', href: '/import' },
    { name: 'Backup & Export', href: '/backup' },
];

export function Sidebar() {
    const location = useLocation()
    const queryClient = useQueryClient()
    const { user } = useAuth()
    const isAdmin = user?.role === 'ADMIN'
    const isSettingsActive = location.pathname.startsWith('/settings')
        || location.pathname === '/users'
        || location.pathname === '/import'
        || location.pathname === '/backup'
    const [settingsOpen, setSettingsOpen] = useState(isSettingsActive)

    const resetOnboarding = useMutation({
        mutationFn: async () => {
            const res = await api.post('/onboarding/reset')
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['onboarding-status'] })
            toast.success('Setup wizard will appear on next page load.')
        },
        onError: () => {
            toast.error('Failed to reset onboarding.')
        },
    })

    return (
        <div className="flex h-full w-64 flex-col border-r bg-card">
            <div className="p-6">
                <div className="flex items-center gap-2 font-bold text-xl text-primary">
                    <ShieldCheck className="h-6 w-6" />
                    <span>GRC Manager</span>
                </div>
            </div>
            <nav className="flex-1 overflow-y-auto px-4 py-2">
                {navSections.map((section, sIdx) => (
                    <div key={sIdx} className={cn(section.label && "mt-4")}>
                        {section.label && (
                            <div className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                                {section.label}
                            </div>
                        )}
                        <div className="space-y-0.5">
                            {section.items
                                .filter((item) => !item.adminOnly || isAdmin)
                                .map((item) => (
                                <NavLink
                                    key={item.name}
                                    to={item.href}
                                    end={item.href === '/'}
                                    className={({ isActive }) =>
                                        cn(
                                            "flex items-center gap-3 rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                                            isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground"
                                        )
                                    }
                                >
                                    <item.icon className="h-4 w-4" />
                                    {item.name}
                                </NavLink>
                            ))}
                        </div>
                    </div>
                ))}

                {/* Settings — collapsible */}
                <div className="mt-4">
                    <button
                        onClick={() => setSettingsOpen(!settingsOpen)}
                        className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground w-full text-left",
                            isSettingsActive ? "bg-accent text-accent-foreground" : "text-muted-foreground"
                        )}
                    >
                        <Settings className="h-4 w-4" />
                        <span className="flex-1">Settings</span>
                        <ChevronDown className={cn("h-3 w-3 transition-transform", settingsOpen && "rotate-180")} />
                    </button>
                    {settingsOpen && (
                        <div className="ml-7 space-y-0.5 mt-0.5">
                            {settingsSubNav
                                .filter((item) => !item.adminOnly || isAdmin)
                                .map((item) => (
                                <NavLink
                                    key={item.name}
                                    to={item.href}
                                    className={({ isActive }) =>
                                        cn(
                                            "block rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                                            isActive ? "text-accent-foreground font-medium" : "text-muted-foreground"
                                        )
                                    }
                                >
                                    {item.name}
                                </NavLink>
                            ))}
                            <button
                                onClick={() => resetOnboarding.mutate()}
                                disabled={resetOnboarding.isPending}
                                className="flex items-center gap-2 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground w-full text-left"
                            >
                                <RotateCcw className="h-3 w-3" />
                                Re-run Setup Wizard
                            </button>
                        </div>
                    )}
                </div>
            </nav>
            <div className="p-4 border-t">
                <div className="text-xs text-muted-foreground text-center">
                    v0.1.0 &bull; ISO 27001:2022
                </div>
            </div>
        </div>
    );
}
