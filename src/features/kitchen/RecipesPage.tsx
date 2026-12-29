import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, ChefHat, Lock } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';

export function RecipesPage() {
  const { can } = useAuth();
  const { products, getRecipeForProduct, getRecipeCost } = useErp();

  const showCosting = can('pricing') !== 'none';
  const canViewRecipes = can('recipes') !== 'none';

  if (!canViewRecipes) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Recipes restricted</h2>
        <p className="mt-1 text-sm text-[var(--mut)]">
          Your current role does not have access to formulation and BOM recipes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            Recipes &amp; Live Costing
          </h1>
          <p className="text-sm text-[var(--mut)]">
            {showCosting
              ? 'Standardized BOMs with real-time raw material cost, overhead, and gross margin.'
              : 'Standardized kitchen BOM quantities per unit (cost & margins hidden for floor roles).'}
          </p>
        </div>
        {!showCosting && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg2)] px-3 py-1 text-xs font-semibold text-[var(--mut)]">
            <Lock className="h-3.5 w-3.5" />
            Financials hidden
          </span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((prod) => {
          const recipe = getRecipeForProduct(prod.id);
          const cost = getRecipeCost(prod.id);
          return (
            <Link
              key={prod.id}
              to={`/recipe/${prod.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 transition hover:border-[var(--pri)] hover:shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-[var(--pri-50)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--pri)]">
                      {prod.code} · v{recipe?.version ?? 1}
                    </span>
                    <h2 className="mt-2 font-display text-base font-bold text-[var(--ink)] group-hover:text-[var(--pri)]">
                      {prod.name}
                    </h2>
                    <p className="text-xs text-[var(--mut)]">{prod.packSize}</p>
                  </div>
                  <ChefHat className="h-5 w-5 text-[var(--mut)] group-hover:text-[var(--pri)]" />
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs text-[var(--ink2)]">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--mut)]" />
                  <span>{recipe?.items.length ?? 0} ingredients per {prod.unit}</span>
                </div>
              </div>

              {showCosting ? (
                <div className="mt-4 space-y-1.5 border-t border-[var(--line)] pt-3 text-xs">
                  <div className="flex justify-between text-[var(--ink2)]">
                    <span>Material + Overhead</span>
                    <span className="font-mono font-semibold text-[var(--ink)]">
                      {formatINR(cost.totalCost, 2)}/{prod.unit}
                    </span>
                  </div>
                  <div className="flex justify-between text-[var(--ink2)]">
                    <span>Base Selling Price</span>
                    <span className="font-mono">{formatINR(prod.basePrice)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-semibold text-[var(--ink)]">Gross Margin</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                        cost.grossMarginPct >= 45
                          ? 'bg-[var(--pis-50)] text-[var(--pis)]'
                          : 'bg-[var(--amb-50)] text-[var(--amb)]'
                      }`}
                    >
                      {cost.grossMarginPct}%
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex items-center justify-between border-t border-[var(--line)] pt-3 text-xs">
                  <span className="text-[var(--mut)]">
                    {recipe ? (
                      `${recipe.items.length} ingredients`
                    ) : (
                      <span className="font-semibold text-[var(--pri)]">No BOM yet · Create</span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--pri)] group-hover:underline">
                    {recipe ? 'Open BOM' : 'Create BOM'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
