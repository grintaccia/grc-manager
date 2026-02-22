import { NavLink, useLocation } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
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
            { name: 'nav.items.dashboard', href: '/', icon: LayoutDashboard },
        ],
    },
    {
        label: 'nav.sections.ismsCore',
        items: [
            { name: 'nav.items.controls', href: '/controls', icon: ShieldCheck },
            { name: 'nav.items.evidence', href: '/evidence', icon: FileSearch },
            { name: 'nav.items.risks', href: '/risks', icon: AlertTriangle },
            { name: 'nav.items.assets', href: '/assets', icon: Package },
            { name: 'nav.items.documents', href: '/documents', icon: FileText },
            { name: 'nav.items.soa', href: '/soa', icon: ClipboardList },
        ],
    },
    {
        label: 'nav.sections.organization',
        items: [
            { name: 'nav.items.people', href: '/people', icon: Users },
            { name: 'nav.items.vendors', href: '/vendors', icon: Briefcase },
            { name: 'nav.items.training', href: '/training', icon: BookOpenCheck },
        ],
    },
    {
        label: 'nav.sections.auditCompliance',
        items: [
            { name: 'nav.items.audits', href: '/audits', icon: ClipboardCheck },
            { name: 'nav.items.nonConformities', href: '/non-conformities', icon: AlertOctagon },
            { name: 'nav.items.incidents', href: '/incidents', icon: Flame },
            { name: 'nav.items.businessContinuity', href: '/business-continuity', icon: ShieldAlert },
            { name: 'nav.items.managementReviews', href: '/management-reviews', icon: BookOpen },
            { name: 'nav.items.gapAnalysis', href: '/gap-analysis', icon: Radar },
            { name: 'nav.items.certificationGuide', href: '/certification-guide', icon: Milestone },
        ],
    },
    {
        label: 'nav.sections.tools',
        items: [
            { name: 'nav.items.policyDrafter', href: '/policy-drafter', icon: Wand2 },
            { name: 'nav.items.reports', href: '/reports', icon: FileBarChart },
            { name: 'nav.items.knowledgeBase', href: '/guide', icon: GraduationCap },
        ],
    },
];

const settingsSubNav = [
    { name: 'nav.items.general', href: '/settings/general' },
    { name: 'nav.items.integrations', href: '/settings/integrations', adminOnly: true },
    { name: 'nav.items.security', href: '/settings/security', adminOnly: true },
    { name: 'nav.items.userManagement', href: '/users', adminOnly: true },
    { name: 'nav.items.riskCategories', href: '/settings/risk-categories' },
    { name: 'nav.items.riskOwners', href: '/settings/risk-owners' },
    { name: 'nav.items.csvImport', href: '/import' },
    { name: 'nav.items.backup', href: '/backup' },
];

export function Sidebar() {
    const { t } = useTranslation()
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
            toast.success(t('nav.onboarding.resetSuccess'))
        },
        onError: () => {
            toast.error(t('nav.onboarding.resetError'))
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
                                {t(section.label)}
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
                                    {t(item.name)}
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
                        <span className="flex-1">{t('nav.sections.settings')}</span>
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
                                    {t(item.name)}
                                </NavLink>
                            ))}
                            <button
                                onClick={() => resetOnboarding.mutate()}
                                disabled={resetOnboarding.isPending}
                                className="flex items-center gap-2 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground w-full text-left"
                            >
                                <RotateCcw className="h-3 w-3" />
                                {t('nav.items.rerunWizard')}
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
