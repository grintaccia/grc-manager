import { useState, useMemo, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Person, TrainingRecordWithPerson } from "@/types"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Loader2, Users, Building2 } from "lucide-react"

interface AssignPeopleDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    campaignName: string
    existingRecords: TrainingRecordWithPerson[]
    onSubmit: (personIds: number[]) => void
    isLoading?: boolean
}

export default function AssignPeopleDialog({
    open,
    onOpenChange,
    campaignName,
    existingRecords,
    onSubmit,
    isLoading,
}: AssignPeopleDialogProps) {
    const { t } = useTranslation()
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

    // Fetch active people
    const { data: people } = useQuery({
        queryKey: ["people-for-training"],
        queryFn: async () => {
            const res = await api.get<Person[]>("/people")
            return res.data.filter((p) => p.status === "active")
        },
        enabled: open,
    })

    // People already assigned to this campaign
    const alreadyAssignedIds = useMemo(
        () => new Set(existingRecords.map((r) => r.person_id)),
        [existingRecords]
    )

    // Only show people NOT already assigned
    const availablePeople = useMemo(
        () => people?.filter((p) => !alreadyAssignedIds.has(p.id)) || [],
        [people, alreadyAssignedIds]
    )

    // Group by department
    const departments = useMemo(() => {
        const deptMap = new Map<string, Person[]>()
        for (const p of availablePeople) {
            const dept = p.department || t("assignPeopleDialog.noDepartment")
            if (!deptMap.has(dept)) deptMap.set(dept, [])
            deptMap.get(dept)!.push(p)
        }
        return Array.from(deptMap.entries()).sort((a, b) => a[0].localeCompare(b[0]))
    }, [availablePeople])

    // Reset on open
    useEffect(() => {
        if (open) {
            setSelectedIds(new Set())
        }
    }, [open])

    const toggleAll = () => {
        if (selectedIds.size === availablePeople.length) {
            setSelectedIds(new Set())
        } else {
            setSelectedIds(new Set(availablePeople.map((p) => p.id)))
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
    }

    const togglePerson = (id: number) => {
        const next = new Set(selectedIds)
        if (next.has(id)) {
            next.delete(id)
        } else {
            next.add(id)
        }
        setSelectedIds(next)
    }

    const allSelected = availablePeople.length > 0 && selectedIds.size === availablePeople.length

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px] max-h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>{t("assignPeopleDialog.title", { name: campaignName })}</DialogTitle>
                </DialogHeader>

                {availablePeople.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4">
                        {t("assignPeopleDialog.allAssigned")}
                    </p>
                ) : (
                    <div className="space-y-3 flex-1 overflow-hidden flex flex-col">
                        <div className="flex items-center justify-between">
                            <Label className="flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                {t("assignPeopleDialog.availablePeople")}
                            </Label>
                            <Badge variant="secondary">
                                {t("assignPeopleDialog.selectedCount", { selected: selectedIds.size, total: availablePeople.length })}
                            </Badge>
                        </div>

                        {/* Select all */}
                        <label className="flex items-center gap-2 px-3 py-2 rounded-md bg-muted/50 cursor-pointer hover:bg-muted">
                            <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={toggleAll}
                                className="h-4 w-4 rounded border-gray-300 accent-primary"
                            />
                            <span className="text-sm font-medium">{t("assignPeopleDialog.selectAll")}</span>
                        </label>

                        {/* Department groups */}
                        <div className="overflow-y-auto flex-1 border rounded-md divide-y max-h-[300px]">
                            {departments.map(([dept, deptPeople]) => {
                                const deptIds = deptPeople.map((p) => p.id)
                                const allChecked = deptIds.every((id) => selectedIds.has(id))
                                const someChecked = deptIds.some((id) => selectedIds.has(id)) && !allChecked

                                return (
                                    <div key={dept}>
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
                )}

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        {t("common.actions.cancel")}
                    </Button>
                    <Button
                        onClick={() => onSubmit(Array.from(selectedIds))}
                        disabled={isLoading || selectedIds.size === 0}
                    >
                        {isLoading && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        {t("assignPeopleDialog.addCount", { count: selectedIds.size })}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
