import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Control } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Search, Filter } from "lucide-react"
import { Link } from "react-router-dom"
import { PageHelp } from "@/components/help/PageHelp"
import { pageHelp } from "@/data/helpContent"

export default function Controls() {
    const [search, setSearch] = useState("")
    const [statusFilter, setStatusFilter] = useState<string | null>(null)
    const [domainFilter, setDomainFilter] = useState<string | null>(null)
    const [showFilters, setShowFilters] = useState(false)

    const { data: controls, isLoading } = useQuery({
        queryKey: ["controls", statusFilter, domainFilter],
        queryFn: async () => {
            const params = new URLSearchParams()
            if (statusFilter) params.append("status", statusFilter)
            if (domainFilter) params.append("domain", domainFilter)
            const res = await api.get<Control[]>(`/controls?${params.toString()}`)
            return res.data
        }
    })

    // Client-side search for now
    const filteredControls = controls?.filter(c =>
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.id.toLowerCase().includes(search.toLowerCase())
    )

    const getStatusVariant = (status: string) => {
        switch (status) {
            case 'IMPLEMENTED': return 'success';
            case 'IN_PROGRESS': return 'warning';
            case 'NOT_STARTED': return 'destructive';
            case 'VERIFIED': return 'default';
            default: return 'secondary';
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Controls</h2>
                <PageHelp content={pageHelp.controls} pageKey="controls" />
            </div>

            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search controls..."
                        className="pl-8"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <Button
                    variant={showFilters ? "default" : "outline"}
                    size="icon"
                    onClick={() => setShowFilters(!showFilters)}
                >
                    <Filter className="h-4 w-4" />
                </Button>
            </div>

            {showFilters && (
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-muted-foreground w-16">Domain:</span>
                        {["Organizational", "People", "Physical", "Technological"].map((d) => (
                            <Badge
                                key={d}
                                variant={domainFilter === d ? "default" : "outline"}
                                className="cursor-pointer"
                                onClick={() => setDomainFilter(domainFilter === d ? null : d)}
                            >
                                {d}
                            </Badge>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-muted-foreground w-16">Status:</span>
                        {["NOT_STARTED", "IN_PROGRESS", "IMPLEMENTED", "VERIFIED"].map((s) => (
                            <Badge
                                key={s}
                                variant={statusFilter === s ? "default" : "outline"}
                                className="cursor-pointer"
                                onClick={() => setStatusFilter(statusFilter === s ? null : s)}
                            >
                                {s.replace("_", " ")}
                            </Badge>
                        ))}
                    </div>
                    {(domainFilter || statusFilter) && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setDomainFilter(null); setStatusFilter(null); }}
                        >
                            Clear filters
                        </Button>
                    )}
                </div>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>ISO 27001 Annex A Controls</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {isLoading && <div>Loading controls...</div>}
                        {!isLoading && filteredControls?.length === 0 && <div>No controls found.</div>}

                        <div className="grid grid-cols-1 gap-4">
                            {filteredControls?.map(control => (
                                <div key={control.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono text-sm font-bold text-slate-500">{control.id}</span>
                                            <h4 className="font-semibold">{control.title}</h4>
                                            <Badge variant="outline" className="text-xs">{control.domain}</Badge>
                                        </div>
                                        <p className="text-sm text-muted-foreground line-clamp-1">{control.description}</p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <Badge variant={getStatusVariant(control.status)}>{control.status.replace('_', ' ')}</Badge>
                                        <Link to={`/controls/${control.id}`}>
                                            <Button variant="ghost" size="sm">Details</Button>
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
