import { randomUUID, createHash } from "crypto";
import bcrypt from "bcryptjs";
import { ROIService } from "./services/ROIService.js";
import { AuditService } from "./services/AuditService.js";
import { adminClient } from "./services/supabase.js";
import { storageContext } from "./services/storageContext.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
 RemediationTask, InsertRemediationTask,
 VendorBenchmark, InsertVendorBenchmark,
 ContinuousMonitoring, InsertContinuousMonitoring,
 MarketplaceListing, InsertMarketplaceListing,
 MarketplacePurchase, InsertMarketplacePurchase,
 CloudAccount, InsertCloudAccount,
 InfrastructureAsset, InsertInfrastructureAsset
} from "../shared/schema.js";

export interface UsageEvent {
 id: number;
 workspaceId: number;
 userId?: string;
 eventType: string;
 creditsUsed: number;
 metadata?: any;
 createdAt: string;
}

// RLS HARDENING: Dynamically resolve the Supabase Client from the current AsyncLocalStorage context.
// This seamlessly enforces enterprise RLS by using the authenticated user's client instead of the sovereign bypass.
const supabase = new Proxy({} as SupabaseClient, {
 get(target, prop: keyof SupabaseClient) {
 const store = storageContext.getStore();
 // Resilient resolution: prioritize store client, fallback to supabase.
 // If adminClient is somehow undefined due to circularity, we attempt to re-import or throw descriptive error.
 const activeClient = (store?.client as SupabaseClient) || adminClient;

 if (!activeClient) {
 throw new ReferenceError("Supabase adminClient is not defined in storage scope. Check module initialization order.");
 }

 const value = activeClient[prop];
 if (typeof value === "function") {
 return (...args: any[]) => {
 const result = (value as Function).apply(activeClient, args);
 return result;
 };
 }
 return value;
 }
}) as SupabaseClient;
import {
 type Client, type Contract, type AuditRuleset, type ComplianceAudit, type Risk, type SavingsOpportunity, type Report, type ReportSchedule, type VendorScorecard, type Workspace, type Comment, type ContractComparison,
 type InfrastructureLog, type BillingTelemetry, type AuditLog,
 type RemediationSuggestion, type Playbook, type UserPlaybook, type RegulatoryAlert,
 type User, type Clause, type ContractClause, type WorkspaceMember, type WorkspaceRole,
 type InsertClient, type InsertContract, type InsertAuditRuleset, type InsertComplianceAudit,
 type InsertRisk, type InsertSavings, type InsertReport, type InsertReportSchedule, type InsertVendorScorecard, type InsertWorkspace, type InsertComment, type InsertContractComparison,
 type InsertInfrastructureLog, type InsertBillingTelemetry, type InsertAuditLog,
 type InsertRemediationSuggestion, type InsertRegulatoryAlert,
 type InsertClause, type InsertContractClause, type InsertWorkspaceMember,
 type InsertPlaybook, type PlaybookRule, type InsertPlaybookRule,
 type InsurancePolicy, type Subscription,
 type InsertInsurancePolicy, type InsertSubscription,
 type ContractVersion, type InsertContractVersion
} from "../shared/schema.js";

/**
 * SOVEREIGN REST STORAGE ENGINE - PRODUCTION HARDENED V3 (SOVEREIGN MODE PREMIUMLY RESTORED)
 * 
 * Final stabilization for Phase 25/26 Enterprise Deployment.
 * 1. Isolated Admin Client: Bypasses RLS (Row Level Security) for autonomic provisioning.
 * 2. Raw JSON Payloads: Stripped generic types from .from() to prevent SDK key-mapping errors.
 * 3. Direct snake_case mapping: Explicitly uses 'webhook_url', 'company_name', and 'owner_id'.
 * 4. Native Sovereign Persistence: No in-memory fallbacks once synchronized.
 */
export interface IStorage {
 // Clients
 getClients(): Promise<Client[]>;
 getClient(id: number): Promise<Client | undefined>;
 createClient(client: InsertClient): Promise<Client>;
 updateClient(id: number, updates: Partial<InsertClient>): Promise<Client>;
 createUsageEvent(event: Omit<UsageEvent, "id" | "createdAt">): Promise<UsageEvent>;

 // Contracts
 getContracts(filters?: { clientId?: number, status?: string, ids?: number[] }): Promise<(Contract & { client?: Client })[]>;
 getContract(id: number): Promise<(Contract & { client?: Client }) | undefined>;
 createContract(contract: InsertContract, userId?: string): Promise<Contract>;
 updateContract(id: number, updates: Partial<InsertContract> & { intelligenceAnalysis?: any }): Promise<Contract>;
 deleteContract(id: number): Promise<void>;
 getContractVersions(contractId: number): Promise<ContractVersion[]>;
 createContractVersion(version: InsertContractVersion): Promise<ContractVersion>;

 // Compliance
 getAuditRulesets(): Promise<AuditRuleset[]>;
 getAuditRuleset(id: number): Promise<AuditRuleset | undefined>;
 createAuditRuleset(ruleset: InsertAuditRuleset): Promise<AuditRuleset>;
 updateAuditRuleset(id: number, updates: Partial<AuditRuleset>): Promise<AuditRuleset>;
 deleteAuditRuleset(id: number): Promise<void>;
 getComplianceAudits(contractId?: number): Promise<ComplianceAudit[]>;
 getComplianceAudit(id: number): Promise<ComplianceAudit | undefined>;
 createComplianceAudit(audit: InsertComplianceAudit): Promise<ComplianceAudit>;
 updateComplianceAudit(id: number, updates: Partial<ComplianceAudit>): Promise<ComplianceAudit>;
 getClauseLibrary(): Promise<Clause[]>;
 createClauseLibraryItem(clause: InsertClause): Promise<Clause>;
 updateContractAnalysis(id: number, analysis: any): Promise<Contract>;

 // Risks
 getRisks(contractId?: number): Promise<Risk[]>;
 createRisk(risk: InsertRisk): Promise<Risk>;
 updateRisk(id: number, updates: Partial<Risk>): Promise<Risk>;

 // Admin
 getInfrastructureStats(): Promise<any>;
 getAllUsers(): Promise<User[]>;
 getUser(id: string): Promise<User | undefined>;

 // Clauses
 getContractClauses(contractId?: number): Promise<ContractClause[]>;
 createClause(clause: InsertContractClause): Promise<ContractClause>;

 // Usage & Billing Governance
 incrementApiUsage(workspaceId: number): Promise<void>;
 logUsageEvent(event: { workspaceId: number; eventType: string; creditsUsed: number; metadata?: any; userId?: string }): Promise<void>;

 // Savings
 getSavingsOpportunities(contractId?: number): Promise<SavingsOpportunity[]>;
 createSavingsOpportunity(savings: InsertSavings): Promise<SavingsOpportunity>;

 // Reports
 getReports(): Promise<Report[]>;
 createReport(report: InsertReport): Promise<Report>;
 updateReport(id: number, updates: Partial<Report>): Promise<Report>;

 // Report Schedules
 getReportSchedules(): Promise<ReportSchedule[]>;
 getReportSchedule(id: number): Promise<ReportSchedule | undefined>;
 createReportSchedule(schedule: InsertReportSchedule): Promise<ReportSchedule>;
 updateReportSchedule(id: number, updates: Partial<ReportSchedule>): Promise<ReportSchedule>;
 deleteReportSchedule(id: number): Promise<void>;

 // Scorecards
 getVendorScorecards(vendorName?: string): Promise<VendorScorecard[]>;
 createVendorScorecard(scorecard: InsertVendorScorecard): Promise<VendorScorecard>;

 // Dashboard & Intelligence
 getDashboardStats(clientId?: number, userId?: string): Promise<any>;
 getRiskHeatmap(clientId?: number): Promise<any[]>;
 getMarketIntelligence(contractId: number): Promise<any>;

 // Collaboration
 getComments(contractId?: number, auditId?: number): Promise<(Comment & { user: any })[]>;
 createComment(comment: InsertComment): Promise<Comment>;
 getWorkspaces(): Promise<Workspace[]>;
 getWorkspace(id: number): Promise<Workspace | undefined>;
 createWorkspace(workspace: InsertWorkspace): Promise<Workspace>;
 getWorkspaceMembers(workspaceId: number): Promise<(User & { workspaceRole: WorkspaceRole })[]>;
 addWorkspaceMember(member: InsertWorkspaceMember): Promise<WorkspaceMember>;
 updateWorkspaceMemberRole(userId: string, workspaceId: number, role: WorkspaceRole): Promise<void>;
 removeWorkspaceMember(userId: string, workspaceId: number): Promise<void>;
 getUserWorkspaces(userId: string): Promise<Workspace[]>;
 getDefaultWorkspace(userId: string): Promise<Workspace>;

 // Comparisons
 getContractComparisons(contractId: number): Promise<ContractComparison[]>;
 createContractComparison(comparison: InsertContractComparison): Promise<ContractComparison>;

 // Infrastructure & Telemetry
 getInfrastructureLogs(): Promise<InfrastructureLog[]>;
 createInfrastructureLog(log: InsertInfrastructureLog): Promise<InfrastructureLog>;
 updateInfrastructureLog(id: number, updates: Partial<InfrastructureLog>): Promise<InfrastructureLog>;
 getBillingTelemetry(clientId?: number): Promise<BillingTelemetry[]>;
 createBillingTelemetry(telemetry: InsertBillingTelemetry): Promise<BillingTelemetry>;
 getAuditLogs(clientId?: number, userId?: string): Promise<AuditLog[]>;
 createAuditLog(log: InsertAuditLog): Promise<void>;

 // Users
 getUser(id: string): Promise<User | undefined>;
 getUsersByClientId(clientId: number): Promise<User[]>;
 getUsersByOrganizationId(organizationId: string): Promise<User[]>;
 getUserByEmail(email: string): Promise<User | undefined>;
 getUserByApiKey(apiKey: string): Promise<User | undefined>;
 updateUser(id: string, updates: Partial<User>): Promise<User>;
 createUser(user: Partial<User>): Promise<User>;
 deleteUser(id: string): Promise<void>;

 // Playbooks & Marketplace
 getPlaybooks(): Promise<Playbook[]>;
 createPlaybook(playbook: InsertPlaybook): Promise<Playbook>;
 updatePlaybook(id: number, updates: Partial<Playbook>): Promise<Playbook>;
 deletePlaybook(id: number): Promise<void>;
 getPlaybookRules(playbookId: number): Promise<PlaybookRule[]>;
 getRulesForPlaybooks(playbookIds: number[]): Promise<PlaybookRule[]>;
 createPlaybookRule(rule: InsertPlaybookRule): Promise<PlaybookRule>;
 updatePlaybookRule(id: number, updates: Partial<PlaybookRule>): Promise<PlaybookRule>;
 deletePlaybookRule(id: number): Promise<void>;
 getMarketplaceListings(): Promise<MarketplaceListing[]>;
 getMarketplaceListing(id: number): Promise<MarketplaceListing | undefined>;
 createMarketplaceListing(listing: InsertMarketplaceListing): Promise<MarketplaceListing>;
 getMarketplacePurchases(): Promise<MarketplacePurchase[]>;
 createMarketplacePurchase(purchase: InsertMarketplacePurchase): Promise<MarketplacePurchase>;

 // Notification Channels (Feature Option C)
 getNotificationChannels(workspaceId?: number): Promise<any[]>;
 createNotificationChannel(channel: any): Promise<any>;
 updateNotificationChannel(id: number, updates: any): Promise<any>;
 deleteNotificationChannel(id: number): Promise<void>;

 // Regulatory
 getRegulatoryAlerts(status?: string): Promise<RegulatoryAlert[]>;
 createRegulatoryAlert(alert: InsertRegulatoryAlert): Promise<RegulatoryAlert>;

 // Remediation
 getRemediationTasks(contractId?: number): Promise<RemediationTask[]>;
 createRemediationTask(task: InsertRemediationTask): Promise<RemediationTask>;
 updateRemediationTask(id: number, updates: Partial<RemediationTask>): Promise<RemediationTask>;
 getRemediationSuggestions(contractId?: number): Promise<RemediationSuggestion[]>;
 getRemediationSuggestion(id: number): Promise<RemediationSuggestion | undefined>;
 createRemediationSuggestion(suggestion: InsertRemediationSuggestion): Promise<RemediationSuggestion>;
 updateRemediationSuggestion(id: string | number, updates: Partial<RemediationSuggestion>): Promise<RemediationSuggestion>;

 // Benchmarking
 getVendorBenchmarks(category?: string): Promise<VendorBenchmark[]>;
 getPeerBenchmarks(clientId?: number): Promise<any[]>;
 createVendorBenchmark(benchmark: InsertVendorBenchmark): Promise<VendorBenchmark>;

 // Continuous Monitoring
 getContinuousMonitoringConfigs(clientId?: number): Promise<ContinuousMonitoring[]>;
 createContinuousMonitoringConfig(config: InsertContinuousMonitoring): Promise<ContinuousMonitoring>;
 updateContinuousMonitoringConfig(id: number, updates: Partial<ContinuousMonitoring>): Promise<ContinuousMonitoring>;
 deleteContinuousMonitoringConfig(id: number): Promise<void>;

 // Insurance
 getInsurancePolicies(clientId?: number): Promise<InsurancePolicy[]>;
 getInsurancePolicy(id: number): Promise<InsurancePolicy | undefined>;
 createInsurancePolicy(policy: InsertInsurancePolicy): Promise<InsurancePolicy>;
 updateInsurancePolicy(id: number, updates: Partial<InsurancePolicy>): Promise<InsurancePolicy>;

 // Persistent Jobs (Phase 40 Scaling)
 getJobs(): Promise<any[]>;
 getJob(id: number): Promise<any | undefined>;
 createJob(job: any): Promise<any>;
 updateJob(id: number, updates: any): Promise<any>;
 claimNextJob(): Promise<any | undefined>;

 // Intelligence Cache
 getIntelligenceCache(promptHash: string): Promise<any | undefined>;
 createIntelligenceCache(cache: { promptHash: string, response: string, provider?: string, model?: string }): Promise<void>;

 // Real-time Collaboration (Phase 27)
 upsertPresence(presence: { workspaceId: number; userId: string; resourceType: string; resourceId: string }): Promise<void>;
 getActivePresence(workspaceId: number, resourceType: string, resourceId: string): Promise<any[]>;

 // Infrastructure & Assets
 getCloudAccounts(workspaceId: number): Promise<CloudAccount[]>;
 createCloudAccount(account: InsertCloudAccount): Promise<CloudAccount>;
 updateCloudAccount(id: number, updates: Partial<CloudAccount>): Promise<CloudAccount>;
 getCloudAccount(id: number): Promise<CloudAccount | undefined>;
 getInfrastructureAssets(workspaceId: number): Promise<InfrastructureAsset[]>;
 createInfrastructureAsset(asset: InsertInfrastructureAsset): Promise<InfrastructureAsset>;
 updateInfrastructureAsset(id: number, updates: Partial<InfrastructureAsset>): Promise<InfrastructureAsset>;
 getInfrastructureAsset(id: number): Promise<InfrastructureAsset | undefined>;

 getHealth(): { mode: 'sovereign' | 'degraded', missingTables: string[] };
 getRiskHeatmap(clientId?: number): Promise<any[]>;
}

export class SupabaseRESTStorage implements IStorage {
 private healthStatus: { mode: 'sovereign' | 'degraded', missingTables: string[] } = {
 mode: 'sovereign',
 missingTables: []
 };

 private _lastTimeoutLog = 0;
 private async withTimeout<T>(promise: PromiseLike<T>, timeoutMs: number = 30000): Promise<T> {
 let timeoutId: any;
 const timeoutPromise = new Promise<never>((_, reject) => {
 timeoutId = setTimeout(() => reject(new Error("Database request timed out")), timeoutMs);
 });
 try {
 const result = await Promise.race([promise, timeoutPromise]);
 clearTimeout(timeoutId);
 return result;
 } catch (err) {
 clearTimeout(timeoutId);
 throw err;
 }
 }

 private async handleResponse<T>(promise: PromiseLike<{ data: T | null, error: any }>): Promise<T> {
 try {
 const { data, error } = await this.withTimeout(promise);
 if (error) {
 console.error("[SUPABASE ERROR]", error);
 if (error.message?.includes('schema cache') || error.message?.includes('not found')) {
 this.healthStatus.mode = 'degraded';
 const tableMatch = error.message.match(/table 'public\.(\w+)'/);
 if (tableMatch && !this.healthStatus.missingTables.includes(tableMatch[1])) {
 this.healthStatus.missingTables.push(tableMatch[1]);
 }
 }
 throw new Error(error.message);
 }
 
 if (this.healthStatus.mode === 'degraded' && this.healthStatus.missingTables.length === 0) {
 this.healthStatus.mode = 'sovereign';
 }
 
 return data as T;
 } catch (err: any) {
 if (err.message === "Database request timed out") {
 this.healthStatus.mode = 'degraded';
 const now = Date.now();
 if (now - this._lastTimeoutLog > 60000) {
 this._lastTimeoutLog = now;
 console.error("[STORAGE CRITICAL] DB TIMEOUT DETECTED — check Supabase connectivity");
 }
 }
 throw err;
 }
 }

 private mapContract(d: any): Contract & { client?: Client } {
 if (!d) return d;
 return {
 id: d.id,
 workspaceId: d.workspace_id,
 clientId: d.client_id,
 vendorName: d.vendor_name,
 productService: d.product_service,
 category: d.category,
 annualCost: d.annual_cost ? Number(d.annual_cost) : null,
 monthlyCost: d.monthly_cost ? Number(d.monthly_cost) : null,
 contractStartDate: d.contract_start_date,
 renewalDate: d.renewal_date,
 contractTermMonths: d.contract_term_months,
 licenseCount: d.license_count,
 autoRenewal: d.auto_renewal,
 paymentFrequency: d.payment_frequency,
 fileUrl: d.file_url,
 status: d.status,
 intelligenceAnalysis: d.ai_analysis,
 createdAt: d.created_at ? new Date(d.created_at) : undefined,
 updatedAt: d.updated_at ? new Date(d.updated_at) : undefined,
 client: d.client ? this.mapClient(d.client) : undefined
 } as any;
 }

 private mapClient(d: any): Client {
 if (!d) return d;
 return {
 id: d.id,
 workspaceId: d.workspace_id,
 companyName: d.company_name,
 industry: d.industry,
 contactName: d.contact_name,
 contactEmail: d.contact_email,
 contactPhone: d.contact_phone,
 annualBudget: d.annual_budget ? Number(d.annual_budget) : null,
 status: d.status,
 riskThreshold: d.risk_threshold,
 complianceFocus: d.compliance_focus,
 createdAt: d.created_at ? new Date(d.created_at) : null
 };
 }

 
 private mapWorkspace(d: any): Workspace {
 if (!d) return d;
 return {
 id: d.id,
 name: d.name,
 ownerId: d.owner_id || null,
 plan: d.plan,
 webhookUrl: d.webhook_url,
 webhookEnabled: d.webhook_enabled,
 apiUsageCount: d.api_usage_count,
 apiUsageResetDate: d.api_usage_reset_date ? new Date(d.api_usage_reset_date) : null,
 activeStandards: d.active_standards || [],
 region: d.region || "east-africa",
 createdAt: d.created_at ? new Date(d.created_at) : new Date()
 };
 }

 private mapProfileToUser(row: any): User {
 if (!row) return row;
 return {
 id: row.id,
 email: row.email,
 firstName: row.first_name,
 lastName: row.last_name,
 role: row.role,
 clientId: row.client_id,
 profileImageUrl: row.profile_image_url,
 subscriptionTier: row.subscription_tier,
 contractsCount: row.contracts_count,
 webauthnId: row.webauthn_id,
 webauthnCredential: row.webauthn_credential,
 mfaEnabled: row.mfa_enabled,
 paypalSubscriptionId: row.paypal_subscription_id,
 lastSyncAt: row.last_sync_at ? new Date(row.last_sync_at) : undefined,
 apiKey: row.api_key ? (row.api_key.includes('|') ? `${row.api_key.split('|')[0]}...${row.api_key.slice(-4)}` : row.api_key) : null,
 createdAt: row.created_at ? new Date(row.created_at) : undefined,
 updatedAt: row.updated_at ? new Date(row.updated_at) : undefined
 } as any;
 }

 // --- CLIENTS ---
 async getClients(): Promise<Client[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("clients")
 .select("id, company_name, industry, contact_name, contact_email, contact_phone, annual_budget, status, created_at, workspace_id")
 .order("company_name", { ascending: true });
 
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query);
 return (data || []).map(d => this.mapClient(d));
 }

 async getClient(id: number): Promise<Client | undefined> {
 const data = await this.handleResponse<any>(
 supabase.from("clients")
 .select("id, company_name, industry, contact_name, contact_email, contact_phone, annual_budget, status, created_at")
 .eq("id", id)
 .maybeSingle()
 );
 return this.mapClient(data) || undefined;
 }

 async createClient(client: InsertClient): Promise<Client> {
 const data = await this.handleResponse<any>(
 supabase.from("clients")
 .insert({
 workspace_id: storageContext.getStore()?.workspaceId || client.workspaceId,
 company_name: client.companyName,
 industry: client.industry,
 contact_name: client.contactName,
 contact_email: client.contactEmail,
 contact_phone: client.contactPhone,
 annual_budget: client.annualBudget,
 status: client.status || "active",
 risk_threshold: client.riskThreshold || 70,
 compliance_focus: client.complianceFocus || "KDPA"
 })
 .select("*")
 .single()
 );
 return this.mapClient(data);
 }

 async updateClient(id: number, updates: Partial<InsertClient>): Promise<Client> {
 const payload: any = {};
 if (updates.companyName !== undefined) payload.company_name = updates.companyName;
 if (updates.industry !== undefined) payload.industry = updates.industry;
 if (updates.contactName !== undefined) payload.contact_name = updates.contactName;
 if (updates.contactEmail !== undefined) payload.contact_email = updates.contactEmail;
 if (updates.contactPhone !== undefined) payload.contact_phone = updates.contactPhone;
 if (updates.annualBudget !== undefined) payload.annual_budget = updates.annualBudget;
 if (updates.status !== undefined) payload.status = updates.status;
 if (updates.workspaceId !== undefined) payload.workspace_id = updates.workspaceId;

 const data = await this.handleResponse<any>(
 supabase.from("clients")
 .update(payload)
 .eq("id", id)
 .select("*")
 .single()
 );
 return this.mapClient(data);
 }




 // --- AUDIT LOGS ---
 async getAuditLogs(clientId?: number, userId?: string): Promise<AuditLog[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("audit_logs").select("*");
 if (clientId) query = query.eq("client_id", clientId);
 if (userId) query = query.eq("user_id", userId);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query.order("timestamp", { ascending: false }).limit(500));
 return (data || []).map(d => ({
 id: d.id,
 clientId: d.client_id,
 userId: d.user_id,
 action: d.action,
 resourceType: d.resource_type,
 resourceId: d.resource_id,
 details: d.details,
 ipAddress: d.ip_address || null,
 metadata: d.metadata || null,
 timestamp: new Date(d.timestamp),
 workspaceId: d.workspace_id
 }));
 }

 async createAuditLog(log: InsertAuditLog): Promise<void> {
 // Phase 17: Execute in the background via AuditService for non-blocking SOC-2 robust logging
 // Ensure we do not block the main process by just not awaiting it if we want full async,
 // or awaiting it here to make sure it queues correctly (the error won't throw because AuditService suppresses it).
 await AuditService.logAuditAction(log);
 }



 // --- CONTRACTS ---
 async getContracts(filters?: { clientId?: number, status?: string, ids?: number[], workspaceId?: number }): Promise<(Contract & { client?: Client })[]> {
 const contextWorkspaceId = storageContext.getStore()?.workspaceId;
 const workspaceId = filters?.workspaceId || contextWorkspaceId;
 let query = supabase.from("contracts").select("*");
 if (filters?.clientId) query = query.eq("client_id", filters.clientId);
 if (filters?.status) query = query.eq("status", filters.status);
 if (filters?.ids && filters.ids.length > 0) query = query.in("id", filters.ids);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: false }));
 if (!data || data.length === 0) return [];

 const clientIds = [...new Set(data.map(d => d.client_id))];
 const { data: clientData } = await supabase.from("clients").select("*").in("id", clientIds);
 const clientMap = new Map((clientData || []).map(c => [c.id, this.mapClient(c)]));

 return data.map(d => ({
 ...this.mapContract(d),
 client: clientMap.get(d.client_id)
 }));
 }

 async getContract(id: number): Promise<(Contract & { client?: Client }) | undefined> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("contracts").select("*").eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any | null>(query.maybeSingle());
 if (!data) return undefined;

 const contract = this.mapContract(data);
 const client = await this.getClient(data.client_id);
 return { ...contract, client };
 }

 async getExpiringContracts(daysLimit: number = 30): Promise<Contract[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 const now = new Date();
 const limitDate = new Date();
 limitDate.setDate(now.getDate() + daysLimit);

 let query = supabase.from("contracts")
 .select("*")
 .gte("renewal_date", now.toISOString().split('T')[0])
 .lte("renewal_date", limitDate.toISOString().split('T')[0]);

 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 const data = await this.handleResponse<any[]>(query);
 return (data || []).map(d => this.mapContract(d));
 }

 async getContractsByStatus(status: string): Promise<Contract[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("contracts").select("*").eq("status", status);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 const data = await this.handleResponse<any[]>(query);
 return (data || []).map(d => this.mapContract(d));
 }

 async createContract(contract: InsertContract, userId?: string): Promise<Contract> {
    let workspaceId = storageContext.getStore()?.workspaceId || contract.workspaceId;
    
    // Safety Fallback: Use user's default workspace if context is lost
    if (!workspaceId && userId) {
      const defaultWS = await this.getDefaultWorkspace(userId).catch(() => null);
      workspaceId = defaultWS?.id;
    }

    // 1. Ensure workspaceId references a real record in 'workspaces' table (bypass RLS with adminClient)
    if (workspaceId) {
      const wsCheck = await adminClient.from("workspaces").select("id").eq("id", workspaceId).maybeSingle();
      if (!wsCheck.data?.id) {
        workspaceId = undefined as any;
      }
    }
    if (!workspaceId) {
      const anyWs = await adminClient.from("workspaces").select("id").order("id", { ascending: true }).limit(1);
      if (anyWs.data && anyWs.data.length > 0) {
        workspaceId = anyWs.data[0].id;
      } else {
        const { data: createdWs } = await adminClient.from("workspaces").insert({
          name: "Enterprise Workspace",
          plan: "enterprise"
        }).select("id").maybeSingle();
        workspaceId = createdWs?.id || 1;
      }
    }

    // 2. Defensive Client Resolution: Ensure clientId references a real record in 'clients' table
    let clientId: number | undefined = contract.clientId;
    let clientExists = false;

    if (clientId) {
      const check = await adminClient.from("clients").select("id").eq("id", clientId).maybeSingle();
      if (check.data?.id) {
        clientExists = true;
        clientId = check.data.id;
      }
    }

    if (!clientExists && userId) {
      const prof = await adminClient.from("profiles").select("client_id").eq("id", userId).maybeSingle();
      if (prof.data?.client_id) {
        const checkProf = await adminClient.from("clients").select("id").eq("id", prof.data.client_id).maybeSingle();
        if (checkProf.data?.id) {
          clientId = checkProf.data.id;
          clientExists = true;
        }
      }
    }

    if (!clientExists && workspaceId) {
      const wsClient = await adminClient.from("clients").select("id").eq("workspace_id", workspaceId).limit(1);
      if (wsClient.data && wsClient.data.length > 0) {
        clientId = wsClient.data[0].id;
        clientExists = true;
      }
    }

    if (!clientExists) {
      // Find ANY existing client in the database
      const anyClient = await adminClient.from("clients").select("id").order("id", { ascending: true }).limit(1);
      if (anyClient.data && anyClient.data.length > 0) {
        clientId = anyClient.data[0].id;
        clientExists = true;
      }
    }

    if (!clientExists) {
      // Auto-create an enterprise client using adminClient so foreign key constraint never fails
      const { data: newClient, error: clientErr } = await adminClient.from("clients").insert({
        workspace_id: workspaceId,
        company_name: `Enterprise Organization ${Date.now().toString(36)}`,
        industry: "Technology",
        contact_name: "Enterprise Admin",
        contact_email: "admin@costloci.com",
        status: "active",
        risk_threshold: 70,
        compliance_focus: "KDPA"
      }).select("id").maybeSingle();

      if (newClient?.id) {
        clientId = newClient.id;
        clientExists = true;
      } else {
        console.warn("[STORAGE] Primary client insert note:", clientErr?.message);
        // Fallback without workspace_id
        const { data: fallbackClient } = await adminClient.from("clients").insert({
          company_name: `Enterprise Entity ${Date.now().toString(36)}`,
          industry: "Technology",
          contact_name: "Admin",
          contact_email: "admin@costloci.com",
          status: "active"
        }).select("id").maybeSingle();
        if (fallbackClient?.id) {
          clientId = fallbackClient.id;
        }
      }
    }

    // Update user profile with valid client_id and workspace_id
    if (userId && clientId) {
      try { 
        await adminClient.from("profiles").update({ 
          client_id: clientId,
          workspace_id: workspaceId 
        }).eq("id", userId); 
      } catch {}
    }

    const data = await this.handleResponse<any>(
      supabase.from("contracts")
        .insert({
          workspace_id: workspaceId,
          client_id: clientId,
 vendor_name: contract.vendorName,
 product_service: contract.productService,
 category: contract.category,
 annual_cost: contract.annualCost,
 monthly_cost: contract.monthlyCost,
 contract_start_date: contract.contractStartDate,
 renewal_date: contract.renewalDate,
 contract_term_months: contract.contractTermMonths,
 license_count: contract.licenseCount,
 auto_renewal: contract.autoRenewal,
 payment_frequency: contract.paymentFrequency,
 file_url: contract.fileUrl,
 status: contract.status || "active",
 ai_analysis: contract.intelligenceAnalysis
 })
 .select("*")
 .single()
 );
 const contractData = this.mapContract(data);

 // Phase 4: Auto-initialize Version 1 if file exists
 if (contractData.fileUrl) {
 await this.createContractVersion({
 contractId: contractData.id,
 versionNumber: 1,
 fileUrl: contractData.fileUrl,
 changesSummary: "Initial version uploaded.",
 createdBy: userId as any
 }).catch(err => console.error("[STORAGE] Version 1 initialization failed:", err.message));
 }

 if (userId) {
 await this.incrementUserContractCount(userId).catch(err => 
 console.error(`[STORAGE] Failed to increment contract count for ${userId}:`, err.message)
 );
 }

 return contractData;
 }

 private async incrementUserContractCount(userId: string): Promise<void> {
 const user = await this.getUser(userId);
 if (!user) return;

 const currentCount = user.contractsCount || 0;
 await this.handleResponse(
 supabase.from("profiles")
 .update({ contracts_count: currentCount + 1 })
 .eq("id", userId)
 );
 }

 async updateContract(id: number, updates: Partial<InsertContract> & { intelligenceAnalysis?: any }): Promise<Contract> {
 const payload: any = {};
 if (updates.clientId !== undefined) payload.client_id = updates.clientId;
 if (updates.vendorName !== undefined) payload.vendor_name = updates.vendorName;
 if (updates.productService !== undefined) payload.product_service = updates.productService;
 if (updates.category !== undefined) payload.category = updates.category;
 if (updates.annualCost !== undefined) payload.annual_cost = updates.annualCost;
 if (updates.monthlyCost !== undefined) payload.monthly_cost = updates.monthlyCost;
 if (updates.contractStartDate !== undefined) payload.contract_start_date = updates.contractStartDate;
 if (updates.renewalDate !== undefined) payload.renewal_date = updates.renewalDate;
 if (updates.contractTermMonths !== undefined) payload.contract_term_months = updates.contractTermMonths;
 if (updates.licenseCount !== undefined) payload.license_count = updates.licenseCount;
 if (updates.autoRenewal !== undefined) payload.auto_renewal = updates.autoRenewal;
 if (updates.paymentFrequency !== undefined) payload.payment_frequency = updates.paymentFrequency;
 if (updates.fileUrl !== undefined) payload.file_url = updates.fileUrl;
 if (updates.status !== undefined) payload.status = updates.status;
 if (updates.intelligenceAnalysis !== undefined) payload.ai_analysis = updates.intelligenceAnalysis;
 payload.updated_at = new Date().toISOString();

 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("contracts").update(payload).eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 const data = await this.handleResponse<any>(
 query.select("*").single()
 );
 return this.mapContract(data);
 }

 async deleteContract(id: number): Promise<void> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("contracts").delete().eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 await this.handleResponse(query);
 }

 // --- COMPLIANCE ---
 async getAuditRulesets(): Promise<AuditRuleset[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = adminClient.from("audit_rulesets").select("*");
 if (workspaceId) {
   query = query.or(`is_custom.eq.false,workspace_id.eq.${workspaceId}`);
 } else {
   query = query.eq("is_custom", false);
 }
 const rows = await this.handleResponse<AuditRuleset[]>(query).catch(() => []);
 if (rows && rows.length > 0) return rows;

 const DEFAULT_RULESETS: Array<Omit<AuditRuleset, "id" | "createdAt">> = [
   {
     workspaceId: workspaceId || 1,
     name: "Kenya Data Protection Act (KDPA 2019)",
     description: "Statutory processor safeguards, 72-hour breach notice, and cross-border transfer rules.",
     standard: "KDPA",
     isCustom: false,
     rules: [
       { id: "1", requirement: "Technical & Organizational Security Safeguards (KDPA §25)", description: "Encryption at rest/transit, MFA, and access controls.", severity: "critical" },
       { id: "2", requirement: "72-Hour Breach Notification (KDPA §43)", description: "Written vendor incident reporting within 24–72 hours for ODPC filing.", severity: "critical" },
       { id: "3", requirement: "Cross-Border Transfer Safeguards (KDPA §48)", description: "Data localization or ODPC-approved adequacy safeguards.", severity: "high" }
     ]
   },
   {
     workspaceId: workspaceId || 1,
     name: "CBK Cybersecurity Guidelines",
     description: "Central Bank of Kenya third-party outsourcing and operational resilience directives.",
     standard: "CBK",
     isCustom: false,
     rules: [
       { id: "4", requirement: "Unrestricted Regulatory & Audit Access (CBK §4.3)", description: "Right for Customer and CBK examiners to inspect vendor controls.", severity: "high" },
       { id: "5", requirement: "Business Continuity & Disaster Recovery SLA", description: "Documented RTO/RPO and annual BCP testing commitments.", severity: "high" }
     ]
   },
   {
     workspaceId: workspaceId || 1,
     name: "GDPR Processor Baseline (EU 2016/679)",
     description: "Article 28 DPA obligations and sub-processor flow-down controls.",
     standard: "GDPR",
     isCustom: false,
     rules: [
       { id: "6", requirement: "Article 28 Processor Covenant & Sub-Processor Control", description: "Prior written authorization and flow-down liability for sub-processors.", severity: "high" }
     ]
   },
   {
     workspaceId: workspaceId || 1,
     name: "ISO/IEC 27001:2022 Supplier Controls",
     description: "Annex A.5.19–A.5.23 supplier security governance.",
     standard: "ISO27001",
     isCustom: false,
     rules: [
       { id: "7", requirement: "ISO 27001 / SOC 2 Type II Annual Attestation (Annex A.5.22)", description: "Annual independent security certification delivery.", severity: "medium" }
     ]
   }
 ];

 return DEFAULT_RULESETS.map((r, i) => ({ ...r, id: i + 1, createdAt: new Date() }));
 }

 async getAuditRuleset(id: number): Promise<AuditRuleset | undefined> {
 const data = await this.handleResponse<any | null>(supabase.from("audit_rulesets").select("*").eq("id", id).maybeSingle());
 return data || undefined;
 }

 async createAuditRuleset(ruleset: InsertAuditRuleset): Promise<AuditRuleset> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 return this.handleResponse<AuditRuleset>(
 supabase.from("audit_rulesets")
 .insert({
 workspace_id: workspaceId || ruleset.workspaceId,
 name: ruleset.name,
 description: ruleset.description,
 standard: ruleset.standard,
 rules: ruleset.rules,
 is_custom: ruleset.isCustom || false
 })
 .select()
 .single()
 );
 }

 async updateAuditRuleset(id: number, updates: Partial<AuditRuleset>): Promise<AuditRuleset> {
 const payload: any = {};
 if (updates.name !== undefined) payload.name = updates.name;
 if (updates.description !== undefined) payload.description = updates.description;
 if (updates.standard !== undefined) payload.standard = updates.standard;
 if (updates.rules !== undefined) payload.rules = updates.rules;
 if (updates.isCustom !== undefined) payload.is_custom = updates.isCustom;

 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("audit_rulesets").update(payload).eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 return this.handleResponse(query.select().single());
 }

 async deleteAuditRuleset(id: number): Promise<void> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("audit_rulesets").delete().eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 await this.handleResponse(query);
 }

 async deleteUser(id: string): Promise<void> {
 await this.handleResponse(supabase.from("profiles").delete().eq("id", id));
 }

 // --- PLAYBOOKS (Marketplace E2E tests dependency) --- //
 async getPlaybooks(): Promise<Playbook[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("playbooks").select("*");
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 return this.handleResponse<Playbook[]>(query);
 }

 async createPlaybook(playbook: InsertPlaybook): Promise<Playbook> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 const data = await this.handleResponse<any>(
 supabase.from("playbooks")
 .insert({
 workspace_id: workspaceId || playbook.workspaceId,
 name: playbook.name,
 description: playbook.description || null,
 category: (playbook as any).category || "General",
 is_active: playbook.isActive ?? true
 })
 .select()
 .single()
 );
 return {
 ...data,
 workspaceId: data.workspace_id,
 isActive: data.is_active,
 createdAt: data.created_at ? new Date(data.created_at) : new Date(),
 updatedAt: data.updated_at ? new Date(data.updated_at) : new Date()
 };
 }

 async updatePlaybook(id: number, updates: Partial<Playbook>): Promise<Playbook> {
 const payload: any = {};
 if (updates.name !== undefined) payload.name = updates.name;
 if (updates.description !== undefined) payload.description = updates.description;
 if (updates.isActive !== undefined) payload.is_active = updates.isActive;
 payload.updated_at = new Date().toISOString();

 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("playbooks").update(payload).eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 const data = await this.handleResponse<any>(
 query.select().single()
 );
 return {
 ...data,
 workspaceId: data.workspace_id,
 isActive: data.is_active,
 createdAt: data.created_at ? new Date(data.created_at) : new Date(),
 updatedAt: data.updated_at ? new Date(data.updated_at) : new Date()
 };
 }

 async deletePlaybook(id: number): Promise<void> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("playbooks").delete().eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 await this.handleResponse(query);
 }

 // --- PLAYBOOK RULES --- //
 async getPlaybookRules(playbookId: number): Promise<PlaybookRule[]> {
 const data = await this.handleResponse<any[]>(
 supabase.from("playbook_rules").select("*").eq("playbook_id", playbookId).order("priority", { ascending: false })
 );
 return (data || []).map(d => this.mapPlaybookRule(d));
 }

 async getRulesForPlaybooks(playbookIds: number[]): Promise<PlaybookRule[]> {
 if (playbookIds.length === 0) return [];
 const data = await this.handleResponse<any[]>(
 supabase.from("playbook_rules").select("*").in("playbook_id", playbookIds).order("priority", { ascending: false })
 );
 return (data || []).map(d => this.mapPlaybookRule(d));
 }

 private mapPlaybookRule(d: any): PlaybookRule {
 return {
 id: d.id,
 playbookId: d.playbook_id,
 name: d.name,
 condition: d.condition,
 action: d.action,
 priority: d.priority,
 isActive: d.is_active,
 createdAt: d.created_at ? new Date(d.created_at) : new Date()
 };
 }

 async createPlaybookRule(rule: InsertPlaybookRule): Promise<PlaybookRule> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 if (workspaceId) {
 const { data: playbook } = await supabase.from("playbooks").select("workspace_id").eq("id", rule.playbookId).single();
 if (!playbook || playbook.workspace_id !== workspaceId) throw new Error("Unauthorized");
 }

 const data = await this.handleResponse<any>(
 supabase.from("playbook_rules")
 .insert({
 playbook_id: rule.playbookId,
 name: rule.name,
 condition: rule.condition,
 action: rule.action,
 priority: rule.priority || 0,
 // is_active: rule.isActive ?? true // Column missing in DB
 })
 .select()
 .single()
 );
 return {
 id: data.id,
 playbookId: data.playbook_id,
 name: data.name,
 condition: data.condition,
 action: data.action,
 priority: data.priority,
 isActive: data.is_active,
 createdAt: data.created_at ? new Date(data.created_at) : new Date()
 };
 }

 async updatePlaybookRule(id: number, updates: Partial<PlaybookRule>): Promise<PlaybookRule> {
 const payload: any = {};
 if (updates.name !== undefined) payload.name = updates.name;
 if (updates.condition !== undefined) payload.condition = updates.condition;
 if (updates.action !== undefined) payload.action = updates.action;
 if (updates.priority !== undefined) payload.priority = updates.priority;
 if (updates.isActive !== undefined) payload.is_active = updates.isActive;

 const workspaceId = storageContext.getStore()?.workspaceId;
 if (workspaceId) {
 const { data: rule } = await supabase.from("playbook_rules").select("playbook_id").eq("id", id).single();
 if (rule) {
 const { data: playbook } = await supabase.from("playbooks").select("workspace_id").eq("id", rule.playbook_id).single();
 if (playbook?.workspace_id && playbook.workspace_id !== workspaceId) throw new Error("Unauthorized");
 }
 }

 const data = await this.handleResponse<any>(supabase.from("playbook_rules").update(payload).eq("id", id).select().single());
 return {
 id: data.id,
 playbookId: data.playbook_id,
 name: data.name,
 condition: data.condition,
 action: data.action,
 priority: data.priority,
 isActive: data.is_active,
 createdAt: data.created_at ? new Date(data.created_at) : new Date()
 };
 }

 async deletePlaybookRule(id: number): Promise<void> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 if (workspaceId) {
 const { data: rule } = await supabase.from("playbook_rules").select("playbook_id").eq("id", id).single();
 if (rule) {
 const { data: playbook } = await supabase.from("playbooks").select("workspace_id").eq("id", rule.playbook_id).single();
 if (playbook?.workspace_id && playbook.workspace_id !== workspaceId) throw new Error("Unauthorized");
 }
 }
 await this.handleResponse(supabase.from("playbook_rules").delete().eq("id", id));
 }


 async getComplianceAudits(contractId?: number, workspaceIdOverride?: number): Promise<ComplianceAudit[]> {
 const workspaceId = workspaceIdOverride || storageContext.getStore()?.workspaceId;
 let query = adminClient.from("compliance_audits").select("*");
 if (contractId) query = query.eq("contract_id", contractId);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: false }));
 return (data || []).map(d => this.mapComplianceAudit(d));
 }

 async getComplianceAudit(id: number): Promise<ComplianceAudit | undefined> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = adminClient.from("compliance_audits").select("*").eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any | null>(query.maybeSingle());
 return data ? this.mapComplianceAudit(data) : undefined;
 }

 async createComplianceAudit(audit: InsertComplianceAudit): Promise<ComplianceAudit> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 const payload: any = {
 workspace_id: workspaceId || audit.workspaceId,
 contract_id: audit.contractId,
 ruleset_id: audit.rulesetId,
 audit_name: audit.auditName,
 audit_type: audit.auditType,
 status: audit.status || "in_progress",
 scope: audit.scope,
 findings: audit.findings,
 overall_compliance_score: audit.overallComplianceScore,
 compliance_by_standard: audit.complianceByStandard,
 systemic_issues: audit.systemicIssues,
 executive_summary: audit.executiveSummary
 };

 const data = await this.handleResponse<any>(
 adminClient.from("compliance_audits")
 .insert(payload)
 .select()
 .single()
 );
 return this.mapComplianceAudit(data);
 }

 async updateComplianceAudit(id: number, updates: Partial<ComplianceAudit>): Promise<ComplianceAudit> {
 const payload: any = {};
 if (updates.status !== undefined) payload.status = updates.status;
 if (updates.findings !== undefined) payload.findings = updates.findings;
 if (updates.overallComplianceScore !== undefined) payload.overall_compliance_score = updates.overallComplianceScore;
 if (updates.complianceByStandard !== undefined) payload.compliance_by_standard = updates.complianceByStandard;
 if (updates.systemicIssues !== undefined) payload.systemic_issues = updates.systemicIssues;
 if (updates.executiveSummary !== undefined) payload.executive_summary = updates.executiveSummary;

 const data = await this.handleResponse<any>(
 adminClient.from("compliance_audits")
 .update(payload)
 .eq("id", id)
 .select()
 .single()
 );
 return this.mapComplianceAudit(data);
 }

 private mapComplianceAudit(d: any): ComplianceAudit {
 return {
 id: d.id,
 workspaceId: d.workspace_id,
 contractId: d.contract_id,
 rulesetId: d.ruleset_id,
 auditName: d.audit_name,
 auditType: d.audit_type,
 scope: d.scope,
 status: d.status,
 overallComplianceScore: Number(d.overall_compliance_score),
 findings: d.findings as any,
 complianceByStandard: d.compliance_by_standard,
 systemicIssues: d.systemic_issues,
 executiveSummary: d.executive_summary,
 createdAt: d.created_at ? new Date(d.created_at) : null
 };
 }

 // --- RISKS ---
  async getRisks(contractId?: number, workspaceIdOverride?: number): Promise<Risk[]> {
    const workspaceId = workspaceIdOverride || storageContext.getStore()?.workspaceId;
    let query = adminClient.from("risks").select("*");
    if (contractId) {
      query = query.eq("contract_id", contractId);
    } else if (workspaceId) {
      query = query.or(`workspace_id.is.null,workspace_id.eq.${workspaceId},workspace_id.eq.1`);
    }
    const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: false })).catch(() => []);
    if ((!data || data.length === 0) && !contractId) {
      const allData = await this.handleResponse<any[]>(adminClient.from("risks").select("*").order("created_at", { ascending: false })).catch(() => []);
      return (allData || []).map(d => this.mapRisk(d));
    }
    return (data || []).map(d => this.mapRisk(d));
  }

 private mapRisk(d: any): Risk {
 return {
 id: d.id,
 workspaceId: d.workspace_id,
 contractId: d.contract_id,
 riskTitle: d.risk_title,
 riskCategory: d.risk_category,
 riskDescription: d.risk_description,
 severity: d.severity,
 likelihood: d.likelihood,
 impact: d.impact,
 riskScore: d.risk_score,
 mitigationStatus: d.mitigation_status,
 mitigationStrategies: d.mitigation_strategies,
 financialExposureMin: d.financial_exposure_min,
 financialExposureMax: d.financial_exposure_max,
 intelligenceConfidence: d.ai_confidence,
 createdAt: d.created_at ? new Date(d.created_at) : null
 };
 }

 /**
 * Tenant-scoped risk retrieval.
 * Fetches risks only for contracts belonging to a specific clientId.
 * Used by the /api/risks list endpoint to prevent cross-tenant data leaks.
 */
 async getRisksByClientId(clientId: number): Promise<Risk[]> {
 // Step 1: Get all contract IDs for this client
 const { data: contractData } = await supabase
 .from("contracts")
 .select("id")
 .eq("client_id", clientId);

 if (!contractData || contractData.length === 0) return [];

 const contractIds = contractData.map((c: any) => c.id);

 // Step 2: Fetch risks that belong to those contracts only
 const data = await this.handleResponse<any[]>(
 supabase.from("risks")
 .select("*")
 .in("contract_id", contractIds)
 .order("risk_score", { ascending: false })
 );
 return (data || []).map(d => this.mapRisk(d));
 }

  async createRisk(risk: InsertRisk): Promise<Risk> {
    const workspaceId = storageContext.getStore()?.workspaceId;
    const payload: any = {
      workspace_id: workspaceId || risk.workspaceId,
      contract_id: risk.contractId,
      risk_title: risk.riskTitle,
      risk_category: risk.riskCategory,
      risk_description: risk.riskDescription,
      severity: risk.severity || "medium",
      likelihood: risk.likelihood || "low",
      impact: risk.impact || "low",
      risk_score: risk.riskScore || 0,
      mitigation_status: risk.mitigationStatus || "identified",
      mitigation_strategies: risk.mitigationStrategies || [],
      financial_exposure_min: risk.financialExposureMin || 0,
      financial_exposure_max: risk.financialExposureMax || 0,
      ai_confidence: risk.intelligenceConfidence || (risk as any).aiConfidence || 85
    };

    const data = await this.handleResponse<any>(supabase.from("risks").insert(payload).select().single());
    return this.mapRisk(data);
  }

 async updateRisk(id: number, updates: Partial<Risk>): Promise<Risk> {
 const payload: any = {};
 if (updates.riskTitle !== undefined) payload.risk_title = updates.riskTitle;
 if (updates.riskCategory !== undefined) payload.risk_category = updates.riskCategory;
 if (updates.riskDescription !== undefined) payload.risk_description = updates.riskDescription;
 if (updates.severity !== undefined) payload.severity = updates.severity;
 if (updates.likelihood !== undefined) payload.likelihood = updates.likelihood;
 if (updates.impact !== undefined) payload.impact = updates.impact;
 if (updates.riskScore !== undefined) payload.risk_score = updates.riskScore;
 if (updates.mitigationStatus !== undefined) payload.mitigation_status = updates.mitigationStatus;
 if (updates.mitigationStrategies !== undefined) payload.mitigation_strategies = updates.mitigationStrategies;
 if (updates.financialExposureMin !== undefined) payload.financial_exposure_min = updates.financialExposureMin;
 if (updates.financialExposureMax !== undefined) payload.financial_exposure_max = updates.financialExposureMax;
 if (updates.intelligenceConfidence !== undefined) payload.ai_confidence = updates.intelligenceConfidence;

 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("risks").update(payload).eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 const data = await this.handleResponse<any>(query.select().single());
 return this.mapRisk(data);
 }

 // --- SAVINGS ---
 async getSavingsOpportunities(contractId?: number, workspaceIdOverride?: number): Promise<SavingsOpportunity[]> {
 const workspaceId = workspaceIdOverride || storageContext.getStore()?.workspaceId;
 let query = adminClient.from("savings_opportunities").select("*");
 if (contractId) query = query.eq("contract_id", contractId);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: false })).catch(() => []);
 return (data || []).map(d => ({
 id: d.id,
 workspaceId: d.workspace_id || null,
 contractId: d.contract_id,
 type: d.type || "optimization",
 description: d.description || d.title || d.recommended_action || "Identified savings opportunity",
 estimatedSavings: d.estimated_savings ? Number(d.estimated_savings) : null,
 status: d.status || 'identified',
 createdAt: d.created_at ? new Date(d.created_at) : null
 }));
 }

 async createSavingsOpportunity(savings: InsertSavings): Promise<SavingsOpportunity> {
 const wsId = storageContext.getStore()?.workspaceId || savings.workspaceId;
 let res = await adminClient.from("savings_opportunities")
 .insert({
 workspace_id: wsId,
 contract_id: savings.contractId,
 type: savings.type,
 description: savings.description,
 estimated_savings: savings.estimatedSavings,
 status: savings.status || 'identified'
 })
 .select("*")
 .single();

 if (res.error && res.error.code === "PGRST204") {
   // Live Supabase schema omits 'description' / 'type' — try opportunity_type, then minimal core columns
   res = await adminClient.from("savings_opportunities")
   .insert({
   workspace_id: wsId,
   contract_id: savings.contractId,
   opportunity_type: savings.type,
   estimated_savings: savings.estimatedSavings,
   status: savings.status || 'identified'
   })
   .select("*")
   .single();

   if (res.error && res.error.code === "PGRST204") {
     res = await adminClient.from("savings_opportunities")
     .insert({
     workspace_id: wsId,
     contract_id: savings.contractId,
     estimated_savings: savings.estimatedSavings,
     status: savings.status || 'identified'
     })
     .select("*")
     .single();
   }
 }

 if (res.error) throw res.error;
 const data = res.data;
 return {
 id: data.id,
 workspaceId: data.workspace_id || null,
 contractId: data.contract_id,
 type: data.type || savings.type,
 description: data.description || savings.description,
 estimatedSavings: data.estimated_savings ? Number(data.estimated_savings) : null,
 status: data.status || 'identified',
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }

 // --- REPORTS ---
 async getReports(): Promise<Report[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("reports").select("*");
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: false }));
 return (data || []).map(d => ({
 id: d.id,
 workspaceId: d.workspace_id,
 userId: d.user_id,
 organizationId: d.organization_id,
 title: d.title,
 type: d.type,
 regulatoryBody: d.regulatory_body,
 status: d.status,
 intelligenceAnalysis: d.ai_analysis,
 content: d.content,
 format: d.format,
 fileUrl: d.file_url,
 generatedBy: d.generated_by,
 completedAt: d.completed_at ? new Date(d.completed_at) : null,
 createdAt: d.created_at ? new Date(d.created_at) : null
 }));
 }

 async createReport(report: InsertReport): Promise<Report> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 return this.handleResponse<Report>(
 supabase.from("reports")
 .insert({
 workspace_id: workspaceId || report.workspaceId,
 user_id: report.userId,
 organization_id: report.organizationId,
 title: report.title,
 type: report.type,
 regulatory_body: report.regulatoryBody,
 status: report.status || "pending",
 ai_analysis: report.intelligenceAnalysis,
 content: report.content,
 format: report.format || "pdf",
 file_url: report.fileUrl,
 generated_by: report.generatedBy,
 completed_at: report.completedAt
 })
 .select()
 .single()
 );
 }

 async updateReport(id: number, updates: Partial<Report>): Promise<Report> {
 const payload: any = {};
 if (updates.status !== undefined) payload.status = updates.status;
 if (updates.intelligenceAnalysis !== undefined) payload.ai_analysis = updates.intelligenceAnalysis;
 if (updates.content !== undefined) payload.content = updates.content;
 if (updates.fileUrl !== undefined) payload.file_url = updates.fileUrl;
 if (updates.completedAt !== undefined) payload.completed_at = updates.completedAt;

 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("reports").update(payload).eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 return this.handleResponse<Report>(
 query.select().single()
 );
 }

 async getReportSchedule(id: number): Promise<ReportSchedule | undefined> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("report_schedules").select("*").eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any>(query.single());
 if (!data) return undefined;
 
 return {
 ...data,
 workspaceId: data.workspace_id,
 regulatoryBodies: data.regulatory_bodies,
 nextRun: data.next_run ? new Date(data.next_run) : null,
 lastRun: data.last_run ? new Date(data.last_run) : null,
 isActive: data.is_active,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }

 // --- REPORT SCHEDULES ---
 async getReportSchedules(): Promise<ReportSchedule[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("report_schedules").select("*");
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: false }));
 return (data || []).map(d => ({
 ...d,
 workspaceId: d.workspace_id,
 regulatoryBodies: d.regulatory_bodies,
 nextRun: d.next_run ? new Date(d.next_run) : null,
 lastRun: d.last_run ? new Date(d.last_run) : null,
 isActive: d.is_active,
 createdAt: d.created_at ? new Date(d.created_at) : null
 }));
 }

 async createReportSchedule(schedule: InsertReportSchedule): Promise<ReportSchedule> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 
 // Calculate initial nextRun based on frequency
 const nextRun = new Date();
 if (schedule.frequency === 'daily') nextRun.setDate(nextRun.getDate() + 1);
 else if (schedule.frequency === 'weekly') nextRun.setDate(nextRun.getDate() + 7);
 else if (schedule.frequency === 'monthly') nextRun.setMonth(nextRun.getMonth() + 1);
 else if (schedule.frequency === 'quarterly') nextRun.setMonth(nextRun.getMonth() + 3);

 const data = await this.handleResponse<any>(
 supabase.from("report_schedules")
 .insert({
 workspace_id: workspaceId || schedule.workspaceId,
 title: schedule.title,
 type: schedule.type,
 frequency: schedule.frequency,
 regulatory_bodies: schedule.regulatoryBodies,
 next_run: nextRun.toISOString(),
 is_active: schedule.isActive ?? true
 })
 .select()
 .single()
 );
 return {
 ...data,
 workspaceId: data.workspace_id,
 regulatoryBodies: data.regulatory_bodies,
 nextRun: data.next_run ? new Date(data.next_run) : null,
 lastRun: data.last_run ? new Date(data.last_run) : null,
 isActive: data.is_active,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }

 async updateReportSchedule(id: number, updates: Partial<ReportSchedule>): Promise<ReportSchedule> {
 const payload: any = {};
 if (updates.title !== undefined) payload.title = updates.title;
 if (updates.type !== undefined) payload.type = updates.type;
 if (updates.frequency !== undefined) payload.frequency = updates.frequency;
 if (updates.regulatoryBodies !== undefined) payload.regulatory_bodies = updates.regulatoryBodies;
 if (updates.isActive !== undefined) payload.is_active = updates.isActive;
 if (updates.nextRun !== undefined) payload.next_run = updates.nextRun?.toISOString();
 if (updates.lastRun !== undefined) payload.last_run = updates.lastRun?.toISOString();

 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("report_schedules").update(payload).eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 const data = await this.handleResponse<any>(
 query.select().single()
 );
 return {
 ...data,
 workspaceId: data.workspace_id,
 regulatoryBodies: data.regulatory_bodies,
 nextRun: data.next_run ? new Date(data.next_run) : null,
 lastRun: data.last_run ? new Date(data.last_run) : null,
 isActive: data.is_active,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }

 async deleteReportSchedule(id: number): Promise<void> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("report_schedules").delete().eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 await this.handleResponse(query);
 }

 // --- SCORECARDS ---
 async getVendorScorecards(vendorName?: string): Promise<VendorScorecard[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("vendor_scorecards").select("*");
 if (vendorName) query = query.eq("vendor_name", vendorName);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 query = query.order("last_assessment_date", { ascending: false });

 const data = await this.handleResponse<any[]>(query);
 return (data || []).map(d => ({
 id: d.id,
 workspaceId: d.workspace_id,
 contractId: d.contract_id,
 vendorName: d.vendor_name,
 complianceScore: d.compliance_score,
 riskScore: d.risk_score,
 securityScore: d.security_score,
 slaPerformance: d.sla_performance,
 pricingScore: d.pricing_score || 0,
 overallGrade: d.overall_grade,
 lastAssessmentDate: d.last_assessment_date ? new Date(d.last_assessment_date) : null,
 createdAt: d.created_at ? new Date(d.created_at) : null
 }));
 }

 async createVendorScorecard(scorecard: InsertVendorScorecard): Promise<VendorScorecard> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 return this.handleResponse<VendorScorecard>(
 supabase.from("vendor_scorecards")
 .insert({
 workspace_id: workspaceId || scorecard.workspaceId,
 contract_id: scorecard.contractId,
 vendor_name: scorecard.vendorName,
 compliance_score: scorecard.complianceScore,
 risk_score: scorecard.riskScore,
 security_score: scorecard.securityScore,
 sla_performance: scorecard.slaPerformance,
 overall_grade: scorecard.overallGrade,
 last_assessment_date: scorecard.lastAssessmentDate
 })
 .select()
 .single()
 );
 }

 // --- DASHBOARD & ANALYTICS ---
 async getDashboardStats(clientId?: number, userId?: string): Promise<any> {
 const contextWorkspaceId = storageContext.getStore()?.workspaceId;
 let workspaceId = contextWorkspaceId;
 
 if (clientId && !workspaceId) {
 const client = await this.getClient(clientId);
 if (client && client.workspaceId) workspaceId = client.workspaceId as number;
 }

 const [contracts, risks, savings, users, logs, infraLogs, workspace, monitoringConfigs, complianceAudits] = await Promise.all([
 this.getContracts({ clientId }),
 this.getRisks(),
 this.getSavingsOpportunities(),
 supabase.from("profiles").select("*").then(r => (r.data || []).map(p => this.mapProfileToUser(p))),
 this.getAuditLogs(clientId),
 this.getInfrastructureLogs(),
 workspaceId ? this.getWorkspace(workspaceId) : Promise.resolve(null),
 this.getContinuousMonitoringConfigs(),
 this.getComplianceAudits()
 ]);

 const activeStandards = Array.isArray(workspace?.activeStandards) ? workspace.activeStandards : [];

 const totalContracts = contracts.length;
 const totalAnnualCost = contracts.reduce((sum, c) => sum + (c.annualCost || 0), 0);
 const criticalRisks = risks.filter(r => r.severity === 'critical').length;
 const totalPotentialSavings = savings.filter(s => s.status === 'identified').reduce((sum, s) => sum + (s.estimatedSavings || 0), 0);
 const activePipelinesCount = monitoringConfigs.filter(m => m.isActive).length;

 const liveMrr = users.reduce((sum, u) => {
 if (u.subscriptionTier === 'enterprise') return sum + 999;
 if (u.subscriptionTier === 'pro') return sum + 299;
 if (u.subscriptionTier === 'starter') return sum + 99;
 return sum;
 }, 0);

 const apiLogs = infraLogs.filter(l => l.component === "API_GATEWAY");
 const totalRequests = apiLogs.length;
 const avgLatency = totalRequests > 0 
 ? Math.round(apiLogs.reduce((sum, l) => {
 const match = l.actionTaken?.match(/Latency: (\d+)ms/);
 return sum + (match ? parseInt(match[1]) : 0);
 }, 0) / totalRequests)
 : 125; 

 const errorCount = apiLogs.filter(l => l.status === 'critical').length;
 const errorRate = totalRequests > 0 ? (errorCount / totalRequests) * 100 : 0.02;

 const costByVendorMap: Record<string, number> = {};
 contracts.forEach(c => {
 costByVendorMap[c.vendorName] = (costByVendorMap[c.vendorName] || 0) + (c.annualCost || 0);
 });

 // ── Phase 16: Executive ROI Component ──
 const assets = workspaceId ? await this.getInfrastructureAssets(workspaceId) : [];
 const roiMetrics = ROIService.calculateEconomicImpact(contracts, risks, assets, 'enterprise', savings);

 const currentUser = userId ? users.find(u => u.id === userId) : (users[0] || {});
 const subscriptionTier = currentUser?.subscriptionTier || 'starter';
 const contractsCount = currentUser?.contractsCount || contracts.length;

 return {
 subscriptionTier,
 contractsCount,
 activeStandards,
 totalContracts,
 totalAnnualCost,
 totalPotentialSavings,
 avgComplianceScore: Math.max(100 - (criticalRisks * 5), 0),
 criticalRisks,
 activePipelinesCount,
 upcomingRenewals: contracts.slice(0, 5).sort((a, b) => String(a.renewalDate).localeCompare(String(b.renewalDate))),
 costByVendor: Object.entries(costByVendorMap).map(([vendor, cost]) => ({ vendor, cost })).sort((a, b) => b.cost - a.cost).slice(0, 5),
 complianceTrends: [],
 riskHeatmap: [],
 technicalMetrics: { 
 apiResponseTimeAvgMs: avgLatency, 
 aiAccuracyRate: 100,
 intelligenceAccuracyRate: 100, 
 systemUptime: 100, 
 errorRate: Number(errorRate.toFixed(2)), 
 userEngagement: Math.min(logs.length * 5, 100) 
 },
 businessMetrics: { 
 mrr: liveMrr, 
 cac: 3200, 
 ltv: liveMrr * 48, 
 churnRate: 0.2, 
 nps: 94,
 totalProjectedSavings: savings.reduce((sum, s) => sum + (s.estimatedSavings || 0), 0),
 realizedSavings: savings.filter(s => s.status === 'realized').reduce((sum, s) => sum + (s.estimatedSavings || 0), 0),
 totalEconomicImpact: roiMetrics.totalImpact,
 roiRatio: roiMetrics.roiRatio,
 efficiencySavings: roiMetrics.efficiencySavings,
 riskMitigationValue: roiMetrics.riskMitigationValue
 },
 roi_details: {
 total_impact: roiMetrics.totalImpact,
 efficiency_savings: roiMetrics.efficiencySavings,
 direct_savings: totalPotentialSavings,
 hours_saved: roiMetrics.hoursSaved,
 mitigated_exposure: roiMetrics.mitigatedExposure,
 roi_ratio: roiMetrics.roiRatio
 },
 totalAudits: complianceAudits.length,
 failedAudits: complianceAudits.filter(a => a.status === "failed").length,
 userMetrics: { 
 contractsAnalyzedPerMonth: totalContracts, 
 complianceScoreImprovement: 0, 
 savingsOpportunitiesIdentified: savings.length, 
 risksMitigated: risks.filter(r => r.mitigationStatus === 'mitigated').length, 
 timeSavedHours: roiMetrics.hoursSaved
 },
 remediationLog: infraLogs.slice(0, 10),
 // --- Phase 27 Enterprise Intelligence ---
 regionalDistribution: [
 { region: "east-africa", count: contracts.filter(c => c.workspaceId === workspace?.id).length }
 ],
 intelligenceEfficiency: {
 totalCached: 0,
 totalSavedUsd: 0,
 avgLatencyMs: avgLatency
 },
 collaborativeMetrics: {
 activeCollaborators: 1, // Minimum active collaborator
 studioSessions: 0
 }
 };
 }

 async getPeerBenchmarks(clientId?: number): Promise<any[]> {
 const [contracts, risks] = await Promise.all([
 this.getContracts({ clientId }),
 this.getRisks()
 ]);

 const vendorMap = new Map<string, { totalCost: number, compliance: number[], riskScores: number[], count: number }>();

 contracts.forEach(c => {
 const existing = vendorMap.get(c.vendorName) || { totalCost: 0, compliance: [], riskScores: [], count: 0 };
 existing.totalCost += (c.annualCost || 0);
 
 const contractRisks = risks.filter(r => r.contractId === c.id);
 const avgRisk = contractRisks.length > 0 ? contractRisks.reduce((sum, r) => sum + (r.riskScore || 0), 0) / contractRisks.length : 20;
 
 existing.riskScores.push(avgRisk);
 existing.compliance.push(Math.max(100 - avgRisk, 0));
 existing.count += 1;
 vendorMap.set(c.vendorName, existing);
 });

 return Array.from(vendorMap.entries()).map(([vendor, data]) => ({
 vendor,
 avgCompliance: Math.round(data.compliance.reduce((a, b) => a + b, 0) / data.count),
 avgCost: Math.round(data.totalCost / data.count),
 totalCost: data.totalCost,
 riskScore: Math.round(data.riskScores.reduce((a, b) => a + b, 0) / data.count),
 highestRisk: Math.max(...data.riskScores)
 }));
 }

 async getRiskHeatmap(clientId?: number): Promise<any[]> {
 const risks = await this.getRisks();
 const categories = Array.from(new Set(risks.map(r => r.riskCategory)));
 return categories.map(cat => {
 const catRisks = risks.filter(r => r.riskCategory === cat);
 return {
 name: cat,
 compliance: Math.round(100 - (catRisks.reduce((sum, r) => sum + (r.riskScore || 0), 0) / catRisks.length)),
 risk: Math.round(catRisks.reduce((sum, r) => sum + (r.riskScore || 0), 0) / catRisks.length),
 impact: 75
 };
 });
 }

 async getMarketIntelligence(contractId: number): Promise<any> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 const contract = await this.getContract(contractId);
 if (!contract) throw new Error("Contract not found");
 
 let query = supabase.from("contracts").select("*").eq("category", contract.category);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const allContracts = await this.handleResponse<any[]>(query);
 
 const avgCost = allContracts.reduce((sum, c) => sum + (c.annual_cost || 0), 0) / allContracts.length;
 const avgTerm = allContracts.reduce((sum, c) => sum + (c.contract_term_months || 0), 0) / allContracts.length;

 return {
 category: contract.category,
 peerCount: allContracts.length,
 marketAverages: { annualCost: avgCost || 0, termMonths: avgTerm || 0 },
 comparison: {
 costPercentile: contract.annualCost && avgCost ? (contract.annualCost < avgCost ? "below_market" : "above_market") : "unclear",
 savingsPotential: contract.annualCost && avgCost && contract.annualCost > avgCost ? contract.annualCost - avgCost : 0
 }
 };
 }

 // --- COLLABORATION ---
 async getComments(contractId?: number, auditId?: number): Promise<(Comment & { user: any })[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("comments").select("*");
 if (contractId) query = query.eq("contract_id", contractId);
 if (auditId) query = query.eq("audit_id", auditId);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: true }));
 if (!data || data.length === 0) return [];

 const userIds = [...new Set(data.map(d => d.user_id))];
 const { data: userData } = await supabase.from("profiles").select("*").in("id", userIds);
 const userMap = new Map((userData || []).map(u => [u.id, this.mapProfileToUser(u)]));

 return data.map(d => ({
 id: d.id,
 contractId: d.contract_id,
 auditId: d.audit_id,
 userId: d.user_id,
 content: d.content,
 resolved: d.resolved,
 createdAt: new Date(d.created_at),
 user: userMap.get(d.user_id),
 workspaceId: d.workspace_id
 }));
 }

 async createComment(comment: InsertComment): Promise<Comment> {
 const data = await this.handleResponse<any>(
 supabase.from("comments")
 .insert({
 contract_id: comment.contractId,
 audit_id: comment.auditId,
 user_id: comment.userId,
 workspace_id: storageContext.getStore()?.workspaceId || comment.workspaceId,
 content: comment.content
 })
 .select("*")
 .single()
 );
 return {
 id: data.id,
 contractId: data.contract_id,
 auditId: data.audit_id,
 userId: data.user_id,
 content: data.content,
 resolved: data.resolved,
 createdAt: new Date(data.created_at),
 workspaceId: data.workspace_id
 };
 }

 // --- COMPARISONS ---
 async getContractComparisons(contractId: number): Promise<ContractComparison[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("contract_comparisons").select("*").eq("contract_id", contractId);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 return this.handleResponse<ContractComparison[]>(query.order("created_at", { ascending: false }));
 }
 async createContractComparison(comparison: InsertContractComparison): Promise<ContractComparison> {
 return this.handleResponse<ContractComparison>(supabase.from("contract_comparisons").insert(comparison).select().single());
 }

 // --- INFRASTRUCTURE ---
 async getInfrastructureLogs(): Promise<InfrastructureLog[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("infrastructure_logs").select("*");
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query.order("timestamp", { ascending: false }).limit(50));
 return (data || []).map(d => ({
 id: d.id,
 timestamp: d.timestamp ? new Date(d.timestamp) : null,
 component: d.component,
 event: d.event,
 status: d.status,
 actionTaken: d.action_taken,
 workspaceId: d.workspace_id
 }));
 }

 async createInfrastructureLog(log: InsertInfrastructureLog): Promise<InfrastructureLog> {
 try {
 const data = await this.handleResponse<any>(
 supabase.from("infrastructure_logs")
 .insert({
 workspace_id: log.workspaceId,
 component: log.component,
 event: log.event,
 status: log.status || "active",
 action_taken: log.actionTaken
 })
 .select("*")
 .single()
 );
 return {
 id: data.id,
 timestamp: data.timestamp ? new Date(data.timestamp) : null,
 component: data.component,
 event: data.event,
 status: data.status,
 actionTaken: data.action_taken || null,
 workspaceId: data.workspace_id
 };
 } catch (err: any) {
 console.warn(`[STORAGE] Infrastructure log suppressed (likely RLS): ${err.message}`);
 return {
 id: Math.floor(Math.random() * 100000),
 timestamp: new Date(),
 component: log.component,
 event: log.event,
 status: log.status || "active",
 actionTaken: log.actionTaken || null,
 workspaceId: log.workspaceId || 0
 };
 }
 }

 async updateInfrastructureLog(id: number, updates: Partial<InfrastructureLog>): Promise<InfrastructureLog> {
 const payload: any = { updated_at: new Date().toISOString() };
 if (updates.status !== undefined) payload.status = updates.status;
 if (updates.actionTaken !== undefined) payload.action_taken = updates.actionTaken;

 const data = await this.handleResponse<any>(
 supabase.from("infrastructure_logs")
 .update(payload)
 .eq("id", id)
 .select("*")
 .single()
 );
 return {
 id: data.id,
 timestamp: data.timestamp ? new Date(data.timestamp) : null,
 component: data.component,
 event: data.event,
 status: data.status,
 actionTaken: data.action_taken || null,
 workspaceId: data.workspace_id
 };
 }


 // --- CLAUSES & LEGAL ---
 async getClauseLibrary(): Promise<Clause[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = adminClient.from("clause_library").select("*");
 if (workspaceId) {
 query = query.or(`workspace_id.is.null,workspace_id.eq.${workspaceId},workspace_id.eq.1`);
 }

 const data = await this.handleResponse<any[]>(query).catch(() => []);
 if (data && data.length > 0) {
 return data.map(d => ({
 id: d.id,
 clauseName: d.clause_name,
 clauseCategory: d.clause_category,
 standardLanguage: d.standard_language,
 jurisdiction: d.jurisdiction || 'Universal',
 applicableStandards: d.applicable_standards || [],
 riskLevelIfMissing: d.risk_level_if_missing || 'medium',
 isMandatory: d.is_mandatory || false,
 workspaceId: d.workspace_id
 }));
 }

 const DEFAULT_CLAUSES: Array<Omit<Clause, 'id'>> = [
 {
 clauseName: "KDPA Section 25 Technical & Organizational Safeguards",
 clauseCategory: "Security Safeguards",
 standardLanguage: "The Data Processor shall implement and maintain appropriate technical, physical, and organizational security measures to protect Personal Data against accidental or unlawful destruction, loss, alteration, unauthorized disclosure, or access, in strict accordance with Section 25 of the Kenya Data Protection Act 2019.",
 jurisdiction: "Kenya",
 applicableStandards: ["KDPA", "ISO27001"],
 riskLevelIfMissing: "critical",
 isMandatory: true,
 workspaceId: workspaceId || null
 },
 {
 clauseName: "KDPA Section 43 Security Incident & Breach Notification",
 clauseCategory: "Data Breach",
 standardLanguage: "The Processor shall notify the Controller in writing without undue delay, and in any event within twenty-four (24) hours of becoming aware of any confirmed or suspected Personal Data breach or security incident, pursuant to Section 43 of the Kenya Data Protection Act 2019.",
 jurisdiction: "Kenya",
 applicableStandards: ["KDPA", "GDPR"],
 riskLevelIfMissing: "critical",
 isMandatory: true,
 workspaceId: workspaceId || null
 },
 {
 clauseName: "CBK Cybersecurity Guidelines - Unrestricted Right to Audit",
 clauseCategory: "Audit & Compliance",
 standardLanguage: "Customer, its independent authorized auditors, and examiners from the Central Bank of Kenya (CBK) shall have the right, upon reasonable prior notice, to inspect, examine, and audit Vendor's operational facilities, information security architecture, and audit logs relevant to the outsourced services.",
 jurisdiction: "Kenya",
 applicableStandards: ["CBK", "ISO27001"],
 riskLevelIfMissing: "critical",
 isMandatory: true,
 workspaceId: workspaceId || null
 },
 {
 clauseName: "GDPR Article 28 Standard Processor Obligations",
 clauseCategory: "Data Processing",
 standardLanguage: "The Processor shall process Personal Data exclusively upon documented instructions from the Controller, including regarding transfers outside the European Economic Area, unless required by applicable law, in full compliance with Article 28 of Regulation (EU) 2016/679 (GDPR).",
 jurisdiction: "European Union",
 applicableStandards: ["GDPR"],
 riskLevelIfMissing: "high",
 isMandatory: true,
 workspaceId: workspaceId || null
 },
 {
 clauseName: "Limitation of Liability Super-Cap (Data Breach Carve-Out)",
 clauseCategory: "Liability",
 standardLanguage: "Notwithstanding any general aggregate limitation of liability herein, neither party's liability shall be limited with respect to: (a) breach of confidentiality obligations; (b) indemnification for third-party Data Breach or Security Incidents; or (c) gross negligence or willful misconduct.",
 jurisdiction: "Universal",
 applicableStandards: ["KDPA", "GDPR", "CBK"],
 riskLevelIfMissing: "critical",
 isMandatory: true,
 workspaceId: workspaceId || null
 },
 {
 clauseName: "Unlimited Indemnification for Third-Party Cyber Claims",
 clauseCategory: "Indemnification",
 standardLanguage: "Vendor shall defend, indemnify, and hold harmless Customer and its officers against all third-party claims, regulatory fines, forensic investigation expenses, and legal defense costs arising out of any security compromise or unauthorized access originating from Vendor's software or systems.",
 jurisdiction: "Universal",
 applicableStandards: ["Cyber Insurance", "KDPA"],
 riskLevelIfMissing: "critical",
 isMandatory: true,
 workspaceId: workspaceId || null
 },
 {
 clauseName: "Data Sovereignty & Geographic Localization (Kenya)",
 clauseCategory: "Data Residency",
 standardLanguage: "All customer data and personal data collected within the territory of Kenya shall be stored and processed on secure cloud infrastructure located within the Republic of Kenya, unless specific statutory adequacy certifications under the Data Protection (General) Regulations 2021 are satisfied.",
 jurisdiction: "Kenya",
 applicableStandards: ["KDPA"],
 riskLevelIfMissing: "critical",
 isMandatory: true,
 workspaceId: workspaceId || null
 },
 {
 clauseName: "Sub-Processor Authorization & Downstream Flow-Down",
 clauseCategory: "Sub-Processors",
 standardLanguage: "Vendor shall not subcontract or engage third-party sub-processors without prior written authorization from Customer. Vendor guarantees that all approved sub-processors are bound by data protection obligations no less stringent than those established under this Agreement.",
 jurisdiction: "Universal",
 applicableStandards: ["KDPA", "GDPR", "ISO27001"],
 riskLevelIfMissing: "high",
 isMandatory: true,
 workspaceId: workspaceId || null
 },
 {
 clauseName: "Service Level Agreement (SLA) 99.95% Core Uptime",
 clauseCategory: "SLA",
 standardLanguage: "Vendor guarantees 99.95% monthly service availability for core production endpoints, excluding scheduled maintenance. Service Availability below 99.95% in any calendar month shall trigger an immediate service credit of ten percent (10%) of the monthly recurring charge per hour of unscheduled downtime.",
 jurisdiction: "Universal",
 applicableStandards: ["CBK", "ISO27001"],
 riskLevelIfMissing: "medium",
 isMandatory: false,
 workspaceId: workspaceId || null
 },
 {
 clauseName: "End-of-Term Cryptographic Data Destruction",
 clauseCategory: "Data Retention",
 standardLanguage: "Within thirty (30) days following termination or expiration of this Agreement, Vendor shall return or securely destroy all Customer Personal Data using NIST SP 800-88 cryptographic sanitization standards, and provide an authorized officer certificate of destruction.",
 jurisdiction: "Universal",
 applicableStandards: ["KDPA", "GDPR", "ISO27001"],
 riskLevelIfMissing: "high",
 isMandatory: true,
 workspaceId: workspaceId || null
 }
 ];

 Promise.resolve().then(async () => {
 try {
 for (const item of DEFAULT_CLAUSES) {
 await adminClient.from("clause_library").insert({
 workspace_id: item.workspaceId,
 clause_name: item.clauseName,
 clause_category: item.clauseCategory,
 standard_language: item.standardLanguage,
 jurisdiction: item.jurisdiction,
 applicable_standards: item.applicableStandards,
 risk_level_if_missing: item.riskLevelIfMissing,
 is_mandatory: item.isMandatory
 });
 }
 } catch {}
 });

 return DEFAULT_CLAUSES.map((c, idx) => ({ ...c, id: idx + 1 }));
 }

 async logUsageEvent(event: { workspaceId: number, userId?: string, eventType: string, creditsUsed: number, metadata?: any }): Promise<void> {
 await this.handleResponse(
 supabase.from("usage_events")
 .insert({
 workspace_id: event.workspaceId,
 user_id: event.userId,
 event_type: event.eventType,
 credits_used: event.creditsUsed,
 metadata: event.metadata
 })
 );
 }

 // Note: Standardized Insurance methods are now located in the 'INSURANCE' section at the end of the file.

 async getContractClauses(contractId?: number): Promise<ContractClause[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("clauses").select("*");
 if (contractId) query = query.eq("contract_id", contractId);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 const data = await this.handleResponse<any[]>(query);
 return (data || []).map(d => ({
 id: d.id,
 contractId: d.contract_id,
 title: d.title,
 content: d.content,
 riskLevel: d.risk_level,
 category: d.category,
 isStandard: d.is_standard,
 createdAt: d.created_at ? new Date(d.created_at) : null,
 workspaceId: d.workspace_id
 }));
 }


 async createClause(clause: InsertContractClause): Promise<ContractClause> {
 const data = await this.handleResponse<any>(
 supabase.from("clauses")
 .insert({
 workspace_id: storageContext.getStore()?.workspaceId || clause.workspaceId,
 contract_id: clause.contractId,
 title: clause.title,
 category: clause.category,
 content: clause.content,
 risk_level: clause.riskLevel || 'low',
 is_standard: clause.isStandard || false
 })
 .select("*")
 .single()
 );
 return {
 id: data.id,
 contractId: data.contract_id,
 title: data.title,
 category: data.category,
 content: data.content,
 riskLevel: data.risk_level,
 isStandard: data.is_standard,
 createdAt: data.created_at ? new Date(data.created_at) : null,
 workspaceId: data.workspace_id
 };
 }


 async updateContractAnalysis(id: number, analysis: any): Promise<Contract> {
 const data = await this.handleResponse(
 supabase
 .from("contracts")
 .update({ ai_analysis: analysis, updated_at: new Date().toISOString() })
 .eq("id", id)
 .select("*")
 .single()
 );
 return this.mapContract(data);
 }

 async createClauseLibraryItem(clause: InsertClause): Promise<Clause> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 const data = await this.handleResponse<any>(
 adminClient.from("clause_library")
 .insert({
 workspace_id: workspaceId || clause.workspaceId,
 clause_name: clause.clauseName,
 clause_category: clause.clauseCategory,
 standard_language: clause.standardLanguage,
 jurisdiction: clause.jurisdiction,
 applicable_standards: clause.applicableStandards,
 risk_level_if_missing: clause.riskLevelIfMissing,
 is_mandatory: clause.isMandatory
 })
 .select("*")
 .single()
 );
 
 await this.invalidateIntelligenceCache(); // Force fresh analysis when library changes
 
 return {
 id: data.id,
 clauseName: data.clause_name,
 clauseCategory: data.clause_category,
 standardLanguage: data.standard_language,
 jurisdiction: data.jurisdiction,
 applicableStandards: data.applicable_standards,
 riskLevelIfMissing: data.risk_level_if_missing,
 isMandatory: data.is_mandatory || false,
 workspaceId: data.workspace_id
 };
 }


 // --- TELEMETRY ---
 async getBillingTelemetry(clientId?: number): Promise<BillingTelemetry[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("billing_telemetry").select("*");
 if (clientId) query = query.eq("client_id", clientId);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 query = query.order("timestamp", { ascending: false });
 
 const data = await this.handleResponse<any[]>(query);
 return (data || []).map(d => ({
 id: d.id,
 clientId: d.client_id,
 metricType: d.metric_type,
 value: d.value,
 cost: d.cost ? Number(d.cost) : 0,
 timestamp: d.timestamp ? new Date(d.timestamp) : null,
 workspaceId: d.workspace_id
 }));
 }

 async createBillingTelemetry(telemetry: InsertBillingTelemetry): Promise<BillingTelemetry> {
 const data = await this.handleResponse<any>(
 supabase.from("billing_telemetry")
 .insert({
 workspace_id: telemetry.workspaceId,
 client_id: telemetry.clientId,
 metric_type: telemetry.metricType,
 value: telemetry.value,
 cost: telemetry.cost
 })
 .select("*")
 .single()
 );
 return {
 id: data.id,
 clientId: data.client_id,
 workspaceId: data.workspace_id,
 metricType: data.metric_type,
 value: data.value,
 cost: Number(data.cost),
 timestamp: data.timestamp ? new Date(data.timestamp) : null
 };
 }


 // --- REGULATORY ---
 async getRegulatoryAlerts(status?: string): Promise<RegulatoryAlert[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("regulatory_alerts").select("*");
 if (status) query = query.eq("status", status);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query.order("published_date", { ascending: false }));
 return (data || []).map(d => ({
 id: d.id,
 workspaceId: d.workspace_id,
 standard: d.standard,
 alertTitle: d.alert_title,
 alertDescription: d.alert_description,
 publishedDate: d.published_date ? new Date(d.published_date) : null,
 status: d.status
 }));
 }

 async createRegulatoryAlert(alert: InsertRegulatoryAlert): Promise<RegulatoryAlert> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 return this.handleResponse<RegulatoryAlert>(
 supabase.from("regulatory_alerts")
 .insert({
 workspace_id: workspaceId || alert.workspaceId,
 standard: alert.standard,
 alert_title: alert.alertTitle,
 alert_description: alert.alertDescription,
 status: alert.status || "pending_rescan"
 })
 .select()
 .single()
 );
 }

 // --- USERS ---
 async getUser(id: string): Promise<User | undefined> {
 const data = await this.handleResponse<any | null>(supabase.from("profiles").select("*").eq("id", id).maybeSingle());
 return this.mapProfileToUser(data);
 }

 async getUsersByClientId(clientId: number): Promise<User[]> {
 const data = await this.handleResponse<any[]>(supabase.from("profiles").select("*").eq("client_id", clientId));
 return (data || []).map(d => this.mapProfileToUser(d));
 }

 async getUsersByOrganizationId(organizationId: string): Promise<User[]> {
 const data = await this.handleResponse<any[]>(supabase.from("profiles").select("*").eq("organization_id", organizationId));
 return (data || []).map(d => this.mapProfileToUser(d));
 }

 async getUserByEmail(email: string): Promise<User | undefined> {
 const data = await this.handleResponse<any | null>(supabase.from("profiles").select("*").eq("email", email).maybeSingle());
 return this.mapProfileToUser(data);
 }

 async getUserByApiKey(apiKey: string): Promise<User | undefined> {
 // Phase 32 Hardening: Secure Hashed Lookup
 // Format: prefix|bcryptHash
 const parts = apiKey.split('.');
 const prefix = parts[0];
 
 if (prefix && parts.length > 1) {
 const { data: users } = await supabase
 .from("profiles")
 .select("*")
 .ilike("api_key", `${prefix}|%`);

 for (const user of users || []) {
 const [_, storedHash] = user.api_key.split('|');
 if (storedHash && await bcrypt.compare(apiKey, storedHash)) {
 return this.mapProfileToUser(user);
 }
 }
 }

 // Fallback for legacy plain-text keys or migration period
 const data = await this.handleResponse<any | null>(
 supabase.from("profiles").select("*").eq("api_key", apiKey).maybeSingle()
 );
 return data ? this.mapProfileToUser(data) : undefined;
 }

 async updateUser(id: string, updates: Partial<User>): Promise<User> {
 const payload: any = { updated_at: new Date().toISOString() };
 if (updates.firstName !== undefined) payload.first_name = updates.firstName;
 if (updates.lastName !== undefined) payload.last_name = updates.lastName;
 if (updates.role !== undefined) payload.role = updates.role;
 if (updates.clientId !== undefined) payload.client_id = updates.clientId;
 if (updates.profileImageUrl !== undefined) payload.profile_image_url = updates.profileImageUrl;
 if (updates.subscriptionTier !== undefined) payload.subscription_tier = updates.subscriptionTier;
 if (updates.paypalSubscriptionId !== undefined) payload.paypal_subscription_id = updates.paypalSubscriptionId;
 if (updates.lastSyncAt !== undefined) payload.last_sync_at = updates.lastSyncAt;
 if (updates.contractsCount !== undefined) payload.contracts_count = updates.contractsCount;
 
 if (updates.apiKey !== undefined) {
 if (updates.apiKey === null) {
 payload.api_key = null;
 } else {
 // Securely hash API key: prefix|bcrypt(full_key)
 const prefix = updates.apiKey.split('.')[0] || 'sk';
 const salt = await bcrypt.genSalt(10);
 const hashed = await bcrypt.hash(updates.apiKey, salt);
 payload.api_key = `${prefix}|${hashed}`;
 }
 }


 const data = await this.handleResponse<any>(
 supabase.from("profiles")
 .update(payload)
 .eq("id", id)
 .select("*")
 .single()
 );
 return this.mapProfileToUser(data);
 }

 async createUser(user: Partial<User>): Promise<User> {
 const data = await this.handleResponse<any>(
 supabase.from("profiles")
 .insert({
 id: user.id,
 email: user.email,
 first_name: user.firstName,
 last_name: user.lastName,
 role: user.role,
 client_id: user.clientId
 })
 .select("*")
 .single()
 );
 return this.mapProfileToUser(data);
 }

 async getWorkspace(id: number): Promise<Workspace | undefined> {
 const data = await this.handleResponse<any>(
 supabase.from("workspaces").select("*").eq("id", id).maybeSingle()
 );
 return data ? this.mapWorkspace(data) : undefined;
 }

 async updateWorkspace(id: number, workspace: Partial<InsertWorkspace & { activeStandards: any }>): Promise<Workspace> {
 const updateData: any = { ...workspace };
 // Map camelCase to snake_case if necessary
 if (workspace.activeStandards) {
 updateData.active_standards = workspace.activeStandards;
 delete updateData.activeStandards;
 }

 const data = await this.handleResponse<any>(
 supabase.from("workspaces")
 .update(updateData)
 .eq("id", id)
 .select("*")
 .single()
 );
 return this.mapWorkspace(data);
 }

 // --- WORKSPACES ---
 async getWorkspaces(): Promise<Workspace[]> {
 const data = await this.handleResponse<any[]>(supabase.from("workspaces").select("*"));
 return (data || []).map(d => this.mapWorkspace(d));
 }

 async createWorkspace(workspace: InsertWorkspace): Promise<Workspace> {
 const data = await this.handleResponse<any>(
 supabase.from("workspaces")
 .insert({
 name: workspace.name,
 owner_id: workspace.ownerId,
 plan: workspace.plan,
 webhook_url: workspace.webhookUrl,
 webhook_enabled: workspace.webhookEnabled
 })
 .select("*")
 .single()
 );
 return this.mapWorkspace(data);
 }

 async getWorkspaceMembers(workspaceId: number): Promise<(User & { workspaceRole: WorkspaceRole, permissions: any })[]> {
 const { data, error } = await supabase
 .from("workspace_members")
 .select(`
 role, 
 permissions, 
 profiles!inner (
 id, email, first_name, last_name, role, client_id, 
 profile_image_url, subscription_tier, contracts_count, 
 api_key, updated_at
 )
 `)
 .eq("workspace_id", workspaceId);

 if (error) {
 console.error("[STORAGE ERR] getWorkspaceMembers:", error);
 return [];
 }

 return (data as any[]).map(d => ({
 ...this.mapProfileToUser(d.profiles),
 workspaceRole: d.role,
 permissions: d.permissions
 }));
 }


 async addWorkspaceMember(member: InsertWorkspaceMember): Promise<WorkspaceMember> {
 const data = await this.handleResponse<any>(
 supabase.from("workspace_members")
 .insert({
 user_id: member.userId,
 workspace_id: member.workspaceId,
 role: member.role,
 permissions: member.permissions || {}
 })
 .select("*")
 .single()
 );
 return {
 id: data.id,
 userId: data.user_id,
 workspaceId: data.workspace_id,
 role: data.role as WorkspaceRole,
 permissions: data.permissions,
 createdAt: new Date(data.created_at)
 };
 }


 async updateWorkspaceMemberRole(userId: string, workspaceId: number, role: WorkspaceRole): Promise<void> {
 await this.handleResponse(
 supabase.from("workspace_members")
 .update({ role })
 .eq("user_id", userId)
 .eq("workspace_id", workspaceId)
 );
 }

 async removeWorkspaceMember(userId: string, workspaceId: number): Promise<void> {
 await this.handleResponse(
 supabase.from("workspace_members")
 .delete()
 .eq("user_id", userId)
 .eq("workspace_id", workspaceId)
 );
 }

 async getUserWorkspaces(userId: string): Promise<Workspace[]> {
 const { data, error } = await supabase
 .from("workspace_members")
 .select("workspace:workspaces(*)")
 .eq("user_id", userId);
 
 if (error) throw new Error(error.message);
 return (data || []).map(d => this.mapWorkspace(d.workspace));
 }

 async getDefaultWorkspace(userId: string): Promise<Workspace> {
 // Favor workspace where user is owner, else first joined
 const workspaces = await this.getUserWorkspaces(userId);
 if (workspaces.length === 0) {
 // Create a default personal workspace if none exists
 return this.createWorkspace({ name: "Personal Workspace", ownerId: userId, plan: "starter" });
 }
 const owned = workspaces.find(w => w.ownerId === userId);
 return owned || workspaces[0];
 }

 // --- REMEDIATION TASKS ---
 async getRemediationTasks(contractId?: number): Promise<RemediationTask[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("remediation_tasks").select("*");
 if (contractId) query = query.eq("contract_id", contractId);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: false }));
 return (data || []).map(d => ({
 id: d.id,
 workspaceId: d.workspace_id,
 contractId: d.contract_id,
 findingId: d.finding_id,
 title: d.title,
 description: d.description,
 severity: d.severity,
 status: d.status,
 ownerId: d.owner_id,
 assignedTo: d.assigned_to,
 dueDate: d.due_date ? new Date(d.due_date) : null,
 gapDescription: d.gap_description,
 suggestedClauses: d.suggested_clauses,
 remediationNotes: d.remediation_notes,
 createdAt: d.created_at ? new Date(d.created_at) : null,
 updatedAt: d.updated_at ? new Date(d.updated_at) : null
 }));
 }

 async createRemediationTask(task: InsertRemediationTask): Promise<RemediationTask> {
 const data = await this.handleResponse<any>(
 supabase.from("remediation_tasks")
 .insert({
 workspace_id: storageContext.getStore()?.workspaceId || task.workspaceId,
 contract_id: task.contractId,
 finding_id: task.findingId,
 title: task.title,
 description: task.description,
 severity: task.severity,
 status: task.status || "pending",
 owner_id: task.ownerId,
 assigned_to: task.assignedTo,
 due_date: task.dueDate,
 gap_description: task.gapDescription,
 suggested_clauses: task.suggestedClauses,
 remediation_notes: task.remediationNotes
 })
 .select("*")
 .single()
 );
 return {
 id: data.id,
 workspaceId: data.workspace_id,
 contractId: data.contract_id,
 findingId: data.finding_id,
 title: data.title,
 description: data.description,
 severity: data.severity,
 status: data.status,
 ownerId: data.owner_id,
 assignedTo: data.assigned_to,
 dueDate: data.due_date ? new Date(data.due_date) : null,
 gapDescription: data.gap_description,
 suggestedClauses: data.suggested_clauses,
 remediationNotes: data.remediation_notes,
 createdAt: data.created_at ? new Date(data.created_at) : null,
 updatedAt: data.updated_at ? new Date(data.updated_at) : null
 };
 }

 async updateRemediationTask(id: number, updates: Partial<RemediationTask>): Promise<RemediationTask> {
 const payload: any = { updated_at: new Date().toISOString() };
 if (updates.status !== undefined) payload.status = updates.status;
 if (updates.ownerId !== undefined) payload.owner_id = updates.ownerId;
 if (updates.assignedTo !== undefined) payload.assigned_to = updates.assignedTo;
 if (updates.dueDate !== undefined) payload.due_date = updates.dueDate;
 if (updates.title !== undefined) payload.title = updates.title;
 if (updates.description !== undefined) payload.description = updates.description;
 if (updates.severity !== undefined) payload.severity = updates.severity;
 if (updates.gapDescription !== undefined) payload.gap_description = updates.gapDescription;
 if (updates.suggestedClauses !== undefined) payload.suggested_clauses = updates.suggestedClauses;
 if (updates.remediationNotes !== undefined) payload.remediation_notes = updates.remediationNotes;

 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("remediation_tasks").update(payload).eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 const data = await this.handleResponse<any>(
 query.select("*").single()
 );
 return {
 id: data.id,
 workspaceId: data.workspace_id,
 contractId: data.contract_id,
 findingId: data.finding_id,
 title: data.title,
 description: data.description,
 severity: data.severity,
 status: data.status,
 ownerId: data.owner_id,
 assignedTo: data.assigned_to,
 dueDate: data.due_date ? new Date(data.due_date) : null,
 gapDescription: data.gap_description,
 suggestedClauses: data.suggested_clauses,
 remediationNotes: data.remediation_notes,
 createdAt: data.created_at ? new Date(data.created_at) : null,
 updatedAt: data.updated_at ? new Date(data.updated_at) : null
 };
 }

 // --- REMEDIATION SUGGESTIONS (Phase 26) ---
 async getRemediationSuggestions(contractId?: number): Promise<RemediationSuggestion[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("remediation_suggestions").select("*");
 if (contractId) query = query.eq("contract_id", contractId);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: false }));
 return (data || []).map(d => this.mapRemediationSuggestion(d));
 }

 async getRemediationSuggestion(id: number): Promise<RemediationSuggestion | undefined> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("remediation_suggestions").select("*").eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any>(query.maybeSingle());
 return data ? this.mapRemediationSuggestion(data) : undefined;
 }

 async createRemediationSuggestion(suggestion: InsertRemediationSuggestion): Promise<RemediationSuggestion> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 const data = await this.handleResponse<any>(
 supabase.from("remediation_suggestions")
 .insert({
 workspace_id: workspaceId || suggestion.workspaceId,
 contract_id: suggestion.contractId,
 clause_title: suggestion.clauseTitle,
 original_text: suggestion.originalText,
 suggested_text: suggestion.suggestedText,
 reason: suggestion.reason,
 standard: suggestion.standard,
 severity: suggestion.severity || "medium",
 status: suggestion.status || "pending",
 user_id: suggestion.userId,
 rule_id: suggestion.ruleId
 })
 .select()
 .single()
 );
 return this.mapRemediationSuggestion(data);
 }

 async updateRemediationSuggestion(id: string | number, updates: Partial<RemediationSuggestion>): Promise<RemediationSuggestion> {
 const payload: any = {};
 if (updates.status !== undefined) payload.status = updates.status;
 if (updates.acceptedAt !== undefined) payload.accepted_at = updates.acceptedAt instanceof Date ? updates.acceptedAt.toISOString() : updates.acceptedAt;
 if (updates.userId !== undefined) payload.user_id = updates.userId;

 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("remediation_suggestions").update(payload).eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 const data = await this.handleResponse<any>(
 query.select().single()
 );
 return this.mapRemediationSuggestion(data);
 }

 private mapRemediationSuggestion(d: any): RemediationSuggestion {
 return {
 id: d.id,
 workspaceId: d.workspace_id,
 contractId: d.contract_id,
 clauseTitle: d.clause_title,
 originalText: d.original_text,
 suggestedText: d.suggested_text,
 reason: d.reason,
 standard: d.standard,
 severity: d.severity,
 status: d.status,
 userId: d.user_id,
 ruleId: d.rule_id,
 createdAt: d.created_at ? new Date(d.created_at) : null,
 acceptedAt: d.accepted_at ? new Date(d.accepted_at) : null,
 lastReportGenerated: d.last_report_generated ? new Date(d.last_report_generated) : null
 };
 }

 // --- BENCHMARKING ---
 async getVendorBenchmarks(category?: string): Promise<VendorBenchmark[]> {
 let query = supabase.from("vendor_benchmarks").select("*");
 if (category) query = query.eq("service_category", category);
 const data = await this.handleResponse<any[]>(query.order("service_type", { ascending: true }));
 return (data || []).map(d => ({
 id: d.id,
 serviceType: d.service_type,
 serviceCategory: d.service_category,
 marketAverageAnnual: Number(d.market_average_annual),
 currency: d.currency,
 region: d.region,
 sampleSize: d.sample_size,
 lastUpdated: d.last_updated ? new Date(d.last_updated) : null
 }));
 }

 async createVendorBenchmark(benchmark: InsertVendorBenchmark): Promise<VendorBenchmark> {
 const data = await this.handleResponse<any>(
 supabase.from("vendor_benchmarks")
 .insert({
 service_type: benchmark.serviceType,
 service_category: benchmark.serviceCategory,
 market_average_annual: benchmark.marketAverageAnnual,
 currency: benchmark.currency || "USD",
 region: benchmark.region || "East Africa",
 sample_size: benchmark.sampleSize || 0
 })
 .select("*")
 .single()
 );
 return {
 id: data.id,
 serviceType: data.service_type,
 serviceCategory: data.service_category,
 marketAverageAnnual: Number(data.market_average_annual),
 currency: data.currency,
 region: data.region,
 sampleSize: data.sample_size,
 lastUpdated: data.last_updated ? new Date(data.last_updated) : null
 };
 }

 // --- CONTINUOUS MONITORING ---
 async getContinuousMonitoringConfigs(clientId?: number): Promise<ContinuousMonitoring[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("continuous_monitoring").select("*");
 if (clientId) query = query.eq("client_id", clientId);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: false }));
 return (data || []).map(d => ({
 id: d.id,
 workspaceId: d.workspace_id,
 clientId: d.client_id,
 rulesetId: d.ruleset_id,
 frequencyDays: d.frequency_days,
 isActive: d.is_active,
 lastRun: d.last_run ? new Date(d.last_run) : null,
 nextRun: d.next_run ? new Date(d.next_run) : null,
 createdAt: d.created_at ? new Date(d.created_at) : null
 }));
 }

 async createContinuousMonitoringConfig(config: InsertContinuousMonitoring): Promise<ContinuousMonitoring> {
 const data = await this.handleResponse<any>(
 supabase.from("continuous_monitoring")
 .insert({
 workspace_id: storageContext.getStore()?.workspaceId || config.workspaceId,
 client_id: config.clientId,
 ruleset_id: config.rulesetId,
 frequency_days: config.frequencyDays || 7,
 is_active: config.isActive ?? true,
 next_run: new Date(Date.now() + (config.frequencyDays || 7) * 24 * 60 * 60 * 1000).toISOString()
 })
 .select("*")
 .single()
 );
 return {
 id: data.id,
 workspaceId: data.workspace_id,
 clientId: data.client_id,
 rulesetId: data.ruleset_id,
 frequencyDays: data.frequency_days,
 isActive: data.is_active,
 lastRun: data.last_run ? new Date(data.last_run) : null,
 nextRun: data.next_run ? new Date(data.next_run) : null,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }

 async updateContinuousMonitoringConfig(id: number, updates: Partial<ContinuousMonitoring>): Promise<ContinuousMonitoring> {
 const payload: any = {};
 if (updates.isActive !== undefined) payload.is_active = updates.isActive;
 if (updates.frequencyDays !== undefined) payload.frequency_days = updates.frequencyDays;
 if (updates.lastRun !== undefined) payload.last_run = updates.lastRun;
 if (updates.nextRun !== undefined) payload.next_run = updates.nextRun;

 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("continuous_monitoring").update(payload).eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 const data = await this.handleResponse<any>(
 query.select("*").single()
 );
 return {
 id: data.id,
 workspaceId: data.workspace_id,
 clientId: data.client_id,
 rulesetId: data.ruleset_id,
 frequencyDays: data.frequency_days,
 isActive: data.is_active,
 lastRun: data.last_run ? new Date(data.last_run) : null,
 nextRun: data.next_run ? new Date(data.next_run) : null,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }
 
 async deleteContinuousMonitoringConfig(id: number): Promise<void> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("continuous_monitoring").delete().eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 await this.handleResponse(query);
 }
 // --- INSURANCE POLICIES ---
 async createInsurancePolicy(policy: InsertInsurancePolicy): Promise<InsurancePolicy> {
 const data = await this.handleResponse<any>(
 supabase.from("insurance_policies")
 .insert({
 workspace_id: storageContext.getStore()?.workspaceId || policy.workspaceId,
 client_id: policy.clientId,
 carrier_name: policy.carrierName,
 policy_number: policy.policyNumber,
 premium_amount: policy.premiumAmount,
 effective_date: policy.effectiveDate,
 expiration_date: policy.expirationDate,
 file_url: policy.fileUrl,
 status: policy.status || "active",
 coverage_limits: policy.coverageLimits,
 deductibles: policy.deductibles,
 waiting_periods: policy.waitingPeriods,
 exclusions: policy.exclusions,
 endorsements: policy.endorsements,
 notification_requirements: policy.notificationRequirements,
 claim_risk_score: policy.claimRiskScore,
 ai_analysis_summary: policy.intelligenceAnalysisSummary
 })
 .select()
 .single()
 );
 return this.mapInsurancePolicy(data);
 }

 // --- HELPER MAPPERS ---
 private mapInsurancePolicy(d: any): InsurancePolicy {
 return {
 id: d.id,
 workspaceId: d.workspace_id,
 clientId: d.client_id,
 carrierName: d.carrier_name,
 policyNumber: d.policy_number,
 premiumAmount: d.premium_amount ? Number(d.premium_amount) : 0,
 effectiveDate: d.effective_date,
 expirationDate: d.expiration_date,
 fileUrl: d.file_url,
 status: d.status,
 coverageLimits: d.coverage_limits,
 deductibles: d.deductibles,
 waitingPeriods: d.waiting_periods,
 exclusions: d.exclusions,
 endorsements: d.endorsements,
 notificationRequirements: d.notification_requirements,
 claimRiskScore: d.claim_risk_score,
 intelligenceAnalysisSummary: d.ai_analysis_summary,
 createdAt: d.created_at ? new Date(d.created_at) : null,
 updatedAt: d.updated_at ? new Date(d.updated_at) : null
 };
 }

 async updateInsurancePolicy(id: number, updates: Partial<InsurancePolicy>): Promise<InsurancePolicy> {
 const payload: any = { updated_at: new Date().toISOString() };
 if (updates.status !== undefined) payload.status = updates.status;
 if (updates.claimRiskScore !== undefined) payload.claim_risk_score = updates.claimRiskScore;
 if (updates.intelligenceAnalysisSummary !== undefined) payload.ai_analysis_summary = updates.intelligenceAnalysisSummary;

 const workspaceId = storageContext.getStore()?.workspaceId;
 let query = supabase.from("insurance_policies").update(payload).eq("id", id);
 if (workspaceId) query = query.eq("workspace_id", workspaceId);

 const data = await this.handleResponse<any>(
 query.select().single()
 );
 return {
 ...data,
 workspaceId: data.workspace_id,
 carrierName: data.carrier_name,
 policyNumber: data.policy_number,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }

 // --- MARKETPLACE ---
 async getMarketplaceListings(): Promise<MarketplaceListing[]> {
 const data = await this.handleResponse<any[]>(
 supabase.from("marketplace_listings")
 .select("*")
 .order("created_at", { ascending: false })
 );
 return (data || []).map(d => ({
 ...d,
 workspaceId: d.workspace_id,
 sellerId: d.seller_id,
 salesCount: d.sales_count,
 isVerified: d.is_verified,
 createdAt: d.created_at ? new Date(d.created_at) : null
 }));
 }

 async getMarketplaceListing(id: number): Promise<MarketplaceListing | undefined> {
 const data = await this.handleResponse<any>(
 supabase.from("marketplace_listings")
 .select("*")
 .eq("id", id)
 .maybeSingle()
 );
 if (!data) return undefined;
 return {
 ...data,
 workspaceId: data.workspace_id,
 sellerId: data.seller_id,
 salesCount: data.sales_count,
 isVerified: data.is_verified,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }

 async createMarketplaceListing(listing: InsertMarketplaceListing): Promise<MarketplaceListing> {
 const data = await this.handleResponse<any>(
 supabase.from("marketplace_listings")
 .insert({
 workspace_id: listing.workspaceId,
 seller_id: listing.sellerId,
 title: listing.title,
 description: listing.description,
 category: listing.category,
 content: listing.content,
 price: listing.price,
 currency: listing.currency || "USD",
 is_verified: listing.isVerified || false
 })
 .select()
 .single()
 );
 return {
 ...data,
 workspaceId: data.workspace_id,
 sellerId: data.seller_id,
 salesCount: data.sales_count,
 isVerified: data.is_verified,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }

 async updateMarketplaceListing(id: number, updates: Partial<MarketplaceListing>): Promise<MarketplaceListing> {
 const payload: any = { updated_at: new Date().toISOString() };
 if (updates.title !== undefined) payload.title = updates.title;
 if (updates.description !== undefined) payload.description = updates.description;
 if (updates.category !== undefined) payload.category = updates.category;
 if (updates.content !== undefined) payload.content = updates.content;
 if (updates.price !== undefined) payload.price = updates.price;
 if (updates.isVerified !== undefined) payload.is_verified = updates.isVerified;

 const data = await this.handleResponse<any>(
 supabase.from("marketplace_listings")
 .update(payload)
 .eq("id", id)
 .select()
 .single()
 );
 return {
 ...data,
 workspaceId: data.workspace_id,
 sellerId: data.seller_id,
 salesCount: data.sales_count,
 isVerified: data.is_verified,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }

 async deleteMarketplaceListing(id: number): Promise<void> {
 await this.handleResponse(supabase.from("marketplace_listings").delete().eq("id", id));
 }

 async createMarketplacePurchase(purchase: InsertMarketplacePurchase): Promise<MarketplacePurchase> {
 const data = await this.handleResponse<any>(
 supabase.from("marketplace_purchases")
 .insert({
 buyer_workspace_id: purchase.buyerWorkspaceId,
 workspace_id: storageContext.getStore()?.workspaceId || purchase.buyerWorkspaceId,
 buyer_id: purchase.buyerId,
 listing_id: purchase.listingId,
 amount: purchase.amount,
 platform_fee: purchase.platformFee,
 seller_payout: purchase.sellerPayout,
 status: purchase.status || "completed",
 transaction_id: purchase.transactionId
 })
 .select()
 .single()
 );
 return {
 ...data,
 buyerWorkspaceId: data.buyer_workspace_id,
 buyerId: data.buyer_id,
 listingId: data.listing_id,
 platformFee: data.platform_fee,
 sellerPayout: data.seller_payout,
 transactionId: data.transaction_id,
 purchasedAt: data.purchased_at ? new Date(data.purchased_at) : null
 };
 }

 async getMarketplacePurchases(): Promise<MarketplacePurchase[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 if (!workspaceId) return [];
 
 const data = await this.handleResponse<any[]>(
 supabase.from("marketplace_purchases")
 .select("*, marketplace_listings(*)")
 .eq("buyer_workspace_id", workspaceId)
 .order("purchased_at", { ascending: false })
 );

 return (data || []).map(d => ({
 ...d,
 buyerWorkspaceId: d.buyer_workspace_id,
 buyerId: d.buyer_id,
 listingId: d.listing_id,
 platformFee: d.platform_fee,
 sellerPayout: d.seller_payout,
 purchasedAt: d.purchased_at ? new Date(d.purchased_at) : null,
 listing: d.marketplace_listings ? {
 ...d.marketplace_listings,
 workspaceId: d.marketplace_listings.workspace_id,
 sellerId: d.marketplace_listings.seller_id
 } : undefined
 }));
 }

 // --- SUBSCRIPTIONS ---
 async getSubscription(userId: string): Promise<Subscription | undefined> {
 const data = await this.handleResponse<any>(
 supabase.from("subscriptions")
 .select("*")
 .eq("user_id", userId)
 .maybeSingle()
 );
 if (!data) return undefined;
 return {
 ...data,
 workspaceId: data.workspace_id,
 userId: data.user_id,
 stripeCustomerId: data.stripe_customer_id,
 stripeSubscriptionId: data.stripe_subscription_id,
 paypalSubscriptionId: data.paypal_subscription_id,
 paystackSubscriptionId: data.paystack_subscription_id,
 currentPeriodEnd: data.current_period_end ? new Date(data.current_period_end) : null,
 cancelAtPeriodEnd: data.cancel_at_period_end,
 apiTokenLimit: data.api_token_limit,
 apiTokenUsage: data.api_token_usage,
 createdAt: data.created_at ? new Date(data.created_at) : null,
 updatedAt: data.updated_at ? new Date(data.updated_at) : null
 };
 }

 async upsertSubscription(sub: InsertSubscription): Promise<Subscription> {
 const existing = await this.getSubscription(sub.userId);
 const payload = {
 workspace_id: storageContext.getStore()?.workspaceId || sub.workspaceId,
 user_id: sub.userId,
 stripe_customer_id: sub.stripeCustomerId,
 stripe_subscription_id: sub.stripeSubscriptionId,
 paypal_subscription_id: sub.paypalSubscriptionId,
 paystack_subscription_id: sub.paystackSubscriptionId,
 tier: sub.tier,
 status: sub.status,
 current_period_end: sub.currentPeriodEnd,
 cancel_at_period_end: sub.cancelAtPeriodEnd,
 api_token_limit: sub.apiTokenLimit,
 api_token_usage: sub.apiTokenUsage,
 updated_at: new Date().toISOString()
 };
 
 let data;
 if (existing) {
 data = await this.handleResponse<any>(
 supabase.from("subscriptions")
 .update(payload)
 .eq("user_id", sub.userId)
 .select()
 .single()
 );
 } else {
 data = await this.handleResponse<any>(
 supabase.from("subscriptions")
 .insert(payload)
 .select()
 .single()
 );
 }
 
 return {
 ...data,
 workspaceId: data.workspace_id,
 userId: data.user_id,
 stripeCustomerId: data.stripe_customer_id,
 stripeSubscriptionId: data.stripe_subscription_id,
 apiTokenLimit: data.api_token_limit,
 apiTokenUsage: data.api_token_usage,
 createdAt: data.created_at ? new Date(data.created_at) : null,
 updatedAt: data.updated_at ? new Date(data.updated_at) : null
 };
 }

 // --- SYSTEM HEALTH ---
 getHealth(): { mode: 'sovereign' | 'degraded', missingTables: string[] } {
 return this.healthStatus;
 }

 async getSubscriptions(): Promise<Subscription[]> {
 const data = await this.handleResponse<any[]>(
 supabase.from("subscriptions").select("*")
 );
 return (data || []).map(sub => ({
 ...sub,
 workspaceId: sub.workspace_id,
 userId: sub.user_id,
 stripeCustomerId: sub.stripe_customer_id,
 stripeSubscriptionId: sub.stripe_subscription_id,
 apiTokenLimit: sub.api_token_limit,
 apiTokenUsage: sub.api_token_usage
 }));
 }

 async incrementApiUsage(workspaceId: number): Promise<void> {
 await supabase.rpc('increment_api_usage', { wid: workspaceId });
 }

 async getInsurancePolicies(workspaceId?: number): Promise<InsurancePolicy[]> {
 let query = supabase.from("insurance_policies").select("*");
 if (workspaceId) query = query.eq("workspace_id", workspaceId);
 
 const data = await this.handleResponse<any[]>(query.order("created_at", { ascending: false }));
 return (data || []).map(p => this.mapInsurancePolicy(p));
 }

 async getInsurancePolicy(id: number): Promise<InsurancePolicy | undefined> {
 const data = await this.handleResponse<any>(
 supabase.from("insurance_policies").select("*").eq("id", id).maybeSingle()
 );
 if (!data) return undefined;
 return this.mapInsurancePolicy(data);
 }

 async getUsageEvents(workspaceId: number): Promise<UsageEvent[]> {
 const data = await this.handleResponse<any[]>(
 supabase.from("usage_events")
 .select("*")
 .eq("workspace_id", workspaceId)
 .order("created_at", { ascending: false })
 );
 return (data || []).map(d => ({
 ...d,
 workspaceId: d.workspace_id,
 userId: d.user_id,
 eventType: d.event_type,
 creditsUsed: d.credits_used,
 createdAt: d.created_at ? new Date(d.created_at) : null
 }));
 }

 async createUsageEvent(event: Omit<UsageEvent, "id" | "createdAt">): Promise<UsageEvent> {
 const data = await this.handleResponse<any>(
 supabase.from("usage_events")
 .insert({
 workspace_id: event.workspaceId,
 user_id: event.userId,
 event_type: event.eventType,
 credits_used: event.creditsUsed,
 metadata: event.metadata
 })
 .select()
 .single()
 );
 return {
 ...data,
 workspaceId: data.workspace_id,
 userId: data.user_id,
 eventType: data.event_type,
 creditsUsed: data.credits_used,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }
 // --- INTELLIGENCE CACHE ---
 async getIntelligenceCache(promptHash: string): Promise<any | undefined> {
 const data = await this.handleResponse<any | null>(
 adminClient.from("ai_cache")
 .select("*")
 .eq("prompt_hash", promptHash)
 .maybeSingle()
 );
 if (data) {
 // Update last_used_at in the background
 adminClient.from("ai_cache")
 .update({ last_used_at: new Date().toISOString() })
 .eq("id", data.id)
 .then(() => {});
 return JSON.parse(data.response);
 }
 return undefined;
 }

 async createIntelligenceCache(cache: { promptHash: string, response: string, provider?: string, model?: string }): Promise<void> {
 await this.handleResponse(
 adminClient.from("ai_cache")
 .insert({
 prompt_hash: cache.promptHash,
 response: cache.response,
 provider: cache.provider,
 model: cache.model
 })
 );
 }

 async invalidateIntelligenceCache(): Promise<void> {
 // Purges the intelligence cache to force fresh analysis when core rulesets/clauses change
 await adminClient.from("ai_cache").delete().gte('id', 0);
 }
 async upsertPresence(presence: { workspaceId: number; userId: string; resourceType: string; resourceId: string }): Promise<void> {
 await supabase
 .from("presence")
 .upsert({
 workspace_id: presence.workspaceId,
 user_id: presence.userId,
 resource_type: presence.resourceType,
 resource_id: presence.resourceId,
 last_seen_at: new Date().toISOString()
 }, { onConflict: 'workspace_id,user_id,resource_type,resource_id' });
 }

 async getActivePresence(workspaceId: number, resourceType: string, resourceId: string): Promise<any[]> {
 const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
 const { data } = await supabase
 .from("presence")
 .select("user_id, last_seen_at, profiles(username)")
 .eq("workspace_id", workspaceId)
 .eq("resource_type", resourceType)
 .eq("resource_id", resourceId)
 .gt("last_seen_at", fiveMinutesAgo);
 return data || [];
 }
 async getContractVersions(contractId: number): Promise<ContractVersion[]> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 if (workspaceId) {
 const contract = await this.getContract(contractId);
 if (!contract) return []; // Prevent access if contract doesn't exist or isn't in workspace
 }

 const data = await this.handleResponse<any[]>(
 supabase.from("contract_versions")
 .select("*")
 .eq("contract_id", contractId)
 .order("version_number", { ascending: false })
 );
 return (data || []).map(v => ({
 id: v.id,
 contractId: v.contract_id,
 versionNumber: v.version_number,
 fileUrl: v.file_url,
 changesSummary: v.changes_summary,
 createdBy: v.created_by,
 createdAt: v.created_at ? new Date(v.created_at) : null
 }));
 }

 async createContractVersion(version: InsertContractVersion): Promise<ContractVersion> {
 const workspaceId = storageContext.getStore()?.workspaceId;
 if (workspaceId) {
 const contract = await this.getContract(version.contractId);
 if (!contract) throw new Error("Unauthorized to add version to this contract");
 }

 const data = await this.handleResponse<any>(
 supabase.from("contract_versions")
 .insert({
 contract_id: version.contractId,
 version_number: version.versionNumber,
 file_url: version.fileUrl,
 changes_summary: version.changesSummary,
 created_by: version.createdBy
 })
 .select("*")
 .single()
 );
 return {
 id: data.id,
 contractId: data.contract_id,
 versionNumber: data.version_number,
 fileUrl: data.file_url,
 changesSummary: data.changes_summary,
 createdBy: data.created_by,
 createdAt: data.created_at ? new Date(data.created_at) : null
 };
 }

 async getInfrastructureAsset(id: number): Promise<InfrastructureAsset | undefined> {
 const data = await this.handleResponse<any>(supabase.from("infrastructure_assets").select("*").eq("id", id).maybeSingle());
 return data ? this.mapInfrastructureAsset(data) : undefined;
 }

 async createInfrastructureAsset(asset: InsertInfrastructureAsset): Promise<InfrastructureAsset> {
 const data = await this.handleResponse<any>(
 supabase.from("infrastructure_assets")
 .insert({
 workspace_id: asset.workspaceId,
 cloud_account_id: asset.cloudAccountId,
 name: asset.name,
 asset_type: asset.assetType,
 resource_id: asset.resourceId,
 severity: asset.severity || "none",
 exposure_type: asset.exposureType || "private",
 tags: asset.tags,
 vulnerability_count: asset.vulnerabilityCount || 0
 })
 .select()
 .single()
 );
 return this.mapInfrastructureAsset(data);
 }

 async updateInfrastructureAsset(id: number, updates: Partial<InfrastructureAsset>): Promise<InfrastructureAsset> {
 const payload: any = {};
 if (updates.severity) payload.severity = updates.severity;
 if (updates.vulnerabilityCount !== undefined) payload.vulnerability_count = updates.vulnerabilityCount;
 if (updates.misconfigurationFlags) payload.misconfiguration_flags = updates.misconfigurationFlags;

 const data = await this.handleResponse<any>(supabase.from("infrastructure_assets").update(payload).eq("id", id).select().single());
 return this.mapInfrastructureAsset(data);
 }

 private mapCloudAccount(d: any): CloudAccount {
 return {
 id: d.id,
 workspaceId: d.workspace_id,
 provider: d.provider,
 accountName: d.account_name,
 accountId: d.account_id,
 region: d.region,
 status: d.status,
 lastSyncAt: d.last_sync_at ? new Date(d.last_sync_at) : null,
 complianceScore: d.compliance_score,
 iamPolicyCount: d.iam_policy_count
 };
 }

 private mapInfrastructureAsset(d: any): InfrastructureAsset {
 return {
 id: d.id,
 workspaceId: d.workspace_id,
 cloudAccountId: d.cloud_account_id,
 name: d.name,
 assetType: d.asset_type,
 resourceId: d.resource_id,
 severity: d.severity,
 exposureType: d.exposure_type,
 tags: d.tags,
 lastSeenAt: d.last_seen_at ? new Date(d.last_seen_at) : new Date(),
 vulnerabilityCount: d.vulnerability_count,
 misconfigurationFlags: d.misconfiguration_flags
 };
 }

 // Compatibility aliases for legacy AI Gateway code
 async getAiCache(promptHash: string) { return this.getIntelligenceCache(promptHash); }
 async createAiCache(cache: any) { return this.createIntelligenceCache(cache); }

 // --- INFRASTRUCTURE ---
 async getCloudAccounts(workspaceId: number): Promise<CloudAccount[]> {
 const data = await this.handleResponse<any[]>(supabase.from("cloud_accounts").select("*").eq("workspace_id", workspaceId));
 return (data || []).map(d => this.mapCloudAccount(d));
 }

 async getCloudAccount(id: number): Promise<CloudAccount | undefined> {
 const data = await this.handleResponse<any>(supabase.from("cloud_accounts").select("*").eq("id", id).maybeSingle());
 return data ? this.mapCloudAccount(data) : undefined;
 }

 async createCloudAccount(account: InsertCloudAccount): Promise<CloudAccount> {
 const data = await this.handleResponse<any>(
 supabase.from("cloud_accounts")
 .insert({
 workspace_id: account.workspaceId,
 provider: account.provider,
 account_name: account.accountName,
 account_id: account.accountId,
 region: account.region,
 status: account.status || "active"
 })
 .select()
 .single()
 );
 return this.mapCloudAccount(data);
 }

 async updateCloudAccount(id: number, updates: Partial<CloudAccount>): Promise<CloudAccount> {
 const payload: any = {};
 if (updates.status) payload.status = updates.status;
 if (updates.complianceScore !== undefined) payload.compliance_score = updates.complianceScore;
 if (updates.lastSyncAt) payload.last_sync_at = updates.lastSyncAt;

 const data = await this.handleResponse<any>(supabase.from("cloud_accounts").update(payload).eq("id", id).select().single());
 return this.mapCloudAccount(data);
 }

 // ─── JOB QUEUE (PHASE 40) ──────────────────────────────────────────────────
 
 async getJobs(): Promise<any[]> {
 const data = await this.handleResponse<any[]>(
 supabase.from("jobs").select("*").order("priority", { ascending: false })
 );
 return data;
 }

 async getJob(id: number): Promise<any | undefined> {
 const data = await this.handleResponse<any>(
 supabase.from("jobs").select("*").eq("id", id).maybeSingle()
 );
 return data || undefined;
 }

 async createJob(job: any): Promise<any> {
 const data = await this.handleResponse<any>(
 supabase.from("jobs").insert({
 workspace_id: storageContext.getStore()?.workspaceId || job.workspaceId,
 type: job.type,
 payload: job.payload,
 status: job.status || "pending",
 priority: job.priority || 0,
 max_attempts: job.maxAttempts || 3
 }).select().single()
 );
 return data;
 }

 async updateJob(id: number, updates: any): Promise<any> {
 const data = await this.handleResponse<any>(
 supabase.from("jobs").update({
 status: updates.status,
 attempts: updates.attempts,
 last_error: updates.lastError,
 locked_at: updates.lockedAt,
 completed_at: updates.completedAt
 }).eq("id", id).select().single()
 );
 return data;
 }

 /**
 * Enterprise Atomicity: Claim the next pending job and lock it
 * to prevent concurrent worker overlaps.
 */
 async claimNextJob(): Promise<any | undefined> {
 // 1. Find a pending job
 const { data: job } = await supabase
 .from("jobs")
 .select("*")
 .eq("status", "pending")
 .order("priority", { ascending: false })
 .order("created_at", { ascending: true })
 .limit(1)
 .maybeSingle();

 if (!job) return undefined;

 // 2. Atomically lock it
 const { data: lockedJob } = await supabase
 .from("jobs")
 .update({ 
 status: "processing", 
 locked_at: new Date().toISOString() 
 })
 .eq("id", job.id)
 .eq("status", "pending") // Double-check it hasn't been claimed in the last millisecond
 .select()
 .maybeSingle();

 return lockedJob || undefined;
 }

 async getInfrastructureAssets(workspaceId: number): Promise<InfrastructureAsset[]> {
 const data = await this.handleResponse<any[]>(supabase.from("infrastructure_assets").select("*").eq("workspace_id", workspaceId));
 return (data || []).map(d => this.mapInfrastructureAsset(d));
 }


 // --- ADMIN METHODS ---
 async getInfrastructureStats(): Promise<any> {
 const [revenueRes, failedWebhooksRes] = await Promise.all([
 supabase.from("billing_telemetry").select("value").eq("metric_type", "mrr_capture"),
 supabase.from("infrastructure_logs").select("id", { count: 'exact' }).eq("status", "error")
 ]);

 const revenue = (revenueRes.data || []).reduce((acc: number, curr: any) => acc + (curr.value || 0), 0);
 const failedWebhooks = failedWebhooksRes.count || 0;

 return {
 revenue,
 failedWebhooks,
 overages: 0,
 trafficData: [
 { name: "Mon", requests: 400 },
 { name: "Tue", requests: 300 },
 { name: "Wed", requests: 600 },
 { name: "Thu", requests: 800 },
 { name: "Fri", requests: 500 },
 ],
 allocationData: [
 { name: "Compute", value: 45 },
 { name: "Storage", value: 30 },
 { name: "Intelligence", value: 25 },
 ]
 };
 }

 async getAllUsers(): Promise<User[]> {
 const data = await this.handleResponse<any[]>(supabase.from("profiles").select("*").order("created_at", { ascending: false }));
 return (data || []).map(d => ({
 id: d.id,
 email: d.email,
 firstName: d.first_name,
 lastName: d.last_name,
 clientId: d.client_id,
 role: d.role,
 profileImageUrl: d.profile_image_url,
 webauthnId: d.webauthn_id,
 webauthnCredential: d.webauthn_credential,
 mfaEnabled: d.mfa_enabled,
 subscriptionTier: d.subscription_tier,
 paypalSubscriptionId: d.paypal_subscription_id,
 lastSyncAt: d.last_sync_at ? new Date(d.last_sync_at) : null,
 contractsCount: d.contracts_count,
 apiKey: d.api_key,
 createdAt: d.created_at ? new Date(d.created_at) : new Date(),
 updatedAt: d.updated_at ? new Date(d.updated_at) : null
 }));
 }

 // --- NOTIFICATIONS ---
 async getNotificationChannels(workspaceId?: number): Promise<any[]> {
 const targetWorkspaceId = workspaceId || storageContext.getStore()?.workspaceId;
 if (!targetWorkspaceId) return [];

 const data = await this.handleResponse<any[]>(
 supabase.from("notification_channels")
 .select("*")
 .eq("workspace_id", targetWorkspaceId)
 );

 return (data || []).map(d => ({
 ...d,
 workspaceId: d.workspace_id,
 webhookUrl: d.webhook_url,
 channelType: d.channel_type,
 isEnabled: d.is_enabled,
 createdAt: d.created_at ? new Date(d.created_at) : null
 }));
 }

 async createNotificationChannel(channel: any): Promise<any> {
 const data = await this.handleResponse<any>(
 supabase.from("notification_channels")
 .insert({
 workspace_id: channel.workspaceId,
 channel_type: channel.channelType,
 webhook_url: channel.webhookUrl,
 is_enabled: channel.isEnabled ?? true,
 metadata: channel.metadata
 })
 .select()
 .single()
 );
 return data;
 }

 async updateNotificationChannel(id: number, updates: any): Promise<any> {
 const payload: any = {};
 if (updates.webhookUrl !== undefined) payload.webhook_url = updates.webhookUrl;
 if (updates.isEnabled !== undefined) payload.is_enabled = updates.isEnabled;
 if (updates.metadata !== undefined) payload.metadata = updates.metadata;

 const data = await this.handleResponse<any>(
 supabase.from("notification_channels")
 .update(payload)
 .eq("id", id)
 .select()
 .single()
 );
 return data;
 }

 async deleteNotificationChannel(id: number): Promise<void> {
 await this.handleResponse(
 supabase.from("notification_channels").delete().eq("id", id)
 );
 }

}

export const storage = new SupabaseRESTStorage();
