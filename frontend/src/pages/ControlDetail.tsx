import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useParams, useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Control, Risk, Document, ControlGuidance } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { ArrowLeft, CheckCircle2, AlertTriangle, Shield, FileText, ExternalLink, Lightbulb, ClipboardList, FolderCheck, Clock, ChevronDown, ChevronUp } from "lucide-react"
import { EvidenceList } from "@/components/controls/EvidenceList"
import { EvidenceUpload } from "@/components/controls/EvidenceUpload"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"

import { toast } from "sonner"

const WORKFLOW_STEPS = ['NOT_STARTED', 'PLANNED', 'IN_PROGRESS', 'IMPLEMENTED', 'TESTED', 'VERIFIED'];

const stepLabels: Record<string, string> = {
    NOT_STARTED: 'controlDetail.steps.notStarted',
    PLANNED: 'controlDetail.steps.planned',
    IN_PROGRESS: 'controlDetail.steps.inProgress',
    IMPLEMENTED: 'controlDetail.steps.implemented',
    TESTED: 'controlDetail.steps.tested',
    VERIFIED: 'controlDetail.steps.verified',
}

export default function ControlDetail() {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const queryClient = useQueryClient()

    const { data: control, isLoading } = useQuery({
        queryKey: ["control", id],
        queryFn: async () => {
            const res = await api.get<Control>(`/controls/${id}`)
            return res.data
        }
    })

    // Fetch risks linked to this control via controls_annex_a
    const { data: linkedRisks } = useQuery({
        queryKey: ["linked-risks", id],
        queryFn: async () => {
            const res = await api.get<Risk[]>(`/risks`, { params: { linked_control_id: id } })
            return res.data
        },
        enabled: !!id
    })

    // Fetch documents linked to this control via control_ids
    const { data: linkedDocuments } = useQuery({
        queryKey: ["linked-documents", id],
        queryFn: async () => {
            const res = await api.get<Document[]>(`/documents`, { params: { linked_control_id: id } })
            return res.data
        },
        enabled: !!id
    })

    // Fetch implementation guidance for this control
    const { data: guidance } = useQuery({
        queryKey: ["control-guidance", id],
        queryFn: async () => {
            const res = await api.get<ControlGuidance>(`/controls/${id}/guidance`)
            return res.data
        },
        enabled: !!id,
        retry: false,
    })

    const [guidanceOpen, setGuidanceOpen] = useState(true)

    const updateStatusMutation = useMutation({
        mutationFn: async (newStatus: string) => {
            const res = await api.put(`/controls/${id}`, { status: newStatus })
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["control", id] })
            queryClient.invalidateQueries({ queryKey: ["controls"] })
            toast.success(t('controlDetail.statusUpdated'))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t('controlDetail.statusUpdateError'))
        }
    })

    if (isLoading) return <div className="p-8">{t('controlDetail.loading')}</div>
    if (!control) return <div className="p-8">{t('controlDetail.notFound')}</div>

    const currentStepIndex = WORKFLOW_STEPS.indexOf(control.status)

    const getRiskLevel = (likelihood: number, impact: number) => {
        const score = likelihood * impact
        if (score >= 20) return { label: 'CRITICAL', color: 'bg-red-500' }
        if (score >= 15) return { label: 'HIGH', color: 'bg-orange-500' }
        if (score >= 6) return { label: 'MEDIUM', color: 'bg-yellow-500' }
        return { label: 'LOW', color: 'bg-green-500' }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/controls')}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">{control.id}: {control.title}</h2>
                    <div className="text-sm text-muted-foreground">{control.domain}</div>
                </div>
            </div>

            <PageHelp content={getPageHelp()['control-detail']} pageKey="control-detail" />

            {/* Workflow Tracker */}
            <Card>
                <CardHeader>
                    <CardTitle>{t('controlDetail.workflow')}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="relative flex items-center justify-between w-full">
                        <div className="absolute left-0 top-1/2 w-full h-1 bg-secondary -z-10" />
                        {WORKFLOW_STEPS.map((step, index) => {
                            const isCompleted = index <= currentStepIndex;
                            const isCurrent = index === currentStepIndex;
                            return (
                                <div key={step} className="flex flex-col items-center gap-2 bg-background px-2">
                                    <div
                                        className={`w-8 h-8 rounded-full flex items-center justify-center border-2 
                      ${isCompleted ? "bg-primary border-primary text-primary-foreground" : "bg-background border-muted-foreground text-muted-foreground"}
                    `}
                                        onClick={() => updateStatusMutation.mutate(step)}
                                        role="button"
                                    >
                                        {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : <span>{index + 1}</span>}
                                    </div>
                                    <span className={`text-xs font-medium ${isCurrent ? "text-primary" : "text-muted-foreground"}`}>
                                        {t(stepLabels[step])}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                    <CardTitle>{t('controlDetail.details')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <Label className="text-muted-foreground">{t('controlDetail.objective')}</Label>
                        <p className="mt-1 text-sm">{control.objective}</p>
                    </div>
                    <div>
                        <Label className="text-muted-foreground">{t('controlDetail.description')}</Label>
                            <p className="mt-1 text-sm">{control.description}</p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>{t('controlDetail.evidence')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <EvidenceUpload controlId={id!} />
                        <div className="border-t pt-4">
                            <h4 className="text-sm font-semibold mb-3">{t('controlDetail.evidenceCollected')}</h4>
                            <EvidenceList
                                controlId={id!}
                                evidence={control.evidence || []}
                            />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Implementation Guidance Panel */}
            {guidance && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Lightbulb className="h-5 w-5 text-amber-500" />
                            <CardTitle>{t('controlDetail.guidance.title')}</CardTitle>
                            <Badge className={
                                guidance.difficulty === 'EASY' ? 'bg-green-500 text-white border-0' :
                                guidance.difficulty === 'MEDIUM' ? 'bg-yellow-500 text-white border-0' :
                                'bg-red-500 text-white border-0'
                            }>
                                {guidance.difficulty}
                            </Badge>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                {guidance.estimated_effort}
                            </span>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setGuidanceOpen(!guidanceOpen)}
                        >
                            {guidanceOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </Button>
                    </CardHeader>
                    {guidanceOpen && (
                        <CardContent className="space-y-6">
                            {/* Summary */}
                            <div>
                                <p className="text-sm leading-relaxed">{guidance.summary}</p>
                            </div>

                            <div className="grid gap-6 md:grid-cols-2">
                                {/* Implementation Steps */}
                                <div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <ClipboardList className="h-4 w-4 text-muted-foreground" />
                                        <Label className="font-semibold">{t('controlDetail.guidance.steps')}</Label>
                                    </div>
                                    <ol className="space-y-2">
                                        {guidance.implementation_steps.map((step, i) => (
                                            <li key={i} className="flex gap-2 text-sm">
                                                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
                                                    {i + 1}
                                                </span>
                                                <span className="leading-relaxed">{step}</span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>

                                {/* Evidence Examples */}
                                <div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <FolderCheck className="h-4 w-4 text-muted-foreground" />
                                        <Label className="font-semibold">{t('controlDetail.guidance.evidenceExamples')}</Label>
                                    </div>
                                    <ul className="space-y-1.5">
                                        {guidance.evidence_examples.map((example, i) => (
                                            <li key={i} className="flex gap-2 text-sm">
                                                <span className="text-green-500 flex-shrink-0">&#10003;</span>
                                                <span>{example}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            {/* Tips */}
                            {guidance.tips && guidance.tips.length > 0 && (
                                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Lightbulb className="h-4 w-4 text-amber-500" />
                                        <Label className="font-semibold text-amber-700 dark:text-amber-400">{t('controlDetail.guidance.tips')}</Label>
                                    </div>
                                    <ul className="space-y-1.5">
                                        {guidance.tips.map((tip, i) => (
                                            <li key={i} className="flex gap-2 text-sm text-amber-800 dark:text-amber-300">
                                                <span className="flex-shrink-0">&#8226;</span>
                                                <span>{tip}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </CardContent>
                    )}
                </Card>
            )}

            {/* Linked Risks Card */}
            <Card>
                <CardHeader className="flex flex-row items-center gap-2">
                    <Shield className="h-5 w-5 text-muted-foreground" />
                    <CardTitle>{t('controlDetail.linkedRisks.title')}</CardTitle>
                    {linkedRisks && linkedRisks.length > 0 && (
                        <Badge variant="secondary" className="ml-2">{linkedRisks.length}</Badge>
                    )}
                </CardHeader>
                <CardContent>
                    {!linkedRisks || linkedRisks.length === 0 ? (
                        <div className="text-center py-6 text-muted-foreground">
                            <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-40" />
                            <p className="text-sm">{t('controlDetail.linkedRisks.empty')}</p>
                            <p className="text-xs mt-1">{t('controlDetail.linkedRisks.emptyHint')}</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {linkedRisks.map(risk => {
                                const level = getRiskLevel(risk.likelihood, risk.impact)
                                return (
                                    <div
                                        key={risk.id}
                                        className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-colors"
                                        onClick={() => navigate('/risks')}
                                    >
                                        <div className={`w-2 h-8 rounded-full ${level.color}`} />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs font-bold text-muted-foreground">{risk.risk_id}</span>
                                                <span className="font-medium text-sm truncate">{risk.title}</span>
                                            </div>
                                            <p className="text-xs text-muted-foreground truncate mt-0.5">{risk.description}</p>
                                        </div>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <Badge className={`${level.color} text-white border-0 text-[10px]`}>{level.label}</Badge>
                                            <div className="text-center">
                                                <div className="text-sm font-bold">{risk.risk_level}</div>
                                                <div className="text-[9px] text-muted-foreground uppercase">{t('controlDetail.linkedRisks.score')}</div>
                                            </div>
                                            {risk.residual_risk && (
                                                <div className="text-center border-l pl-2">
                                                    <div className="text-sm font-bold text-muted-foreground">{risk.residual_risk}</div>
                                                    <div className="text-[9px] text-muted-foreground uppercase">{t('controlDetail.linkedRisks.residual')}</div>
                                                </div>
                                            )}
                                        </div>
                                        <Badge variant="outline" className="text-[10px] flex-shrink-0">{risk.status}</Badge>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Linked Documents Card */}
            <Card>
                <CardHeader className="flex flex-row items-center gap-2">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <CardTitle>{t('controlDetail.linkedDocs.title')}</CardTitle>
                    {linkedDocuments && linkedDocuments.length > 0 && (
                        <Badge variant="secondary" className="ml-2">{linkedDocuments.length}</Badge>
                    )}
                </CardHeader>
                <CardContent>
                    {!linkedDocuments || linkedDocuments.length === 0 ? (
                        <div className="text-center py-6 text-muted-foreground">
                            <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
                            <p className="text-sm">{t('controlDetail.linkedDocs.empty')}</p>
                            <p className="text-xs mt-1">{t('controlDetail.linkedDocs.emptyHint')}</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {linkedDocuments.map(doc => {
                                const statusColors: Record<string, string> = {
                                    DRAFT: 'bg-gray-500',
                                    REVIEW: 'bg-yellow-500',
                                    APPROVED: 'bg-green-500',
                                    PUBLISHED: 'bg-blue-500',
                                    ARCHIVED: 'bg-gray-400',
                                }
                                return (
                                    <div
                                        key={doc.id}
                                        className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-colors"
                                        onClick={() => navigate('/documents')}
                                    >
                                        <div className={`w-2 h-8 rounded-full ${statusColors[doc.status] || 'bg-gray-400'}`} />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs font-bold text-muted-foreground">{doc.code}</span>
                                                <span className="font-medium text-sm truncate">{doc.title}</span>
                                            </div>
                                            {doc.description && (
                                                <p className="text-xs text-muted-foreground truncate mt-0.5">{doc.description}</p>
                                            )}
                                        </div>
                                        <Badge variant="outline" className="text-[10px] flex-shrink-0">{doc.type}</Badge>
                                        <Badge className={`${statusColors[doc.status] || 'bg-gray-400'} text-white border-0 text-[10px]`}>{doc.status}</Badge>
                                        <span className="text-xs text-muted-foreground flex-shrink-0">v{doc.version}</span>
                                        {doc.google_drive_url && (
                                            <a
                                                href={doc.google_drive_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={(e) => e.stopPropagation()}
                                                className="text-muted-foreground hover:text-primary"
                                            >
                                                <ExternalLink className="h-4 w-4" />
                                            </a>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
