import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
    Incident,
    IncidentSeverity,
    IncidentStatus,
    IncidentCategory,
} from "@/types"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Loader2 } from "lucide-react"

const SEVERITY_OPTIONS: { value: IncidentSeverity; label: string }[] = [
    { value: "LOW", label: "Basso" },
    { value: "MEDIUM", label: "Medio" },
    { value: "HIGH", label: "Alto" },
    { value: "CRITICAL", label: "Critico" },
]

const CATEGORY_OPTIONS: { value: IncidentCategory; label: string }[] = [
    { value: "DATA_BREACH", label: "Data Breach" },
    { value: "MALWARE", label: "Malware" },
    { value: "UNAUTHORIZED_ACCESS", label: "Accesso Non Autorizzato" },
    { value: "PHYSICAL", label: "Sicurezza Fisica" },
    { value: "SERVICE_DISRUPTION", label: "Interruzione Servizio" },
    { value: "SOCIAL_ENGINEERING", label: "Social Engineering" },
    { value: "POLICY_VIOLATION", label: "Violazione Policy" },
    { value: "OTHER", label: "Altro" },
]

const STATUS_OPTIONS: { value: IncidentStatus; label: string }[] = [
    { value: "REPORTED", label: "Segnalato" },
    { value: "INVESTIGATING", label: "In Indagine" },
    { value: "CONTAINED", label: "Contenuto" },
    { value: "RESOLVED", label: "Risolto" },
    { value: "CLOSED", label: "Chiuso" },
]

const incidentSchema = z.object({
    title: z.string().min(1, "Il titolo e' obbligatorio"),
    description: z.string().optional().or(z.literal("")),
    category: z.enum([
        "DATA_BREACH",
        "MALWARE",
        "UNAUTHORIZED_ACCESS",
        "PHYSICAL",
        "SERVICE_DISRUPTION",
        "SOCIAL_ENGINEERING",
        "POLICY_VIOLATION",
        "OTHER",
    ]),
    severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
    status: z.enum(["REPORTED", "INVESTIGATING", "CONTAINED", "RESOLVED", "CLOSED"]),
    detected_at: z.string().optional().or(z.literal("")),
    reported_by: z.string().optional().or(z.literal("")),
    assigned_to: z.string().optional().or(z.literal("")),
    impact_description: z.string().optional().or(z.literal("")),
    affected_assets: z.string().optional().or(z.literal("")),
    root_cause: z.string().optional().or(z.literal("")),
    corrective_actions: z.string().optional().or(z.literal("")),
    preventive_actions: z.string().optional().or(z.literal("")),
    lessons_learned: z.string().optional().or(z.literal("")),
})

type IncidentFormValues = z.infer<typeof incidentSchema>

interface IncidentDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    incident?: Incident
    onSubmit: (values: IncidentFormValues) => void
    isLoading?: boolean
}

export default function IncidentDialog({
    open,
    onOpenChange,
    incident,
    onSubmit,
    isLoading,
}: IncidentDialogProps) {
    const form = useForm<IncidentFormValues>({
        resolver: zodResolver(incidentSchema),
        defaultValues: {
            title: "",
            description: "",
            category: "OTHER",
            severity: "MEDIUM",
            status: "REPORTED",
            detected_at: "",
            reported_by: "",
            assigned_to: "",
            impact_description: "",
            affected_assets: "",
            root_cause: "",
            corrective_actions: "",
            preventive_actions: "",
            lessons_learned: "",
        },
    })

    useEffect(() => {
        if (open) {
            if (incident) {
                form.reset({
                    title: incident.title,
                    description: incident.description || "",
                    category: incident.category,
                    severity: incident.severity,
                    status: incident.status,
                    detected_at: incident.detected_at
                        ? new Date(incident.detected_at).toISOString().slice(0, 16)
                        : "",
                    reported_by: incident.reported_by || "",
                    assigned_to: incident.assigned_to || "",
                    impact_description: incident.impact_description || "",
                    affected_assets: incident.affected_assets || "",
                    root_cause: incident.root_cause || "",
                    corrective_actions: incident.corrective_actions || "",
                    preventive_actions: incident.preventive_actions || "",
                    lessons_learned: incident.lessons_learned || "",
                })
            } else {
                form.reset({
                    title: "",
                    description: "",
                    category: "OTHER",
                    severity: "MEDIUM",
                    status: "REPORTED",
                    detected_at: "",
                    reported_by: "",
                    assigned_to: "",
                    impact_description: "",
                    affected_assets: "",
                    root_cause: "",
                    corrective_actions: "",
                    preventive_actions: "",
                    lessons_learned: "",
                })
            }
        }
    }, [open, incident, form])

    const handleSubmit = (values: IncidentFormValues) => {
        // Clean up empty strings to undefined
        const cleaned: Record<string, unknown> = { ...values }
        for (const key of Object.keys(cleaned)) {
            if (cleaned[key] === "") {
                cleaned[key] = undefined
            }
        }
        // Convert detected_at to ISO string if provided
        if (values.detected_at) {
            cleaned.detected_at = new Date(values.detected_at).toISOString()
        }
        onSubmit(cleaned as IncidentFormValues)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {incident ? `Modifica ${incident.incident_number}` : "Nuovo Incidente"}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                    {/* Row 1: Title */}
                    <div className="space-y-2">
                        <Label htmlFor="title">Titolo *</Label>
                        <Input
                            id="title"
                            {...form.register("title")}
                            placeholder="Descrizione breve dell'incidente"
                        />
                        {form.formState.errors.title && (
                            <p className="text-xs text-red-500">
                                {form.formState.errors.title.message}
                            </p>
                        )}
                    </div>

                    {/* Row 2: Category + Severity + Status */}
                    <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-2">
                            <Label>Categoria</Label>
                            <Select
                                value={form.watch("category")}
                                onValueChange={(v) =>
                                    form.setValue("category", v as IncidentCategory)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {CATEGORY_OPTIONS.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Severita'</Label>
                            <Select
                                value={form.watch("severity")}
                                onValueChange={(v) =>
                                    form.setValue("severity", v as IncidentSeverity)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {SEVERITY_OPTIONS.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Stato</Label>
                            <Select
                                value={form.watch("status")}
                                onValueChange={(v) =>
                                    form.setValue("status", v as IncidentStatus)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {STATUS_OPTIONS.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Row 3: Description */}
                    <div className="space-y-2">
                        <Label htmlFor="description">Descrizione</Label>
                        <Textarea
                            id="description"
                            {...form.register("description")}
                            placeholder="Descrizione dettagliata dell'incidente..."
                            rows={3}
                        />
                    </div>

                    {/* Row 4: People + Date */}
                    <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-2">
                            <Label htmlFor="reported_by">Segnalato da</Label>
                            <Input
                                id="reported_by"
                                {...form.register("reported_by")}
                                placeholder="email@example.com"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="assigned_to">Assegnato a</Label>
                            <Input
                                id="assigned_to"
                                {...form.register("assigned_to")}
                                placeholder="email@example.com"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="detected_at">Rilevato il</Label>
                            <Input
                                id="detected_at"
                                type="datetime-local"
                                {...form.register("detected_at")}
                            />
                        </div>
                    </div>

                    {/* Row 5: Impact */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <Label htmlFor="impact_description">Impatto</Label>
                            <Textarea
                                id="impact_description"
                                {...form.register("impact_description")}
                                placeholder="Descrizione dell'impatto..."
                                rows={2}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="affected_assets">Asset Coinvolti</Label>
                            <Textarea
                                id="affected_assets"
                                {...form.register("affected_assets")}
                                placeholder="Server web, DB clienti..."
                                rows={2}
                            />
                        </div>
                    </div>

                    {/* Row 6: Root cause + Corrective */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <Label htmlFor="root_cause">Causa Radice</Label>
                            <Textarea
                                id="root_cause"
                                {...form.register("root_cause")}
                                placeholder="Analisi della causa radice..."
                                rows={2}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="corrective_actions">Azioni Correttive</Label>
                            <Textarea
                                id="corrective_actions"
                                {...form.register("corrective_actions")}
                                placeholder="Azioni intraprese per risolvere..."
                                rows={2}
                            />
                        </div>
                    </div>

                    {/* Row 7: Preventive + Lessons */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <Label htmlFor="preventive_actions">Azioni Preventive</Label>
                            <Textarea
                                id="preventive_actions"
                                {...form.register("preventive_actions")}
                                placeholder="Azioni per prevenire recidive..."
                                rows={2}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="lessons_learned">Lessons Learned</Label>
                            <Textarea
                                id="lessons_learned"
                                {...form.register("lessons_learned")}
                                placeholder="Cosa abbiamo imparato..."
                                rows={2}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Annulla
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Salvataggio...
                                </>
                            ) : incident ? (
                                "Aggiorna"
                            ) : (
                                "Crea Incidente"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
