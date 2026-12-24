import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChefHat, Lock } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';

export function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useAuth();
  const {
    getProduct,
    getRecipeForProduct,
    getRecipeCost,
    getRawMaterial,
    updateRecipeItem,
    updateRecipeOverhead,
    showToast,
  } = useErp();

  const product = id ? getProduct(id) : undefined;
  const recipe = id ? getRecipeForProduct(id) : undefined;
  const cost = id ? getRecipeCost(id) : null;

  const showCosting = can('pricing') !== 'none';
  const canEdit = can('recipes') === 'full';

  if (!product || !recipe || !cost) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <ChefHat className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Recipe not found</h2>
        <Link
          to="/recipes"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Recipes
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/recipes"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Recipes
          </Link>
          <div className="mt-1 flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-[var(--ink)]">{product.name}</h1>
            <span className="rounded-full bg-[var(--pri-50)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--pri)]">
              {product.code} · v{recipe.version}
            </span>
          </div>
          <p className="text-sm text-[var(--mut)]">
            Bill of Materials per 1 {product.unit} ({product.packSize})
          </p>
        </div>

        {!showCosting && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg2)] px-3 py-1 text-xs font-semibold text-[var(--mut)]">
            <Lock className="h-3.5 w-3.5" />
            Costing hidden for role
          </span>
        )}
      </div>

      {showCosting && (
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
            <p className="text-xs font-semibold text-[var(--mut)]">Raw Material / {product.unit}</p>
            <p className="mt-1 font-mono text-xl font-bold text-[var(--ink)]">
              {formatINR(cost.materialCost, 2)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
            <p className="text-xs font-semibold text-[var(--mut)]">Overhead / {product.unit}</p>
            {canEdit ? (
              <input
                type="number"
                step="0.5"
                min={0}
                value={recipe.overheadPerUnit}
                onChange={(e) => {
                  updateRecipeOverhead(recipe.id, Number(e.target.value) || 0);
                  showToast('Overhead updated');
                }}
                className="mt-1 w-28 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 font-mono text-lg font-bold text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
              />
            ) : (
              <p className="mt-1 font-mono text-xl font-bold text-[var(--ink)]">
                {formatINR(cost.overhead, 2)}
              </p>
            )}
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
            <p className="text-xs font-semibold text-[var(--mut)]">Total Unit Cost</p>
            <p className="mt-1 font-mono text-xl font-bold text-[var(--pri)]">
              {formatINR(cost.totalCost, 2)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
            <p className="text-xs font-semibold text-[var(--mut)]">
              Gross Margin (vs {formatINR(product.basePrice)})
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-[var(--pis)]">
              {cost.grossMarginPct}%
            </p>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">Ingredient</th>
              <th className="px-4 py-3">In Stock</th>
              <th className="px-4 py-3">Qty per {product.unit}</th>
              {showCosting && <th className="px-4 py-3">RM Rate</th>}
              {showCosting && <th className="px-4 py-3 text-right">Line Cost</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {recipe.items.map((item) => {
              const rm = getRawMaterial(item.rawMaterialId);
              if (!rm) return null;
              const lineCost = rm.latestRate * item.qtyPerUnit;
              return (
                <tr key={rm.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--ink)]">{rm.name}</p>
                    <p className="text-xs text-[var(--mut)]">
                      {rm.code} · {rm.nameHi}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--ink2)]">
                    {rm.currentStock} {rm.unit}
                  </td>
                  <td className="px-4 py-3">
                    {canEdit ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.001"
                          min={0}
                          value={item.qtyPerUnit}
                          onChange={(e) =>
                            updateRecipeItem(recipe.id, rm.id, Number(e.target.value) || 0)
                          }
                          className="w-24 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 font-mono text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
                        />
                        <span className="text-xs text-[var(--mut)]">{rm.unit}</span>
                      </div>
                    ) : (
                      <span className="font-mono font-semibold text-[var(--ink)]">
                        {item.qtyPerUnit} {rm.unit}
                      </span>
                    )}
                  </td>
                  {showCosting && (
                    <td className="px-4 py-3 font-mono text-xs text-[var(--ink2)]">
                      {formatINR(rm.latestRate, 2)}/{rm.unit}
                    </td>
                  )}
                  {showCosting && (
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[var(--ink)]">
                      {formatINR(lineCost, 2)}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
