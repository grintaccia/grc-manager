import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ModeToggle } from '@/components/mode-toggle';
import { NotificationBell } from './NotificationBell';
import { LogOut, User } from 'lucide-react';

const roleBadgeVariant = (role: string) => {
    switch (role) {
        case 'ADMIN': return 'destructive' as const
        case 'CONTRIBUTOR': return 'default' as const
        default: return 'secondary' as const
    }
}

const roleKeys: Record<string, string> = {
    ADMIN: 'header.roles.admin',
    CONTRIBUTOR: 'header.roles.contributor',
    VIEWER: 'header.roles.viewer',
}

export function Header() {
    const { t } = useTranslation();
    const { user, logout } = useAuth();

    return (
        <header className="flex h-16 items-center justify-between border-b bg-card px-6">
            <h1 className="text-lg font-semibold">
                {/* Breadcrumbs or Page Title logic could go here */}
            </h1>
            <div className="flex items-center gap-4">
                <NotificationBell />
                <ModeToggle />
                {user && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="h-4 w-4" />
                        <span>{user.full_name || user.email}</span>
                        <Badge variant={roleBadgeVariant(user.role)} className="text-xs">
                            {t(roleKeys[user.role] ?? 'header.roles.viewer')}
                        </Badge>
                    </div>
                )}
                <Button variant="ghost" size="icon" onClick={logout} title={t('header.logout')}>
                    <LogOut className="h-4 w-4" />
                </Button>
            </div>
        </header>
    );
}
