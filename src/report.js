import { formatAge, hoursSince } from "./format.js";
import {
  HIGH_PRIORITY_AGE_HOURS,
  OVERDUE_HOURS,
  PRIORITY_RANK,
  STATUS_LABELS,
  STATUS_RANK,
} from "./policy.js";
import { isOverdueFor } from "./week.js";

function statusLabel(status) {
  return STATUS_LABELS[status] ?? "Open";
}

function isHighPriority(impact, ageHours) {
  return impact === "high" || ageHours >= HIGH_PRIORITY_AGE_HOURS;
}

function isMediumPriority(impact, ageHours) {
  return impact === "medium" || ageHours >= OVERDUE_HOURS;
}

function determinePriority(impact, ageHours) {
  if (isHighPriority(impact, ageHours)) {
    return "HIGH";
  }
  if (isMediumPriority(impact, ageHours)) {
    return "MEDIUM";
  }
  return "LOW";
}

function createEmptyCounts() {
  return {
    total: 0,
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
    overdue: 0,
  };
}

function summarizeRequests(requests, nowText) {
  const counts = createEmptyCounts();
  const reportRows = [];

  for (const request of requests) {
    const ageHours = hoursSince(request.createdAt, nowText);
    if (Number.isNaN(ageHours)) {
      throw new Error(`Invalid date in request ${request.id}`);
    }

    counts.total += 1;
    if (request.status in counts) {
      counts[request.status] += 1;
    }
    if (isOverdueFor(request.createdAt, nowText, request.status)) {
      counts.overdue += 1;
    }

    const priority = determinePriority(request.impact, ageHours);
    reportRows.push({
      id: request.id,
      priority,
      priorityRank: PRIORITY_RANK[priority],
      age: ageHours,
      status: request.status,
      title: request.title,
    });
  }

  return { counts, rows: reportRows };
}

function compareReportRows(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return STATUS_RANK[left.status] - STATUS_RANK[right.status];
}

function formatReport(counts, rows) {
  const headerLines = [
    "MAINTENANCE REPORT",
    `Total: ${counts.total}`,
    `Open: ${counts.open}`,
    `In progress: ${counts["in-progress"]}`,
    `Blocked: ${counts.blocked}`,
    `Review: ${counts.review}`,
    `Done: ${counts.done}`,
    `Overdue: ${counts.overdue}`,
    "--",
  ];

  const rowLines = rows.map((item) =>
    [
      item.id,
      item.priority,
      statusLabel(item.status),
      formatAge(item.age),
      item.title,
    ].join(" | "),
  );

  return [...headerLines, ...rowLines].join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const { counts, rows } = summarizeRequests(requests, nowText);
  rows.sort(compareReportRows);
  return formatReport(counts, rows);
}
