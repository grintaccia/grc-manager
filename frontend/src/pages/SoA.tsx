import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { ControlWithSoA, SoAStats } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { CheckCircle2, XCircle, FileSpreadsheet, FileText, Search, Info, Save, AlertTriangle, Loader2 } from "lucide-react"
import { useState, useCallback } from "react"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { pageHelp } from "@/data/helpContent"
import { HelpTooltip } from "@/components/help/HelpTooltip"
import { tooltips } from "@/data/helpContent"

export default function SoA() {
    const queryClient = useQueryClient()
    const [search, setSearch] = useState("")
    const [selectedTheme, setSelectedTheme] = useState<string | null>(null)
    const [editingControl, setEditingControl] = useState<ControlWithSoA | null>(null)
    const [exportingPdf, setExportingPdf] = useState(false)

    // Form state for editing
    const [isApplicable, setIsApplicable] = useState(true)
    const [justification, setJustification] = useState("")
    const [implementationDetails, setImplementationDetails] = useState("")

    const { data: controls, isLoading } = useQuery({
        queryKey: ["soa"],
        queryFn: async () => {
            const res = await api.get<ControlWithSoA[]>("/soa")
            return res.data
        }
    })

    const { data: stats } = useQuery({
        queryKey: ["soa-stats"],
        queryFn: async () => {
            const res = await api.get<SoAStats>("/soa/stats")
            return res.data
        }
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: string, data: any }) => {
            return api.put(`/soa/${id}`, data)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["soa"] })
            queryClient.invalidateQueries({ queryKey: ["soa-stats"] })
            setEditingControl(null)
            toast.success("SoA entry updated")
        },
        onError: () => {
            toast.error("Failed to update SoA entry")
        }
    })

    const handleEdit = (control: ControlWithSoA) => {
        setEditingControl(control)
        setIsApplicable(control.soa_entry?.is_applicable ?? true)
        setJustification(control.soa_entry?.justification ?? "")
        setImplementationDetails(control.soa_entry?.implementation_details ?? "")
    }

    const handleSave = () => {
        if (!editingControl) return
        updateMutation.mutate({
            id: editingControl.id,
            data: {
                is_applicable: isApplicable,
                justification,
                implementation_details: implementationDetails
            }
        })
    }

    const exportCsv = useCallback(() => {
        if (!controls?.length) {
            toast.error("No data to export")
            return
        }
        const header = ["Control ID", "Title", "Domain", "Applicable", "Linked Risks", "Justification", "Implementation Details"]
        const rows = controls.map(c => [
            c.id,
            c.title,
            c.domain,
            c.soa_entry?.is_applicable === false ? "No" : "Yes",
            String(c.risk_count || 0),
            c.soa_entry?.justification ?? "",
            c.soa_entry?.implementation_details ?? "",
        ])
        const csvContent = [header, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
            .join("\n")
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url
        link.download = `soa-export-${new Date().toISOString().slice(0, 10)}.csv`
        link.click()
        URL.revokeObjectURL(url)
        toast.success("SoA exported successfully")
    }, [controls])

    const exportPdf = useCallback(async () => {
        setExportingPdf(true)
        try {
            const res = await api.get("/reports/soa/pdf", { responseType: "blob" })
            const blob = new Blob([res.data], { type: "application/pdf" })
            const url = URL.createObjectURL(blob)
            const link = document.createElement("a")
            link.href = url
            link.download = `soa-report-${new Date().toISOString().slice(0, 10)}.pdf`
            link.click()
            URL.revokeObjectURL(url)
            toast.success("SoA PDF exported successfully")
        } catch {
            toast.error("Failed to export SoA PDF")
        } finally {
            setExportingPdf(false)
        }
    }, [])

    const themes = ["Organizational", "People", "Physical", "Technological"]

    const filteredControls = controls?.filter(c => {
        const matchesSearch = c.title.toLowerCase().includes(search.toLowerCase()) ||
            c.id.toLowerCase().includes(search.toLowerCase())
        const matchesTheme = !selectedTheme || c.domain === selectedTheme
        return matchesSearch && matchesTheme
    })

    if (isLoading) return <div className="p-8">Loading SoA Matrix...</div>

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Statement of Applicability</h2>
                    <p className="text-muted-foreground">Manage ISO 27001:2022 Annex A controls applicability and justifications.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" className="flex items-center gap-2" onClick={exportPdf} disabled={exportingPdf}>
                        {exportingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                        Export PDF
                    </Button>
                    <Button variant="outline" className="flex items-center gap-2" onClick={exportCsv}>
                        <FileSpreadsheet className="h-4 w-4" /> Export CSV
                    </Button>
                </div>
            </div>

            <PageHelp content={pageHelp.soa} pageKey="soa" />

            {/* SoA Stats */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Controls</CardTitle>
                        <Info className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.total_controls || 93}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Applicable</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">{stats?.applicable_count || 0}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Excluded</CardTitle>
                        <XCircle className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">{stats?.excluded_count || 0}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Implemented</CardTitle>
                        <div className="h-2 w-full bg-accent rounded-full mt-2">
                            <div
                                className="h-full bg-primary rounded-full"
                                style={{ width: `${((stats?.implemented_count || 0) / (stats?.applicable_count || 1)) * 100}%` }}
                            />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.implemented_count || 0}</div>
                        <p className="text-xs text-muted-foreground">Detailed implementation records</p>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <Card className="bg-muted/50">
                <CardContent className="pt-6">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search controls (e.g. A.5.1 or 'Policy')"
                                className="pl-9 bg-background"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
                            <Button
                                variant={selectedTheme === null ? "default" : "outline"}
                                size="sm"
                                onClick={() => setSelectedTheme(null)}
                            >
                                All Themes
                            </Button>
                            {themes.map(theme => (
                                <Button
                                    key={theme}
                                    variant={selectedTheme === theme ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setSelectedTheme(theme)}
                                >
                                    {theme}
                                </Button>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[100px]">ID</TableHead>
                                <TableHead>Control Title</TableHead>
                                <TableHead>
                                    <span className="inline-flex items-center gap-1">Status <HelpTooltip text={tooltips['soa.applicable'].text} /></span>
                                </TableHead>
                                <TableHead className="text-center">Risks</TableHead>
                                <TableHead>
                                    <span className="inline-flex items-center gap-1">Implementation <HelpTooltip text={tooltips['soa.implementation'].text} /></span>
                                </TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredControls?.map((control) => (
                                <TableRow key={control.id} className={control.soa_entry?.is_applicable === false ? "bg-muted/30 opacity-80" : ""}>
                                    <TableCell className="font-mono text-xs font-bold">{control.id}</TableCell>
                                    <TableCell>
                                        <div className="font-medium text-sm">{control.title}</div>
                                        <div className="text-xs text-muted-foreground truncate max-w-md">{control.objective}</div>
                                    </TableCell>
                                    <TableCell>
                                        {control.soa_entry?.is_applicable === false ? (
                                            <Badge variant="destructive">Excluded</Badge>
                                        ) : (
                                            <Badge className="bg-green-500 hover:bg-green-600">Applicable</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-center">
                                        {control.risk_count > 0 ? (
                                            <Badge variant="outline" className="gap-1">
                                                <AlertTriangle className="h-3 w-3" />
                                                {control.risk_count}
                                            </Badge>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">-</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {control.soa_entry?.implementation_details ? (
                                            <Badge variant="outline" className="text-xs border-primary/30 text-primary">Documented</Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-xs text-muted-foreground border-dashed">Draft</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="sm" onClick={() => handleEdit(control)}>
                                            Edit Details
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Edit Dialog */}
            <Dialog open={!!editingControl} onOpenChange={(open: boolean) => !open && setEditingControl(null)}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <span className="text-muted-foreground font-mono">{editingControl?.id}</span>
                            {editingControl?.title}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="flex items-center space-x-2 bg-muted/50 p-4 rounded-lg">
                            <input
                                type="checkbox"
                                id="applicable"
                                checked={isApplicable}
                                onChange={(e) => setIsApplicable(e.target.checked)}
                                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                            />
                            <Label htmlFor="applicable" className="text-sm font-medium leading-none cursor-pointer">
                                This control is applicable to the organization
                            </Label>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="justification">Justification (Required for exclusions)</Label>
                            <Textarea
                                id="justification"
                                placeholder="Explain why this control is applicable or why it has been excluded from the scope."
                                value={justification}
                                onChange={(e) => setJustification(e.target.value)}
                                className="min-h-[80px]"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="implementation">Implementation Details</Label>
                            <Textarea
                                id="implementation"
                                placeholder="Describe how the organization implements this control (policies, tools, processes)."
                                value={implementationDetails}
                                onChange={(e) => setImplementationDetails(e.target.value)}
                                className="min-h-[120px]"
                            />
                        </div>

                        <div className="text-xs text-muted-foreground italic border-t pt-4">
                            <strong>Requirement:</strong> {editingControl?.description}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditingControl(null)}>Cancel</Button>
                        <Button
                            onClick={handleSave}
                            disabled={updateMutation.isPending}
                            className="gap-2"
                        >
                            <Save className="h-4 w-4" />
                            {updateMutation.isPending ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
