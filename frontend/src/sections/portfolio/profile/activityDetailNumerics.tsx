import { Fragment } from "react";

const PROGRESS_PERCENT_SEGMENT = /^\d+(?:\.\d+)?%$/;

export function renderActivityDetail(detail: string, metricClassName: string) {
  const parts = detail.split(/(\d+(?:\.\d+)?%)/g);

  return parts.map((part, index) => {
    if (!part) return null;
    if (PROGRESS_PERCENT_SEGMENT.test(part)) {
      return (
        <span key={index} className={metricClassName}>
          {part}
        </span>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}