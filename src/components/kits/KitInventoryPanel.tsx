"use client";

import { useState } from "react";
import {
  Cpu,
  Plus,
  CheckCircle2,
  XCircle,
  HelpCircle,
  MinusCircle,
  Wrench,
} from "lucide-react";
import { BUILTIN_KIT_CATALOGS } from "@/lib/kits/catalog";
import type { KitItemStatus, ProjectKitItem } from "@/types/domain";

interface KitInventoryPanelProps {
  items: ProjectKitItem[];
  onLoadModule: (moduleSlug: string) => Promise<void>;
  onAddCustomItem: (name: string, category: string, specs: string) => Promise<void>;
  onUpdateItem: (
    itemId: string,
    patch: Partial<Pick<ProjectKitItem, "status" | "used_in_prototype" | "notes">>
  ) => Promise<void>;
}

const STATUS_OPTIONS: {
  value: KitItemStatus;
  label: string;
  badgeClass: string;
}[] = [
  {
    value: "working",
    label: "Funciona",
    badgeClass: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  {
    value: "broken",
    label: "Quebrado",
    badgeClass: "border-red-300 bg-red-50 text-red-800",
  },
  {
    value: "missing",
    label: "Falta",
    badgeClass: "border-amber-300 bg-amber-50 text-amber-800",
  },
  {
    value: "not_used",
    label: "Não usar",
    badgeClass: "border-slate-300 bg-slate-100 text-slate-600",
  },
];

export function KitInventoryPanel({
  items,
  onLoadModule,
  onAddCustomItem,
  onUpdateItem,
}: KitInventoryPanelProps) {
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [customCategory, setCustomCategory] = useState("sensor");
  const [customSpecs, setCustomSpecs] = useState("");
  const [addingCustom, setAddingCustom] = useState(false);

  const loadedSlugs = new Set(items.map((i) => i.module_slug));
  const workingCount = items.filter((i) => i.status === "working").length;
  const brokenCount = items.filter((i) => i.status === "broken").length;

  async function handleImportModule(slug: string) {
    setLoadingSlug(slug);
    try {
      await onLoadModule(slug);
    } finally {
      setLoadingSlug(null);
    }
  }

  async function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customName.trim()) return;
    setAddingCustom(true);
    try {
      await onAddCustomItem(
        customName.trim(),
        customCategory,
        customSpecs.trim()
      );
      setCustomName("");
      setCustomSpecs("");
    } finally {
      setAddingCustom(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Cpu className="h-5 w-5 text-teal-700" />
            Inventário Real de Kits da Escola
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Ative os módulos disponíveis (Arduino, ESP32, Low-Tech) e marque o
            que <strong>realmente funciona</strong>. A IA mediadora só vai
            sugerir soluções com os itens funcionais.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {workingCount} funcionando
          </span>
          {brokenCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 font-medium text-red-700">
              <XCircle className="h-3.5 w-3.5" />
              {brokenCount} quebrado(s)
            </span>
          )}
        </div>
      </div>

      {/* Botões de módulos pré-carregados */}
      <div className="mt-4 flex flex-wrap gap-2">
        {BUILTIN_KIT_CATALOGS.map((kit) => {
          const alreadyLoaded = loadedSlugs.has(kit.slug);
          return (
            <button
              key={kit.slug}
              type="button"
              disabled={alreadyLoaded || loadingSlug === kit.slug}
              onClick={() => handleImportModule(kit.slug)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-100 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500"
            >
              <Plus className="h-3.5 w-3.5" />
              {alreadyLoaded
                ? `${kit.platform} carregado`
                : loadingSlug === kit.slug
                ? `Carregando ${kit.platform}...`
                : `Adicionar ${kit.name}`}
            </button>
          );
        })}
      </div>

      {/* Lista de itens */}
      {items.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
          Clique em um dos módulos acima (Arduino, ESP32 ou Low-Tech) ou cadastre
          um componente avulso abaixo para mapear o kit real da escola.
        </div>
      ) : (
        <div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {item.custom_name}
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                    {item.module_slug}
                  </span>
                </div>
                {item.specs && (
                  <p className="mt-0.5 text-xs text-slate-500">{item.specs}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap gap-1">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = item.status === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          onUpdateItem(item.id, {
                            status: opt.value,
                            used_in_prototype:
                              opt.value === "working"
                                ? item.used_in_prototype
                                : false,
                          })
                        }
                        className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                          active
                            ? opt.badgeClass
                            : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {item.status === "working" && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/50 px-2 py-1 text-[11px] font-medium text-teal-900">
                    <input
                      type="checkbox"
                      checked={item.used_in_prototype}
                      onChange={(e) =>
                        onUpdateItem(item.id, {
                          used_in_prototype: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 rounded border-teal-300 text-teal-700"
                    />
                    No protótipo
                  </label>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Formulário para item extra da escola */}
      <form
        onSubmit={handleCustomSubmit}
        className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4"
      >
        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Wrench className="h-3.5 w-3.5 text-teal-700" />
          Adicionar componente extra da escola
        </p>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-4">
          <input
            type="text"
            required
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Nome (ex.: Sensor MQ-2 gás)"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:col-span-2 focus:border-teal-600 focus:outline-none"
          />
          <select
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
          >
            <option value="controlador">Controlador</option>
            <option value="sensor">Sensor</option>
            <option value="atuador">Atuador</option>
            <option value="display">Display</option>
            <option value="estrutura">Estrutura / Low-Tech</option>
            <option value="geral">Geral</option>
          </select>
          <button
            type="submit"
            disabled={addingCustom}
            className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {addingCustom ? "Adicionando..." : "Adicionar"}
          </button>
        </div>
        <input
          type="text"
          value={customSpecs}
          onChange={(e) => setCustomSpecs(e.target.value)}
          placeholder="Observação/especificação opcional (ex.: 3.3V, temos 2 unidades)"
          className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
        />
      </form>

      <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1">
          <HelpCircle className="h-3 w-3" />
          Dica: marque &quot;Quebrado&quot; ou &quot;Falta&quot; para manter o registro real da escola na pesquisa.
        </span>
        <span className="inline-flex items-center gap-1">
          <MinusCircle className="h-3 w-3" />
          Catálogos editáveis em <code>data/kits/</code>.
        </span>
      </div>
    </div>
  );
}
