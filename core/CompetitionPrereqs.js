const COMPETITION_RULE_TYPES = ["eventWins", "eventEntered", "totalWins", "trophy"];
function competitionRuleMet(rule, { competitions, trophies = null }) {
  const recs = competitions.records;
  switch (rule?.type) {
    case "eventWins":
      return rule.events.filter((id) => (recs[id]?.wins ?? 0) > 0).length >= (rule.min ?? rule.events.length);
    case "eventEntered":
      return rule.event ? (recs[rule.event]?.entries ?? 0) > 0 : competitions.totalEntries > 0;
    case "totalWins":
      return competitions.totalWins >= (rule.min ?? 1);
    case "trophy":
      return !!trophies?.has(rule.id);
    default:
      return null;
  }
}
export {
  COMPETITION_RULE_TYPES,
  competitionRuleMet
};
