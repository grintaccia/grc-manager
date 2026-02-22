import { useEffect, useState, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useForm } from "react-hook-form"
import { useQuery } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { api } from "@/lib/api"
import { Person } from "@/types"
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
import { Badge } from "@/components/ui/badge"
import { Loader2, Users, Building2 } from "lucide-react"

const campaignSchema = z.object({
    campaign_name: z
        .string()
        .min(1, "Il nome della campagna e' obbligatorio")
        .max(100, "Massimo 100 caratteri"),
    due_date: z.string().optional().or(z.literal("")),
})

type CampaignFormData = z.infer<typeof campaignSchema>

export interface CampaignSubmitData {
    campaign_name: string
    due_date?: string
    person_ids?: number[]
}

interface CampaignDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSubmit: (data: CampaignSubmitData) => void
    isLoading?: boolean
}

export default function CampaignDialog({
    open,
    onOpenChange,
    onSubmit,
    isLoading,
}: CampaignDialogProps) {
    const { t } = useTranslation()
    const form = useForm<CampaignFormData>({
        resolver: zodResolver(campaignSchema),
        defaultValues: {
            campaign_name: "",
            due_date: "",
        },
    })

    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
    const [selectAll, setSelectAll] = useState(true)

    // Fetch active people
    const { data: people } = useQuery({
        queryKey: ["people-for-training"],
        queryFn: async () => {
            const res = await api.get<Person[]>("/people")
            return res.data.filter((p) => p.status === "active")
        },
        enabled: open,
    })

    // Group by department
    const departments = useMemo(() => {
        if (!people) return []
        const deptMap = new Map<string, Person[]>()
        for (const p of people) {
            const dept = p.department || t("campaignDialog.noDepartment")
            if (!deptMap.has(dept)) deptMap.set(dept, [])
            deptMap.get(dept)!.push(p)
        }
        return Array.from(deptMap.entries()).sort((a, b) => a[0].localeCompare(b[0]))
    }, [people])

    // Reset state when dialog opens
    useEffect(() => {
        if (open) {
            form.reset({ campaign_name: "", due_date: "" })
            setSelectAll(true)
            if (people) {
                setSelectedIds(new Set(people.map((p) => p.id)))
            }
        }
    }, [open, form, people])

    // Sync selectAll with selectedIds
    useEffect(() => {
        if (people && selectAll) {
            setSelectedIds(new Set(people.map((p) => p.id)))
        }
    }, [people, selectAll])

    const toggleSelectAll = () => {
        if (selectAll) {
            setSelectedIds(new Set())
            setSelectAll(false)
        } else {
            setSelectedIds(new Set(people?.map((p) => p.id) || []))
            setSelectAll(true)
        }
    }

    const toggleDepartment = (deptPeople: Person[]) => {
        const deptIds = deptPeople.map((p) => p.id)
        const allSelected = deptIds.every((id) => selectedIds.has(id))
        const next = new Set(selectedIds)
        if (allSelected) {
            deptIds.forEach((id) => next.delete(id))
        } else {
            deptIds.forEach((id) => next.add(id))
        }
        setSelectedIds(next)
        setSelectAll(people ? next.size === people.length : false)
    }

    const togglePerson = (id: number) => {
        const next = new Set(selectedIds)
        if (next.has(id)) {
            next.delete(id)
        } else {
            next.add(id)
        }
        setSelectedIds(next)
        setSelectAll(people ? next.size === people.length : false)
    }

    const handleSubmit = (values: CampaignFormData) => {
        const data: CampaignSubmitData = {
            campaign_name: values.campaign_name.trim(),
            due_date: values.due_date || undefined,
        }
        // If not all selected, send specific person_ids
        if (!selectAll && people) {
            data.person_ids = Array.from(selectedIds)
        }
        onSubmit(data)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[550px] max-h-[85vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>{t("campaignDialog.title")}</DialogTitle>
                </DialogHeader>
                <form
                    onSubmit={form.handleSubmit(handleSubmit)}
                    className="space-y-4 flex-1 overflow-hidden flex flex-col"
                >
                    {/* Campaign name + due date */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="campaign_name">
                                {t("campaignDialog.campaignName")}
                            </Label>
                            <Input
                                id="campaign_name"
                                placeholder={t("campaignDialog.campaignNamePlaceholder")}
                                {...form.register("campaign_name")}
                            />
                            {form.formState.errors.campaign_name && (
                                <p className="text-sm text-destructive">
                                    {form.formState.errors.campaign_name.message}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="due_date">{t("campaignDialog.dueDate")}</Label>
                            <Input
                                id="due_date"
                                type="date"
                                {...form.register("due_date")}
                            />
                        </div>
                    </div>

                    {/* People selection */}
                    <div className="space-y-2 flex-1 overflow-hidden flex flex-col">
                        <div className="flex items-center justify-between">
                            <Label className="flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                {t("campaignDialog.assignTo")}
                            </Label>
                            <Badge variant="secondary">
                                {t("campaignDialog.selectedCount", { selected: selectedIds.size, total: people?.length || 0 })}
                            </Badge>
                        </div>

                        {/* Select all toggle */}
                        <label className="flex items-center gap-2 px-3 py-2 rounded-md bg-muted/50 cursor-pointer hover:bg-muted">
                            <input
                                type="checkbox"
                                checked={selectAll}
                                onChange={toggleSelectAll}
                                className="h-4 w-4 rounded border-gray-300 accent-primary"
                            />
                            <span className="text-sm font-medium">{t("campaignDialog.selectAll")}</span>
                        </label>

                        {/* Department groups */}
                        <div className="overflow-y-auto flex-1 border rounded-md divide-y max-h-[300px]">
                            {departments.map(([dept, deptPeople]) => {
                                const deptIds = deptPeople.map((p) => p.id)
                                const allChecked = deptIds.every((id) => selectedIds.has(id))
                                const someChecked = deptIds.some((id) => selectedIds.has(id)) && !allChecked

                                return (
                                    <div key={dept}>
                                        {/* Department header */}
                                        <label className="flex items-center gap-2 px-3 py-2 bg-muted/30 cursor-pointer hover:bg-muted/50">
                                            <input
                                                type="checkbox"
                                                checked={allChecked}
                                                ref={(el) => {
                                                    if (el) el.indeterminate = someChecked
                                                }}
                                                onChange={() => toggleDepartment(deptPeople)}
                                                className="h-4 w-4 rounded border-gray-300 accent-primary"
                                            />
                                            <Building2 className="h-3 w-3 text-muted-foreground" />
                                            <span className="text-sm font-medium">{dept}</span>
                                            <span className="text-xs text-muted-foreground ml-auto">
                                                {deptIds.filter((id) => selectedIds.has(id)).length}/{deptPeople.length}
                                            </span>
                                        </label>
                                        {/* People in department */}
                                        {deptPeople.map((p) => (
                                            <label
                                                key={p.id}
                                                className="flex items-center gap-2 px-3 py-1.5 pl-8 cursor-pointer hover:bg-accent/50"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.has(p.id)}
                                                    onChange={() => togglePerson(p.id)}
                                                    className="h-4 w-4 rounded border-gray-300 accent-primary"
                                                />
                                                <span className="text-sm">{p.full_name}</span>
                                                <span className="text-xs text-muted-foreground ml-auto">
                                                    {p.email}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            {t("common.actions.cancel")}
                        </Button>
                        <Button
                            type="submit"
                            disabled={isLoading || selectedIds.size === 0}
                        >
                            {isLoading && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            {t("campaignDialog.createCampaign", { count: selectedIds.size })}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
