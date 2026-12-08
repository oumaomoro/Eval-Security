import { Layout } from "@/components/Layout";
import { useComplianceAudits, useRunAudit, useRemediationSuggestions, useAcceptRemediation, useDismissRemediation } from "@/hooks/use-compliance";
import { useContracts } from "@/hooks/use-contracts";
import { useRisks } from "@/hooks/use-risks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  Shield, 
  Zap, 
  History as HistoryIcon, 
  Globe, 
  FileText, 
  Clock, 
  Trash2, 
  Activity, 
  Plus, 
  Cpu, 
  Scale,
  ArrowUpRight
} from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ExecutiveSummary } from "@/components/Intelligence/ExecutiveSummary";
import { useDashboardStats } from "@/hooks/use-dashboard";
import { SEO } from "@/components/SEO";
import { AutonomicJurisdictionSync } from "@/components/Intelligence/AutonomicJurisdictionSync";
import { useMonitoringConfigs, useCreateMonitoringConfig, useUpdateMonitoringConfig, useDeleteMonitoringConfig } from "@/hooks/use-monitoring";
import { useClients } from "@/hooks/use-clients";
import { useAuditRulesets } from "@/hooks/use-rulesets";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertContinuousMonitoringSchema } from "@shared/schema";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";

export default function Compliance() {
  const { data: audits, isLoading } = useComplianceAudits();
  const { data: contracts } = useContracts();
  const { data: risks } = useRisks();
  const { data: stats } = useDashboardStats();
  const { data: monitoringConfigs, isLoading: isMonitoringLoading } = useMonitoringConfigs();
  const { data: clients } = useClients();
  const { data: rulesets } = useAuditRulesets();
  
  const { mutate: runAudit, isPending: isRunning } = useRunAudit();
  const { mutate: createMonitoring } = useCreateMonitoringConfig();
  const { mutate: updateMonitoring } = useUpdateMonitoringConfig();
  const { mutate: deleteMonitoring } = useDeleteMonitoringConfig();
  const { data: suggestions, isLoading: isSuggestionsLoading } = useRemediationSuggestions();
  const { mutate: acceptRemediation } = useAcceptRemediation();
  const { mutate: dismissRemediation } = useDismissRemediation();

  const form = useForm({
    resolver: zodResolver(insertContinuousMonitoringSchema),
    defaultValues: {
      clientId: 0,
      rulesetId: 0,
      frequencyDays: 7,
      isActive: true
    }
  });

  const handleRunAudit = () => {
    runAudit({ scope: { contractIds: [], standards: ["KDPA", "CBK", "GDPR", "ISO27001"], categories: [] } });
  };

  const onMonitoringSubmit = (data: z.infer<typeof insertContinuousMonitoringSchema>) => {
    createMonitoring(data);
  };

  // Real metrics derived strictly from live database entities
  const completedAudits = (audits || []).filter(a => a.status === "completed");
  const avgComplianceScore = completedAudits.length > 0
    ? Math.round(completedAudits.reduce((sum, a) => sum + (Number(a.overallComplianceScore) || 0), 0) / completedAudits.length)
    : null;
  const openRisksCount = (risks || []).filter(r => r.mitigationStatus !== "mitigated").length;
  const activeMonitorsCount = (monitoringConfigs || []).filter(m => m.isActive).length;
  const pendingRemediationsCount = (suggestions as any[] || []).filter((s: any) => !s.status || s.status === "pending").length;

  // Build real standard coverage from latest completed audit
  const latestAuditWithStandards = completedAudits.find(a => a.complianceByStandard && Object.keys(a.complianceByStandard).length > 0);
  const standardEntries = latestAuditWithStandards?.complianceByStandard
    ? Object.entries(latestAuditWithStandards.complianceByStandard)
    : [];

  return (
    <Layout header={
      <div className="flex w-full items-center justify-between">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tighter italic flex items-center gap-2">
            <Scale className="w-6 h-6 text-primary" /> Governance Hub
            <Badge variant="outline" className="ml-4 h-6 border-emerald-500/30 bg-emerald-500/5 text-emerald-500 text-[8px] font-black uppercase tracking-[0.2em]">
              Compliance Monitor
            </Badge>
          </h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Regulatory Compliance Audits, Remediation & Scheduled Checks</p>
        </div>
        <div className="flex items-center gap-4">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="h-12 px-6 rounded-2xl bg-slate-950 border-slate-800 hover:bg-slate-900 text-xs font-black uppercase tracking-widest gap-2">
                <FileText className="w-4 h-4 text-primary" /> Board Report
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[1000px] max-h-[90vh] overflow-y-auto p-0 rounded-[2.5rem] border-none shadow-2xl bg-slate-950">
              {stats && (
                <ExecutiveSummary 
                  stats={{
                    ...stats,
                    risksMitigated: stats.userMetrics?.risksMitigated || 0,
                    timeSavedHours: stats.userMetrics?.timeSavedHours || 0
                  }} 
                />
              )}
            </DialogContent>
          </Dialog>
          <Button 
            onClick={handleRunAudit} 
            disabled={isRunning} 
            className="h-12 px-8 rounded-2xl bg-slate-100 hover:bg-white text-slate-950 font-black uppercase tracking-tighter italic gap-2 shadow-xl shadow-primary/10"
          >
            {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4 fill-current" />}
            {isRunning ? "PROCESSING..." : "RUN GLOBAL AUDIT"}
          </Button>
        </div>
      </div>
    }>
      <SEO title="Governance Hub" description="Monitor regulatory compliance audits, open findings, and remediation tasks." />
      
      <div className="space-y-10 pb-12">
        {/* Regulatory Standards Status */}
        <AutonomicJurisdictionSync />

        {/* Real Portfolio Compliance KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard 
            icon={CheckCircle} 
            label="Avg Audit Score" 
            value={avgComplianceScore !== null ? `${avgComplianceScore}%` : "N/A"} 
            color={avgComplianceScore !== null && avgComplianceScore >= 80 ? "text-emerald-500" : "text-amber-500"} 
            trend={`${completedAudits.length} Audits`} 
          />
          <StatCard 
            icon={AlertCircle} 
            label="Open Risk Findings" 
            value={String(openRisksCount)} 
            color={openRisksCount > 0 ? "text-amber-400" : "text-emerald-400"} 
            trend={openRisksCount > 0 ? "Review" : "Clear"} 
          />
          <StatCard 
            icon={Shield} 
            label="Audited Contracts" 
            value={String(contracts?.length || 0)} 
            color="text-blue-500" 
            trend="Active" 
          />
          <StatCard 
            icon={Zap} 
            label="Pending Remediations" 
            value={String(pendingRemediationsCount)} 
            color="text-primary" 
            trend={`${activeMonitorsCount} Monitors`} 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Real Vendor Compliance Portfolio (replaces hardcoded dummy vendors) */}
          <Card className="lg:col-span-4 bg-slate-950 border-slate-800 shadow-2xl rounded-[2rem] overflow-hidden flex flex-col group">
            <CardHeader className="pb-4 border-b border-slate-900">
              <CardTitle className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" /> Vendor Compliance Portfolio
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1">
              {(!contracts || contracts.length === 0) ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-xs text-slate-400">No vendor agreements ingested yet.</p>
                  <Link href="/contracts">
                    <Button variant="outline" size="sm" className="text-xs border-slate-800">
                      Upload Contract <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-900">
                  {contracts.slice(0, 6).map((contract) => {
                    const grade = contract.intelligenceAnalysis?.complianceGrade;
                    const riskScore = Number(contract.intelligenceAnalysis?.riskScore ?? 50);
                    const status: "compliant" | "review" | "action_req" =
                      grade === "A" || riskScore < 35 ? "compliant" : riskScore < 65 ? "review" : "action_req";
                    return (
                      <Link key={contract.id} href={`/contracts/${contract.id}`}>
                        <div className="p-5 flex items-center justify-between hover:bg-slate-900/40 transition-colors group cursor-pointer">
                          <div className="flex items-center gap-3">
                            <Badge variant="outline" className="text-[9px] font-black text-slate-400 border-slate-800 uppercase px-2 h-5">
                              {grade ? `Grade ${grade}` : "Pending"}
                            </Badge>
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-slate-200 tracking-tight group-hover:text-primary transition-colors">
                                {contract.vendorName}
                              </span>
                              <span className="text-[10px] font-medium text-slate-500 mt-0.5">
                                {contract.category || "Security Agreement"} · Renew: {contract.renewalDate || "TBD"}
                              </span>
                            </div>
                          </div>
                          <Badge variant="outline" className={`border font-bold uppercase text-[8px] h-5 px-2 ${
                            status === "compliant" ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" :
                            status === "review" ? "text-amber-500 bg-amber-500/10 border-amber-500/20" :
                            "text-rose-500 bg-rose-500/10 border-rose-500/20"
                          }`}>
                            {status === "compliant" ? "Aligned" : status === "review" ? "Review" : "Action Req"}
                          </Badge>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Audit History */}
          <Card className="lg:col-span-8 bg-slate-950 border-slate-800 shadow-2xl rounded-[2.5rem] flex flex-col relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Activity className="w-24 h-24" />
            </div>
            <CardHeader className="pb-4 border-b border-slate-900">
              <CardTitle className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                <HistoryIcon className="w-4 h-4 text-primary" /> Compliance Audit Ledger
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-[520px] overflow-y-auto flex-1 scrollbar-hide">
              {isLoading ? <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div> : (
                <div className="divide-y divide-slate-900">
                  {(!audits || audits.length === 0) && (
                    <div className="p-12 text-center text-slate-500 font-bold uppercase text-[10px] tracking-widest">
                      No audits recorded yet. Click "Run Global Audit" to evaluate your agreements.
                    </div>
                  )}
                  {audits?.map((audit, idx) => (
                    <motion.div 
                      key={audit.id} 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="p-8 hover:bg-slate-900/40 transition-all group relative overflow-hidden"
                    >
                      <div className="flex justify-between items-start relative z-10">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="bg-slate-900 border-slate-800 text-[8px] font-black uppercase text-primary py-0 px-2 h-4">{audit.auditType || 'SYSTEM'}</Badge>
                            <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest font-mono">ID: {audit.id?.toString().padStart(6, '0')}</span>
                            <Badge variant="outline" className="text-[8px] uppercase border-slate-800 text-slate-400 h-4 px-2">{audit.status}</Badge>
                          </div>
                          <h3 className="font-black text-xl text-slate-100 uppercase tracking-tighter italic">{audit.auditName}</h3>
                          <p className="text-xs text-slate-500 flex items-center gap-2 font-medium">
                            <Clock className="w-3.5 h-3.5" /> {audit.createdAt ? format(new Date(audit.createdAt), "PPP · HH:mm:ss 'UTC'") : "Timestamp pending"}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className={`text-3xl font-black italic tracking-tighter ${Number(audit.overallComplianceScore) >= 80 ? 'text-emerald-500' : Number(audit.overallComplianceScore) >= 50 ? 'text-amber-400' : 'text-rose-500'}`}>
                            {audit.overallComplianceScore ?? 0}%
                          </div>
                          <div className="text-[9px] text-slate-600 font-black uppercase tracking-[0.2em] mt-1">Audit Score</div>
                        </div>
                      </div>
                      
                      {audit.complianceByStandard && (
                        <div className="flex flex-wrap gap-2 mt-6">
                          {Object.entries(audit.complianceByStandard).map(([std, score]) => (
                            <div key={std} className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-[9px] flex items-center gap-3 group/std hover:border-primary/30 transition-colors">
                              <span className="font-black text-slate-500 uppercase tracking-widest">{std}</span>
                              <div className="w-[2px] h-3 bg-slate-800" />
                              <span className={`font-black ${Number(score) < 80 ? 'text-rose-500' : 'text-emerald-400'}`}>{score}%</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {audit.findings && Array.isArray(audit.findings) && (audit.findings as any[]).length > 0 && (
                        <div className="mt-6 pt-4 border-t border-slate-900 space-y-2">
                          <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                            Audit Findings ({(audit.findings as any[]).length}):
                          </span>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                            {(audit.findings as any[]).slice(0, 4).map((f: any, fIdx: number) => (
                              <div key={fIdx} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[10px] space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-slate-200">{f.standard || f.jurisdiction || f.requirement || `Finding #${fIdx + 1}`}</span>
                                  <Badge variant={f.severity === 'critical' ? 'destructive' : 'outline'} className="text-[8px] h-4 uppercase">
                                    {f.severity || 'Medium'}
                                  </Badge>
                                </div>
                                <p className="text-slate-400 font-medium line-clamp-2">{f.issue || f.description || f.evidence}</p>
                                {(f.recommendation || f.remediation) && (
                                  <p className="text-slate-500 text-[9px] italic line-clamp-1">Rec: {f.recommendation || f.remediation}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Remediation Insights */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h2 className="text-2xl font-black uppercase tracking-tighter italic text-slate-100 flex items-center gap-3">
                <Cpu className="w-6 h-6 text-primary" /> Clause Remediation Insights
              </h2>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Suggested Contract Amendments & Compliance Fixes</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {isSuggestionsLoading ? (
                [1, 2, 3].map((i) => (
                  <div key={i} className="h-48 rounded-[2rem] bg-slate-900/50 animate-pulse border border-slate-800" />
                ))
              ) : (!suggestions || (suggestions as any[]).filter((s: any) => s.status === 'pending').length === 0) ? (
                <Card className="col-span-full bg-slate-950 border-slate-800 p-12 text-center rounded-[2rem]">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">No pending clause remediation tasks detected.</p>
                </Card>
              ) : (
                (suggestions as any[]).filter((s: any) => s.status === 'pending').map((suggestion: any) => (
                  <RemediationSuggestionItem 
                    key={suggestion.id}
                    suggestion={suggestion}
                    onAccept={() => acceptRemediation(suggestion.id)}
                    onDismiss={() => dismissRemediation(suggestion.id)}
                  />
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Scheduled Compliance Monitoring Section */}
        <div className="space-y-6 pt-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h2 className="text-2xl font-black uppercase tracking-tighter italic text-slate-100 flex items-center gap-3">
                <Cpu className="w-6 h-6 text-primary" /> Scheduled Compliance Monitors
              </h2>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Recurring Audit Schedules Against Statutory Rulesets</p>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button className="h-12 px-8 rounded-2xl bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 font-black uppercase text-xs tracking-widest gap-2">
                  <Plus className="w-4 h-4" /> Create Schedule
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md rounded-[2.5rem] border-slate-800 shadow-2xl bg-slate-950 p-8">
                <DialogHeader className="pb-4">
                  <DialogTitle className="text-2xl font-black italic tracking-tighter uppercase flex items-center gap-3">
                    <Plus className="w-6 h-6 text-primary" /> New Monitoring <span className="text-primary">Schedule</span>
                  </DialogTitle>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Configure recurring compliance check frequency</p>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onMonitoringSubmit)} className="space-y-6 pt-4">
                    <FormField
                      control={form.control}
                      name="clientId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Target Client / Organization</FormLabel>
                          <Select onValueChange={(v) => field.onChange(parseInt(v))} defaultValue={field.value.toString()}>
                            <FormControl>
                              <SelectTrigger className="rounded-xl border-slate-800 h-12 bg-slate-900 focus:ring-primary/20">
                                <SelectValue placeholder="Select target entity" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="bg-slate-950 border-slate-800">
                              {clients?.map((c) => (
                                <SelectItem key={c.id} value={c.id.toString()}>{c.companyName}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="rulesetId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Compliance Ruleset</FormLabel>
                          <Select onValueChange={(v) => field.onChange(parseInt(v))} defaultValue={field.value.toString()}>
                            <FormControl>
                              <SelectTrigger className="rounded-xl border-slate-800 h-12 bg-slate-900 focus:ring-primary/20">
                                <SelectValue placeholder="Select ruleset" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="bg-slate-950 border-slate-800">
                              {rulesets?.map((r) => (
                                <SelectItem key={r.id} value={r.id.toString()}>{r.name} ({r.standard})</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="frequencyDays"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Frequency (Days)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                {...field} 
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => field.onChange(parseInt(e.target.value))}
                                className="h-12 bg-slate-900 border-slate-800 rounded-xl focus:border-primary/50 text-slate-200"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="isActive"
                        render={({ field }) => (
                          <FormItem className="flex flex-col justify-end pb-3">
                            <div className="flex items-center gap-3">
                              <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                              <FormLabel className="text-[10px] font-black uppercase text-slate-500 tracking-widest mb-0 cursor-pointer">Active</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>
                    <Button type="submit" className="w-full rounded-2xl h-14 bg-slate-100 hover:bg-white text-slate-950 font-black uppercase tracking-widest shadow-xl">Save Monitoring Schedule</Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="bg-slate-950 border-slate-800 shadow-2xl rounded-[2.5rem] overflow-hidden border-b-4 border-b-primary/20">
            <Table>
              <TableHeader className="bg-slate-900/50">
                <TableRow className="border-slate-800 hover:bg-transparent">
                  <TableHead className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-8 h-14">Organization</TableHead>
                  <TableHead className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-8">Standard</TableHead>
                  <TableHead className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-8 text-center">Frequency</TableHead>
                  <TableHead className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-8 text-center">Next Run</TableHead>
                  <TableHead className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-8 text-center">Status</TableHead>
                  <TableHead className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-8 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isMonitoringLoading ? (
                  <TableRow><TableCell colSpan={6} className="h-40 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                ) : monitoringConfigs?.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="h-40 text-center text-slate-500 font-bold uppercase text-[10px] tracking-widest">No scheduled compliance monitors configured yet.</TableCell></TableRow>
                ) : (
                  monitoringConfigs?.map((config) => {
                    const client = clients?.find((c) => c.id === config.clientId);
                    const ruleset = rulesets?.find((r) => r.id === config.rulesetId);
                    return (
                      <TableRow key={config.id} className="border-slate-900 hover:bg-slate-900/30 transition-colors">
                        <TableCell className="px-8 py-6">
                          <div className="flex flex-col">
                            <span className="font-black text-slate-100 uppercase tracking-tight">{client?.companyName || `Client #${config.clientId}`}</span>
                            <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">ID: {config.id?.toString().padStart(4, '0')}</span>
                          </div>
                        </TableCell>
                        <TableCell className="px-8">
                          <Badge variant="outline" className="text-[9px] font-black uppercase border-primary/20 text-primary bg-primary/5 px-3 h-6">
                            {ruleset?.standard || 'CUSTOM'}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-8 text-center font-black text-slate-400 text-[10px] uppercase">Every {config.frequencyDays}D</TableCell>
                        <TableCell className="px-8 text-center font-black text-slate-500 text-[10px] uppercase italic">
                          {config.nextRun ? format(new Date(config.nextRun), "MMM dd, yyyy") : 'UNSCHEDULED'}
                        </TableCell>
                        <TableCell className="px-8 text-center">
                          <Badge className={config.isActive ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-black text-[9px]" : "bg-slate-900 text-slate-600 border-slate-800 font-black text-[9px]"}>
                            {config.isActive ? 'ACTIVE' : 'PAUSED'}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-8 text-right">
                          <div className="flex justify-end gap-3">
                            <Switch 
                              checked={!!config.isActive} 
                              onCheckedChange={(v) => updateMonitoring({ id: config.id, updates: { isActive: v } })} 
                            />
                            <Button 
                              variant="outline" 
                              size="icon" 
                              className="h-9 w-9 rounded-xl bg-slate-900 border-slate-800 text-slate-500 hover:text-rose-500 hover:border-rose-500/30"
                              onClick={() => {
                                if (window.confirm("Remove this compliance monitoring schedule?")) {
                                  deleteMonitoring(config.id);
                                }
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </div>

        {/* Real Standard Coverage Breakdown (replaces hardcoded TDFNode dummy regions) */}
        <Card className="bg-slate-950 border-slate-800 shadow-2xl rounded-[2.5rem] overflow-hidden border-l-4 border-l-primary/30 group">
          <CardHeader className="pb-4 border-b border-slate-900">
            <div className="flex justify-between items-center">
              <CardTitle className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-3">
                <Globe className="w-4 h-4 text-primary" /> Regulatory Standard Coverage (Latest Audit)
              </CardTitle>
              <Badge variant="outline" className="text-primary border-primary/20 px-3 py-1 text-[9px] font-black uppercase tracking-widest">
                {standardEntries.length > 0 ? `${standardEntries.length} Standards Evaluated` : "Awaiting Audit"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-8">
            {standardEntries.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400">
                Run a compliance audit or upload contracts to populate per-standard KDPA, CBK, GDPR, and ISO 27001 readiness scores.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {standardEntries.map(([standard, score]) => {
                  const numScore = Number(score) || 0;
                  return (
                    <div key={standard} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl relative overflow-hidden">
                      <div className={`absolute top-0 right-0 w-1 h-full ${numScore >= 80 ? 'bg-emerald-500/50' : numScore >= 55 ? 'bg-amber-500/50' : 'bg-rose-500/50'}`} />
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-xs font-black text-slate-200 uppercase tracking-widest">{standard}</span>
                        <Badge variant="outline" className={`${numScore >= 80 ? 'text-emerald-500 border-emerald-500/20' : 'text-amber-500 border-amber-500/20'} font-black uppercase text-[9px]`}>
                          {numScore >= 80 ? "Compliant" : "Gaps Found"}
                        </Badge>
                      </div>
                      <div className="text-3xl font-black font-mono text-white">{numScore}%</div>
                      <p className="text-[10px] text-slate-500 mt-2">
                        {latestAuditWithStandards?.auditName}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function StatCard({ icon: Icon, label, value, color, trend }: { icon: any, label: string, value: string, color: string, trend?: string }) {
  return (
    <Card className="bg-slate-950 border-slate-800 rounded-2xl shadow-xl overflow-hidden group hover:border-primary/20 transition-all">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 group-hover:scale-110 transition-transform">
            <Icon className={`w-5 h-5 ${color}`} />
          </div>
          {trend && (
            <Badge variant="secondary" className="bg-slate-900 text-[8px] font-black uppercase text-slate-400 tracking-tighter">
              {trend}
            </Badge>
          )}
        </div>
        <div>
          <div className="text-[9px] font-black text-slate-500 uppercase tracking-[0.15em] mb-1">{label}</div>
          <div className="text-2xl font-black tracking-tighter text-slate-100 italic uppercase">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function RemediationSuggestionItem({ suggestion, onAccept, onDismiss }: { suggestion: any, onAccept: () => void, onDismiss: () => void }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="group relative"
    >
      <Card className="bg-slate-950 border-slate-800 rounded-[2rem] overflow-hidden hover:border-primary/40 transition-all shadow-2xl flex flex-col h-full border-b-4 border-b-primary/10">
        <CardHeader className="pb-4">
          <div className="flex justify-between items-start">
            <Badge variant="outline" className="bg-slate-900 border-slate-800 text-primary text-[8px] font-black uppercase px-2 h-5 tracking-widest">
              {suggestion.category || "General Compliance"}
            </Badge>
            <Badge className={`text-[8px] font-black uppercase h-5 px-2 ${
              suggestion.severity === 'critical' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' :
              suggestion.severity === 'high' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
              'bg-blue-500/10 text-blue-500 border-blue-500/20'
            }`}>
              {suggestion.severity || "Medium"}
            </Badge>
          </div>
          <CardTitle className="text-lg font-black italic tracking-tighter uppercase text-slate-100 mt-4 leading-tight">
            {suggestion.clauseTitle || suggestion.title || "Remediation Action Required"}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 pb-6">
          <p className="text-xs text-slate-400 font-medium line-clamp-3">
            {suggestion.suggestedText || suggestion.description}
          </p>
        </CardContent>
        <CardFooter className="pt-4 border-t border-slate-900 grid grid-cols-2 gap-3 bg-slate-900/20">
          <Button 
            variant="ghost" 
            onClick={onDismiss}
            className="rounded-xl h-10 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-100 hover:bg-slate-800"
          >
            Dismiss
          </Button>
          <Button 
            onClick={onAccept}
            className="rounded-xl h-10 bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 text-[10px] font-black uppercase tracking-widest gap-2"
          >
            <Zap className="w-3 h-3 fill-current" /> Apply Fix
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
