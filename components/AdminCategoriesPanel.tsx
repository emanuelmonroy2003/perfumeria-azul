"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  FolderTree,
  Layers,
  Loader2,
  Package,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { Product } from "@/lib/catalog";
import type { Category, Subcategory } from "@/lib/store";

type CategoriesPanelProps = {
  categories: Category[];
  subcategories: Subcategory[];
  products: Product[];
  onRefresh: () => Promise<void>;
  notify: (kind: "success" | "error", text: string) => void;
};

type CategoryDraft = { name: string; slug: string; description: string; sortOrder: string };
type SubcategoryDraft = { categoryId: string; name: string; slug: string; description: string; sortOrder: string };

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (response.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Tu sesión expiró. Inicia sesión nuevamente.");
  }
  if (!response.ok) throw new Error(data?.error || "No pudimos completar la operación.");
  return data as T;
}

export default function AdminCategoriesPanel({
  categories,
  subcategories,
  products,
  onRefresh,
  notify,
}: CategoriesPanelProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [categoryDraft, setCategoryDraft] = useState<CategoryDraft | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [subcategoryDraft, setSubcategoryDraft] = useState<SubcategoryDraft | null>(null);
  const [editingSubcategoryId, setEditingSubcategoryId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "es")),
    [categories],
  );
  const selected = sortedCategories.find((category) => category.id === selectedId) ?? sortedCategories[0] ?? null;
  const selectedSubcategories = selected
    ? subcategories
        .filter((subcategory) => subcategory.categoryId === selected.id)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "es"))
    : [];

  const countsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of products) {
      if (product.categoryId) map.set(product.categoryId, (map.get(product.categoryId) ?? 0) + 1);
    }
    return map;
  }, [products]);
  const countsBySubcategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of products) {
      if (product.subcategoryId) map.set(product.subcategoryId, (map.get(product.subcategoryId) ?? 0) + 1);
    }
    return map;
  }, [products]);
  const unassignedProducts = products.filter((product) => !product.categoryId).length;

  const openNewCategory = () => {
    setEditingCategoryId(null);
    setCategoryDraft({
      name: "",
      slug: "",
      description: "",
      sortOrder: String(sortedCategories.length + 1),
    });
    setFormError(null);
  };

  const openEditCategory = (category: Category) => {
    setEditingCategoryId(category.id);
    setCategoryDraft({
      name: category.name,
      slug: category.slug,
      description: category.description,
      sortOrder: String(category.sortOrder),
    });
    setFormError(null);
  };

  const saveCategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!categoryDraft || saving) return;
    setSaving(true);
    setFormError(null);
    try {
      const result = editingCategoryId
        ? await requestJson<{ ok: true; category: Category }>(`/api/admin/categories/${editingCategoryId}`, {
            method: "PUT",
            body: JSON.stringify(categoryDraft),
          })
        : await requestJson<{ ok: true; category: Category }>("/api/admin/categories", {
            method: "POST",
            body: JSON.stringify(categoryDraft),
          });
      await onRefresh();
      setSelectedId(result.category.id);
      setCategoryDraft(null);
      setEditingCategoryId(null);
      notify("success", editingCategoryId ? "Categoría actualizada." : "Categoría creada.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No pudimos guardar la categoría.");
    } finally {
      setSaving(false);
    }
  };

  const removeCategory = async (category: Category) => {
    if (
      !window.confirm(
        `¿Eliminar la categoría «${category.name}»? Solo es posible si no tiene subcategorías ni productos asociados.`,
      )
    ) {
      return;
    }
    try {
      await requestJson(`/api/admin/categories/${category.id}`, { method: "DELETE" });
      await onRefresh();
      setSelectedId(null);
      notify("success", "Categoría eliminada.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "No pudimos eliminar la categoría.");
    }
  };

  const openNewSubcategory = () => {
    if (!selected) {
      notify("error", "Primero crea una categoría.");
      return;
    }
    setEditingSubcategoryId(null);
    setSubcategoryDraft({
      categoryId: selected.id,
      name: "",
      slug: "",
      description: "",
      sortOrder: String(selectedSubcategories.length + 1),
    });
    setFormError(null);
  };

  const openEditSubcategory = (subcategory: Subcategory) => {
    setEditingSubcategoryId(subcategory.id);
    setSubcategoryDraft({
      categoryId: subcategory.categoryId,
      name: subcategory.name,
      slug: subcategory.slug,
      description: subcategory.description,
      sortOrder: String(subcategory.sortOrder),
    });
    setFormError(null);
  };

  const saveSubcategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!subcategoryDraft || saving) return;
    setSaving(true);
    setFormError(null);
    try {
      const result = editingSubcategoryId
        ? await requestJson<{ ok: true; subcategory: Subcategory }>(`/api/admin/subcategories/${editingSubcategoryId}`, {
            method: "PUT",
            body: JSON.stringify(subcategoryDraft),
          })
        : await requestJson<{ ok: true; subcategory: Subcategory }>("/api/admin/subcategories", {
            method: "POST",
            body: JSON.stringify(subcategoryDraft),
          });
      await onRefresh();
      setSelectedId(result.subcategory.categoryId);
      setSubcategoryDraft(null);
      setEditingSubcategoryId(null);
      notify("success", editingSubcategoryId ? "Subcategoría actualizada." : "Subcategoría creada.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No pudimos guardar la subcategoría.");
    } finally {
      setSaving(false);
    }
  };

  const removeSubcategory = async (subcategory: Subcategory) => {
    if (
      !window.confirm(
        `¿Eliminar la subcategoría «${subcategory.name}»? Solo es posible si no tiene productos asociados.`,
      )
    ) {
      return;
    }
    try {
      await requestJson(`/api/admin/subcategories/${subcategory.id}`, { method: "DELETE" });
      await onRefresh();
      notify("success", "Subcategoría eliminada.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "No pudimos eliminar la subcategoría.");
    }
  };

  return (
    <section className="adminTabPanel" aria-label="Categorías y subcategorías">
      <div className="adminSectionHead">
        <div>
          <h2>Categorías y subcategorías</h2>
          <p>Organiza el catálogo en grupos y subgrupos. Después asígnalos a cada producto desde Productos.</p>
        </div>
        <button type="button" className="adminPrimaryBtn" onClick={openNewCategory}>
          <Plus size={16} /> Nueva categoría
        </button>
      </div>

      <div className="adminStatsGrid">
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Categorías</span>
            <div className="adminStatIcon blue"><FolderTree size={18} /></div>
          </div>
          <strong>{categories.length}</strong>
          <p>grupos principales del catálogo</p>
        </article>
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Subcategorías</span>
            <div className="adminStatIcon gold"><Layers size={18} /></div>
          </div>
          <strong>{subcategories.length}</strong>
          <p>nivel de clasificación más específico</p>
        </article>
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Productos clasificados</span>
            <div className="adminStatIcon green"><Package size={18} /></div>
          </div>
          <strong>{products.length - unassignedProducts}</strong>
          <p>de {products.length} productos del catálogo</p>
        </article>
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Sin categoría</span>
            <div className="adminStatIcon rose"><AlertTriangle size={18} /></div>
          </div>
          <strong>{unassignedProducts}</strong>
          <p>{unassignedProducts > 0 ? "asígnalos desde Productos" : "todo el catálogo está clasificado"}</p>
        </article>
      </div>

      <div className="adminCategoryLayout">
        <aside className="adminPanel adminCategoryListPanel">
          <div className="adminPanelHead">
            <div>
              <span>ESTRUCTURA DEL CATÁLOGO</span>
              <h2>Categorías</h2>
            </div>
            <small className="adminPanelMeta">{categories.length} en total</small>
          </div>
          {sortedCategories.length === 0 ? (
            <div className="adminEmptySmall">
              <FolderTree size={27} />
              <p>Aún no hay categorías. Crea la primera para empezar a organizar tus productos.</p>
            </div>
          ) : (
            <div className="adminCategoryList">
              {sortedCategories.map((category) => {
                const subCount = subcategories.filter((subcategory) => subcategory.categoryId === category.id).length;
                const productCount = countsByCategory.get(category.id) ?? 0;
                return (
                  <button
                    type="button"
                    key={category.id}
                    className={selected?.id === category.id ? "isActive" : ""}
                    onClick={() => setSelectedId(category.id)}
                    aria-pressed={selected?.id === category.id}
                  >
                    <span className="adminCategoryBadge"><FolderTree size={17} /></span>
                    <span>
                      <b>{category.name}</b>
                      <small>{subCount} subcategoría(s) · {productCount} producto(s)</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <section className="adminPanel adminCategoryDetail">
          {selected ? (
            <>
              <div className="adminCategoryTitleRow">
                <div>
                  <span className="adminTopKicker">CATEGORÍA SELECCIONADA</span>
                  <h2>{selected.name}</h2>
                  <p className="adminCategorySlug">/{selected.slug}</p>
                </div>
                <div className="adminCategoryActions">
                  <button type="button" className="adminOutlineBtn" onClick={() => openEditCategory(selected)}>
                    <Pencil size={14} /> Editar categoría
                  </button>
                  <button type="button" className="adminIconBtn isDanger" onClick={() => removeCategory(selected)} aria-label={`Eliminar categoría ${selected.name}`}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              {selected.description && <p className="adminCategoryDescription">{selected.description}</p>}
              <div className="adminCategoryMetaLine">
                <span><Package size={13} /> {countsByCategory.get(selected.id) ?? 0} producto(s)</span>
                <span><Layers size={13} /> {selectedSubcategories.length} subcategoría(s)</span>
                <span>Orden {selected.sortOrder}</span>
              </div>
              <div className="adminCategoryDivider" />
              <div className="adminSubcategoryHead">
                <div>
                  <h3>Subcategorías</h3>
                  <p>El siguiente nivel para organizar y filtrar el catálogo.</p>
                </div>
                <button type="button" className="adminPrimaryBtn" onClick={openNewSubcategory}>
                  <Plus size={15} /> Nueva subcategoría
                </button>
              </div>
              {selectedSubcategories.length === 0 ? (
                <div className="adminEmptySmall isCompact">
                  <Layers size={25} />
                  <p>Esta categoría aún no tiene subcategorías. Crea una para agrupar mejor tus productos.</p>
                </div>
              ) : (
                <div className="adminSubcategoryList">
                  {selectedSubcategories.map((subcategory) => (
                    <div key={subcategory.id}>
                      <span className="adminCategoryBadge isSmall"><Layers size={15} /></span>
                      <div>
                        <b>{subcategory.name}</b>
                        <small>/{subcategory.slug}{subcategory.description ? ` · ${subcategory.description}` : ""}</small>
                      </div>
                      <em>{countsBySubcategory.get(subcategory.id) ?? 0} producto(s)</em>
                      <button type="button" className="adminIconBtn" onClick={() => openEditSubcategory(subcategory)} aria-label={`Editar subcategoría ${subcategory.name}`}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="adminIconBtn isDanger" onClick={() => removeSubcategory(subcategory)} aria-label={`Eliminar subcategoría ${subcategory.name}`}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="adminEmptySmall">
              <FolderTree size={27} />
              <p>Crea una categoría para ver su detalle y añadir subcategorías.</p>
            </div>
          )}
        </section>
      </div>

      {categoryDraft && (
        <div className="adminModalOverlay" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setCategoryDraft(null); }}>
          <form className="adminModal adminCategoryFormModal" onSubmit={saveCategory}>
            <header className="adminModalHead">
              <div>
                <span>CATEGORÍAS</span>
                <h2>{editingCategoryId ? "Editar categoría" : "Nueva categoría"}</h2>
              </div>
              <button type="button" className="adminIconBtn" onClick={() => setCategoryDraft(null)} disabled={saving} aria-label="Cerrar formulario de categoría">
                <X size={20} />
              </button>
            </header>
            <div className="adminModalBody">
              <div className="adminFormGrid">
                <label className="adminField">
                  Nombre de la categoría <i>*</i>
                  <input value={categoryDraft.name} onChange={(event) => setCategoryDraft({ ...categoryDraft, name: event.target.value })} placeholder="Ej. Cuidado corporal" required />
                </label>
                <label className="adminField">
                  Slug <small>Opcional</small>
                  <input value={categoryDraft.slug} onChange={(event) => setCategoryDraft({ ...categoryDraft, slug: event.target.value })} placeholder="Se genera desde el nombre" />
                </label>
                <label className="adminField adminFieldFull">
                  Descripción <small>Opcional</small>
                  <textarea value={categoryDraft.description} onChange={(event) => setCategoryDraft({ ...categoryDraft, description: event.target.value })} rows={2} maxLength={260} placeholder="Describe brevemente esta categoría..." />
                </label>
                <label className="adminField">
                  Orden de aparición
                  <input type="number" min={0} step={1} value={categoryDraft.sortOrder} onChange={(event) => setCategoryDraft({ ...categoryDraft, sortOrder: event.target.value })} />
                </label>
              </div>
              {formError && <p className="adminFormError" role="alert">{formError}</p>}
            </div>
            <footer className="adminModalFoot">
              <button type="button" className="adminOutlineBtn" onClick={() => setCategoryDraft(null)} disabled={saving}>Cancelar</button>
              <button type="submit" className="adminPrimaryBtn" disabled={saving}>
                {saving ? <Loader2 size={15} className="isSpinning" /> : <CheckCircle2 size={15} />}
                {saving ? "Guardando..." : "Guardar categoría"}
              </button>
            </footer>
          </form>
        </div>
      )}

      {subcategoryDraft && (
        <div className="adminModalOverlay" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setSubcategoryDraft(null); }}>
          <form className="adminModal adminCategoryFormModal" onSubmit={saveSubcategory}>
            <header className="adminModalHead">
              <div>
                <span>SUBCATEGORÍAS</span>
                <h2>{editingSubcategoryId ? "Editar subcategoría" : "Nueva subcategoría"}</h2>
              </div>
              <button type="button" className="adminIconBtn" onClick={() => setSubcategoryDraft(null)} disabled={saving} aria-label="Cerrar formulario de subcategoría">
                <X size={20} />
              </button>
            </header>
            <div className="adminModalBody">
              <div className="adminFormGrid">
                <label className="adminField">
                  Categoría padre <i>*</i>
                  <select value={subcategoryDraft.categoryId} onChange={(event) => setSubcategoryDraft({ ...subcategoryDraft, categoryId: event.target.value })}>
                    {sortedCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </label>
                <label className="adminField">
                  Nombre de la subcategoría <i>*</i>
                  <input value={subcategoryDraft.name} onChange={(event) => setSubcategoryDraft({ ...subcategoryDraft, name: event.target.value })} placeholder="Ej. Cremas corporales" required />
                </label>
                <label className="adminField">
                  Slug <small>Opcional</small>
                  <input value={subcategoryDraft.slug} onChange={(event) => setSubcategoryDraft({ ...subcategoryDraft, slug: event.target.value })} placeholder="Se genera desde el nombre" />
                </label>
                <label className="adminField">
                  Orden de aparición
                  <input type="number" min={0} step={1} value={subcategoryDraft.sortOrder} onChange={(event) => setSubcategoryDraft({ ...subcategoryDraft, sortOrder: event.target.value })} />
                </label>
                <label className="adminField adminFieldFull">
                  Descripción <small>Opcional</small>
                  <textarea value={subcategoryDraft.description} onChange={(event) => setSubcategoryDraft({ ...subcategoryDraft, description: event.target.value })} rows={2} maxLength={260} placeholder="Describe brevemente esta subcategoría..." />
                </label>
              </div>
              {editingSubcategoryId && <p className="adminHintText">Si cambias la categoría padre, los productos de esta subcategoría se moverán automáticamente con ella.</p>}
              {formError && <p className="adminFormError" role="alert">{formError}</p>}
            </div>
            <footer className="adminModalFoot">
              <button type="button" className="adminOutlineBtn" onClick={() => setSubcategoryDraft(null)} disabled={saving}>Cancelar</button>
              <button type="submit" className="adminPrimaryBtn" disabled={saving}>
                {saving ? <Loader2 size={15} className="isSpinning" /> : <CheckCircle2 size={15} />}
                {saving ? "Guardando..." : "Guardar subcategoría"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}
