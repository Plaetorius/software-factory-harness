import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Boxes,
  Clock3,
  CalendarRange,
  ArrowUpRight,
  ArrowLeft,
  Check,
  Download,
  Plus,
  Trash2,
  SlidersHorizontal,
  Layers,
  FileUp,
} from "lucide-react";
import { parse } from "csv-parse/browser/esm/sync";
import { Button, Input, Textarea, Select } from "../components/ui/controls.tsx";
import {
  catalog,
  fields,
  sources,
  type Source,
  type Row,
} from "../core/catalog.ts";
import {
  run,
  seed,
  verify,
  choices,
  unary,
  type Tool,
  type Plan,
} from "../core/engine.ts";
import "./style.css";
declare const EXTRA: Tool[];
const icons = { inventory: Boxes, requests: Clock3, renewals: CalendarRange };
const tools = [...sources.map(seed), ...EXTRA];
function App() {
  const [tool, open] = useState<Tool>();
  return (
    <>
      <header>
        <div>
          <Layers /> Foundry <span>/</span> Tool library
        </div>
        <small>Local workspace</small>
      </header>
      <main>
        {tool ? (
          <Editor original={tool} back={() => open(undefined)} />
        ) : (
          <>
            <section className="intro">
              <div>
                <small>WORKSPACE</small>
                <h1>Tool library</h1>
                <p>Use a saved rule or build a new view from a sample.</p>
              </div>
              <Button
                className="primary"
                onClick={() => {
                  const fresh = seed("inventory");
                  open({
                    ...fresh,
                    request: {
                      ...fresh.request,
                      name: "New inventory view",
                      owner: "",
                      brief: "",
                      expected: [],
                    },
                  });
                }}
              >
                <Plus /> New tool
              </Button>
            </section>
            <div className="grid">
              {tools.map((t) => {
                const s = t.request.source,
                  Icon = icons[s];
                return (
                  <article key={t.id}>
                    <div className="bar">
                      <i className={s}>
                        <Icon />
                      </i>
                      <small>{catalog[s].title}</small>
                    </div>
                    <h2>{t.request.name}</h2>
                    <p>{t.request.brief}</p>
                    <Button
                      aria-label={"Open " + t.request.name}
                      onClick={() => open(t)}
                    >
                      Open tool <ArrowUpRight />
                    </Button>
                  </article>
                );
              })}
            </div>
            <aside>
              Sample data stays on this device. Open a tool to try your own CSV
              or prepare a change for review.
            </aside>
          </>
        )}
      </main>
    </>
  );
}
function Editor({ original, back }: { original: Tool; back: () => void }) {
  const [t, set] = useState(original),
    [upload, setUpload] = useState<Row[]>(),
    [error, fail] = useState("");
  const { request: r, plan: p } = t,
    s = r.source,
    cols = fields(s),
    rows = upload ?? catalog[s].rows;
  const spec = (x: Partial<typeof r>) => set({ ...t, request: { ...r, ...x } });
  const change = (x: Partial<Plan>) => set({ ...t, plan: { ...p, ...x } });
  const update = (i: number, a: Partial<Plan["rules"][number]>) =>
    change({ rules: p.rules.map((v, j) => (i === j ? { ...v, ...a } : v)) });
  let passed = false,
    output: Row[] = [],
    reason = "";
  try {
    output = run(s, p, rows);
    verify(r, p);
    passed = true;
  } catch (e) {
    reason = e instanceof Error ? e.message : "Invalid rule";
  }
  const id = r.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 49);
  const valid = /^[a-z][a-z0-9-]*$/.test(id) && !Object.hasOwn(catalog, id);
  function download() {
    if (!passed || !valid) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ id, request: r, plan: p }, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = id + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  async function load(file?: File) {
    if (!file) return;
    try {
      if (file.size > 1000000) throw Error("Choose a CSV up to 1 MB.");
      const [header, ...values] = parse(await file.text(), {
        bom: true,
        trim: true,
        skip_empty_lines: true,
      }) as string[][];
      if (JSON.stringify(header) !== JSON.stringify(cols) || !values.length)
        throw Error("Use these headers in order — " + cols.join(", "));
      const next = values.map((v) =>
        Object.fromEntries(cols.map((k, i) => [k, v[i]])),
      );
      run(s, p, next);
      setUpload(next);
      fail("");
    } catch (e) {
      fail(String(e));
      setUpload(undefined);
    }
  }
  return (
    <>
      <Button className="link" onClick={back}>
        <ArrowLeft /> Library
      </Button>
      <section className="intro">
        <h1>{r.name || "Untitled tool"}</h1>
        <Button
          className="primary"
          disabled={!passed || !valid || !!upload}
          onClick={download}
        >
          <Download /> Export request
        </Button>
      </section>
      <div className="split">
        <article>
          <h2>
            <SlidersHorizontal /> Rule builder
          </h2>
          <label>
            Sample data
            <Select
              value={s}
              onChange={(e) => {
                set(seed(e.target.value as Source));
                setUpload(undefined);
                fail("");
              }}
            >
              {sources.map((k) => (
                <option key={k} value={k}>
                  {catalog[k].title}
                </option>
              ))}
            </Select>
          </label>
          <label>
            Tool name
            <Input
              maxLength={60}
              value={r.name}
              onChange={(e) => spec({ name: e.target.value })}
            />
          </label>
          <label>
            Owner
            <Input
              maxLength={50}
              value={r.owner}
              onChange={(e) => spec({ owner: e.target.value })}
            />
          </label>
          <label>
            What should this show?
            <Textarea
              rows={3}
              maxLength={400}
              value={r.brief}
              onChange={(e) => spec({ brief: e.target.value })}
            />
          </label>
          <label>
            Match
            <Select
              value={p.match}
              onChange={(e) =>
                change({ match: e.target.value as Plan["match"] })
              }
            >
              <option value="all">All rules</option>
              <option value="any">Any rule</option>
            </Select>
          </label>
          {p.rules.map((a, i) => (
            <div className="filter" key={i}>
              <Select
                aria-label={"Field " + (i + 1)}
                value={a.field}
                onChange={(e) =>
                  update(i, { field: e.target.value, op: "equals", value: "" })
                }
              >
                {cols.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </Select>
              <Select
                aria-label={"Operator " + (i + 1)}
                value={a.op}
                onChange={(e) =>
                  update(i, {
                    op: e.target.value as typeof a.op,
                    value: unary(e.target.value) ? "" : a.value,
                  })
                }
              >
                {choices(s, a.field).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </Select>
              {!unary(a.op) && (
                <Input
                  maxLength={80}
                  aria-label={"Value " + (i + 1)}
                  value={a.value}
                  onChange={(e) => update(i, { value: e.target.value })}
                />
              )}
              {p.rules.length > 1 && (
                <Button
                  aria-label={"Remove rule " + (i + 1)}
                  onClick={() =>
                    change({ rules: p.rules.filter((_, j) => i !== j) })
                  }
                >
                  <Trash2 />
                </Button>
              )}
            </div>
          ))}
          <Button
            disabled={p.rules.length === 6}
            onClick={() =>
              change({
                rules: [
                  ...p.rules,
                  { field: cols[1], op: "has value", value: "" },
                ],
              })
            }
          >
            <Plus /> Add rule
          </Button>
          <div className="bar">
            <label>
              Sort by
              <Select
                value={p.sort}
                onChange={(e) => change({ sort: e.target.value })}
              >
                {cols.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </Select>
            </label>
            <label>
              Order
              <Select
                value={p.descending ? "Descending" : "Ascending"}
                onChange={(e) =>
                  change({ descending: e.target.value === "Descending" })
                }
              >
                <option>Ascending</option>
                <option>Descending</option>
              </Select>
            </label>
          </div>
        </article>
        <div>
          <article data-preview>
            <div className="bar">
              <h2>Preview</h2>
              <small data-count={output.length}>
                {output.length} of {rows.length} rows
              </small>
            </div>
            <Table cols={cols} rows={output.slice(0, 50)} />
            {output.length > 50 && <p>First 50 matches shown.</p>}
            <label>
              <FileUp /> Try a local CSV
              <Input
                key={s}
                type="file"
                accept=".csv"
                onChange={(e) => {
                  void load(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <p>
              Headers in order — {cols.join(", ")}. Uploaded rows stay in this
              tab.
            </p>
            {error && <p role="alert">{error}</p>}
            {upload && (
              <Button onClick={() => setUpload(undefined)}>
                Return to sample
              </Button>
            )}
          </article>
          <article>
            <div className="bar">
              <h2>Acceptance examples</h2>
              {passed && (
                <strong>
                  <Check /> Passed
                </strong>
              )}
            </div>
            <p>
              Mark the sample rows you expect to see. A change must match every
              label before export.
            </p>
            <Table
              cols={cols}
              rows={catalog[s].rows}
              expected={r.expected}
              toggle={(id) =>
                spec({
                  expected: r.expected.includes(id)
                    ? r.expected.filter((x) => x !== id)
                    : [...r.expected, id],
                })
              }
            />
            {!passed && (
              <p role="alert">
                {reason.startsWith("[")
                  ? "Fill in the request and select at least one included and one excluded row."
                  : reason}
              </p>
            )}
            {!valid && (
              <p role="alert">
                Start the tool name with a letter and avoid reserved source
                names.
              </p>
            )}
            <p>
              {upload
                ? "Return to the sample to export."
                : "Export includes the rule, owner, request and sample labels only."}
            </p>
          </article>
        </div>
      </div>
    </>
  );
}
function Table({
  cols,
  rows,
  expected,
  toggle,
}: {
  cols: string[];
  rows: Row[];
  expected?: string[];
  toggle?: (id: string) => void;
}) {
  return (
    <div className="table">
      <table>
        <thead>
          <tr>
            {toggle && <th>Keep</th>}
            {cols.map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.ID}>
              {toggle && (
                <td>
                  <Input
                    type="checkbox"
                    aria-label={"Include " + row.ID}
                    checked={expected?.includes(row.ID)}
                    onChange={() => toggle(row.ID)}
                  />
                </td>
              )}
              {cols.map((k) => (
                <td key={k}>{row[k] || "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>No matching rows</p>}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
