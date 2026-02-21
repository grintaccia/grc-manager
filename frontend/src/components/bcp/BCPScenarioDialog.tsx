import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
    BCPScenario,
    BCPCategory,
    BCPPriority,
    BCPStatus,
    BCPTestResult,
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

const CATEGORY_OPTIONS: { value: BCPCategory; label: string }[] = [
    { value: "NATURAL_DISASTER", label: "Disastro Naturale" },
    { value: "CYBER_ATTACK", label: "Attacco Informatico" },
    { value: "INFRASTRUCTURE_FAILURE", label: "Guasto Infrastruttura" },
    { value: "HUMAN_ERROR", label: "Errore Umano" },
    { value: "SUPPLY_CHAIN", label: "Supply Chain" },
    { value: "PANDEMIC", label: "Pandemia" },
    { value: "OTHER", label: "Altro" },
]

const PRIORITY_OPTIONS: { value: BCPPriority; label: string }[] = [
    { value: "LOW", label: "Basso" },
    { value: "MEDIUM", label: "Medio" },
    { value: "HIGH", label: "Alto" },
    { value: "CRITICAL", label: "Critico" },
]

const STATUS_OPTIONS: { value: BCPStatus; label: string }[] = [
    { value: "DRAFT", label: "Bozza" },
    { value: "APPROVED", label: "Approvato" },
    { value: "TESTED", label: "Testato" },
    { value: "NEEDS_REVIEW", label: "Da Revisionare" },
]

const TEST_RESULT_OPTIONS: { value: BCPTestResult; label: string }[] = [
    { value: "PASSED", label: "Superato" },
    { value: "PARTIAL", label: "Parziale" },
    { value: "FAILED", label: "Fallito" },
]

const scenarioSchema = z.object({
    name: z.string().min(1, "Il nome e' obbligatorio"),
    description: z.string().optional().or(z.literal("")),
    category: z.enum([
        "NATURAL_DISASTER", "CYBER_ATTACK", "INFRASTRUCTURE_FAILURE",
        "HUMAN_ERROR", "SUPPLY_CHAIN", "PANDEMIC", "OTHER",
    ] as const),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const),
    status: z.enum(["DRAFT", "APPROVED", "TESTED", "NEEDS_REVIEW"] as const),
    rto_hours: z.preprocess(
        (val) => (val === "" || val === undefined ? undefined : Number(val)),
        z.number().int().min(0).optional()
    ),
    rpo_hours: z.preprocess(
        (val) => (val === "" || val === undefined ? undefined : Number(val)),
        z.number().int().min(0).optional()
    ),
    affected_processes: z.string().optional().or(z.literal("")),
    recovery_strategy: z.string().optional().or(z.literal("")),
    responsible: z.string().optional().or(z.literal("")),
    resources_needed: z.string().optional().or(z.literal("")),
    next_test_date: z.string().optional().or(z.literal("")),
    test_result: z.enum(["PASSED", "PARTIAL", "FAILED", ""] as const).optional(),
    test_notes: z.string().optional().or(z.literal("")),
})

type ScenarioFormData = z.infer<typeof scenarioSchema>

interface BCPScenarioDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    scenario?: BCPScenario
    onSubmit: (data: Record<string, unknown>) => void
    isLoading?: boolean
}

export default function BCPScenarioDialog({
    open,
    onOpenChange,
    scenario,
    onSubmit,
    isLoading,
}: BCPScenarioDialogProps) {
    const form = useForm<ScenarioFormData>({
        resolver: zodResolver(scenarioSchema),
        defaultValues: {
            name: "",
            description: "",
            category: "OTHER",
            priority: "MEDIUM",
            status: "DRAFT",
            rto_hours: undefined,
            rpo_hours: undefined,
            affected_processes: "",
            recovery_strategy: "",
            responsible: "",
            resources_needed: "",
            next_test_date: "",
            test_result: "",
            test_notes: "",
        },
    })

    useEffect(() => {
        if (open) {
            if (scenario) {
                form.reset({
                    name: scenario.name,
                    description: scenario.description || "",
                    category: scenario.category,
                    priority: scenario.priority,
                    status: scenario.status,
                    rto_hours: scenario.rto_hours ?? undefined,
                    rpo_hours: scenario.rpo_hours ?? undefined,
                    affected_processes: scenario.affected_processes || "",
                    recovery_strategy: scenario.recovery_strategy || "",
                    responsible: scenario.responsible || "",
                    resources_needed: scenario.resources_needed || "",
                    next_test_date: scenario.next_test_date
                        ? scenario.next_test_date.substring(0, 10)
                        : "",
                    test_result: scenario.test_result || "",
                    test_notes: scenario.test_notes || "",
                })
            } else {
                form.reset({
                    name: "",
                    description: "",
                    category: "OTHER",
                    priority: "MEDIUM",
                    status: "DRAFT",
                    rto_hours: undefined,
                    rpo_hours: undefined,
                    affected_processes: "",
                    recovery_strategy: "",
                    responsible: "",
                    resources_needed: "",
                    next_test_date: "",
                    test_result: "",
                    test_notes: "",
                })
            }
        }
    }, [open, scenario, form])

    const handleSubmit = (values: ScenarioFormData) => {
        const data: Record<string, unknown> = {
            name: values.name.trim(),
            category: values.category,
            priority: values.priority,
            status: values.status,
        }
        if (values.description) data.description = values.description
        if (values.rto_hours !== undefined)
            data.rto_hours = values.rto_hours
        if (values.rpo_hours !== undefined)
            data.rpo_hours = values.rpo_hours
        if (values.affected_processes) data.affected_processes = values.affected_processes
        if (values.recovery_strategy) data.recovery_strategy = values.recovery_strategy
        if (values.responsible) data.responsible = values.responsible
        if (values.resources_needed) data.resources_needed = values.resources_needed
        if (values.next_test_date) data.next_test_date = new Date(values.next_test_date).toISOString()
        if (values.test_result) data.test_result = values.test_result
        if (values.test_notes) data.test_notes = values.test_notes
        onSubmit(data)
    }

    const isEditing = !!scenario

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {isEditing
                            ? `Modifica ${scenario.scenario_number}`
                            : "Nuovo Scenario BCP"}
                    </DialogTitle>
                </DialogHeader>
                <form
                    onSubmit={form.handleSubmit(handleSubmit)}
                    className="space-y-4"
                >
                    {/* Row 1: Name */}
                    <div className="space-y-2">
                        <Label htmlFor="name">Nome Scenario *</Label>
                        <Input
                            id="name"
                            placeholder="es. Guasto Server Room"
                            {...form.register("name")}
                        />
                        {form.formState.errors.name && (
                            <p className="text-sm text-destructive">
                                {form.formState.errors.name.message}
                            </p>
                        )}
                    </div>

                    {/* Row 2: Category + Priority + Status */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label>Categoria</Label>
                            <Select
                                value={form.watch("category")}
                                onValueChange={(v) =>
                                    form.setValue("category", v as BCPCategory)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {CATEGORY_OPTIONS.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>
                                            {o.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Priorita'</Label>
                            <Select
                                value={form.watch("priority")}
                                onValueChange={(v) =>
                                    form.setValue("priority", v as BCPPriority)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {PRIORITY_OPTIONS.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>
                                            {o.label}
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
                                    form.setValue("status", v as BCPStatus)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {STATUS_OPTIONS.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>
                                            {o.label}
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
                            placeholder="Descrizione dello scenario..."
                            rows={2}
                            {...form.register("description")}
                        />
                    </div>

                    {/* Row 4: RTO + RPO + Responsible */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="rto_hours">RTO (ore)</Label>
                            <Input
                                id="rto_hours"
                                type="number"
                                min={0}
                                placeholder="es. 4"
                                {...form.register("rto_hours")}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="rpo_hours">RPO (ore)</Label>
                            <Input
                                id="rpo_hours"
                                type="number"
                                min={0}
                                placeholder="es. 24"
                                {...form.register("rpo_hours")}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="responsible">Responsabile</Label>
                            <Input
                                id="responsible"
                                placeholder="es. IT Manager"
                                {...form.register("responsible")}
                            />
                        </div>
                    </div>

                    {/* Row 5: Affected processes */}
                    <div className="space-y-2">
                        <Label htmlFor="affected_processes">Processi Coinvolti</Label>
                        <Textarea
                            id="affected_processes"
                            placeholder="es. Email, ERP, File sharing"
                            rows={2}
                            {...form.register("affected_processes")}
                        />
                    </div>

                    {/* Row 6: Recovery strategy */}
                    <div className="space-y-2">
                        <Label htmlFor="recovery_strategy">Strategia di Ripristino</Label>
                        <Textarea
                            id="recovery_strategy"
                            placeholder="Descrivere la strategia di ripristino..."
                            rows={3}
                            {...form.register("recovery_strategy")}
                        />
                    </div>

                    {/* Row 7: Resources needed */}
                    <div className="space-y-2">
                        <Label htmlFor="resources_needed">Risorse Necessarie</Label>
                        <Textarea
                            id="resources_needed"
                            placeholder="es. Backup offline, team IT, comunicazione legale"
                            rows={2}
                            {...form.register("resources_needed")}
                        />
                    </div>

                    {/* Row 8: Testing section */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="next_test_date">Prossimo Test</Label>
                            <Input
                                id="next_test_date"
                                type="date"
                                {...form.register("next_test_date")}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Esito Ultimo Test</Label>
                            <Select
                                value={form.watch("test_result") || ""}
                                onValueChange={(v) =>
                                    form.setValue("test_result", v as BCPTestResult | "")
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Nessun test" />
                                </SelectTrigger>
                                <SelectContent>
                                    {TEST_RESULT_OPTIONS.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>
                                            {o.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="test_notes">Note Test</Label>
                            <Input
                                id="test_notes"
                                placeholder="Note sul test..."
                                {...form.register("test_notes")}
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
                            {isLoading && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            {isEditing ? "Salva Modifiche" : "Crea Scenario"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
