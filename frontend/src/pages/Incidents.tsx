import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Incident, IncidentStatus, IncidentSeverity, IncidentCategory } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Plus, Flame, ShieldAlert, Clock, CheckCircle2, Trash2, PenSquare, AlertTriangle, Search } from "lucide-react"
import { format } from "date-fns"
import IncidentDialog from "@/components/incidents/IncidentDialog"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { pageHelp } from "@/data/helpContent"
import { HelpTooltip } from "@/components/help/HelpTooltip"
import { tooltips } from "@/data/helpContent"

const ALL_STATUSES: IncidentStatus[] = ["REPORTED", "INVESTIGATING", "CONTAINED", "RESOLVED", "CLOSED"]
const ALL_SEVERITIES: IncidentSeverity[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
const ALL_CATEGORIES: IncidentCategory[] = [
    "DATA_BREACH", "MALWARE", "UNAUTHORIZED_ACCESS", "PHYSICAL",
    "SERVICE_DISRUPTION", "SOCIAL_ENGINEERING", "POLICY_VIOLATION", "OTHER",
]

const statusConfig: Record<IncidentStatus, { label: string; color: string }> = {
    REPORTED: { label: "Segnalato", color: "bg-blue-500" },
    INVESTIGATING: { label: "In Indagine", color: "bg-orange-500" },
    CONTAINED: { label: "Contenuto", color: "bg-yellow-500" },
    RESOLVED: { label: "Risolto", color: "bg-green-500" },
    CLOSED: { label: "Chiuso", color: "bg-gray-500" },
}

const severityConfig: Record<IncidentSeverity, { label: string; color: string }> = {
    LOW: { label: "Basso", color: "bg-green-500" },
    MEDIUM: { label: "Medio", color: "bg-yellow-500" },
    HIGH: { label: "Alto", color: "bg-orange-500" },
    CRITICAL: { label: "Critico", color: "bg-red-600" },
}

const categoryConfig: Record<IncidentCategory, string> = {
    DATA_BREACH: "Data Breach",
    MALWARE: "Malware",
    UNAUTHORIZED_ACCESS: "Accesso Non Autorizzato",
    PHYSICAL: "Sicurezza Fisica",
    SERVICE_DISRUPTION: "Interruzione Servizio",
    SOCIAL_ENGINEERING: "Social Engineering",
    POLICY_VIOLATION: "Violazione Policy",
    OTHER: "Altro",
}

export default function Incidents() {
    const queryClient = useQueryClient()
    const [statusFilter, setStatusFilter] = useState<IncidentStatus | null>(null)
    const [severityFilter, setSeverityFilter] = useState<IncidentSeverity | null>(null)
    const [categoryFilter, setCategoryFilter] = useState<IncidentCategory | null>(null)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedIncident, setSelectedIncident] = useState<Incident | undefined>(undefined)
    const [incidentToDelete, setIncidentToDelete] = useState<number | null>(null)

    const { data: allIncidents, isLoading } = useQuery({
        queryKey: ["incidents"],
        queryFn: async () => {
            const res = await api.get<Incident[]>("/incidents")
            return res.data
        }
    })

    // Client-side filtering for table display
    const incidents = allIncidents?.filter(inc => {
        if (statusFilter && inc.status !== statusFilter) return false
        if (severityFilter && inc.severity !== severityFilter) return false
        if (categoryFilter && inc.category !== categoryFilter) return false
        return true
    })

    const createMutation = useMutation({
        mutationFn: async (newIncident: any) => {
            const res = await api.post("/incidents", newIncident)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["incidents"] })
            setDialogOpen(false)
            toast.success("Incidente creato")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Errore nella creazione dell'incidente")
        }
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: any }) => {
            const res = await api.put(`/incidents/${id}`, data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["incidents"] })
            setDialogOpen(false)
            toast.success("Incidente aggiornato")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Errore nell'aggiornamento dell'incidente")
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (incId: number) => {
            await api.delete(`/incidents/${incId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["incidents"] })
            setIncidentToDelete(null)
            toast.success("Incidente eliminato")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Errore nell'eliminazione dell'incidente")
            setIncidentToDelete(null)
        }
    })

    const handleSave = (values: any) => {
        if (selectedIncident) {
            updateMutation.mutate({ id: selectedIncident!.id, data: values })
        } else {
            createMutation.mutate(values)
        }
    }

    const handleDelete = (incId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        setIncidentToDelete(incId)
    }

    const confirmDelete = () => {
        if (incidentToDelete !== null) {
            deleteMutation.mutate(incidentToDelete)
        }
    }

    const openCreateDialog = () => {
        setSelectedIncident(undefined)
        setDialogOpen(true)
    }

    const openEditDialog = (inc: Incident) => {
        setSelectedIncident(inc)
        setDialogOpen(true)
    }

    // KPI stats (computed from ALL data, not filtered)
    const totalIncidents = allIncidents?.length || 0
    const activeCount = allIncidents?.filter(i => i.status !== "CLOSED" && i.status !== "RESOLVED").length || 0
    const criticalCount = allIncidents?.filter(i => i.severity === "CRITICAL" || i.severity === "HIGH").length || 0
    const resolvedCount = allIncidents?.filter(i => i.status === "RESOLVED" || i.status === "CLOSED").length || 0

    // Status workflow visualization (also from ALL data)
    const statusCounts: Record<IncidentStatus, number> = {
        REPORTED: 0, INVESTIGATING: 0, CONTAINED: 0, RESOLVED: 0, CLOSED: 0
    }
    allIncidents?.forEach(i => { statusCounts[i.status]++ })

    if (isLoading) return <div className="p-8">Caricamento incidenti...</div>

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold tracking-tight">Incident Register</h2>
                <Button onClick={openCreateDialog}>
                    <Plus className="mr-2 h-4 w-4" />
                    Nuovo Incidente
                </Button>
            </div>

            <PageHelp content={pageHelp['incidents']} pageKey="incidents" />

            {/* KPI Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Totale Incidenti</CardTitle>
                        <Flame className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalIncidents}</div>
                        <p className="text-xs text-muted-foreground">Tutti gli incidenti registrati</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Attivi</CardTitle>
                        <Clock className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">{activeCount}</div>
                        <p className="text-xs text-muted-foreground">Richiedono attenzione</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Critici / Alti</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">{criticalCount}</div>
                        <p className="text-xs text-muted-foreground">Severita' alta o critica</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Risolti</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">{resolvedCount}</div>
                        <p className="text-xs text-muted-foreground">Risolti o chiusi</p>
                    </CardContent>
                </Card>
            </div>

            {/* Status Pipeline */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">
                        <span className="inline-flex items-center gap-1">
                            Pipeline Incidenti
                            <HelpTooltip text={tooltips['incidents.workflow']?.text || "Workflow di gestione incidenti"} />
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-1">
                        {ALL_STATUSES.map((status, idx) => {
                            const count = statusCounts[status]
                            const config = statusConfig[status]
                            return (
                                <div key={status} className="flex items-center gap-1 flex-1">
                                    <button
                                        onClick={() => setStatusFilter(statusFilter === status ? null : status)}
                                        className={`flex-1 rounded-md px-3 py-2 text-center transition-all cursor-pointer border-0 ${
                                            statusFilter === status
                                                ? `${config.color} text-white`
                                                : "bg-muted hover:bg-muted/80"
                                        }`}
                                    >
                                        <div className="text-lg font-bold">{count}</div>
                                        <div className="text-[10px] font-medium">{config.label}</div>
                                    </button>
                                    {idx < ALL_STATUSES.length - 1 && (
                                        <span className="text-muted-foreground text-xs">&rarr;</span>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </CardContent>
            </Card>

            {/* Filters */}
            <div className="flex flex-wrap gap-4">
                <div className="flex gap-2 items-center">
                    <span className="text-sm text-muted-foreground">Severita':</span>
                    <Badge
                        variant={severityFilter === null ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSeverityFilter(null)}
                    >
                        Tutti
                    </Badge>
                    {ALL_SEVERITIES.map(sev => (
                        <Badge
                            key={sev}
                            variant={severityFilter === sev ? "default" : "outline"}
                            className="cursor-pointer"
                            onClick={() => setSeverityFilter(severityFilter === sev ? null : sev)}
                        >
                            {severityConfig[sev].label}
                        </Badge>
                    ))}
                </div>
                <div className="flex gap-2 items-center">
                    <span className="text-sm text-muted-foreground">Categoria:</span>
                    <Badge
                        variant={categoryFilter === null ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setCategoryFilter(null)}
                    >
                        Tutte
                    </Badge>
                    {ALL_CATEGORIES.map(cat => (
                        <Badge
                            key={cat}
                            variant={categoryFilter === cat ? "default" : "outline"}
                            className="cursor-pointer"
                            onClick={() => setCategoryFilter(categoryFilter === cat ? null : cat)}
                        >
                            {categoryConfig[cat]}
                        </Badge>
                    ))}
                </div>
            </div>

            {/* Incidents Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Registro Incidenti</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[90px]">INC #</TableHead>
                                <TableHead>Titolo</TableHead>
                                <TableHead>Categoria</TableHead>
                                <TableHead>
                                    <span className="inline-flex items-center gap-1">
                                        Severita'
                                        <HelpTooltip text={tooltips['incidents.severity']?.text || "Severita' dell'incidente"} />
                                    </span>
                                </TableHead>
                                <TableHead>
                                    <span className="inline-flex items-center gap-1">
                                        Stato
                                        <HelpTooltip text={tooltips['incidents.workflow']?.text || "Workflow incidenti"} />
                                    </span>
                                </TableHead>
                                <TableHead>Assegnato a</TableHead>
                                <TableHead>Segnalato il</TableHead>
                                <TableHead className="text-right">Azioni</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {incidents?.map(inc => (
                                <TableRow
                                    key={inc.id}
                                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                                    onClick={() => openEditDialog(inc)}
                                >
                                    <TableCell className="font-mono text-xs font-bold">{inc.incident_number}</TableCell>
                                    <TableCell>
                                        <div className="font-medium">{inc.title}</div>
                                        {inc.description && (
                                            <div className="text-xs text-muted-foreground truncate max-w-[250px]">{inc.description}</div>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-xs">{categoryConfig[inc.category] || inc.category}</span>
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`${severityConfig[inc.severity]?.color || "bg-gray-500"} text-white border-0 text-[10px]`}>
                                            {severityConfig[inc.severity]?.label || inc.severity}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`${statusConfig[inc.status]?.color || "bg-gray-500"} text-white border-0 text-[10px]`}>
                                            {statusConfig[inc.status]?.label || inc.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">
                                        {inc.assigned_to || "—"}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                            {inc.reported_at ? (
                                                format(new Date(inc.reported_at), "dd/MM/yyyy HH:mm")
                                            ) : inc.created_at ? (
                                                format(new Date(inc.created_at), "dd/MM/yyyy HH:mm")
                                            ) : "—"}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); openEditDialog(inc) }}
                                                className="p-1 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <PenSquare className="h-3 w-3 text-muted-foreground opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                            <button
                                                onClick={(e) => handleDelete(inc.id, e)}
                                                className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <Trash2 className="h-3 w-3 text-red-500 opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(!incidents || incidents.length === 0) && (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                                        Nessun incidente registrato. Segnala il tuo primo incidente per tracciarne la gestione.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {dialogOpen && (
                <IncidentDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    incident={selectedIncident}
                    onSubmit={handleSave}
                    isLoading={createMutation.isPending || updateMutation.isPending}
                />
            )}

            {incidentToDelete !== null && (
                <Dialog open={incidentToDelete !== null} onOpenChange={(open: boolean) => !open && setIncidentToDelete(null)}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Elimina Incidente</DialogTitle>
                            <DialogDescription>
                                Sei sicuro di voler eliminare questo incidente? L'azione non puo' essere annullata.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIncidentToDelete(null)}>
                                Annulla
                            </Button>
                            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
                                {deleteMutation.isPending ? "Eliminazione..." : "Elimina"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    )
}
