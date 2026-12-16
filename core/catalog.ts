export const sources = ["inventory", "requests", "renewals"] as const;
export type Source = (typeof sources)[number];
export type Row = Record<string, string>;
type Dataset = {
  title: string;
  name: string;
  brief: string;
  number: string;
  rows: Row[];
  threshold: string;
  expected: string[];
};
export const catalog: Record<Source, Dataset> = {
  inventory: {
    title: "Inventory",
    name: "Low stock",
    brief: "Show items with 5 units or fewer. Leave out unknown quantities.",
    number: "Units",
    threshold: "5",
    expected: ["I-01", "I-03", "I-04"],
    rows: [
      { ID: "I-01", Item: "Linen notebook", Location: "East", Units: "2" },
      { ID: "I-02", Item: "Drawing pencils", Location: "West", Units: "12" },
      { ID: "I-03", Item: "Desk tray", Location: "West", Units: "5" },
      { ID: "I-04", Item: "Binders", Location: "North", Units: "0" },
      { ID: "I-05", Item: "Bookends", Location: "East", Units: "" },
      { ID: "I-06", Item: "Index cards", Location: "North", Units: "6" },
    ],
  },
  requests: {
    title: "Support",
    name: "Waiting for a reply",
    brief: "Find requests waiting at least 48 hours. Skip missing durations.",
    number: "Hours",
    threshold: "48",
    expected: ["Q-02", "Q-03", "Q-05"],
    rows: [
      { ID: "Q-01", Request: "New workspace", Priority: "Normal", Hours: "3" },
      { ID: "Q-02", Request: "Invoice copy", Priority: "Normal", Hours: "48" },
      { ID: "Q-03", Request: "Export issue", Priority: "High", Hours: "72" },
      { ID: "Q-04", Request: "Update profile", Priority: "Low", Hours: "47" },
      { ID: "Q-05", Request: "Access request", Priority: "High", Hours: "89" },
      { ID: "Q-06", Request: "Plan details", Priority: "Low", Hours: "" },
    ],
  },
  renewals: {
    title: "Operations",
    name: "Upcoming renewals",
    brief:
      "List subscriptions due within 30 days, including today. Skip unknown dates.",
    number: "Days",
    threshold: "30",
    expected: ["R-01", "R-02", "R-06"],
    rows: [
      { ID: "R-01", Service: "Calendar", Team: "Design", Days: "0" },
      { ID: "R-02", Service: "Hosting", Team: "Engineering", Days: "30" },
      { ID: "R-03", Service: "Survey", Team: "Design", Days: "31" },
      { ID: "R-04", Service: "Docs", Team: "Operations", Days: "90" },
      { ID: "R-05", Service: "Storage", Team: "Operations", Days: "" },
      { ID: "R-06", Service: "Video", Team: "Engineering", Days: "15" },
    ],
  },
};
export const fields = (s: Source) => Object.keys(catalog[s].rows[0]);
