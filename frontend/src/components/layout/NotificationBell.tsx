import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/api';
import { Bell, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useState, useRef, useEffect } from 'react';
import type { NotificationsResponse, NotificationItem } from '@/types';

/** Map entity_type → frontend route */
function entityRoute(n: NotificationItem): string | null {
    switch (n.entity_type) {
        case 'non_conformity':
            return '/non-conformities';
        case 'evidence':
            return '/evidence';
        case 'document':
            return '/documents';
        case 'finding':
            // findings live inside audits; we can't deep-link without audit_id
            return '/audits';
        case 'person':
            return '/people';
        case 'management_review':
            return `/management-reviews/${n.entity_id}`;
        case 'risk':
            return '/risks';
        default:
            return null;
    }
}

const severityIcon = {
    critical: <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />,
    warning: <AlertCircle className="h-4 w-4 shrink-0 text-orange-500" />,
    info: <Info className="h-4 w-4 shrink-0 text-blue-500" />,
};

const severityBg = {
    critical: 'bg-destructive/10 border-destructive/20',
    warning: 'bg-orange-500/10 border-orange-500/20',
    info: 'bg-blue-500/10 border-blue-500/20',
};

export function NotificationBell() {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const navigate = useNavigate();

    const { data } = useQuery<NotificationsResponse>({
        queryKey: ['notifications'],
        queryFn: async () => (await api.get('/notifications')).data,
        refetchInterval: 60_000, // every 60 s
    });

    // Click-outside handler
    useEffect(() => {
        if (!open) return;
        function handler(e: MouseEvent) {
            if (
                panelRef.current &&
                !panelRef.current.contains(e.target as Node) &&
                buttonRef.current &&
                !buttonRef.current.contains(e.target as Node)
            ) {
                setOpen(false);
            }
        }
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    const total = data?.total ?? 0;
    const hasCritical = (data?.critical ?? 0) > 0;

    function handleItemClick(n: NotificationItem) {
        const route = entityRoute(n);
        if (route) {
            setOpen(false);
            navigate(route);
        }
    }

    return (
        <div className="relative">
            <Button
                ref={buttonRef}
                variant="ghost"
                size="icon"
                onClick={() => setOpen(!open)}
                title={t('header.notifications')}
                className="relative"
            >
                <Bell className="h-4 w-4" />
                {total > 0 && (
                    <span
                        className={`absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${
                            hasCritical ? 'bg-destructive' : 'bg-orange-500'
                        }`}
                    >
                        {total > 99 ? '99+' : total}
                    </span>
                )}
            </Button>

            {open && (
                <div
                    ref={panelRef}
                    className="absolute right-0 top-full mt-2 z-50 w-96 rounded-lg border bg-card shadow-lg"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between border-b px-4 py-3">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold">{t('header.notifications')}</h3>
                            {total > 0 && (
                                <div className="flex gap-1">
                                    {(data?.critical ?? 0) > 0 && (
                                        <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                                            {data!.critical} {t('header.notificationsBadge.critical')}
                                        </Badge>
                                    )}
                                    {(data?.warning ?? 0) > 0 && (
                                        <Badge className="text-[10px] px-1.5 py-0 bg-orange-500 hover:bg-orange-600">
                                            {data!.warning} {t('header.notificationsBadge.warning')}
                                        </Badge>
                                    )}
                                </div>
                            )}
                        </div>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setOpen(false)}>
                            <X className="h-3 w-3" />
                        </Button>
                    </div>

                    {/* Body */}
                    <div className="max-h-80 overflow-y-auto">
                        {total === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                                <Bell className="h-8 w-8 mb-2 opacity-30" />
                                <p className="text-sm">{t('header.noNotifications')}</p>
                            </div>
                        ) : (
                            <div className="divide-y">
                                {data!.items.map((n) => (
                                    <button
                                        key={n.id}
                                        className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-accent/50 transition-colors ${severityBg[n.severity]}`}
                                        onClick={() => handleItemClick(n)}
                                    >
                                        {severityIcon[n.severity]}
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium leading-tight">{n.title}</p>
                                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                                {n.message}
                                            </p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    {total > 0 && (
                        <div className="border-t px-4 py-2">
                            <p className="text-xs text-muted-foreground text-center">
                                {t('header.notificationCount', { count: total })}
                            </p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
