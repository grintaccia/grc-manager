import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
    Wand2,
    FileText,
    Sparkles,
    ArrowLeft,
    Copy,
    Save,
    Loader2,
    Cpu,
    BookTemplate,
    AlertTriangle,
    CheckCircle2,
} from 'lucide-react';
import { PageHelp } from '@/components/help/PageHelp';
import { pageHelp } from '@/data/helpContent';

// ── Types ───────────────────────────────────────────────────────────

interface TemplateSummary {
    id: string;
    title: string;
    description: string;
    iso_ref: string;
    doc_type: string;
    related_controls: string[];
    placeholders: string[];
}

interface GenerateResponse {
    title: string;
    content: string;
    iso_ref: string;
    doc_type: string;
    related_controls: string[];
    ai_enhanced: boolean;
    ai_available: boolean;
}

interface AIStatus {
    ai_available: boolean;
    model: string;
}

// ── Placeholder labels ──────────────────────────────────────────────

const PLACEHOLDER_LABELS: Record<string, { label: string; placeholder: string }> = {
    org_name: { label: "Nome Organizzazione", placeholder: "es. Acme S.r.l." },
    scope: { label: "Ambito ISMS", placeholder: "es. tutti i sistemi IT e i dati dei clienti" },
    industry: { label: "Settore (opzionale)", placeholder: "es. Servizi IT, Manifattura, Consulenza" },
};

// ── Simple Markdown renderer ────────────────────────────────────────

function renderMarkdown(text: string) {
    const lines = text.split('\n');
    const elements: React.ReactElement[] = [];
    let tableLines: string[] = [];
    let inTable = false;

    const flushTable = () => {
        if (tableLines.length < 2) {
            // Not a real table
            tableLines.forEach((line, i) => {
                elements.push(<p key={`t-${elements.length}-${i}`} className="text-sm text-muted-foreground">{line}</p>);
            });
        } else {
            const headerRow = tableLines[0];
            const dataRows = tableLines.slice(2); // skip separator row
            const headers = headerRow.split('|').map(h => h.trim()).filter(Boolean);

            elements.push(
                <div key={`table-${elements.length}`} className="overflow-x-auto my-2">
                    <table className="w-full text-sm border-collapse">
                        <thead>
                            <tr>
                                {headers.map((h, i) => (
                                    <th key={i} className="border px-3 py-1.5 text-left font-medium bg-muted/50">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {dataRows.map((row, ri) => {
                                const cells = row.split('|').map(c => c.trim()).filter(Boolean);
                                return (
                                    <tr key={ri}>
                                        {cells.map((cell, ci) => (
                                            <td key={ci} className="border px-3 py-1.5">{cell}</td>
                                        ))}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            );
        }
        tableLines = [];
        inTable = false;
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Detect table lines
        if (line.includes('|') && line.trim().startsWith('|')) {
            inTable = true;
            tableLines.push(line);
            continue;
        } else if (inTable) {
            flushTable();
        }

        if (line.startsWith('# ')) {
            elements.push(<h1 key={i} className="text-xl font-bold mt-4 mb-2">{line.slice(2)}</h1>);
        } else if (line.startsWith('## ')) {
            elements.push(<h2 key={i} className="text-lg font-semibold mt-4 mb-1.5 border-b pb-1">{line.slice(3)}</h2>);
        } else if (line.startsWith('*') && line.endsWith('*') && !line.startsWith('**')) {
            elements.push(<p key={i} className="text-sm italic text-muted-foreground mb-2">{line.slice(1, -1)}</p>);
        } else if (line.startsWith('- **') || line.startsWith('- ')) {
            // Bold list item
            const content = line.slice(2);
            const boldMatch = content.match(/^\*\*(.+?)\*\*:?\s*(.*)/);
            if (boldMatch) {
                elements.push(
                    <div key={i} className="flex gap-2 text-sm ml-2 my-0.5">
                        <span className="text-muted-foreground shrink-0">•</span>
                        <span><strong className="text-foreground">{boldMatch[1]}</strong>{boldMatch[2] ? `: ${boldMatch[2]}` : ''}</span>
                    </div>
                );
            } else {
                elements.push(
                    <div key={i} className="flex gap-2 text-sm ml-2 my-0.5">
                        <span className="text-muted-foreground shrink-0">•</span>
                        <span className="text-muted-foreground">{content}</span>
                    </div>
                );
            }
        } else if (line.match(/^\d+\.\s/)) {
            // Numbered list
            const content = line.replace(/^\d+\.\s/, '');
            const boldMatch = content.match(/^\*\*(.+?)\*\*:?\s*(.*)/);
            if (boldMatch) {
                elements.push(
                    <div key={i} className="flex gap-2 text-sm ml-2 my-0.5">
                        <span className="text-muted-foreground shrink-0">{line.match(/^\d+/)?.[0]}.</span>
                        <span><strong className="text-foreground">{boldMatch[1]}</strong>{boldMatch[2] ? `: ${boldMatch[2]}` : ''}</span>
                    </div>
                );
            } else {
                elements.push(
                    <div key={i} className="flex gap-2 text-sm ml-2 my-0.5">
                        <span className="text-muted-foreground shrink-0">{line.match(/^\d+/)?.[0]}.</span>
                        <span className="text-muted-foreground">{content}</span>
                    </div>
                );
            }
        } else if (line.trim() === '') {
            elements.push(<div key={i} className="h-2" />);
        } else {
            elements.push(<p key={i} className="text-sm text-muted-foreground leading-relaxed">{line}</p>);
        }
    }

    if (inTable) flushTable();

    return <div className="space-y-0.5">{elements}</div>;
}

// ── Main Component ──────────────────────────────────────────────────

export default function PolicyDrafter() {
    const queryClient = useQueryClient();
    const [selectedTemplate, setSelectedTemplate] = useState<TemplateSummary | null>(null);
    const [context, setContext] = useState<Record<string, string>>({});
    const [useAI, setUseAI] = useState(false);
    const [generatedPolicy, setGeneratedPolicy] = useState<GenerateResponse | null>(null);

    // Fetch templates
    const { data: templates = [] } = useQuery<TemplateSummary[]>({
        queryKey: ['ai-templates'],
        queryFn: async () => {
            const res = await api.get('/ai/templates');
            return res.data;
        },
    });

    // Fetch AI status
    const { data: aiStatus } = useQuery<AIStatus>({
        queryKey: ['ai-status'],
        queryFn: async () => {
            const res = await api.get('/ai/status');
            return res.data;
        },
    });

    // Generate mutation
    const generateMutation = useMutation({
        mutationFn: async (params: { template_id: string; context: Record<string, string>; use_ai: boolean }) => {
            const res = await api.post('/ai/generate', params);
            return res.data as GenerateResponse;
        },
        onSuccess: (data) => {
            setGeneratedPolicy(data);
            if (data.ai_enhanced) {
                toast.success('Policy generata con AI');
            } else {
                toast.success('Policy generata dal template');
            }
        },
        onError: () => {
            toast.error('Errore nella generazione della policy');
        },
    });

    // Save as document mutation
    const saveMutation = useMutation({
        mutationFn: async () => {
            if (!generatedPolicy || !selectedTemplate) return;
            const nextCode = `POL-AI-${Date.now().toString(36).toUpperCase()}`;
            const res = await api.post('/documents', {
                code: nextCode,
                title: generatedPolicy.title,
                type: generatedPolicy.doc_type,
                status: 'DRAFT',
                version: '1.0',
                description: generatedPolicy.content,
                control_ids: generatedPolicy.related_controls,
            });
            return res.data;
        },
        onSuccess: () => {
            toast.success('Documento salvato in stato DRAFT');
            queryClient.invalidateQueries({ queryKey: ['documents'] });
        },
        onError: () => {
            toast.error('Errore nel salvataggio del documento');
        },
    });

    const handleGenerate = () => {
        if (!selectedTemplate) return;
        generateMutation.mutate({
            template_id: selectedTemplate.id,
            context,
            use_ai: useAI,
        });
    };

    const handleCopy = () => {
        if (!generatedPolicy) return;
        navigator.clipboard.writeText(generatedPolicy.content);
        toast.success('Contenuto copiato negli appunti');
    };

    const handleBack = () => {
        setGeneratedPolicy(null);
        setSelectedTemplate(null);
        setContext({});
    };

    // ── Generated Policy View ───────────────────────────────────────
    if (generatedPolicy) {
        return (
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <Button variant="ghost" size="sm" onClick={handleBack} className="gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Nuovo documento
                    </Button>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={handleCopy} className="gap-2">
                            <Copy className="h-4 w-4" />
                            Copia
                        </Button>
                        <Button
                            size="sm"
                            onClick={() => saveMutation.mutate()}
                            disabled={saveMutation.isPending}
                            className="gap-2"
                        >
                            {saveMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Save className="h-4 w-4" />
                            )}
                            Salva come Documento
                        </Button>
                    </div>
                </div>

                {/* Metadata bar */}
                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{generatedPolicy.doc_type}</Badge>
                    <Badge variant="outline">ISO {generatedPolicy.iso_ref}</Badge>
                    {generatedPolicy.related_controls.map((c) => (
                        <Badge key={c} variant="outline" className="text-xs">{c}</Badge>
                    ))}
                    {generatedPolicy.ai_enhanced ? (
                        <Badge className="bg-purple-500 text-white gap-1">
                            <Sparkles className="h-3 w-3" />
                            AI Enhanced
                        </Badge>
                    ) : (
                        <Badge variant="secondary" className="gap-1">
                            <BookTemplate className="h-3 w-3" />
                            Smart Template
                        </Badge>
                    )}
                </div>

                {/* Rendered policy content */}
                <Card>
                    <CardContent className="py-6 px-8">
                        {renderMarkdown(generatedPolicy.content)}
                    </CardContent>
                </Card>
            </div>
        );
    }

    // ── Template Configuration View ─────────────────────────────────
    if (selectedTemplate) {
        const allPlaceholders = [...new Set([...selectedTemplate.placeholders, 'industry'])];

        return (
            <div className="space-y-6">
                <Button variant="ghost" size="sm" onClick={() => setSelectedTemplate(null)} className="gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    Torna ai template
                </Button>

                <div>
                    <h1 className="text-2xl font-bold">{selectedTemplate.title}</h1>
                    <p className="text-muted-foreground mt-1">{selectedTemplate.description}</p>
                    <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline">ISO {selectedTemplate.iso_ref}</Badge>
                        <Badge variant="secondary">{selectedTemplate.doc_type}</Badge>
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Personalizza il documento</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {allPlaceholders.map((key) => {
                            const meta = PLACEHOLDER_LABELS[key] ?? { label: key, placeholder: '' };
                            return (
                                <div key={key} className="space-y-1.5">
                                    <Label>{meta.label}</Label>
                                    <Input
                                        placeholder={meta.placeholder}
                                        value={context[key] ?? ''}
                                        onChange={(e) =>
                                            setContext((prev) => ({ ...prev, [key]: e.target.value }))
                                        }
                                    />
                                </div>
                            );
                        })}

                        {/* AI toggle */}
                        <div className="border rounded-lg p-4 space-y-2">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Sparkles className="h-4 w-4 text-purple-500" />
                                    <span className="font-medium text-sm">Potenziamento AI</span>
                                </div>
                                <Button
                                    variant={useAI ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => setUseAI(!useAI)}
                                    disabled={!aiStatus?.ai_available}
                                    className="gap-1.5"
                                >
                                    {useAI ? (
                                        <>
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            Attivo
                                        </>
                                    ) : (
                                        'Attiva'
                                    )}
                                </Button>
                            </div>
                            {aiStatus?.ai_available ? (
                                <p className="text-xs text-muted-foreground">
                                    OpenAI ({aiStatus.model}) personalizzera' e arricchira' il contenuto
                                    del template in base al contesto della tua organizzazione.
                                </p>
                            ) : (
                                <div className="flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400">
                                    <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                                    <span>
                                        API OpenAI non configurata. Aggiungi <code className="bg-muted px-1 rounded">OPENAI_API_KEY</code> al
                                        file <code className="bg-muted px-1 rounded">.env</code> per abilitare il potenziamento AI.
                                        Il template smart funziona comunque.
                                    </span>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Button
                    onClick={handleGenerate}
                    disabled={generateMutation.isPending}
                    size="lg"
                    className="gap-2 w-full sm:w-auto"
                >
                    {generateMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Wand2 className="h-4 w-4" />
                    )}
                    {generateMutation.isPending ? 'Generazione in corso...' : 'Genera Documento'}
                </Button>
            </div>
        );
    }

    // ── Template Selection View ─────────────────────────────────────
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Wand2 className="h-6 w-6" />
                        AI Policy Drafter
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Genera bozze di policy e procedure ISO 27001 in pochi click
                    </p>
                </div>
                {aiStatus && (
                    <Badge
                        variant={aiStatus.ai_available ? 'default' : 'secondary'}
                        className="gap-1.5"
                    >
                        {aiStatus.ai_available ? (
                            <>
                                <Sparkles className="h-3 w-3" />
                                AI Attiva ({aiStatus.model})
                            </>
                        ) : (
                            <>
                                <Cpu className="h-3 w-3" />
                                Solo Template Smart
                            </>
                        )}
                    </Badge>
                )}
            </div>

            {pageHelp['policy-drafter'] && (
                <PageHelp pageKey="policy-drafter" content={pageHelp['policy-drafter']} />
            )}

            {/* Template cards */}
            <div className="grid gap-4 md:grid-cols-2">
                {templates.map((template) => (
                    <Card
                        key={template.id}
                        className="cursor-pointer transition-all hover:shadow-md hover:border-primary/30"
                        onClick={() => {
                            setSelectedTemplate(template);
                            setContext({});
                            setUseAI(false);
                            setGeneratedPolicy(null);
                        }}
                    >
                        <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                                <Badge variant="outline" className="text-xs">
                                    ISO {template.iso_ref}
                                </Badge>
                                <Badge variant="secondary" className="text-xs">
                                    {template.doc_type}
                                </Badge>
                            </div>
                            <CardTitle className="text-base mt-2">{template.title}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                                {template.description}
                            </p>
                            <div className="flex flex-wrap gap-1 mt-3">
                                {template.related_controls.map((c) => (
                                    <Badge key={c} variant="outline" className="text-[10px] py-0">
                                        {c}
                                    </Badge>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Info footer */}
            <Card className="bg-muted/30">
                <CardContent className="py-4">
                    <div className="flex items-start gap-3">
                        <FileText className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                        <div className="text-sm text-muted-foreground space-y-1">
                            <p>
                                <strong>Come funziona:</strong> Seleziona un template, inserisci i dati
                                della tua organizzazione, e genera una bozza pronta per la revisione.
                            </p>
                            <p>
                                I documenti generati vengono salvati in stato <strong>DRAFT</strong> nella
                                sezione Documenti, pronti per il workflow di approvazione.
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
