import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Cpu,
  CreditCard,
  Database,
  FileSearch,
  Filter,
  Key,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  LockKeyhole,
  LogOut,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// ---------- Mock Data ----------
const providerCatalog = [
  {
    id: "openai",
    name: "OpenAI",
    models: ["gpt-4o", "gpt-4o-mini", "gpt-4.1", "text-embedding-3-large"],
    status: "connected",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    models: ["Claude 3.7 Sonnet", "Claude 3.5 Haiku"],
    status: "connected",
  },
  {
    id: "azure-openai",
    name: "Azure OpenAI",
    models: ["gpt-4o-mini", "gpt-35-turbo"],
    status: "disconnected",
  },
  {
    id: "self-oss",
    name: "Self‑Hosted (OSS)",
    models: ["Llama 3.1 70B", "Mixtral 8x7B"],
    status: "connected",
  },
];

const trafficEventsSeed = [
  {
    id: "evt_1001",
    ts: "2025-01-15 09:15",
    user: "sophia",
    provider: "OpenAI",
    model: "gpt-4o-mini",
    tokens: 954,
    latencyMs: 1270,
    prompt: "Summarize latest quarterly revenue by region for our ACME dataset.",
    response:
      "Q4 revenue grew 12% YoY. North America +14%, EMEA +8%, APAC +9%. Key drivers: upsell in enterprise tier.",
    sensitive: [{ type: "PII", confidence: "Low" }],
    blocked: false,
    cost: 0.014,
  },
  {
    id: "evt_1002",
    ts: "2025-01-15 09:55",
    user: "devon",
    provider: "Anthropic",
    model: "Claude 3.7 Sonnet",
    tokens: 2120,
    latencyMs: 1680,
    prompt:
      "Refactor this Java method for thread-safety and add unit tests (code snippet ...) ",
    response:
      "Used synchronized blocks around shared state; introduced ExecutorService; added 5 tests covering race conditions.",
    sensitive: [{ type: "Source Code", confidence: "High" }],
    blocked: false,
    cost: 0.048,
  },
  {
    id: "evt_1003",
    ts: "2025-01-15 10:18",
    user: "alex",
    provider: "Self‑Hosted (OSS)",
    model: "Llama 3.1 70B",
    tokens: 740,
    latencyMs: 960,
    prompt: "Draft a customer apology email for delayed shipments.",
    response:
      "Subject: We're sorry about your order delay ... includes 10% credit and new ETA.",
    sensitive: [],
    blocked: false,
    cost: 0.001,
  },
  {
    id: "evt_1004",
    ts: "2025-01-15 10:34",
    user: "mira",
    provider: "OpenAI",
    model: "gpt-4o",
    tokens: 3820,
    latencyMs: 2220,
    prompt:
      "Here is a list of 200 emails and phone numbers. Classify which are invalid.",
    response: "(blocked by policy)",
    sensitive: [{ type: "PII", confidence: "High" }],
    blocked: true,
    cost: 0.0,
  },
  {
    id: "evt_1005",
    ts: "2025-01-15 11:15",
    user: "jordan",
    provider: "Azure OpenAI",
    model: "gpt-4o-mini",
    tokens: 510,
    latencyMs: 1400,
    prompt: "Translate the attached NDA to Spanish and keep legal clauses intact.",
    response: "(blocked by policy)",
    sensitive: [{ type: "Legal", confidence: "High" }],
    blocked: true,
    cost: 0.0,
  },
];

const hourlyUsage = Array.from({ length: 24 }).map((_, i) => ({
  hour: `${i.toString().padStart(2, "0")}:00`,
  openai: i < 6 ? [80, 180, 400, 450, 600, 720][i] ?? 40 : 40 + i * 30,
  anthropic: 30 + i * 20,
  oss: 20 + i * 15,
}));

const monthlyCosts = [
  { name: "OpenAI", cost: 2143 },
  { name: "Anthropic", cost: 1612 },
  { name: "Self‑Hosted", cost: 430 },
  { name: "Azure OpenAI", cost: 820 },
];

const dlpDataTypes = [
  { id: "pii", name: "PII", help: "Emails, phone numbers, addresses" },
  { id: "legal", name: "Legal & IP", help: "Contracts, NDAs, patents" },
  { id: "source", name: "Source Code", help: "Keys, stack traces, code" },
  { id: "financial", name: "Financial", help: "Pricing, revenue, card data" },
];

// ---------- Small UI Helpers ----------
const Pill = ({ children, tone = "default" }) => (
  <span
    className={`px-2 py-0.5 rounded-full text-xs font-medium border ${
      tone === "ok"
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : tone === "warn"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : tone === "danger"
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : "bg-slate-50 text-slate-700 border-slate-200"
    }`}
  >
    {children}
  </span>
);

const SectionCard = ({ title, subtitle, children, right }) => (
  <div className="bg-white rounded-2xl shadow-sm border p-5">
    <div className="flex items-start justify-between gap-2 mb-4">
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      {right}
    </div>
    {children}
  </div>
);

const Table = ({ columns, rows, onRowClick }) => (
  <div className="overflow-auto">
    <table className="min-w-full text-sm">
      <thead>
        <tr className="text-left text-slate-500">
          {columns.map((c) => (
            <th key={c} className="py-2 px-3 font-medium">{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr
            key={r.id}
            className="border-t hover:bg-slate-50 cursor-pointer"
            onClick={() => onRowClick && onRowClick(r)}
          >
            {columns.map((c) => (
              <td key={c} className="py-2 px-3 align-top">{r[c]}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

// ---------- Main Component ----------
export default function LLMObservabilityCommandCenter() {
  const [activeTab, setActiveTab] = useState("overview");
  const [providerFilter, setProviderFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showEvent, setShowEvent] = useState(null);

  const filteredTraffic = useMemo(() => {
    return trafficEventsSeed
      .filter((e) => (providerFilter === "All" ? true : e.provider === providerFilter))
      .filter(
        (e) =>
          e.prompt.toLowerCase().includes(search.toLowerCase()) ||
          e.response.toLowerCase().includes(search.toLowerCase()) ||
          e.user.toLowerCase().includes(search.toLowerCase())
      );
  }, [providerFilter, search]);

  // DLP Config State
  const [sensitivity, setSensitivity] = useState("medium");
  const [policies, setPolicies] = useState({
    openai: { risk: "High", action: "Monitor & Flag" },
    anthropic: { risk: "High", action: "Block All Sensitive Data" },
    oss: { risk: "Medium", action: "Monitor & Flag" },
    azure: { risk: "Sanctioned", action: "Allow All" },
  });
  const [enabledTypes, setEnabledTypes] = useState({ pii: true, legal: true, source: true, financial: false });

  // ---------- Views ----------
  const Overview = (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
      <SectionCard
        title="Requests Over Time"
        subtitle="Across all providers (last 24h)"
        right={
          <select className="border rounded-lg px-2 py-1 text-sm">
            <option>Last 24 Hours</option>
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
          </select>
        }
      >
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={hourlyUsage} margin={{ top: 5, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="openai" name="OpenAI" strokeWidth={2} />
              <Line type="monotone" dataKey="anthropic" name="Anthropic" strokeWidth={2} />
              <Line type="monotone" dataKey="oss" name="Self‑Hosted" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <SectionCard title="Cost by Provider" subtitle="Current month">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyCosts}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="cost" name="USD" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <SectionCard title="Data Protection" subtitle="Snapshot">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
            <ShieldCheck className="w-5 h-5" />
            <div>
              <div className="text-xs text-slate-500">Detected PII</div>
              <div className="font-semibold">1 blocked / 5 potential</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
            <LockKeyhole className="w-5 h-5" />
            <div>
              <div className="text-xs text-slate-500">Legal & IP</div>
              <div className="font-semibold">0 blocked / 3 potential</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
            <Cpu className="w-5 h-5" />
            <div>
              <div className="text-xs text-slate-500">Source Code</div>
              <div className="font-semibold">0 blocked / 1 potential</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
            <Database className="w-5 h-5" />
            <div>
              <div className="text-xs text-slate-500">Other Data</div>
              <div className="font-semibold">1 blocked / 3 potential</div>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <a
            className="inline-flex items-center gap-1 text-sm font-medium text-slate-700 hover:underline"
            onClick={() => setActiveTab("dlp")}
          >
            Configure DLP Policies <ChevronRight className="w-4 h-4" />
          </a>
        </div>
      </SectionCard>

      <SectionCard
        title="Live Traffic"
        subtitle="Prompts & responses"
        right={
          <div className="flex gap-2 items-center">
            <input
              placeholder="Search prompt, response, user…"
              className="border rounded-lg px-2 py-1 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="border rounded-lg px-2 py-1 text-sm"
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value)}
            >
              {['All', ...providerCatalog.map((p) => p.name)].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
        }
      >
        <div className="max-h-80 overflow-auto -mx-1">
          {filteredTraffic.map((e) => (
            <div
              key={e.id}
              className="px-3 py-3 border-b hover:bg-slate-50 cursor-pointer"
              onClick={() => setShowEvent(e)}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span className="font-medium text-slate-700">{e.provider}</span>
                  <span>• {e.model}</span>
                  <span>• {e.ts}</span>
                  <span>• user:{e.user}</span>
                </div>
                <div className="flex items-center gap-2">
                  {e.blocked ? <Pill tone="danger">Blocked</Pill> : <Pill tone="ok">Allowed</Pill>}
                  {e.sensitive.map((s, i) => (
                    <Pill key={i} tone={s.confidence === 'High' ? 'warn' : 'default'}>
                      {s.type} {s.confidence && `(${s.confidence})`}
                    </Pill>
                  ))}
                </div>
              </div>
              <div className="mt-2 text-sm">
                <div className="font-medium text-slate-700">Prompt</div>
                <div className="line-clamp-2 text-slate-700">{e.prompt}</div>
                <div className="mt-1 font-medium text-slate-700">Response</div>
                <div className="line-clamp-2 text-slate-700">{e.response}</div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Providers" subtitle="Connections & status">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {providerCatalog.map((p) => (
            <div key={p.id} className="p-4 rounded-xl border">
              <div className="flex items-center justify-between">
                <div className="font-medium">{p.name}</div>
                {p.status === "connected" ? (
                  <Pill tone="ok">Connected</Pill>
                ) : (
                  <Pill tone="warn">Disconnected</Pill>
                )}
              </div>
              <div className="text-xs text-slate-500 mt-2">Models</div>
              <div className="flex flex-wrap gap-1 mt-1">
                {p.models.map((m) => (
                  <span key={m} className="text-xs px-2 py-0.5 rounded-full bg-slate-100">
                    {m}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <button className="px-3 py-1.5 rounded-xl border text-sm">API Keys</button>
                <button className="px-3 py-1.5 rounded-xl border text-sm">Route Rules</button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );

  const Providers = (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <SectionCard
        title="Connect Providers"
        subtitle="Configure API credentials and default models"
      >
        <div className="space-y-4">
          {providerCatalog.map((p) => (
            <div key={p.id} className="p-4 rounded-xl border">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.models.length} models detected</div>
                </div>
                {p.status === "connected" ? <Pill tone="ok">Connected</Pill> : <Pill tone="warn">Disconnected</Pill>}
              </div>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                <input className="border rounded-lg px-3 py-2" placeholder={`${p.name} API key`} />
                <select className="border rounded-lg px-3 py-2">
                  {p.models.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="mt-3 flex gap-2">
                <button className="px-3 py-1.5 rounded-xl border text-sm">Test Connection</button>
                <button className="px-3 py-1.5 rounded-xl border text-sm">Save</button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Routing & Guardrails" subtitle="Rules for choosing providers/models">
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
            <div>
              <div className="font-medium">PII detected ➜ Route to Self‑Hosted</div>
              <div className="text-xs text-slate-500">Keeps sensitive data in VPC</div>
            </div>
            <button className="px-3 py-1.5 rounded-xl border text-sm">Edit</button>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
            <div>
              {/* Escape the greater-than symbol to avoid JSX parse issues in some toolchains */}
              <div className="font-medium">Cost &gt; $0.02 ➜ Use gpt‑4o‑mini</div>
              <div className="text-xs text-slate-500">Auto‑fallback for long prompts</div>
            </div>
            <button className="px-3 py-1.5 rounded-xl border text-sm">Edit</button>
          </div>
          <button className="w-full px-3 py-2 rounded-xl border text-sm">+ New Rule</button>
        </div>
      </SectionCard>

      <SectionCard title="Spend & Quotas" subtitle="Set per‑team budgets and limits">
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl border">
            <div>
              <div className="font-medium">Data Science</div>
              <div className="text-xs text-slate-500">Monthly cap $1,500 • 72% used</div>
            </div>
            <button className="px-3 py-1.5 rounded-xl border text-sm">Adjust</button>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl border">
            <div>
              <div className="font-medium">Support Automation</div>
              <div className="text-xs text-slate-500">Monthly cap $800 • 44% used</div>
            </div>
            <button className="px-3 py-1.5 rounded-xl border text-sm">Adjust</button>
          </div>
        </div>
      </SectionCard>
    </div>
  );

  const Traffic = (
    <div className="space-y-5">
      <SectionCard
        title="Event Stream"
        subtitle="Every prompt & response"
        right={
          <div className="flex gap-2 items-center">
            <input
              placeholder="Search..."
              className="border rounded-lg px-2 py-1 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="border rounded-lg px-2 py-1 text-sm"
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value)}
            >
              {['All', ...providerCatalog.map((p) => p.name)].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
        }
      >
        <div className="overflow-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="py-2 px-3">Time</th>
                <th className="py-2 px-3">Provider / Model</th>
                <th className="py-2 px-3">User</th>
                <th className="py-2 px-3">Prompt</th>
                <th className="py-2 px-3">Response</th>
                <th className="py-2 px-3">DLP</th>
                <th className="py-2 px-3">Tokens</th>
                <th className="py-2 px-3">Latency</th>
                <th className="py-2 px-3">Cost</th>
              </tr>
            </thead>
            <tbody>
              {filteredTraffic.map((e) => (
                <tr key={e.id} className="border-t hover:bg-slate-50 cursor-pointer" onClick={() => setShowEvent(e)}>
                  <td className="py-2 px-3">{e.ts}</td>
                  <td className="py-2 px-3">{e.provider} • {e.model}</td>
                  <td className="py-2 px-3">{e.user}</td>
                  <td className="py-2 px-3 w-[28rem]"><div className="line-clamp-2">{e.prompt}</div></td>
                  <td className="py-2 px-3 w-[28rem]"><div className="line-clamp-2">{e.response}</div></td>
                  <td className="py-2 px-3">
                    <div className="flex gap-1 flex-wrap">
                      {e.blocked ? <Pill tone="danger">Blocked</Pill> : <Pill tone="ok">Allowed</Pill>}
                      {e.sensitive.map((s, i) => (
                        <Pill key={i} tone={s.confidence === 'High' ? 'warn' : 'default'}>
                          {s.type}
                        </Pill>
                      ))}
                    </div>
                  </td>
                  <td className="py-2 px-3">{e.tokens}</td>
                  <td className="py-2 px-3">{e.latencyMs} ms</td>
                  <td className="py-2 px-3">${e.cost.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );

  const DLP = (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
      <SectionCard title="Sensitivity Level" subtitle="Configure how aggressively to block data leaks">
        <div className="grid grid-cols-3 gap-3">
          {[
            { id: "low", label: "Low", copy: "Minimal blocking, least workflow impact" },
            { id: "medium", label: "Medium", copy: "Balanced protection with reasonable impact" },
            { id: "high", label: "High", copy: "Aggressively blocks all potential leaks" },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setSensitivity(s.id)}
              className={`text-left p-4 rounded-xl border hover:border-slate-400 ${
                sensitivity === s.id ? "ring-2 ring-slate-900" : ""
              }`}
            >
              <div className="font-medium">{s.label}</div>
              <div className="text-xs text-slate-500">{s.copy}</div>
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-3">
          <div>
            <div className="text-sm text-slate-500">Policy Model Status</div>
            <div className="text-sm">Actively Learning • 72 incidents reviewed</div>
          </div>
          <Pill tone="ok">Healthy</Pill>
        </div>
      </SectionCard>

      <SectionCard title="Advanced Policies" subtitle="Applications">
        <div className="space-y-3">
          {[{ id: "openai", name: "ChatGPT Free" }, { id: "anthropic", name: "ChatPDF" }, { id: "azure", name: "Internal LLM Chat" }, { id: "oss", name: "Perplexity" }].map((app) => (
            <div key={app.id} className="grid grid-cols-3 gap-3 items-center border rounded-xl p-3">
              <div>
                <div className="font-medium">{app.name}</div>
                <div className="text-xs text-slate-500">Risk: {policies[app.id]?.risk ?? "Low"}</div>
              </div>
              <div className="text-sm">Action</div>
              <div className="text-right">
                <select
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={policies[app.id]?.action ?? "Monitor & Flag"}
                  onChange={(e) => setPolicies({ ...policies, [app.id]: { ...(policies[app.id] || {}), action: e.target.value } })}
                >
                  <option>Allow All</option>
                  <option>Monitor & Flag</option>
                  <option>Block All Sensitive Data</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Data Types" subtitle="What should be detected?">
        <div className="space-y-3">
          {dlpDataTypes.map((t) => (
            <label key={t.id} className="flex items-center justify-between p-3 rounded-xl border">
              <div>
                <div className="font-medium">{t.name}</div>
                <div className="text-xs text-slate-500">{t.help}</div>
              </div>
              <input
                type="checkbox"
                className="w-5 h-5"
                checked={enabledTypes[t.id]}
                onChange={(e) => setEnabledTypes({ ...enabledTypes, [t.id]: e.target.checked })}
              />
            </label>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Potential Data Leakage"
        subtitle="Review & remediate incidents"
        right={<input className="border rounded-lg px-2 py-1 text-sm" placeholder="Search events..." />}
      >
        <div className="overflow-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="py-2 px-3">Threat</th>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Confidence</th>
                <th className="py-2 px-3">Application / Model</th>
                <th className="py-2 px-3">Timestamp</th>
                <th className="py-2 px-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTraffic.map((e) => (
                <tr key={e.id} className="border-t">
                  <td className="py-2 px-3">{e.blocked ? <Pill tone="danger">Critical</Pill> : <Pill tone="warn">High</Pill>}</td>
                  <td className="py-2 px-3">{e.sensitive[0]?.type || "—"}</td>
                  <td className="py-2 px-3">{e.sensitive[0]?.confidence || "—"}</td>
                  <td className="py-2 px-3">{e.provider} • {e.model}</td>
                  <td className="py-2 px-3">{e.ts}</td>
                  <td className="py-2 px-3">
                    <div className="flex gap-2">
                      <button className="px-2 py-1 rounded-lg border text-xs" onClick={() => setShowEvent(e)}>Review</button>
                      <button className="px-2 py-1 rounded-lg border text-xs">Remediate ▾</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );

  const Costs = (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <SectionCard title="Monthly Spend" subtitle="By provider">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={monthlyCosts} dataKey="cost" nameKey="name" outerRadius={100} label>
                {monthlyCosts.map((_, i) => (
                  <Cell key={i} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <SectionCard title="Top Costly Prompts" subtitle="Last 7 days">
        <div className="space-y-3">
          {trafficEventsSeed
            .slice()
            .sort((a, b) => b.cost - a.cost)
            .map((e) => (
              <div key={e.id} className="flex items-center justify-between p-3 rounded-xl border">
                <div>
                  <div className="font-medium">{e.provider} • {e.model}</div>
                  <div className="text-xs text-slate-500">{e.user} • {e.ts}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">${e.cost.toFixed(3)}</div>
                  <div className="text-xs text-slate-500">{e.tokens} tokens</div>
                </div>
              </div>
            ))}
        </div>
      </SectionCard>

      <SectionCard title="Budgets" subtitle="Team allocations">
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
            <div>
              <div className="font-medium">Total Budget</div>
              <div className="text-xs text-slate-500">$5,000 / month</div>
            </div>
            <Pill tone="warn">67% used</Pill>
          </div>
          <button className="w-full px-3 py-2 rounded-xl border text-sm">Adjust Budgets</button>
        </div>
      </SectionCard>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="max-w-7xl mx-auto p-5">
        {/* Topbar */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white grid place-items-center font-bold">◧</div>
            <div>
              <div className="text-xl font-semibold">AI Gateway</div>
              <div className="text-xs text-slate-500">LLM Observability Command Center</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="px-3 py-1.5 rounded-xl border text-sm">View API Usage</button>
            <button className="px-3 py-1.5 rounded-xl border text-sm">Settings</button>
            <button className="px-3 py-1.5 rounded-xl border text-sm"><LogOut className="w-4 h-4" /></button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4 overflow-auto pb-1">
          {[
            { id: "overview", label: "Overview" },
            { id: "traffic", label: "Traffic" },
            { id: "providers", label: "Providers" },
            { id: "dlp", label: "Data Protection" },
            { id: "costs", label: "Costs" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-xl border text-sm whitespace-nowrap ${
                activeTab === t.id ? "bg-white shadow" : "bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "overview" && Overview}
        {activeTab === "traffic" && Traffic}
        {activeTab === "providers" && Providers}
        {activeTab === "dlp" && DLP}
        {activeTab === "costs" && Costs}
      </div>

      {/* Event Drawer */}
      {showEvent && (
        <div className="fixed inset-0 bg-black/30 flex">
          <div className="ml-auto w-full max-w-3xl bg-white h-full p-6 overflow-auto">
            <div className="flex items-center justify-between">
              <div className="text-lg font-semibold">Event {showEvent.id}</div>
              <button className="px-3 py-1.5 rounded-xl border text-sm" onClick={() => setShowEvent(null)}>
                Close
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="text-xs text-slate-500">Provider / Model</div>
                <div className="font-medium">{showEvent.provider} • {showEvent.model}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="text-xs text-slate-500">Time • User</div>
                <div className="font-medium">{showEvent.ts} • {showEvent.user}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="text-xs text-slate-500">Latency</div>
                <div className="font-medium">{showEvent.latencyMs} ms</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="text-xs text-slate-500">Cost</div>
                <div className="font-medium">${showEvent.cost.toFixed(3)}</div>
              </div>
            </div>

            <div className="mt-5">
              <div className="text-sm font-medium mb-1">Prompt</div>
              <pre className="whitespace-pre-wrap text-sm p-3 bg-slate-50 rounded-xl border">{showEvent.prompt}</pre>
            </div>
            <div className="mt-4">
              <div className="text-sm font-medium mb-1">Response</div>
              <pre className="whitespace-pre-wrap text-sm p-3 bg-slate-50 rounded-xl border">{showEvent.response}</pre>
            </div>

            <div className="mt-5">
              <div className="text-sm font-medium mb-2">Data Protection</div>
              <div className="flex gap-2 flex-wrap">
                {showEvent.blocked ? <Pill tone="danger">Blocked</Pill> : <Pill tone="ok">Allowed</Pill>}
                {showEvent.sensitive.length === 0 && <Pill>None Detected</Pill>}
                {showEvent.sensitive.map((s, i) => (
                  <Pill key={i} tone={s.confidence === 'High' ? 'warn' : 'default'}>
                    {s.type} ({s.confidence})
                  </Pill>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <button className="px-3 py-1.5 rounded-xl border text-sm">Allow Once</button>
                <button className="px-3 py-1.5 rounded-xl border text-sm">Create Exception</button>
                <button className="px-3 py-1.5 rounded-xl border text-sm">Export JSON</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
