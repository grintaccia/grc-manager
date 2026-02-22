
import { useState, useCallback } from "react"
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, Plus, PenSquare, Trash2, ArrowRight, CalendarClock, CheckCircle2, FileText, Loader2 } from "lucide-react"
import { RiskDialog } from "@/components/risks/RiskDialog"
import { ViewToggle } from "@/components/ui/view-toggle"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Risk, RiskCategory, RiskOwner } from "@/types"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"
import { HelpTooltip } from "@/components/help/HelpTooltip"
import { getTooltips } from "@/data/helpContent"

export default function Risks() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedRisk, setSelectedRisk] = useState<Risk | undefined>(undefined)
    const [riskToDelete, setRiskToDelete] = useState<number | null>(null)
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
    const [exportingPdf, setExportingPdf] = useState(false)

    const { data: risks, isLoading } = useQuery({
        queryKey: ["risks"],
        queryFn: async () => {
            const res = await api.get<Risk[]>("/risks")
            return res.data
        }
    })

    const { data: categories } = useQuery({
        queryKey: ["risk-categories"],
        queryFn: async () => {
            const res = await api.get<RiskCategory[]>("/risk-categories")
            return res.data
        }
    })

    const { data: owners } = useQuery({
        queryKey: ["risk-owners"],
        queryFn: async () => {
            const res = await api.get<RiskOwner[]>("/risk-owners")
            return res.data
        }
    })

    const createMutation = useMutation({
        mutationFn: async (newRisk: any) => {
            const res = await api.post<Risk>("/risks", newRisk)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["risks"] })
            setDialogOpen(false)
            toast.success(t('risks.toast.created'))
        },
        onError: () => {
            toast.error(t('risks.toast.createError'))
        }
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: any }) => {
            const res = await api.put<Risk>(`/risks/${id}`, data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["risks"] })
            setDialogOpen(false)
            toast.success(t('risks.toast.updated'))
        },
        onError: () => {
            toast.error(t('risks.toast.updateError'))
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (riskId: number) => {
            await api.delete(`/risks/${riskId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["risks"] })
            setRiskToDelete(null)
            toast.success(t('risks.toast.deleted'))
        },
        onError: () => {
            toast.error(t('risks.toast.deleteError'))
            setRiskToDelete(null)
        }
    })

    const reviewMutation = useMutation({
        mutationFn: async (riskId: number) => {
            const res = await api.post<Risk>(`/risks/${riskId}/review`)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["risks"] })
            toast.success(t('risks.toast.reviewed'))
        },
        onError: () => {
            toast.error(t('risks.toast.reviewError'))
        }
    })

    const handleReview = (riskId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        reviewMutation.mutate(riskId)
    }

    const handleSave = (values: any) => {
        if (selectedRisk) {
            updateMutation.mutate({ id: selectedRisk!.id, data: values })
        } else {
            createMutation.mutate(values)
        }
    }

    const handleDelete = (riskId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        setRiskToDelete(riskId)
    }

    const confirmDelete = () => {
        if (riskToDelete !== null) {
            deleteMutation.mutate(riskToDelete)
        }
    }

    const cancelDelete = () => {
        setRiskToDelete(null)
    }

    const openCreateDialog = () => {
        setSelectedRisk(undefined)
        setDialogOpen(true)
    }

    const openEditDialog = (risk: Risk) => {
        setSelectedRisk(risk)
        setDialogOpen(true)
    }

    const getRiskLevel = (likelihood: number, impact: number) => {
        const score = likelihood * impact
        if (score >= 20) return { label: 'CRITICAL' as const, color: 'bg-red-500', text: 'text-red-500' }
        if (score >= 15) return { label: 'HIGH' as const, color: 'bg-orange-500', text: 'text-orange-500' }
        if (score >= 6) return { label: 'MEDIUM' as const, color: 'bg-yellow-500', text: 'text-yellow-500' }
        return { label: 'LOW' as const, color: 'bg-green-500', text: 'text-green-500' }
    }

    const riskBadgeClass: Record<string, string> = {
        CRITICAL: 'bg-red-500 hover:bg-red-500',
        HIGH: 'bg-orange-500 hover:bg-orange-500',
        MEDIUM: 'bg-yellow-500 hover:bg-yellow-500',
        LOW: 'bg-green-500 hover:bg-green-500',
    }

    const heatmapCellClass: Record<string, string> = {
        CRITICAL: 'bg-red-500 text-white',
        HIGH: 'bg-orange-500 text-white',
        MEDIUM: 'bg-yellow-500 text-white',
        LOW: 'bg-green-500 text-white',
    }

    const getReviewStatus = (risk: Risk): { label: string; variant: 'destructive' | 'outline' | 'secondary'; overdue: boolean } | null => {
        if (!risk.next_review_date) return null
        const reviewDate = new Date(risk.next_review_date)
        const now = new Date()
        const diffDays = Math.ceil((reviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        if (diffDays < 0) {
            return { label: t('risks.reviewOverdue', { days: Math.abs(diffDays) }), variant: 'destructive', overdue: true }
        }
        if (diffDays <= 30) {
            return { label: t('risks.reviewSoon', { days: diffDays }), variant: 'outline', overdue: false }
        }
        return null
    }

    // Heatmap Matrix Calculation
    const heatmapData = Array(5).fill(0).map(() => Array(5).fill(0));
    risks?.forEach(risk => {
        if (risk.likelihood >= 1 && risk.likelihood <= 5 && risk.impact >= 1 && risk.impact <= 5) {
            heatmapData[5 - risk.impact][risk.likelihood - 1]++;
        }
    });

    const exportPdf = useCallback(async () => {
        setExportingPdf(true)
        try {
            const res = await api.get("/reports/risks/pdf", { responseType: "blob" })
            const blob = new Blob([res.data], { type: "application/pdf" })
            const url = URL.createObjectURL(blob)
            const link = document.createElement("a")
            link.href = url
            link.download = `risk-register-${new Date().toISOString().slice(0, 10)}.pdf`
            link.click()
            URL.revokeObjectURL(url)
            toast.success(t('risks.toast.pdfExported'))
        } catch {
            toast.error(t('risks.toast.pdfExportError'))
        } finally {
            setExportingPdf(false)
        }
    }, [])

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">{t('risks.title')}</h2>
                    <p className="text-muted-foreground mt-1">
                        {t('risks.subtitle')}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" className="flex items-center gap-2" onClick={exportPdf} disabled={exportingPdf}>
                        {exportingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                        {t('risks.exportPdf')}
                    </Button>
                    <ViewToggle view={viewMode} onViewChange={setViewMode} />
                    <Button onClick={openCreateDialog}>
                        <Plus className="mr-2 h-4 w-4" />
                        {t('risks.addRisk')}
                    </Button>
                </div>
            </div>

            <PageHelp content={getPageHelp().risks} pageKey="risks" />

            {/* Mappa di Calore Rischi */}
            <Card>
                <CardHeader>
                    <CardTitle>{t('risks.heatmap.title')}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center">
                        <div className="flex">
                            <div className="flex flex-col justify-center mr-4 font-bold text-sm text-muted-foreground w-4">
                                <span className="-rotate-90 whitespace-nowrap">{t('risks.heatmap.impact')}</span>
                            </div>
                            <div className="grid grid-cols-5 gap-1">
                                {heatmapData.map((row, rowIndex) => (
                                    row.map((count, colIndex) => {
                                        const impact = 5 - rowIndex;
                                        const likelihood = colIndex + 1;
                                        const level = getRiskLevel(likelihood, impact);
                                        const isNonZero = count > 0;

                                        return (
                                            <div
                                                key={`${rowIndex}-${colIndex}`}
                                                className={`w-12 h-12 flex items-center justify-center border rounded text-sm font-bold 
                                                    ${isNonZero ? heatmapCellClass[level.label] : 'bg-slate-50 dark:bg-slate-800 text-slate-300 dark:text-slate-600'}
                                                `}
                                                title={t('risks.heatmap.cellTitle', { likelihood, impact, count })}
                                            >
                                                {count > 0 ? count : ''}
                                            </div>
                                        )
                                    })
                                ))}
                            </div>
                        </div>
                        <div className="mt-2 text-sm font-bold text-muted-foreground">{t('risks.heatmap.likelihood')}</div>
                    </div>
                </CardContent>
            </Card>

            {isLoading && <div>{t('risks.loading')}</div>}

            {!isLoading && risks?.length === 0 && (
                <div className="text-center p-12 border-2 border-dashed rounded-lg text-muted-foreground bg-slate-50">
                    <div className="flex flex-col items-center justify-center">
                        <AlertTriangle className="h-10 w-10 text-muted-foreground opacity-50 mb-3" />
                        <h3 className="text-lg font-medium">{t('risks.empty.title')}</h3>
                        <p className="text-sm mt-1 max-w-sm">{t('risks.empty.subtitle')}</p>
                        <Button onClick={openCreateDialog} variant="outline" className="mt-4">
                            {t('risks.empty.addFirst')}
                        </Button>
                    </div>
                </div>
            )}

            {!isLoading && risks && risks.length > 0 && (
                viewMode === "grid" ? (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {risks.map(risk => {
                            const level = getRiskLevel(risk.likelihood, risk.impact)
                            const category = categories?.find(c => c.id === risk.risk_category_id)
                            const owner = owners?.find(o => o.id === risk.risk_owner_id)
                            const reviewStatus = getReviewStatus(risk)

                            return (
                                <Card key={risk.id} className="cursor-pointer hover:shadow-md transition-shadow flex flex-col h-full" onClick={() => openEditDialog(risk)}>
                                    <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                                        <div className="flex-1 mr-2">
                                            <div className="flex items-center justify-between mb-1">
                                                <div className="flex gap-2 flex-wrap">
                                                    <Badge variant="outline" className="text-[10px] font-mono">{risk.risk_id}</Badge>
                                                    <Badge variant="secondary" className="text-[10px]">{risk.status}</Badge>
                                                    {reviewStatus && (
                                                        <Badge variant={reviewStatus.variant} className="text-[10px] gap-1">
                                                            <CalendarClock className="h-3 w-3" />
                                                            {reviewStatus.label}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    {reviewStatus?.overdue && (
                                                        <button
                                                            onClick={(e) => handleReview(risk.id, e)}
                                                            className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                            type="button"
                                                             title={t('risks.markReviewed')}
                                                        >
                                                            <CheckCircle2 className="h-3.5 w-3.5 text-green-600 opacity-70 hover:opacity-100 transition-opacity" />
                                                        </button>
                                                    )}
                                                    <PenSquare className="h-3 w-3 text-muted-foreground opacity-50" />
                                                    <button
                                                        onClick={(e) => handleDelete(risk.id, e)}
                                                        className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                        type="button"
                                                    >
                                                        <Trash2 className="h-3 w-3 text-red-500 opacity-70 hover:opacity-100 transition-opacity" />
                                                    </button>
                                                </div>
                                            </div>
                                            <CardTitle className="text-base font-semibold line-clamp-2 leading-tight" title={risk.title}>
                                                {risk.title}
                                            </CardTitle>
                                            {category && (
                                                <p className="text-xs text-muted-foreground mt-1 font-medium">{category.name}</p>
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardContent className="flex-1 flex flex-col">
                                        <div className="mt-2 flex items-center gap-4">
                                            <div className="flex flex-col items-center">
                                                <div className={`text-xl font-bold ${level.text}`}>{risk.likelihood * risk.impact}</div>
                                                <span className="text-[10px] uppercase font-bold text-muted-foreground">{t('risks.inherent')}</span>
                                            </div>

                                            {risk.residual_risk && (
                                                <>
                                                    <ArrowRight className="h-4 w-4 text-muted-foreground opacity-50" />
                                                    <div className="flex flex-col items-center">
                                                        <div className="text-xl font-bold text-slate-700">{risk.residual_risk}</div>
                                                        <span className="text-[10px] uppercase font-bold text-muted-foreground">{t('risks.residual')}</span>
                                                    </div>
                                                </>
                                            )}

                                            <Badge className={`${riskBadgeClass[level.label]} text-white border-0 ml-auto`}>{level.label}</Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-3 line-clamp-3 mb-4 flex-1">
                                            {risk.description}
                                        </p>
                                        <div className="mt-auto pt-3 border-t text-xs text-muted-foreground grid grid-cols-2 gap-2">
                                            {owner && (
                                                <div className="col-span-2">
                                                    <span className="font-semibold block">{t('risks.owner')}</span> {owner.name}
                                                </div>
                                            )}
                                            <div>
                                                <span className="font-semibold text-[10px] uppercase">{t('risks.treatment')}</span>
                                                <div className="mt-0.5">{risk.treatment_option}</div>
                                            </div>
                                            <div className="text-right">
                                                <span className="font-semibold text-[10px] uppercase">{t('risks.assetId')}</span>
                                                <div className="mt-0.5">{risk.asset_id}</div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            )
                        })}
                    </div>
                ) : (
                    <div className="rounded-md border bg-card">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                     <TableHead className="w-[80px]">{t('risks.table.id')}</TableHead>
                                    <TableHead>{t('risks.table.title')}</TableHead>
                                    <TableHead>{t('risks.table.category')}</TableHead>
                                    <TableHead className="text-center">
                                        <span className="inline-flex items-center gap-1">{t('risks.table.score')} <HelpTooltip text={getTooltips()['risks.risk-level'].text} /></span>
                                    </TableHead>
                                    <TableHead className="text-center">{t('risks.table.level')}</TableHead>
                                    <TableHead>
                                        <span className="inline-flex items-center gap-1">{t('risks.table.status')} <HelpTooltip text={getTooltips()['risks.treatment'].text} /></span>
                                    </TableHead>
                                    <TableHead>{t('risks.table.owner')}</TableHead>
                                    <TableHead className="text-center">
                                        <span className="inline-flex items-center gap-1">{t('risks.table.review')} <HelpTooltip text={getTooltips()['risks.review-date'].text} /></span>
                                    </TableHead>
                                    <TableHead className="text-right">{t('risks.table.actions')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {risks.map(risk => {
                                    const level = getRiskLevel(risk.likelihood, risk.impact)
                                    const category = categories?.find(c => c.id === risk.risk_category_id)
                                    const owner = owners?.find(o => o.id === risk.risk_owner_id)
                                    const reviewStatus = getReviewStatus(risk)

                                    return (
                                        <TableRow key={risk.id} className="cursor-pointer" onClick={() => openEditDialog(risk)}>
                                            <TableCell className="font-mono text-xs">{risk.risk_id}</TableCell>
                                            <TableCell className="font-medium">
                                                <div className="line-clamp-1" title={risk.title}>{risk.title}</div>
                                                <div className="text-xs text-muted-foreground line-clamp-1">{risk.description}</div>
                                            </TableCell>
                                            <TableCell>{category?.name || '-'}</TableCell>
                                            <TableCell className="text-center font-bold">
                                                {risk.likelihood * risk.impact}
                                                {risk.residual_risk && (
                                                    <span className="text-xs text-muted-foreground ml-1">
                                                        → {risk.residual_risk}
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Badge className={`${riskBadgeClass[level.label]} text-white border-0`}>{level.label}</Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className="text-[10px]">{risk.status}</Badge>
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{owner?.name || '-'}</TableCell>
                                            <TableCell className="text-center">
                                                {reviewStatus ? (
                                                    <div className="flex items-center justify-center gap-1">
                                                        <Badge variant={reviewStatus.variant} className="text-[10px] gap-1">
                                                            <CalendarClock className="h-3 w-3" />
                                                            {reviewStatus.label}
                                                        </Badge>
                                                        {reviewStatus.overdue && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={(e) => handleReview(risk.id, e)}
                                                                className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-950/20"
                                                            title={t('risks.markReviewed')}
                                                            >
                                                                <CheckCircle2 className="h-4 w-4" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={(e) => handleDelete(risk.id, e)}
                                                    className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    </div>
                )
            )}

            {dialogOpen && (
                <RiskDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    risk={selectedRisk}
                    onSubmit={handleSave}
                    isLoading={createMutation.isPending || updateMutation.isPending}
                />
            )}

            {riskToDelete !== null && (
                <Dialog open={riskToDelete !== null} onOpenChange={(open) => !open && cancelDelete()}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t('risks.deleteDialog.title')}</DialogTitle>
                            <DialogDescription>
                                {t('risks.deleteDialog.message')}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={cancelDelete}>
                                {t('common.actions.cancel')}
                            </Button>
                            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
                                {deleteMutation.isPending ? t('common.states.deleting') : t('common.actions.delete')}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    )
}
