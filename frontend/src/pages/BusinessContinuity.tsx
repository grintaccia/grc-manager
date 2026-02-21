import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import {
    BCPScenario,
    BCPStatus,
    BCPPriority,
    BCPCategory,
    BCPTestResult,
} from "@/types"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Plus,
    ShieldAlert,
    Clock,
    CheckCircle2,
    AlertTriangle,
    Pencil,
    Trash2,
    Timer,
    Database,
} from "lucide-react"
import { format } from "date-fns"
import BCPScenarioDialog from "@/components/bcp/BCPScenarioDialog"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { pageHelp } from "@/data/helpContent"
import { HelpTooltip } from "@/components/help/HelpTooltip"
import { tooltips } from "@/data/helpContent"

// ── Config maps ─────────────────────────────────────────────────────

const statusConfig: Record<BCPStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    DRAFT: { label: "Bozza", variant: "secondary" },
    APPROVED: { label: "Approvato", variant: "default" },
    TESTED: { label: "Testato", variant: "default" },
    NEEDS_REVIEW: { label: "Da Revisionare", variant: "destructive" },
}

const priorityConfig: Record<BCPPriority, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    LOW: { label: "Basso", variant: "outline" },
    MEDIUM: { label: "Medio", variant: "secondary" },
    HIGH: { label: "Alto", variant: "default" },
    CRITICAL: { label: "Critico", variant: "destructive" },
}

const categoryLabels: Record<BCPCategory, string> = {
    NATURAL_DISASTER: "Disastro Naturale",
    CYBER_ATTACK: "Attacco Informatico",
    INFRASTRUCTURE_FAILURE: "Guasto Infrastruttura",
    HUMAN_ERROR: "Errore Umano",
    SUPPLY_CHAIN: "Supply Chain",
    PANDEMIC: "Pandemia",
    OTHER: "Altro",
}

const testResultConfig: Record<BCPTestResult, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    PASSED: { label: "Superato", variant: "default" },
    PARTIAL: { label: "Parziale", variant: "secondary" },
    FAILED: { label: "Fallito", variant: "destructive" },
}

export default function BusinessContinuity() {
    const queryClient = useQueryClient()
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedScenario, setSelectedScenario] = useState<BCPScenario | undefined>()
    const [scenarioToDelete, setScenarioToDelete] = useState<BCPScenario | null>(null)
    const [statusFilter, setStatusFilter] = useState<BCPStatus | null>(null)

    // ── Query ───────────────────────────────────────────────────────

    const { data: scenarios, isLoading } = useQuery({
        queryKey: ["bcp-scenarios"],
        queryFn: async () => {
            const res = await api.get<BCPScenario[]>("/bcp")
            return res.data
        },
    })

    // ── Mutations ───────────────────────────────────────────────────

    const createMutation = useMutation({
        mutationFn: async (data: Record<string, unknown>) => {
            const res = await api.post("/bcp", data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["bcp-scenarios"] })
            setDialogOpen(false)
            toast.success("Scenario BCP creato")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Errore nella creazione")
        },
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: Record<string, unknown> }) => {
            const res = await api.put(`/bcp/${id}`, data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["bcp-scenarios"] })
            setDialogOpen(false)
            setSelectedScenario(undefined)
            toast.success("Scenario BCP aggiornato")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Errore nell'aggiornamento")
        },
    })

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await api.delete(`/bcp/${id}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["bcp-scenarios"] })
            setScenarioToDelete(null)
            toast.success("Scenario BCP eliminato")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Errore nell'eliminazione")
            setScenarioToDelete(null)
        },
    })

    // ── Handlers ────────────────────────────────────────────────────

    const handleSave = (data: Record<string, unknown>) => {
        if (selectedScenario) {
            updateMutation.mutate({ id: selectedScenario.id, data })
        } else {
            createMutation.mutate(data)
        }
    }

    const handleEdit = (s: BCPScenario) => {
        setSelectedScenario(s)
        setDialogOpen(true)
    }

    const handleNew = () => {
        setSelectedScenario(undefined)
        setDialogOpen(true)
    }

    // ── Computed KPIs ───────────────────────────────────────────────

    const filtered = statusFilter
        ? scenarios?.filter((s) => s.status === statusFilter)
        : scenarios

    const total = scenarios?.length || 0
    const testedCount = scenarios?.filter((s) => s.status === "TESTED").length || 0
    const testedPct = total > 0 ? Math.round((testedCount / total) * 100) : 0
    const criticalCount = scenarios?.filter((s) => s.priority === "CRITICAL").length || 0
    const avgRto = total > 0
        ? Math.round(
              (scenarios?.reduce((sum, s) => sum + (s.rto_hours || 0), 0) || 0) / total
          )
        : 0

    if (isLoading) {
        return <div className="p-8">Caricamento Business Continuity...</div>
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold tracking-tight">Business Continuity</h2>
                <Button onClick={handleNew}>
                    <Plus className="mr-2 h-4 w-4" />
                    Nuovo Scenario
                </Button>
            </div>

            <PageHelp content={pageHelp["business-continuity"]} pageKey="business-continuity" />

            {/* KPI Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Scenari Totali
                            <HelpTooltip text={tooltips["bcp_scenarios"]?.text || "Scenari di continuita' operativa"} />
                        </CardTitle>
                        <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{total}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Testati
                            <HelpTooltip text={tooltips["bcp_tested"]?.text || "Percentuale scenari testati"} />
                        </CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{testedPct}%</div>
                        <p className="text-xs text-muted-foreground">
                            {testedCount} / {total} scenari
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">RTO Medio</CardTitle>
                        <Timer className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{avgRto}h</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Critici</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-destructive">{criticalCount}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Scenarios Table */}
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="flex items-center gap-2">
                            <Database className="h-5 w-5" />
                            Scenari BCP / DRP
                        </CardTitle>
                        <div className="flex gap-2">
                            <Button
                                variant={statusFilter === null ? "default" : "outline"}
                                size="sm"
                                onClick={() => setStatusFilter(null)}
                            >
                                Tutti
                            </Button>
                            {(["DRAFT", "APPROVED", "TESTED", "NEEDS_REVIEW"] as BCPStatus[]).map((s) => (
                                <Button
                                    key={s}
                                    variant={statusFilter === s ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setStatusFilter(statusFilter === s ? null : s)}
                                >
                                    {statusConfig[s].label}
                                </Button>
                            ))}
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>ID</TableHead>
                                <TableHead>Scenario</TableHead>
                                <TableHead>Categoria</TableHead>
                                <TableHead>Priorita'</TableHead>
                                <TableHead>RTO / RPO</TableHead>
                                <TableHead>Stato</TableHead>
                                <TableHead>Ultimo Test</TableHead>
                                <TableHead className="text-right">Azioni</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered && filtered.length > 0 ? (
                                filtered.map((s) => (
                                    <TableRow key={s.id}>
                                        <TableCell className="font-mono text-xs">
                                            {s.scenario_number}
                                        </TableCell>
                                        <TableCell>
                                            <div>
                                                <div className="font-medium">{s.name}</div>
                                                {s.responsible && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {s.responsible}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-sm">
                                            {categoryLabels[s.category]}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={priorityConfig[s.priority].variant}>
                                                {priorityConfig[s.priority].label}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                {s.rto_hours != null && (
                                                    <span className="text-xs">
                                                        <Clock className="h-3 w-3 inline mr-1" />
                                                        {s.rto_hours}h
                                                    </span>
                                                )}
                                                {s.rpo_hours != null && (
                                                    <span className="text-xs text-muted-foreground">
                                                        / RPO {s.rpo_hours}h
                                                    </span>
                                                )}
                                                {s.rto_hours == null && s.rpo_hours == null && "—"}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={statusConfig[s.status].variant}>
                                                {statusConfig[s.status].label}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            {s.last_tested ? (
                                                <div className="text-xs">
                                                    {format(new Date(s.last_tested), "dd/MM/yyyy")}
                                                    {s.test_result && (
                                                        <Badge
                                                            variant={testResultConfig[s.test_result].variant}
                                                            className="ml-2 text-xs"
                                                        >
                                                            {testResultConfig[s.test_result].label}
                                                        </Badge>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">Mai testato</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 px-2"
                                                    onClick={() => handleEdit(s)}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 px-2 text-muted-foreground hover:text-destructive"
                                                    onClick={() => setScenarioToDelete(s)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                                        {statusFilter
                                            ? "Nessuno scenario con questo stato"
                                            : "Nessuno scenario BCP. Crea il primo scenario per iniziare."}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Create / Edit Dialog */}
            <BCPScenarioDialog
                open={dialogOpen}
                onOpenChange={(open) => {
                    setDialogOpen(open)
                    if (!open) setSelectedScenario(undefined)
                }}
                scenario={selectedScenario}
                onSubmit={handleSave}
                isLoading={createMutation.isPending || updateMutation.isPending}
            />

            {/* Delete Confirmation */}
            <Dialog
                open={scenarioToDelete !== null}
                onOpenChange={(open) => { if (!open) setScenarioToDelete(null) }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Conferma Eliminazione</DialogTitle>
                        <DialogDescription>
                            Sei sicuro di voler eliminare lo scenario "
                            {scenarioToDelete?.scenario_number}: {scenarioToDelete?.name}"?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setScenarioToDelete(null)}>
                            Annulla
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => scenarioToDelete && deleteMutation.mutate(scenarioToDelete.id)}
                            disabled={deleteMutation.isPending}
                        >
                            Elimina
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
