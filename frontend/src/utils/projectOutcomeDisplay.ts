/** Parse CMS outcome lines for editorial metric vs qualitative display (no invented data). */

export type OutcomeMetricDisplay = {
  kind: "metric";
  value: string;
  label: string;
  detail?: string;
  highlight: boolean;
};

export type OutcomeQualitativeDisplay = {
  kind: "qualitative";
  text: string;
};

export type OutcomeDisplay = OutcomeMetricDisplay | OutcomeQualitativeDisplay;

const METRIC_VALUE =
  /^[\d.,]+\s*(?:%|x|×|ms|s|sec|secs|seconds?|min|mins|minutes?|hr|hrs|hours?|days?|gb|mb|kb)?$/i;

const LEADING_METRIC =
  /^([\d.,]+\s*(?:%|x|×)?|[\d.,]+\s*(?:ms|s|sec|secs|seconds?|min|mins|minutes?|hr|hrs|hours?|days?))\s+(.+)$/i;

const SEPARATED =
  /^(.+?)\s*[—–:-]\s*(.+)$/;

function isComparativeHighlight(text: string): boolean {
  return /%|reduction|reduce|improv|increase|decrease|faster|slower|versus|vs\.|compared|baseline|accuracy|latency|throughput/i.test(
    text,
  );
}

function looksLikeMetricValue(token: string): boolean {
  const t = token.trim();
  if (!t) return false;
  if (METRIC_VALUE.test(t)) return true;
  return /^[\d.,]+%?$/.test(t) || /^\d+x$/i.test(t);
}

export function parseOutcomeLine(line: string): OutcomeDisplay {
  const text = line.trim();
  if (!text) {
    return { kind: "qualitative", text: "" };
  }

  const separated = text.match(SEPARATED);
  if (separated) {
    const left = separated[1].trim();
    const right = separated[2].trim();
    if (looksLikeMetricValue(left) && right.length > 0) {
      return {
        kind: "metric",
        value: left,
        label: right,
        highlight: isComparativeHighlight(text),
      };
    }
    if (looksLikeMetricValue(right) && left.length > 0) {
      return {
        kind: "metric",
        value: right,
        label: left,
        highlight: isComparativeHighlight(text),
      };
    }
  }

  const leading = text.match(LEADING_METRIC);
  if (leading) {
    return {
      kind: "metric",
      value: leading[1].trim(),
      label: leading[2].trim(),
      highlight: isComparativeHighlight(text),
    };
  }

  if (looksLikeMetricValue(text)) {
    return {
      kind: "metric",
      value: text,
      label: "",
      highlight: isComparativeHighlight(text),
    };
  }

  const shortMetric = text.match(/^([\d.,]+%?x?)\s*(.*)$/i);
  if (shortMetric && shortMetric[1].length <= 12 && shortMetric[2]) {
    return {
      kind: "metric",
      value: shortMetric[1],
      label: shortMetric[2].trim(),
      highlight: isComparativeHighlight(text),
    };
  }

  return { kind: "qualitative", text };
}

export function parseOutcomeLines(lines: string[]): OutcomeDisplay[] {
  return lines.map(parseOutcomeLine).filter((entry) => {
    if (entry.kind === "qualitative") return entry.text.length > 0;
    return entry.value.length > 0 || entry.label.length > 0;
  });
}