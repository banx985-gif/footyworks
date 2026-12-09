function conditionMet(cond, ctx, hooks = {}) {
  const parts = ctx.parts ?? [];
  switch (cond.kind) {
    case "purpose":
      return cond.any.includes(ctx.purpose);
    case "part":
      return parts.some((p) => cond.any.includes(p.id));
    case "tag":
      return parts.filter((p) => p.tags?.includes(cond.tag)).length >= (cond.min ?? 1);
    case "partCount": {
      const except = cond.exceptSlots ?? [];
      return parts.filter((p) => !except.includes(p.slot) && p.cx >= (cond.minCx ?? 0)).length >= cond.min;
    }
    case "stat": {
      const v = ctx.stats?.[cond.stat];
      return typeof v === "number" && v >= cond.min;
    }
    case "staff":
      return (ctx.team ?? []).some((s) => (!cond.role || s.role === cond.role) && (!cond.trait || s.traits?.includes(cond.trait)));
    case "discovered":
      return !!hooks.discovered?.(cond.key);
    case "ngPlus":
      return (ctx.ngPlus ?? 0) >= cond.min;
    case "rule":
      return !!hooks.ruleMet?.(cond.rule);
    default:
      return false;
  }
}
function missingConditions(rule, ctx, hooks) {
  return rule.conditions.filter((c) => !conditionMet(c, ctx, hooks));
}
function evaluateRules(rules, ctx, hooks = {}) {
  const active = [];
  const near = [];
  for (const rule of rules) {
    if (rule.locked) continue;
    const missing = missingConditions(rule, ctx, hooks);
    if (!missing.length) active.push(rule);
    else if (missing.length === 1) near.push({ rule, missing: missing[0] });
  }
  return { active, near };
}
export {
  conditionMet,
  evaluateRules,
  missingConditions
};
