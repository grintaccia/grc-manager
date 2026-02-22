import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ComplianceMilestone, MilestoneStatus, TimelineSummary } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
    CheckCircle2,
    Circle,
    Clock,
    SkipForward,
    Pencil,
    Trophy,
    Target,
    TrendingUp,
    Calendar,
} from 'lucide-react';
import { PageHelp } from '@/components/help/PageHelp';
import { getPageHelp } from '@/data/helpContent';

// ── Helpers ─────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<MilestoneStatus, { label: string; color: string; icon: typeof Circle; badgeVariant: 'default' | 'secondary' | 'outline' | 'destructive' }> = {
    NOT_STARTED: { label: 'complianceTimeline.statusLabels.notStarted', color: 'text-muted-foreground', icon: Circle, badgeVariant: 'outline' },
    IN_PROGRESS: { label: 'complianceTimeline.statusLabels.inProgress', color: 'text-blue-600', icon: Clock, badgeVariant: 'default' },
    COMPLETED: { label: 'complianceTimeline.statusLabels.completed', color: 'text-green-600', icon: CheckCircle2, badgeVariant: 'secondary' },
    SKIPPED: { label: 'complianceTimeline.statusLabels.skipped', color: 'text-yellow-600', icon: SkipForward, badgeVariant: 'outline' },
};

function formatDate(dateStr?: string): string {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });
}

function toInputDate(dateStr?: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toISOString().slice(0, 10);
}

function isOverdue(m: ComplianceMilestone): boolean {
    if (!m.target_date || m.status === 'COMPLETED' || m.status === 'SKIPPED') return false;
    return new Date(m.target_date) < new Date();
}

// ── Main Component ──────────────────────────────────────────────────

export default function ComplianceTimeline() {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const [editingMilestone, setEditingMilestone] = useState<ComplianceMilestone | null>(null);

    // ── Data fetching ───────────────────────────────────────────────
    const { data: timeline, isLoading } = useQuery<TimelineSummary>({
        queryKey: ['timeline'],
        queryFn: () => api.get('/timeline').then((r: { data: TimelineSummary }) => r.data),
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
            api.put(`/timeline/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['timeline'] });
            toast.success(t('complianceTimeline.toast.milestoneUpdated'));
            setEditingMilestone(null);
        },
        onError: () => toast.error(t('complianceTimeline.toast.milestoneUpdateError')),
    });

    // ── Quick status toggle ─────────────────────────────────────────
    function handleQuickStatus(m: ComplianceMilestone, newStatus: MilestoneStatus) {
        updateMutation.mutate({ id: m.id, data: { status: newStatus } });
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
        );
    }

    const milestones = timeline?.milestones ?? [];
    const overallProgress = timeline?.overall_progress ?? 0;
    const completedCount = timeline?.completed_count ?? 0;
    const totalCount = timeline?.total_count ?? 0;

    // Find current active milestone (first non-completed/non-skipped)
    const currentPhase = milestones.find(m => m.status === 'IN_PROGRESS')
        ?? milestones.find(m => m.status === 'NOT_STARTED');

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{t('complianceTimeline.title')}</h1>
                <p className="text-muted-foreground mt-1">
                    {t('complianceTimeline.subtitle')}
                </p>
            </div>

            <PageHelp content={getPageHelp().timeline} pageKey="timeline" />

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10">
                                <TrendingUp className="h-5 w-5 text-primary" />
                            </div>
                            <div className="flex-1">
                                <p className="text-sm text-muted-foreground">{t('complianceTimeline.summary.overallProgress')}</p>
                                <p className="text-2xl font-bold">{overallProgress}%</p>
                                <Progress value={overallProgress} className="mt-2 h-2" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-green-500/10">
                                <CheckCircle2 className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">{t('complianceTimeline.summary.completed')}</p>
                                <p className="text-2xl font-bold">{completedCount} <span className="text-sm font-normal text-muted-foreground">/ {totalCount}</span></p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-blue-500/10">
                                <Target className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">{t('complianceTimeline.summary.currentPhase')}</p>
                                <p className="text-lg font-semibold truncate">{currentPhase?.title ?? t('complianceTimeline.summary.allCompleted')}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-yellow-500/10">
                                <Trophy className="h-5 w-5 text-yellow-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">{t('complianceTimeline.summary.certification')}</p>
                                <p className="text-lg font-semibold">
                                    {overallProgress === 100 ? t('complianceTimeline.summary.ready') : t('complianceTimeline.summary.phasesRemaining', { count: totalCount - completedCount })}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Timeline */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        {t('complianceTimeline.roadmap.title')}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="relative">
                        {milestones.map((m, idx) => {
                            const config = STATUS_CONFIG[m.status];
                            const Icon = config.icon;
                            const overdue = isOverdue(m);
                            const isLast = idx === milestones.length - 1;

                            return (
                                <div key={m.id} className="relative flex gap-4 pb-8 last:pb-0">
                                    {/* Vertical line */}
                                    {!isLast && (
                                        <div className="absolute left-[19px] top-10 bottom-0 w-0.5 bg-border" />
                                    )}

                                    {/* Icon */}
                                    <div className="relative z-10 flex-shrink-0 mt-1">
                                        <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                                            m.status === 'COMPLETED' ? 'bg-green-100 dark:bg-green-500/20 border-green-500' :
                                            m.status === 'IN_PROGRESS' ? 'bg-blue-100 dark:bg-blue-500/20 border-blue-500' :
                                            m.status === 'SKIPPED' ? 'bg-yellow-100 dark:bg-yellow-500/20 border-yellow-400' :
                                            'bg-muted border-border'
                                        }`}>
                                            <Icon className={`h-5 w-5 ${config.color}`} />
                                        </div>
                                    </div>

                                    {/* Content card */}
                                    <div className={`flex-1 rounded-lg border p-4 ${
                                        m.status === 'IN_PROGRESS' ? 'border-blue-300 bg-blue-50/50 dark:bg-blue-950/20' :
                                        overdue ? 'border-red-300 bg-red-50/50 dark:bg-red-950/20' :
                                        ''
                                    }`}>
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-xs font-mono text-muted-foreground">
                                                        {t('complianceTimeline.roadmap.phase', { number: m.phase_order })}
                                                    </span>
                                                    <Badge variant={config.badgeVariant}>{t(config.label)}</Badge>
                                                    {overdue && (
                                                        <Badge variant="destructive">{t('complianceTimeline.roadmap.overdue')}</Badge>
                                                    )}
                                                    {m.auto_source && m.auto_progress !== null && m.auto_progress !== undefined && m.status !== 'COMPLETED' && m.status !== 'SKIPPED' && (
                                                        <Badge variant="outline" className="font-mono">
                                                            {m.auto_progress}% auto
                                                        </Badge>
                                                    )}
                                                </div>
                                                <h3 className="text-lg font-semibold mt-1">{m.title}</h3>
                                                {m.description && (
                                                    <p className="text-sm text-muted-foreground mt-0.5">{m.description}</p>
                                                )}

                                                {/* Auto-progress bar for data-linked milestones */}
                                                {m.auto_source && m.auto_progress !== null && m.auto_progress !== undefined && m.status !== 'COMPLETED' && m.status !== 'SKIPPED' && (
                                                    <div className="mt-3">
                                                        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                                                            <span>{t('complianceTimeline.roadmap.systemProgress')}</span>
                                                            <span>{m.auto_detail}</span>
                                                        </div>
                                                        <Progress value={m.auto_progress} className="h-2" />
                                                    </div>
                                                )}

                                                {/* Dates */}
                                                <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                                                    {m.target_date && (
                                                         <span className={overdue ? 'text-red-600 font-medium' : ''}>
                                                            {t('complianceTimeline.roadmap.target')}: {formatDate(m.target_date)}
                                                        </span>
                                                    )}
                                                    {m.completed_date && (
                                                        <span className="text-green-600">
                                                            {t('complianceTimeline.roadmap.completedOn')}: {formatDate(m.completed_date)}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Notes */}
                                                {m.notes && (
                                                    <p className="text-sm mt-2 italic text-muted-foreground border-l-2 pl-2">
                                                        {m.notes}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Actions */}
                                            <div className="flex items-center gap-1 flex-shrink-0">
                                                {m.status === 'NOT_STARTED' && (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => handleQuickStatus(m, 'IN_PROGRESS')}
                                                        title={t('complianceTimeline.actions.startPhaseTitle')}
                                                    >
                                                        {t('complianceTimeline.actions.start')}
                                                    </Button>
                                                )}
                                                {m.status === 'IN_PROGRESS' && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() => handleQuickStatus(m, 'COMPLETED')}
                                                        title={t('complianceTimeline.actions.markCompleteTitle')}
                                                    >
                                                        {t('complianceTimeline.actions.complete')}
                                                    </Button>
                                                )}
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => setEditingMilestone(m)}
                                                    title={t('complianceTimeline.actions.editMilestone')}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>

            {/* Edit Dialog */}
            {editingMilestone && (
                <EditMilestoneDialog
                    milestone={editingMilestone}
                    open={!!editingMilestone}
                    onOpenChange={(open) => { if (!open) setEditingMilestone(null); }}
                    onSave={(data) => updateMutation.mutate({
                        id: editingMilestone.id,
                        data,
                    })}
                    isLoading={updateMutation.isPending}
                />
            )}
        </div>
    );
}

// ── Edit Dialog ─────────────────────────────────────────────────────

function EditMilestoneDialog({
    milestone,
    open,
    onOpenChange,
    onSave,
    isLoading,
}: {
    milestone: ComplianceMilestone;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSave: (data: Record<string, unknown>) => void;
    isLoading: boolean;
}) {
    const { t } = useTranslation();
    const [status, setStatus] = useState<MilestoneStatus>(milestone.status);
    const [targetDate, setTargetDate] = useState(toInputDate(milestone.target_date));
    const [completedDate, setCompletedDate] = useState(toInputDate(milestone.completed_date));
    const [notes, setNotes] = useState(milestone.notes ?? '');

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const data: Record<string, unknown> = { status, notes: notes || null };
        if (targetDate) data.target_date = new Date(targetDate).toISOString();
        else data.target_date = null;
        if (status === 'COMPLETED' && completedDate) {
            data.completed_date = new Date(completedDate).toISOString();
        }
        onSave(data);
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('complianceTimeline.editDialog.title', { name: milestone.title })}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>{t('complianceTimeline.editDialog.statusLabel')}</Label>
                        <Select value={status} onValueChange={(v) => setStatus(v as MilestoneStatus)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="NOT_STARTED">{t('complianceTimeline.statusLabels.notStarted')}</SelectItem>
                                <SelectItem value="IN_PROGRESS">{t('complianceTimeline.statusLabels.inProgress')}</SelectItem>
                                <SelectItem value="COMPLETED">{t('complianceTimeline.statusLabels.completed')}</SelectItem>
                                <SelectItem value="SKIPPED">{t('complianceTimeline.statusLabels.skipped')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>{t('complianceTimeline.editDialog.targetDateLabel')}</Label>
                        <Input
                            type="date"
                            value={targetDate}
                            onChange={(e) => setTargetDate(e.target.value)}
                        />
                    </div>

                    {status === 'COMPLETED' && (
                        <div className="space-y-2">
                            <Label>{t('complianceTimeline.editDialog.completedDateLabel')}</Label>
                            <Input
                                type="date"
                                value={completedDate}
                                onChange={(e) => setCompletedDate(e.target.value)}
                            />
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label>{t('complianceTimeline.editDialog.notesLabel')}</Label>
                        <Textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder={t('complianceTimeline.editDialog.notesPlaceholder')}
                            rows={3}
                        />
                    </div>

                    {milestone.auto_source && milestone.auto_progress !== null && milestone.auto_progress !== undefined && (
                        <div className="rounded-md bg-muted p-3 text-sm">
                            <p className="font-medium">{t('complianceTimeline.editDialog.autoProgress', { progress: milestone.auto_progress })}</p>
                            <p className="text-muted-foreground text-xs mt-1">{milestone.auto_detail}</p>
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            {t('complianceTimeline.editDialog.cancel')}
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? t('complianceTimeline.editDialog.saving') : t('complianceTimeline.editDialog.save')}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
