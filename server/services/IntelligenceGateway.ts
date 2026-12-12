import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { storage } from "../storage.js";
import { createHash } from "crypto";
import { ContractRuleAnalyzer } from "./ContractRuleAnalyzer.js";

/**
 * SOVEREIGN INTELLIGENCE GATEWAY: Sovereign Intelligence Layer
 *
 * Implements a unified multi-provider fallback mechanism for all intelligence interactions.
 * Resilience Path: DeepSeek (Primary) -> OpenAI (Secondary) -> Anthropic (Expert) -> Local (Sovereign)
 */
export class IntelligenceGateway {
 private static openaiClient: OpenAI | null = null;
 private static deepseekClient: OpenAI | null = null;
 private static anthropicClient: Anthropic | null = null;
 private static geminiClient: GoogleGenerativeAI | null = null;

 private static readonly FAILURE_THRESHOLD = 3;
 private static readonly OPEN_TIMEOUT = 60000;

 private static circuitBreaker: Record<string, { 
 failures: number; 
 state: 'CLOSED' | 'OPEN' | 'HALF_OPEN'; 
 nextAttempt: number;
 requestInProgress: boolean;
 }> = {
 deepseek: { failures: 0, state: 'CLOSED', nextAttempt: 0, requestInProgress: false },
 openai: { failures: 0, state: 'CLOSED', nextAttempt: 0, requestInProgress: false },
 gemini: { failures: 0, state: 'CLOSED', nextAttempt: 0, requestInProgress: false },
 anthropic: { failures: 0, state: 'CLOSED', nextAttempt: 0, requestInProgress: false },
 huggingface: { failures: 0, state: 'CLOSED', nextAttempt: 0, requestInProgress: false },
 local: { failures: 0, state: 'CLOSED', nextAttempt: 0, requestInProgress: false }
 };

 private static getOrInitCB(provider: string) {
   if (!this.circuitBreaker[provider]) {
     this.circuitBreaker[provider] = { failures: 0, state: 'CLOSED', nextAttempt: 0, requestInProgress: false };
   }
   return this.circuitBreaker[provider];
 }

 private static resolveBudgetModel(requestedModel: string): string {
   const isOpenRouter = this.openaiKey.startsWith("sk-or-") || (process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || "").includes("openrouter.ai");
   let baseModel = requestedModel;
   if (process.env.USE_PREMIUM_GPT4O !== "true" && (requestedModel === "gpt-4o" || requestedModel === "gpt-4-turbo" || requestedModel === "gpt-3.5-turbo")) {
     baseModel = process.env.OPENAI_DEFAULT_MODEL || "gpt-4o-mini";
   }
   if (isOpenRouter && !baseModel.includes("/")) {
     return `openai/${baseModel}`;
   }
   return baseModel;
 }

 // Lazy Key Accessors
 private static get openaiKey() {
   const k1 = process.env.OPENAI_API_KEY;
   const k2 = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
   if (k1 && k1.startsWith("sk-or-")) return k1;
   if (k2 && k2.startsWith("sk-or-")) return k2;
   return k2 || k1 || "missing";
 }
 private static get deepseekKey() { return process.env.DEEPSEEK_API_KEY || "missing"; }
 private static get anthropicKey() { return process.env.ANTHROPIC_API_KEY || "missing"; }
 private static get geminiKey() { return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "missing"; }
 private static get hfToken() { return process.env.HF_TOKEN || "missing"; }

 private static isProviderAvailable(provider: string): boolean {
 const cb = this.getOrInitCB(provider);
 const now = Date.now();

 if (cb.state === 'OPEN') {
 if (now >= cb.nextAttempt) {
 cb.state = 'HALF_OPEN';
 cb.requestInProgress = true;
 storage.createInfrastructureLog({
 component: "IntelligenceGateway",
 event: "CIRCUIT_BREAKER_HALF_OPEN",
 status: "recovering",
 actionTaken: `Circuit Breaker for ${provider} entering HALF_OPEN. Testing recovery...`
 }).catch(() => {});
 return true;
 }
 return false;
 }

 if (cb.state === 'HALF_OPEN' && cb.requestInProgress) {
 // Only allow one request at a time in HALF_OPEN
 return false;
 }

 return true;
 }

 private static async recordFailure(provider: string) {
 const cb = this.getOrInitCB(provider);
 cb.requestInProgress = false;
 cb.failures += 1;
 
 // If we fail in HALF_OPEN, we immediately go back to OPEN and reset timer
 if (cb.state === 'HALF_OPEN') {
 await storage.createInfrastructureLog({
 component: "IntelligenceGateway",
 event: "CIRCUIT_BREAKER_RECOVERY_FAILED",
 status: "critical",
 actionTaken: `Recovery test failed for ${provider}. Returning to OPEN state.`
 }).catch(() => {});
 return;
 }

 if (cb.failures >= this.FAILURE_THRESHOLD) {
 cb.state = 'OPEN';
 cb.nextAttempt = Date.now() + this.OPEN_TIMEOUT;
 
 await storage.createInfrastructureLog({
 component: "IntelligenceGateway",
 event: "CIRCUIT_BREAKER_TRIPPED",
 status: "critical",
 actionTaken: `Circuit breaker opened for ${provider} after ${cb.failures} failures. Next attempt at ${new Date(cb.nextAttempt).toLocaleTimeString()}.`
 }).catch(() => {});
 }
 }

 private static recordSuccess(provider: string) {
 const cb = this.getOrInitCB(provider);
 cb.requestInProgress = false;
 if (cb.state === 'HALF_OPEN' || cb.state === 'OPEN') {
 cb.state = 'CLOSED';
 cb.failures = 0;
 storage.createInfrastructureLog({
 component: "IntelligenceGateway",
 event: "CIRCUIT_BREAKER_CLOSED",
 status: "resolved",
 actionTaken: `Circuit Breaker CLOSED for ${provider}. Recovery successful.`
 }).catch(() => {});
 } else {
 cb.failures = 0;
 }
 }

 private static getOpenAI(): OpenAI {
 const key = this.openaiKey;
 const isOpenRouter = key.startsWith("sk-or-") || (process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || "").includes("openrouter.ai");
 const targetBaseUrl = isOpenRouter ? "https://openrouter.ai/api/v1" : process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
 if (!this.openaiClient || (this.openaiClient as any).apiKey !== key) {
 this.openaiClient = new OpenAI({
 apiKey: key,
 baseURL: targetBaseUrl,
 defaultHeaders: isOpenRouter ? { "HTTP-Referer": "https://costloci.com", "X-Title": "Costloci" } : undefined,
 });
 }
 return this.openaiClient;
 }

 private static getDeepSeek(): OpenAI {
 const key = this.deepseekKey;
 if (!this.deepseekClient || (this.deepseekClient as any).apiKey !== key) {
 this.deepseekClient = new OpenAI({
 apiKey: key,
 baseURL: "https://api.deepseek.com",
 });
 }
 return this.deepseekClient;
 }

 private static getAnthropic(): Anthropic {
 const key = this.anthropicKey;
 if (!this.anthropicClient || this.anthropicClient.apiKey !== key) {
 this.anthropicClient = new Anthropic({
 apiKey: key,
 });
 }
 return this.anthropicClient;
 }

 private static getGemini(): GoogleGenerativeAI {
 const key = this.geminiKey;
 if (!this.geminiClient) {
 this.geminiClient = new GoogleGenerativeAI(key);
 }
 return this.geminiClient;
 }

 private static sanitizeParamsForProvider(params: any, provider: string): any {
 const sanitized = { ...params };
 if (provider !== 'openai' && provider !== 'anthropic') {
 delete sanitized.response_format;
 }
 return sanitized;
 }

 /**
 * Helper for robust API execution with Exponential Backoff (Phase 38 Hardening)
 */
 private static async withRetryAndTimeout<T>(fn: () => Promise<T>, timeoutMs = 25000, maxRetries = 1): Promise<T> {
 for (let attempt = 1; attempt <= maxRetries; attempt++) {
 let timeoutId: any;
 try {
 const timeoutPromise = new Promise<never>((_, reject) => {
 timeoutId = setTimeout(() => reject(new Error("Request timed out")), timeoutMs);
 });
 const result = await Promise.race([fn(), timeoutPromise]);
 clearTimeout(timeoutId);
 return result;
 } catch (error: any) {
 clearTimeout(timeoutId);
 if (attempt === maxRetries) {
 throw error;
 }

 const backoffMs = 1000 * Math.pow(2, attempt - 1);
 console.warn(`[INTELLIGENCE-GATEWAY] Attempt ${attempt} failed: ${error.message}. Backing off for ${backoffMs}ms...`);
 
 await storage.createInfrastructureLog({
 component: "IntelligenceGateway",
 event: "REQUEST_RETRY",
 status: "analyzing",
 actionTaken: `Attempt ${attempt} failed: ${error.message}. Exponential backoff: ${backoffMs}ms.`
 }).catch(() => {});

 await new Promise(res => setTimeout(res, backoffMs));
 }
 }
 throw new Error("Maximum retries exhausted");
 }

 /**
 * Resilient completion endpoint with Multi-Provider Fallback & Semantic Caching
 */
 static async createCompletion(params: OpenAI.Chat.ChatCompletionCreateParamsNonStreaming): Promise<string> {
 const clonedMessages = (params.messages || []).map((m: any) => ({ ...m }));
 const hasSystemMessage = clonedMessages.some((m: any) => m.role === 'system');
 if (!hasSystemMessage) {
   clonedMessages.unshift({
     role: "system",
     content: "You are a precise legal and cybersecurity contract analyst for Costloci. Respond concisely with verified facts grounded strictly in the provided text without hallucinating external citations or unstated metrics."
   } as any);
 } else {
   const sysMsgIndex = clonedMessages.findIndex((m: any) => m.role === 'system');
   if (sysMsgIndex !== -1 && !String(clonedMessages[sysMsgIndex].content).includes("without hallucinating")) {
     clonedMessages[sysMsgIndex].content += "\nRespond strictly based on the provided input without inventing facts, statutes, or URLs.";
   }
 }

 const effectiveParams: OpenAI.Chat.ChatCompletionCreateParamsNonStreaming = {
   ...params,
   messages: clonedMessages,
   max_tokens: params.max_tokens ?? 1400,
   temperature: params.temperature ?? 0.2,
 };

 const promptText = clonedMessages.map(m => `${m.role}:${m.content}`).join("|");
 const promptHash = createHash("sha256").update(promptText).digest("hex");

 // 2. Cache Layer
 try {
   const cached = await storage.getIntelligenceCache(promptHash);
   if (cached && !String(cached).includes('"sovereign_fallback"')) return cached;
 } catch (e: any) {
   await storage.createInfrastructureLog({
     component: "IntelligenceGateway",
     event: "CACHE_FAILURE",
     status: "analyzing",
     actionTaken: `Cache lookup failed: ${e.message}`
   }).catch(() => {});
 }

 let responseContent = "";
 let usedProvider = "openai";
 let usedModel = effectiveParams.model;

 const tryOpenAI = async () => {
   if (responseContent || this.openaiKey === "missing" || !this.isProviderAvailable("openai")) return;
   try {
     const oaParams = { ...effectiveParams, model: this.resolveBudgetModel(effectiveParams.model) };
     const response: any = await this.withRetryAndTimeout(() => this.getOpenAI().chat.completions.create(oaParams));
     responseContent = response.choices[0]?.message?.content || "";
     if (responseContent) {
       usedProvider = "openai";
       usedModel = oaParams.model;
       this.recordSuccess("openai");
     }
   } catch (error: any) {
     this.recordFailure("openai");
     await storage.createInfrastructureLog({
       component: "IntelligenceGateway",
       event: "AI_FALLBACK_TRIGGERED",
       status: "analyzing",
       actionTaken: `OpenAI/OpenRouter failed: ${error.message}`
     }).catch(() => {});
   }
 };

 const tryDeepSeek = async () => {
   if (responseContent || this.deepseekKey === "missing" || !this.isProviderAvailable("deepseek")) return;
   try {
     const dsParams = this.sanitizeParamsForProvider({ ...effectiveParams, model: effectiveParams.model.includes('gpt') ? 'deepseek-chat' : effectiveParams.model }, 'deepseek');
     const response: any = await this.withRetryAndTimeout(() => this.getDeepSeek().chat.completions.create(dsParams as any));
     responseContent = response.choices[0]?.message?.content || "";
     if (responseContent) {
       usedProvider = "deepseek";
       usedModel = dsParams.model;
       this.recordSuccess("deepseek");
     }
   } catch (error: any) {
     const cb = this.getOrInitCB("deepseek");
     if (error?.status === 401 || String(error?.message).includes("401")) {
       cb.state = 'OPEN';
       cb.nextAttempt = Date.now() + 10 * 60 * 1000;
     } else {
       this.recordFailure("deepseek");
     }
     await storage.createInfrastructureLog({
       component: "IntelligenceGateway",
       event: "AI_FALLBACK_TRIGGERED",
       status: "analyzing",
       actionTaken: `DeepSeek failed: ${error.message}`
     }).catch(() => {});
   }
 };

 // Prefer OpenRouter when configured (`sk-or-`), otherwise DeepSeek -> OpenAI
 if (this.openaiKey.startsWith("sk-or-") && process.env.PREFER_DEEPSEEK !== "true") {
   await tryOpenAI();
   await tryDeepSeek();
 } else {
   await tryDeepSeek();
   await tryOpenAI();
 }

 // 3.3. Google Gemini (Flash - Cost-effective & Free-tier friendly)
 if (!responseContent && this.geminiKey !== "missing" && this.isProviderAvailable("gemini")) {
   try {
     const gemModelName = process.env.GEMINI_MODEL || "gemini-2.0-flash";
     const model = this.getGemini().getGenerativeModel({
       model: gemModelName,
       generationConfig: effectiveParams.response_format?.type === "json_object" ? { responseMimeType: "application/json" } : undefined,
     });
     const joined = clonedMessages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join("\n\n");
     const res: any = await this.withRetryAndTimeout(() => model.generateContent(joined));
     responseContent = res?.response?.text?.() || "";
     if (responseContent) {
       usedProvider = "gemini";
       usedModel = gemModelName;
       this.recordSuccess("gemini");
     }
   } catch (error: any) {
     this.recordFailure("gemini");
     await storage.createInfrastructureLog({
       component: "IntelligenceGateway",
       event: "AI_FALLBACK_TRIGGERED",
       status: "analyzing",
       actionTaken: `Gemini failed: ${error.message}`
     }).catch(() => {});
   }
 }

 // 3.4. Anthropic (Expert Legal Reasoning)
 if (!responseContent && this.anthropicKey !== "missing" && this.isProviderAvailable("anthropic")) {
   try {
     const systemPrompt = clonedMessages.find(m => m.role === 'system')?.content || "";
     const userMessages = clonedMessages.filter(m => m.role !== 'system').map(m => ({
       role: m.role as "user" | "assistant",
       content: m.content as string
     }));
     const response = await this.withRetryAndTimeout(() => this.getAnthropic().messages.create({
       model: "claude-3-5-haiku-latest",
       max_tokens: effectiveParams.max_tokens || 1400,
       system: systemPrompt as string,
       messages: userMessages
     }));
     responseContent = (response.content[0] as any)?.text || "";
     if (responseContent) {
       usedProvider = "anthropic";
       usedModel = "claude-3-5-haiku-latest";
       this.recordSuccess("anthropic");
     }
   } catch (error: any) {
     this.recordFailure("anthropic");
   }
 }

 // 3.5. Hugging Face & Local AI (if explicitly configured)
 if (!responseContent && this.hfToken !== "missing" && this.isProviderAvailable("huggingface")) {
   try {
     const hfModelId = process.env.HF_MODEL_ID || "mistralai/Mistral-7B-Instruct-v0.3";
     const response = await this.withRetryAndTimeout(async () => {
       const res = await fetch(`https://api-inference.huggingface.co/models/${hfModelId}`, {
         method: "POST",
         headers: { "Authorization": `Bearer ${this.hfToken}`, "Content-Type": "application/json" },
         body: JSON.stringify({
           inputs: promptText.slice(0, 6000),
           parameters: { max_new_tokens: 512, return_full_text: false }
         }),
       });
       if (!res.ok) throw new Error(`HF Error: ${res.statusText}`);
       const data = await res.json();
       return data[0]?.generated_text || "";
     }, 20000);
     if (response) {
       responseContent = response;
       usedProvider = "huggingface";
       usedModel = hfModelId;
       this.recordSuccess("huggingface");
     }
   } catch {
     this.recordFailure("huggingface");
   }
 }

 if (!responseContent && process.env.LOCAL_AI_BASE_URL && !process.env.LOCAL_AI_BASE_URL.includes("127.0.0.1:0") && this.isProviderAvailable("local")) {
   try {
     const localBase = process.env.LOCAL_AI_BASE_URL;
     const localOpenAI = new OpenAI({ apiKey: "local-bypass", baseURL: localBase });
     const localModel = process.env.LOCAL_AI_MODEL || "deepseek-r1:1.5b";
     const localParams = this.sanitizeParamsForProvider({ ...effectiveParams, model: localModel }, 'local');
     const response: any = await this.withRetryAndTimeout(() => localOpenAI.chat.completions.create(localParams as any), 5000);
     responseContent = response.choices[0]?.message?.content || "";
     if (responseContent) {
       usedProvider = "local";
       usedModel = localModel;
       this.recordSuccess("local");
     }
   } catch {
     this.recordFailure("local");
   }
 }

 // 4. Deterministic Rules Fallback Signal (never cached)
 if (!responseContent) {
   await storage.createInfrastructureLog({
     component: "IntelligenceGateway",
     event: "DETERMINISTIC_RULES_FALLBACK",
     status: "analyzing",
     actionTaken: "External LLM providers exhausted or unavailable. Callers falling back to deterministic rules engine."
   }).catch(() => {});
   return this.executeSovereignFallback(effectiveParams);
 }

 try {
   await storage.createIntelligenceCache({ promptHash, response: JSON.stringify(responseContent), provider: usedProvider, model: usedModel });
 } catch (e) { }

 return responseContent;
 }

 /**
 * Resilient Streaming Endpoint
 */
 static async createStreamingCompletion(params: OpenAI.Chat.ChatCompletionCreateParamsStreaming): Promise<any> {
 const tryOpenAIStream = async () => {
   if (this.openaiKey === "missing" || !this.isProviderAvailable("openai")) return null;
   const oaParams = { ...params, model: this.resolveBudgetModel(params.model) };
   return await this.withRetryAndTimeout(() => this.getOpenAI().chat.completions.create(oaParams) as any);
 };

 const tryDeepSeekStream = async () => {
   if (this.deepseekKey === "missing" || !this.isProviderAvailable("deepseek")) return null;
   const deepseekParams = this.sanitizeParamsForProvider({ ...params, model: params.model.includes('gpt') ? 'deepseek-chat' : params.model }, 'deepseek');
   return await this.withRetryAndTimeout(() => this.getDeepSeek().chat.completions.create(deepseekParams as any) as any);
 };

 const attempts = this.openaiKey.startsWith("sk-or-") && process.env.PREFER_DEEPSEEK !== "true"
   ? [tryOpenAIStream, tryDeepSeekStream]
   : [tryDeepSeekStream, tryOpenAIStream];

 let lastError: any = null;
 for (const attempt of attempts) {
   try {
     const stream = await attempt();
     if (stream) return stream;
   } catch (error: any) {
     lastError = error;
     console.warn(`[INTELLIGENCE-GATEWAY] Streaming provider failed: ${error.message}`);
   }
 }

 throw lastError || new Error("No Primary Providers Online");
 }

 /**
 * Cyber Insurance Analysis
 * Returns a structured JSON containing coverage limits, deductibles, exclusions, and claim risk score.
 */
 static async analyzeInsurancePolicy(documentText: string, workspaceId?: number): Promise<any> {
 // Phase 34: Usage Tracking
 if (workspaceId) {
 try { await storage.incrementApiUsage(workspaceId); } catch(e) {}
 }

 const prompt = `You are a Senior Cyber Insurance Underwriter and Legal Counsel.
Analyze the provided cyber insurance policy text to extract critical coverage metrics.
CONTEXTUALISE all findings: if a sub-limit is less than 10% of the aggregate, it is a HIGH RISK. 
If waiting periods for Business Interruption exceed 12 hours, it is a CRITICAL RISK for modern SaaS.

Required JSON Structure:
{
 "carrierName": "string",
 "policyNumber": "string",
 "coverageLimits": {
 "perOccurrence": "number (USD)",
 "annualAggregate": "number (USD)",
 "ransomwareSubLimit": "number (USD)",
 "socialEngineeringSubLimit": "number (USD)",
 "forensicInvestigationSubLimit": "number (USD)",
 "crisisManagementSubLimit": "number (USD)"
 },
 "deductibles": {
 "standard": "number (USD)",
 "ransomware": "number (USD)"
 },
 "waitingPeriods": {
 "businessInterruption": "string (e.g. '8 hours')",
 "systemFailure": "string"
 },
 "exclusions": ["string list of critical exclusions"],
 "notificationRequirements": {
 "timeToReport": "string",
 "mandatoryAuthorities": ["string"]
 },
 "claimRiskScore": "number (1-100)",
 "professionalOpinion": "string (Professional legal/underwriting summary)"
}

TEXT:
${documentText.slice(0, 30000)}`;

 try {
 const response = await this.createCompletion({
 model: "gpt-4o",
 messages: [{ role: "user", content: prompt }]
 });

 const analysis = JSON.parse(response.replace(/```json|```/g, ""));

 // ─── LEGAL & PROFESSIONAL SCORE CONTEXTUALISATION (40/30/20/10) ───────────────
 let score = 0;
 
 // 1. Exclusions Factor (40%)
 const exclusionCount = (analysis.exclusions?.length || 0);
 const exclusionScore = Math.min(exclusionCount * 10, 100) * 0.4;
 score += exclusionScore;
 
 // 2. Sub-Limits & Deductibles Factor (30%)
 const agg = analysis.coverageLimits?.annualAggregate || 1000000;
 const subLimits = [
 analysis.coverageLimits?.ransomwareSubLimit,
 analysis.coverageLimits?.socialEngineeringSubLimit,
 analysis.coverageLimits?.forensicInvestigationSubLimit
 ].filter(l => l && l < (agg * 0.2)).length;
 const limitScore = (subLimits / 3) * 100 * 0.3;
 score += limitScore;
 
 // 3. Waiting Periods Factor (20%)
 const waitHours = parseInt(analysis.waitingPeriods?.businessInterruption || "24");
 const waitScore = Math.min((waitHours / 24) * 100, 100) * 0.2;
 score += waitScore;
 
 // 4. Notification Requirements (10%)
 const hasReportingTime = !!analysis.notificationRequirements?.timeToReport;
 const notificationScore = (hasReportingTime ? 0 : 100) * 0.1;
 score += notificationScore;

 analysis.claimRiskScore = Math.round(score);

 // Usage Tracking: Deduct credits (1 credit for policy analysis)
 if (workspaceId) {
 await storage.logUsageEvent({
 workspaceId,
 eventType: 'insurance_analysis',
 creditsUsed: 1,
 metadata: { carrier: analysis.carrierName }
 });
 }

 return analysis;
 } catch (error: any) {
 console.error("[AI_GATEWAY] Policy Analysis Failed:", error.message);
 return { 
 carrierName: "Extraction Failed", 
 claimRiskScore: 99, 
 professionalOpinion: "A manual legal review is required as Intelligence extraction failed."
 };
 }
 }

 /**
 * Benchmarking Analysis
 */
 static async generateAnalysis(prompt: string): Promise<any> {
 try {
 const response = await this.createCompletion({
 model: "gpt-4o",
 messages: [{ role: "user", content: prompt }]
 });
 return JSON.parse(response.replace(/```json|```/g, ""));
 } catch (e) {
 return { error: "Benchmarking failed" };
 }
 }

 /**
 * Intelligence Clause Redlining
 * Returns a modified clause based on specific instructions and jurisdictional standards.
 */
 static async redlineClauseIntelligence(originalClause: string, standardLanguage: string, negotiationInstructions: string): Promise<string> {
 const prompt = `You are an expert cybersecurity attorney.
Original Clause: "${originalClause}"
Standard/Target Language: "${standardLanguage}"
Instructions from User: "${negotiationInstructions}"

Your task is to redline / rewrite the Original Clause to closer match the Standard Language or incorporate the User Instructions while remaining legally robust.
Return ONLY the newly written clause text without quotes or explanations.`;
 
 try {
 return await this.createCompletion({
 model: "gpt-4o",
 messages: [{ role: "user", content: prompt }]
 });
 } catch (error) {
 console.error("[IntelligenceGateway] Clause Redlining Failed:", error);
 return originalClause; // Fallback to original text if intelligence fails
 }
 }

 /**
 * Comprehensive Clause Comparison Intelligence
 * Analyzes deviation between contract text and standard library text.
 */
 static async compareClauseIntelligence(contractText: string, libraryText: string, category: string): Promise<any> {
 const prompt = `You are an expert legal intelligence specializing in cybersecurity contract auditing.
Compare the following Contract Text against the Standard Library Text for the category: ${category}.

[Contract Text]
${contractText}

[Standard Library Text]
${libraryText}

Analyze the deviation and provide a structured JSON response:
{
 "isPresent": boolean,
 "similarityScore": number (0-100),
 "deviationSeverity": "none" | "minor" | "moderate" | "major" | "critical",
 "riskImplications": "string describing risks of current language",
 "missingProvisions": ["string array of missing points"],
 "suggestedImprovements": "string recommending specific changes",
 "complianceImpact": "string describing impact on standards like KDPA/GDPR"
}
Return ONLY the JSON.`;

 try {
 const response = await this.createCompletion({
 model: "gpt-4o-mini",
 messages: [{ role: "user", content: prompt }],
 response_format: { type: "json_object" }
 });
 const parsed = JSON.parse(response.replace(/```json|```/g, ""));
 if (parsed?.status === "sovereign_fallback" || parsed?.similarityScore === undefined) {
   return ContractRuleAnalyzer.compareClauses(contractText, libraryText, category);
 }
 return parsed;
 } catch (error: any) {
 console.warn("[IntelligenceGateway] Clause Comparison fallback activated:", error.message);
 return ContractRuleAnalyzer.compareClauses(contractText, libraryText, category);
 }
 }

 /**
 * Parameter-Driven Intelligence Clause Generation
 * Drafts a custom clause based on multi-standard compliance and risk profile.
 */
 static async generateClauseIntelligence(params: {
 category: string;
 standards: string[];
 requirements: string;
 risks: string[];
 tone: string;
 }): Promise<any> {
 const prompt = `You are an elite legal intelligence drafter. Create a professional, legally enforceable ${params.category} clause.
Requirements:
- Standards: ${params.standards.join(", ")}
- Specific Needs: ${params.requirements}
- Risks to Mitigate: ${params.risks.join(", ")}
- Tone: ${params.tone} (e.g., vendor-favorable, client-favorable, balanced)

Provide a structured JSON response:
{
 "clauseText": "Full text of the drafted clause",
 "keyProvisions": ["list of main protections included"],
 "risksMitigated": ["list of risks addressed"],
 "implementationNotes": "instructions for legal teams",
 "optionalVariations": [
 { "tone": "string", "text": "variation text" }
 ]
}
Return ONLY the JSON.`;

 try {
 const response = await this.createCompletion({
 model: "gpt-4o-mini",
 messages: [{ role: "user", content: prompt }],
 response_format: { type: "json_object" }
 });
 const parsed = JSON.parse(response.replace(/```json|```/g, ""));
 if (parsed?.status === "sovereign_fallback" || !parsed?.clauseText) {
   return ContractRuleAnalyzer.generateClause(params);
 }
 return parsed;
 } catch (error: any) {
 console.warn("[IntelligenceGateway] Clause Generation fallback activated:", error.message);
 return ContractRuleAnalyzer.generateClause(params);
 }
 }

 /**
 * RE-EXPORTED ACCESSORS: For non-completion modalities (Images, Audio, etc.)
 * These provide centralized config access while still allowing specific SDK methods.
 */
 static get openai(): OpenAI {
 return this.getOpenAI();
 }

 static get anthropic(): Anthropic {
 return this.getAnthropic();
 }

 /**
 * Sovereign Fallback Handler (Offline/Isolation Mode)
 */
 private static executeSovereignFallback(params: OpenAI.Chat.ChatCompletionCreateParamsNonStreaming): string {
 return JSON.stringify({
 status: "sovereign_fallback",
 message: "The primary and secondary governance services are currently unavailable (Sovereign mode active). This addendum has been queued for manual review by enterprise legal operators.",
 draft: "Due to jurisdictional or network isolation, standard legal clauses could not be dynamically synthesized. Please use the pre-approved enterprise templates residing in the Clause Library for this remediation."
 });
 }

 /**
 * Returns a snapshot of the current intelligence infrastructure health.
 */
 static getHealthStatus() {
 return Object.entries(this.circuitBreaker).map(([provider, cb]) => ({
 provider,
 state: cb.state,
 failures: cb.failures,
 nextAttempt: cb.nextAttempt > 0 ? new Date(cb.nextAttempt).toLocaleTimeString() : 'N/A'
 }));
 }
}
