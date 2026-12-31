// Runs learner Python with Pyodide (WebAssembly) inside the browser. Nothing is sent to a server.
import { loadPyodide } from "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/pyodide.mjs";
const harness = `
import json, io, copy, contextlib, traceback
def _run(code, fn, tests_json):
    out = io.StringIO()
    res = {"tests": [], "error": None}
    ns = {"__name__": "__main__"}
    with contextlib.redirect_stdout(out):
        try:
            exec(compile(code, "your_code.py", "exec"), ns)
            if fn and fn not in ns:
                res["error"] = f"Define a function called {fn}."
            else:
                for args, want in json.loads(tests_json):
                    shown = json.dumps(args)[1:-1]
                    try:
                        got = ns[fn](*copy.deepcopy(args))
                    except Exception as e:
                        got = {"__raises__": type(e).__name__, "message": str(e)}
                    if isinstance(want, dict) and "__raises__" in want:
                        ok = isinstance(got, dict) and got.get("__raises__") == want["__raises__"]
                    else:
                        ok = got == want
                    res["tests"].append({"ok": bool(ok), "input": shown, "want": repr(want), "got": repr(got)[:600]})
        except BaseException as e:
            res["error"] = "".join(traceback.format_exception_only(type(e), e)).strip()
    res["out"] = out.getvalue()[:5000]
    return json.dumps(res)
`;
let py;
const ready = (async () => { py = await loadPyodide(); py.runPython(harness); postMessage({ type: "ready" }); })()
  .catch((e) => postMessage({ type: "fatal", message: String(e && e.message || e) }));
onmessage = async ({ data }) => {
  await ready;
  if (!py) return;
  const f = py.globals.get("_run");
  try { postMessage({ id: data.id, type: "result", ...JSON.parse(f(data.code, data.fn, JSON.stringify(data.tests))) }); }
  catch (e) { postMessage({ id: data.id, type: "result", error: String(e && e.message || e), tests: [], out: "" }); }
  finally { f.destroy(); }
};
