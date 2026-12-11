import React, { useEffect, useState } from "react";
import { Settings as SettingsIcon, Save, PlugZap, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { api } from "../lib/api";
import { aiErrorMessage } from "../lib/aiError";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { toast } from "sonner";

const PROVIDERS = [["ollama", "Ollama (local)"], ["gemini", "Google Gemini"], ["anthropic", "Anthropic"], ["openai", "OpenAI / compatible"]];

export default function Settings() {
    const [s, setS] = useState(null);
    const [apiKey, setApiKey] = useState("");
    const [status, setStatus] = useState(null);
    const [busy, setBusy] = useState(false);

    const refreshStatus = () => api.aiStatus().then(setStatus).catch(() => setStatus({ ok: false }));
    const load = () => api.aiSettings().then(setS);
    useEffect(() => { load().then(refreshStatus); }, []);
    if (!s) return <div className="text-[#94A3B8]">Chargement…</div>;

    const upd = (k, v) => setS({ ...s, [k]: v });
    const save = async () => {
        setBusy(true);
        try {
            const { api_keys_set, ...body } = s;
            await api.saveAiSettings({ ...body, api_key: apiKey || null });
            setApiKey("");
            await load();
            await refreshStatus();
            toast.success("Réglages IA enregistrés");
        } catch (e) { toast.error("Enregistrement impossible"); }
        setBusy(false);
    };
    const test = async () => {
        setBusy(true);
        try { await api.aiTest(); toast.success("Le modèle répond"); }
        catch (e) { toast.error(aiErrorMessage(e)); }
        setBusy(false);
    };
    const isOllama = s.provider === "ollama";
    const keySet = s.api_keys_set?.[s.provider];

    return (
        <div className="space-y-8 max-w-2xl">
            <div>
                <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC] flex items-center gap-3">
                    <SettingsIcon className="text-[#3B82F6]" size={36} strokeWidth={1.5} /> Réglages
                </h1>
                <p className="text-[#94A3B8] mt-2">Fournisseur et modèle IA utilisés par défaut.</p>
            </div>

            <div className="card-surface p-6 space-y-5" data-testid="ai-settings">
                {status && (
                    <div className="flex items-center gap-2 text-sm" data-testid="ai-status">
                        {status.ok ? <CheckCircle2 size={16} className="text-[#10B981]" /> : <XCircle size={16} className="text-[#EF4444]" />}
                        <span className="text-[#94A3B8]">
                            {status.ok ? "Prêt" : isOllama ? (status.error ? "Ollama injoignable" : "Modèle non installé") : "Clé manquante"}
                        </span>
                    </div>
                )}
                <div>
                    <label className="text-xs text-[#94A3B8] mb-1 block">Fournisseur</label>
                    <Select value={s.provider} onValueChange={(v) => upd("provider", v)}>
                        <SelectTrigger className="bg-[#0B0F19] border-white/10" data-testid="ai-provider-select"><SelectValue /></SelectTrigger>
                        <SelectContent>{PROVIDERS.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
                <div>
                    <label className="text-xs text-[#94A3B8] mb-1 block">Modèle par défaut</label>
                    <Input list="ai-models" value={s.model} onChange={(e) => upd("model", e.target.value)}
                        data-testid="ai-model-input" className="bg-[#0B0F19] border-white/10 font-mono" />
                    <datalist id="ai-models">{(status?.models || []).map((m) => <option key={m} value={m} />)}</datalist>
                </div>
                {isOllama ? (
                    <div>
                        <label className="text-xs text-[#94A3B8] mb-1 block">URL d'Ollama</label>
                        <Input value={s.ollama_url} onChange={(e) => upd("ollama_url", e.target.value)}
                            data-testid="ai-ollama-url" className="bg-[#0B0F19] border-white/10 font-mono" />
                    </div>
                ) : (
                    <>
                        <div>
                            <label className="text-xs text-[#94A3B8] mb-1 block">Clé API {keySet && "(enregistrée — laisser vide pour la conserver)"}</label>
                            <Input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)}
                                placeholder={keySet ? "••••••••" : "Colle ta clé"} data-testid="ai-api-key" className="bg-[#0B0F19] border-white/10" />
                        </div>
                        <div>
                            <label className="text-xs text-[#94A3B8] mb-1 block">URL de base (optionnel, API compatible OpenAI)</label>
                            <Input value={s.cloud_api_base} onChange={(e) => upd("cloud_api_base", e.target.value)}
                                className="bg-[#0B0F19] border-white/10 font-mono" />
                        </div>
                    </>
                )}
                <div className="grid grid-cols-3 gap-3">
                    {[["temperature", "Température"], ["timeout_s", "Délai (s)"], ["num_ctx", "Contexte (Ollama)"]].map(([k, l]) => (
                        <div key={k}>
                            <label className="text-xs text-[#94A3B8] mb-1 block">{l}</label>
                            <Input type="number" step={k === "temperature" ? 0.1 : 1} value={s[k]}
                                onChange={(e) => upd(k, Number(e.target.value))} className="bg-[#0B0F19] border-white/10" />
                        </div>
                    ))}
                </div>
                <div className="flex gap-3">
                    <Button onClick={save} disabled={busy} className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white" data-testid="ai-save">
                        {busy ? <Loader2 size={15} className="mr-2 animate-spin" /> : <Save size={15} className="mr-2" />} Enregistrer
                    </Button>
                    <Button onClick={test} disabled={busy} variant="outline" className="border-white/10 text-[#94A3B8]" data-testid="ai-test">
                        <PlugZap size={15} className="mr-2" /> Tester
                    </Button>
                </div>
            </div>
        </div>
    );
}