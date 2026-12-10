function sortedRawSamples(samples) {
  if (!Array.isArray(samples) || samples.length === 0) throw new Error('raw samples are required');
  if (!samples.every((sample) => typeof sample === 'number' && Number.isFinite(sample) && sample >= 0)) {
    throw new Error('raw samples must be finite non-negative numbers');
  }
  return [...samples].sort((a, b) => a - b);
}

function percentileSorted(sorted, quantile) {
  if (!Number.isFinite(quantile) || quantile <= 0 || quantile > 1) {
    throw new Error('quantile must be greater than 0 and at most 1');
  }
  const rank = Math.max(1, Math.min(sorted.length, Math.ceil(quantile * sorted.length)));
  return sorted[rank - 1];
}

export function nearestRankPercentile(samples, quantile) {
  return percentileSorted(sortedRawSamples(samples), quantile);
}

export function summariseSamples(samples) {
  const sorted = sortedRawSamples(samples);
  return {
    samples: sorted.length,
    p50_ns: percentileSorted(sorted, 0.5),
    p99_ns: percentileSorted(sorted, 0.99),
    p999_ns: percentileSorted(sorted, 0.999),
    max_ns: sorted[sorted.length - 1],
  };
}
