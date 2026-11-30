// Only the best matches are shown on the recommendations page.
export const TOP_RESULTS = 5;

// Keep the jobs with at least one matching skill, best score first.
export function topRecommendations(recommendations, limit = TOP_RESULTS) {
  if (!Array.isArray(recommendations)) return [];
  return recommendations
    .filter((job) => Number(job.matchScore) > 0)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}

// The unique, non-empty strings of a list sent by the API.
export function textList(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item) => typeof item === "string" && item.trim()))];
}
