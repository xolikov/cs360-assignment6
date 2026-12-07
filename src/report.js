import { formatAge, hoursSince } from "./format.js";
import { isOverdueFor } from "./week.js";

const statusRank = {
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
};

function statusLabel(st) {
  if (st === "in-progress") {
    return "In progress";
  }
  if (st === "blocked") {
    return "Blocked";
  }
  if (st === "review") {
    return "Review";
  }
  if (st === "done") {
    return "Done";
  }
  return "Open";
}

function determinePriority(impact, age) {
  if (impact === "high" || age >= 72) {
    return "HIGH";
  }
  if (impact === "medium" || age >= 24) {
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
  const d = [];

  for (const item of requests) {
    const age = hoursSince(item.createdAt, nowText);
    if (Number.isNaN(age)) {
      throw new Error(`Invalid date in request ${item.id}`);
    }

    counts.total += 1;
    if (item.status in counts) {
      counts[item.status] += 1;
    }
    if (isOverdueFor(item.createdAt, nowText, item.status)) {
      counts.overdue += 1;
    }

    const x = determinePriority(item.impact, age);
    d.push({
      id: item.id,
      priority: x,
      priorityRank: x === "HIGH" ? 3 : x === "MEDIUM" ? 2 : 1,
      age,
      status: item.status,
      title: item.title,
    });
  }

  return { counts, rows: d };
}

function compareReportRows(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return statusRank[left.status] - statusRank[right.status];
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
