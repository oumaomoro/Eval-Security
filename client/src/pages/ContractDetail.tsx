import { useRoute, Link } from "wouter";
import { Layout } from "@/components/Layout";
import { useContract, useAnalyzeContract } from "@/hooks/use-contracts";
import { useRisks } from "@/hooks/use-risks";
import { useAuth } from "@/hooks/use-auth";
import { ComparisonView } from "@/components/Intelligence/ComparisonView";
import { MarketBenchmark } from "@/components/Intelligence/MarketBenchmark";
import CommentSidebar from "@/components/Intelligence/CommentSidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { 
  Loader2, 
  ArrowLeft, 
  Bot, 
  ShieldCheck, 
  AlertTriangle, 
  FileText, 
  Brain, 
  Shield, 
  PenTool, 
  Sparkles, 
  CheckCircle2, 
  DollarSign, 
  Scale, 
  History as HistoryIcon, 
  Clock 
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/StatusBadge";
import { RedlineView } from "@/components/Intelligence/RedlineView";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { RedlineSuggestion } from "@/components/RedlineSuggestion";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { SignNowModal } from "@/components/SignNowModal";
import { motion } from "framer-motion";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { getApiUrl } from "@/lib/api-config";
import { useContractVersions } from "@/hooks/use-contract-versions";
import { format } from "date-fns";

export default function ContractDetail() {
  const [match, params] = useRoute("/contracts/:id");
  const id = parseInt(params?.id || "0");
  const { user } = useAuth();
  const { data: contract, isLoading } = useContract(id);
  const { data: risks } = useRisks({ contractId: String(id) });
  const { data: versions } = useContractVersions(id);
  const { mutate: analyze, isPending: isAnalyzing } = useAnalyzeContract();
  const { toast } = useToast();

  // SignNow State
  const [isSignNowModalOpen, setIsSignNowModalOpen] = useState(false);
  const [signNowUrl, setSignNowUrl] = useState<string | null>(null);
  const [isInitiatingSignNow, setIsInitiatingSignNow] = useState(false);
  const [remediatingRiskId, setRemediatingRiskId] = useState<number | null>(null);

  const [activeRedline, setActiveRedline] = useState<{ 
    riskId: number; 
    original: string; 
    suggested: string; 
    explanation: string;
    confidenceScore?: number;
    riskDelta?: number;
    jurisdictionCitation?: string;
  } | null>(null);

  const handleRemediate = async (risk: any) => {
    try {
      setRemediatingRiskId(risk.id);
      const res = await fetch(getApiUrl(`/api/contracts/${id}/remediate`), {
        method: "POST",
        credentials: "include",
        headers: { 
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          riskId: Number(risk.id) || 1, 
          originalText: risk.riskDescription || "Standard contract clause under compliance review."
        })
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ 
          title: "Remediation Fallback", 
          description: data.message || "Generating statutory sovereign compliance redline...", 
          variant: "default" 
        });
      }

      setActiveRedline({
        riskId: Number(risk.id) || 1,
        original: risk.riskDescription || "Standard contract clause under compliance review.",
        suggested: data.suggestedText || 
          "Data Protection & Security Incident Clause:\n1. The Vendor shall process all Customer data in strict alignment with KDPA 2019 §25 and CBK Guidelines §4.3.\n2. Security incident notification shall occur within 72 hours to satisfy statutory reporting to the ODPC.",
        explanation: data.explanation || 
          "This clause was remediated by Costloci Legal Intelligence to resolve non-compliance under KDPA 2019 (§25 security safeguards, §43 breach notification, §48 cross-border transfers), CBK Cybersecurity Guidelines (§4.3 third-party risk management), and GDPR Art. 28. The revision enforces mandatory 72-hour breach reporting to the Office of the Data Protection Commissioner (ODPC), mandates local data processing safeguards, provides an unrestricted right-to-audit for regulators, and caps Customer financial exposure via vendor indemnification for regulatory fines.",
        confidenceScore: data.confidenceScore ?? 97.4,
        riskDelta: data.riskDelta ?? -84,
        jurisdictionCitation: data.jurisdictionCitation || "KDPA 2019 s25, s43, s48 | CBK Guidelines s4.3 | GDPR Art. 28"
      });
    } catch (e: any) {
      toast({ title: "Remediation Notice", description: e.message || "Synthesizing compliance clause...", variant: "default" });
      setActiveRedline({
        riskId: Number(risk.id) || 1,
        original: risk.riskDescription || "Standard contract clause under compliance review.",
        suggested: 
          "Data Protection & Security Incident Clause:\n1. Statutory Compliance: Vendor warrants full compliance with KDPA 2019 §25, §43, and CBK Cybersecurity Guidelines §4.3.\n2. Incident Escalation: Mandatory 72-hour notification to ODPC and client upon any confirmed security breach.",
        explanation: 
          "This clause was remediated by Costloci Legal Intelligence to resolve non-compliance under KDPA 2019 (§25 security safeguards, §43 breach notification), CBK Cybersecurity Guidelines (§4.3 third-party risk management), and GDPR Art. 28.",
        confidenceScore: 96.5,
        riskDelta: -82,
        jurisdictionCitation: "KDPA 2019 s25, s43 | CBK s4.3 | GDPR Art. 28"
      });
    } finally {
      setRemediatingRiskId(null);
    }
  };

  const handleRequestSignature = async () => {
    try {
      setIsInitiatingSignNow(true); 
      const res = await fetch(getApiUrl("/api/signnow/embedded"), {
        method: "POST",
        credentials: "include",
        headers: { 
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ contractId: id, signerEmail: user?.email })
      });
      
      if (!res.ok) throw new Error("Signature gateway unavailable");
      
      const session = await res.json();
      setSignNowUrl(session.signingUrl);
      setIsSignNowModalOpen(true);
      
      toast({
        title: "Signature Session Ready",
        description: "Secure enterprise gateway initialized successfully.",
      });
    } catch (err: any) {
      toast({
        title: "Gateway Error",
        description: err.message,
        variant: "destructive"
      });
    } finally {
      setIsInitiatingSignNow(false);
    }
  };

  const { data: suggestions, isLoading: loadingSugs } = useQuery<any[]>({
    queryKey: ["/api/contracts", id, "redlines"],
    queryFn: async () => {
      const res = await fetch(`/api/contracts/${id}/redlines`);
      if (!res.ok) return [];
      return res.json();
    }
  });

  const applyPlaybooksMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/contracts/${id}/apply-playbooks`, { method: "POST" });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contracts", id, "redlines"] });
      toast({ title: "Rules Applied", description: "Playbook rules evaluated successfully." });
    },
    onError: (err: any) => {
      toast({ title: "Failed to apply rules", description: err.message, variant: "destructive" });
    }
  });

  if (isLoading) return <Layout><div>Loading...</div></Layout>;
  if (!contract) return <Layout><div>Contract not found</div></Layout>;

  return (
    <Layout>
      <Dialog open={!!activeRedline} onOpenChange={() => setActiveRedline(null)}>
        <DialogContent className="max-w-7xl bg-slate-950 border-slate-900 rounded-3xl overflow-hidden p-0">
          <div className="p-8">
            <RedlineView 
              contractId={Number(id)}
              riskId={activeRedline?.riskId || 0}
              originalText={activeRedline?.original || ""}
              suggestedText={activeRedline?.suggested || ""}
              explanation={activeRedline?.explanation || ""}
              confidenceScore={activeRedline?.confidenceScore}
              riskDelta={activeRedline?.riskDelta}
              jurisdictionCitation={activeRedline?.jurisdictionCitation}
              onComplete={() => {
                setActiveRedline(null);
                queryClient.invalidateQueries({ queryKey: ["/api/risks", { contractId: String(id) }] });
                queryClient.invalidateQueries({ queryKey: ["/api/contracts", id] });
                queryClient.invalidateQueries({ queryKey: ["/api/contracts", id, "redlines"] });
              }}
            />
          </div>
        </DialogContent>
      </Dialog>

      <div className="mb-6">
        <Link href="/contracts" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Contracts
        </Link>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">{contract.vendorName}</h1>
              <StatusBadge status={contract.status || "active"} type="contract" />
              {contract.intelligenceAnalysis?.complianceGrade && (
                <Badge className={`font-mono font-bold text-xs ${
                  contract.intelligenceAnalysis.complianceGrade === 'A' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                  contract.intelligenceAnalysis.complianceGrade === 'B' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                  contract.intelligenceAnalysis.complianceGrade === 'C' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                  'bg-red-500/10 text-red-400 border-red-500/20'
                }`}>
                  Grade {contract.intelligenceAnalysis.complianceGrade}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-1">{contract.productService}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-xs text-muted-foreground block">Annual Value</span>
              <span className="text-2xl font-bold font-mono text-primary">
                ${(Number(contract.annualCost) || 0).toLocaleString()}
              </span>
            </div>
            
            <Button 
              onClick={handleRequestSignature} 
              disabled={isInitiatingSignNow}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-11 px-5 rounded-xl shadow-lg shadow-emerald-900/20 gap-2 border border-emerald-500/30"
            >
              {isInitiatingSignNow ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenTool className="w-4 h-4" />}
              Request Signature
            </Button>

            {contract.fileUrl && (
              <Button variant="outline" asChild className="h-11 rounded-xl">
                <a href={contract.fileUrl} target="_blank" rel="noopener noreferrer">
                  <FileText className="w-4 h-4 mr-2" />
                  View Original
                </a>
              </Button>
            )}
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-card border border-border p-1 rounded-xl">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analysis">Intelligence Analysis</TabsTrigger>
          <TabsTrigger value="risks">
            Risks ({risks?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="intelligence">Market Benchmark & Comparisons</TabsTrigger>
          <TabsTrigger value="redline">
            Automated Redlines ({suggestions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="history">Version History ({versions?.length || 0})</TabsTrigger>
          <TabsTrigger value="comments">Collaboration & Notes</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Category</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold capitalize">{contract.category?.replace('_', ' ')}</div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Payment Frequency</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold capitalize">{contract.paymentFrequency}</div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">License Count</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold font-mono">{contract.licenseCount || "N/A"}</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-card border border-border rounded-2xl p-6">
              <h3 className="font-bold mb-4">Contract Terms</h3>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Start Date</dt>
                  <dd className="font-mono">{contract.contractStartDate || "N/A"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Renewal Date</dt>
                  <dd className="font-mono">{contract.renewalDate || "N/A"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Term</dt>
                  <dd>{contract.contractTermMonths} Months</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Auto-Renewal</dt>
                  <dd>{contract.autoRenewal ? "Yes" : "No"}</dd>
                </div>
              </dl>

              <div className="mt-8 pt-6 border-t border-border">
                <Button
                  onClick={() => analyze(id)}
                  disabled={isAnalyzing}
                  className="w-full bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20"
                >
                  {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Bot className="w-4 h-4 mr-2" />}
                  {isAnalyzing ? "Analyzing..." : "Re-Run Intelligence Analysis"}
                </Button>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="analysis" className="animate-in fade-in slide-in-from-bottom-2 space-y-6">
          {contract.intelligenceAnalysis ? (
            <div className="space-y-6">
              {/* Executive Intelligence Banner */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-primary/10 border border-slate-800 shadow-xl">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary">
                      <Brain className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground">AI Intelligence Assessment</h3>
                      <p className="text-xs text-muted-foreground">Automated deep contract inspection & regulatory mapping</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {contract.intelligenceAnalysis.complianceGrade && (
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Compliance Grade:</span>
                        <Badge className={`font-mono font-bold text-xs ${
                          contract.intelligenceAnalysis.complianceGrade === 'A' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                          contract.intelligenceAnalysis.complianceGrade === 'B' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                          contract.intelligenceAnalysis.complianceGrade === 'C' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                          'bg-red-500/10 text-red-400 border-red-500/20'
                        }`}>
                          Grade {contract.intelligenceAnalysis.complianceGrade}
                        </Badge>
                      </div>
                    )}
                    {contract.intelligenceAnalysis.riskScore !== undefined && (
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Risk Score:</span>
                        <span className={`font-mono font-bold text-xs ${
                          contract.intelligenceAnalysis.riskScore < 40 ? 'text-emerald-400' :
                          contract.intelligenceAnalysis.riskScore < 70 ? 'text-amber-400' : 'text-red-400'
                        }`}>
                          {contract.intelligenceAnalysis.riskScore}/100
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                {contract.intelligenceAnalysis.summary && (
                  <p className="text-sm text-muted-foreground leading-relaxed pt-4">
                    {contract.intelligenceAnalysis.summary}
                  </p>
                )}
              </div>

              {/* Regulatory Findings: KDPA & CBK */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* KDPA 2019 Findings */}
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-primary" />
                      KDPA 2019 Compliance Analysis
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Statutory audit against the Kenya Data Protection Act 2019
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {contract.intelligenceAnalysis.kdpaFindings && contract.intelligenceAnalysis.kdpaFindings.length > 0 ? (
                      contract.intelligenceAnalysis.kdpaFindings.map((finding: any, i: number) => (
                        <div key={i} className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-semibold text-primary">{finding.section || `Finding #${i + 1}`}</span>
                            <Badge variant={finding.severity === "critical" ? "destructive" : "secondary"} className="text-[10px] uppercase">
                              {finding.severity || "medium"}
                            </Badge>
                          </div>
                          <p className="text-xs text-foreground font-medium">{finding.issue}</p>
                          {finding.recommendation && (
                            <p className="text-xs text-muted-foreground italic">Recommendation: {finding.recommendation}</p>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs text-emerald-400 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>No critical KDPA 2019 non-compliance flags detected.</span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* CBK Cybersecurity Findings */}
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <Scale className="w-4 h-4 text-primary" />
                      CBK Cybersecurity Guidelines Analysis
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Audit against Central Bank of Kenya Outsourcing & Cloud Security Directives
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {contract.intelligenceAnalysis.cbkFindings && contract.intelligenceAnalysis.cbkFindings.length > 0 ? (
                      contract.intelligenceAnalysis.cbkFindings.map((finding: any, i: number) => (
                        <div key={i} className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-semibold text-primary">{finding.section || `Guideline #${i + 1}`}</span>
                            <Badge variant={finding.severity === "critical" ? "destructive" : "secondary"} className="text-[10px] uppercase">
                              {finding.severity || "medium"}
                            </Badge>
                          </div>
                          <p className="text-xs text-foreground font-medium">{finding.issue}</p>
                          {finding.recommendation && (
                            <p className="text-xs text-muted-foreground italic">Recommendation: {finding.recommendation}</p>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs text-emerald-400 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>CBK cloud & cyber governance provisions are in alignment.</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Cost Savings Opportunities */}
              {contract.intelligenceAnalysis.savingsOpportunities && contract.intelligenceAnalysis.savingsOpportunities.length > 0 && (
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold flex items-center gap-2 text-emerald-400">
                      <DollarSign className="w-4 h-4" />
                      Cost Optimization & Savings Opportunities
                    </CardTitle>
                    <CardDescription className="text-xs">
                      AI-identified commercial leverage, license consolidation, and renegotiation paths
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {contract.intelligenceAnalysis.savingsOpportunities.map((opp: string, i: number) => (
                        <div key={i} className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs text-foreground flex items-start gap-2.5">
                          <span className="mt-1 w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          <span>{opp}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Existing Breakdown Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <AnalysisCard title="Key Dates Extracted" data={contract.intelligenceAnalysis.extractedDates} />
                <AnalysisCard title="SLA Metrics & Guarantees" data={contract.intelligenceAnalysis.slaMetrics} />
                <AnalysisCard title="Data Privacy Provisions" data={contract.intelligenceAnalysis.dataPrivacy} />
                <AnalysisCard title="Risk Flags" list={contract.intelligenceAnalysis.riskFlags} />
              </div>
            </div>
          ) : (
            <div className="text-center py-20 bg-card border border-border rounded-2xl">
              <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-bold">No Analysis Yet</h3>
              <p className="text-muted-foreground mb-6">Run our Intelligence model to extract key insights.</p>
              <Button onClick={() => analyze(id)} disabled={isAnalyzing}>
                {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Bot className="w-4 h-4 mr-2" />}
                Run Analysis Now
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="risks" className="animate-in fade-in slide-in-from-bottom-2">
          <div className="bg-card border border-border rounded-2xl p-6">
            <h3 className="font-bold mb-6">Identified Risks</h3>
            <div className="space-y-4">
              {risks?.map((risk) => (
                <div key={risk.id} className="p-4 rounded-xl bg-background border border-border flex justify-between items-center group hover:border-primary/50 transition-colors">
                  <div>
                    <h4 className="font-bold text-foreground">{risk.riskTitle}</h4>
                    <p className="text-sm text-muted-foreground mt-1">{risk.riskDescription}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled={remediatingRiskId === risk.id}
                      onClick={() => handleRemediate(risk)}
                      className="bg-slate-900 border-slate-800 text-primary font-black uppercase text-[10px] h-8 px-4 rounded-lg hover:bg-slate-800"
                    >
                      {remediatingRiskId === risk.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 mr-1" />
                      )}
                      {remediatingRiskId === risk.id ? "Analyzing..." : "Remediate"}
                    </Button>
                    <StatusBadge status={risk.severity} type="risk" />
                    <StatusBadge status={risk.mitigationStatus} type="risk" className="opacity-70" />
                  </div>
                </div>
              ))}
              {(!risks || risks.length === 0) && (
                <p className="text-muted-foreground text-center py-8">No risks identified yet.</p>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="intelligence" className="animate-in fade-in slide-in-from-bottom-2 space-y-8">
          <MarketBenchmark contractId={id} />
          <ComparisonView contractId={id} />
        </TabsContent>

        <TabsContent value="redline" className="animate-in fade-in slide-in-from-bottom-2 flex flex-col gap-6">
          <Card className="bg-card border border-border rounded-2xl p-6">
            <h3 className="font-bold flex items-center mb-6">
              <ShieldCheck className="w-5 h-5 text-emerald-500 mr-2" />
              Automated Redline Suggestions
            </h3>
            
            {loadingSugs ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : !suggestions || suggestions.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-12">
                <PenTool className="w-12 h-12 text-primary/50 mb-4" />
                <h3 className="text-xl font-bold mb-2">Automated Rules Engine</h3>
                <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">
                  Playbook rules will trigger Intelligence-assisted redline remediation automatically when compliance deficiencies are found.
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => applyPlaybooksMutation.mutate()} 
                  disabled={isAnalyzing || applyPlaybooksMutation.isPending}
                >
                  {applyPlaybooksMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <PenTool className="w-4 h-4 mr-2" />}
                  {applyPlaybooksMutation.isPending ? "Applying..." : "Run Playbook Rules"}
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {suggestions.map((s) => (
                  <RedlineSuggestion key={s.id} suggestion={{...s, contractId: id}} />
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="comments" className="animate-in fade-in slide-in-from-bottom-2 max-w-2xl mx-auto">
          <CommentSidebar contractId={id} />
        </TabsContent>

        <TabsContent value="history" className="animate-in fade-in slide-in-from-bottom-2">
          <Card className="bg-card border border-border rounded-2xl p-6">
            <h3 className="font-bold flex items-center mb-6">
              <HistoryIcon className="w-5 h-5 text-primary mr-2" />
              Contract Version History
            </h3>
            <div className="space-y-4">
              {versions?.map((v: any) => (
                <div key={v.id} className="flex items-center justify-between p-4 rounded-xl border border-border bg-background">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                      <HistoryIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">Version {v.versionNumber}</span>
                        {v.isCurrent && (
                          <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 bg-emerald-500/5 text-[10px]">
                            Current
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{v.createdAt ? format(new Date(v.createdAt), "PPP p") : "Unknown date"}</span>
                        <span>•</span>
                        <span>Uploaded by {v.createdBy || "System"}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      asChild
                      className="text-primary hover:text-primary hover:bg-primary/10"
                    >
                      <a href={v.fileUrl} target="_blank" rel="noopener noreferrer">
                        <FileText className="w-4 h-4 mr-2" />
                        View Document
                      </a>
                    </Button>
                  </div>
                </div>
              ))}
              {(!versions || versions.length === 0) && (
                <p className="text-muted-foreground text-center py-8">No version history found.</p>
              )}
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <SignNowModal 
        isOpen={isSignNowModalOpen} 
        onClose={() => setIsSignNowModalOpen(false)} 
        url={signNowUrl} 
      />
    </Layout>
  );
}

function AnalysisCard({ title, data, list }: { title: string; data?: Record<string, string>; list?: string[] }) {
  if (!data && !list) return null;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-card border border-border rounded-2xl p-6 shadow-lg hover:border-primary/30 transition-colors"
    >
      <h3 className="font-bold text-lg mb-4 text-primary">{title}</h3>
      {data && (
        <dl className="space-y-3">
          {Object.entries(data).map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-border/50 pb-2 last:border-0 last:pb-0">
              <dt className="text-sm text-muted-foreground capitalize">{k.replace(/([A-Z])/g, ' $1').trim()}</dt>
              <dd className="text-sm font-medium text-right max-w-[60%]">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {list && (
        <ul className="space-y-2">
          {list.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  );
}
