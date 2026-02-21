import { useAuth } from '@/hooks/useAuth';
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

const roleLabel = (role: string) => {
    switch (role) {
        case 'ADMIN': return 'Admin'
        case 'CONTRIBUTOR': return 'Contributor'
        default: return 'Viewer'
    }
}

export function Header() {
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
                            {roleLabel(user.role)}
                        </Badge>
                    </div>
                )}
                <Button variant="ghost" size="icon" onClick={logout} title="Logout">
                    <LogOut className="h-4 w-4" />
                </Button>
            </div>
        </header>
    );
}
