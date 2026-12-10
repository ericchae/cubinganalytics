"""Check a freshly built data folder, and only then swap it into the website.

usage: python3 pipeline/check_and_install.py <new data folder> <website data folder>

Refuses to install anything that looks wrong, so a bad WCA export or a failed run
can never replace the live data with garbage.
"""
import json, os, shutil, sys

new, live = sys.argv[1], sys.argv[2]

def load(name):
    t = open(os.path.join(new, name), encoding="utf-8").read()
    return json.loads(t[t.index("=") + 1:].rstrip().rstrip(";"))

meta, top, met = load("meta.js"), load("top.js"), load("metrics.js")
rows = top["rows"]
problems = []
if meta.get("sample"): problems.append("meta says sample data")
if meta.get("n_cubers", 0) < 50000: problems.append(f"only {meta.get('n_cubers')} cubers")
if meta.get("n_results", 0) < 500000: problems.append(f"only {meta.get('n_results')} results")
if len(rows) < 100: problems.append(f"top list has {len(rows)} rows")
es = [r["e"] for r in rows]
if min(es) < 3.0 or max(es) > 30: problems.append(f"implausible top MEGA values {min(es)}..{max(es)}")
if not all(r["lo"] <= r["e"] <= r["hi"] for r in rows): problems.append("a range does not contain its MEGA")
cov = met["coverage"]["overall"]
if not 88 <= cov <= 99.5: problems.append(f"test coverage {cov}% outside 88..99.5")
ov = {r["method"]: r["mean"] for r in met["overall"]}
if ov.get("EGA", 99) >= min(v for k, v in ov.items() if k != "EGA"): problems.append("MEGA no longer beats every baseline")
if len(meta.get("years", [])) < 10: problems.append("too few lookup shards")
if not os.path.isdir(os.path.join(new, "p")): problems.append("no lookup shards")

# ---- past views (data/hist) ----
hp = os.path.join(new, "hist")
try:
    t = open(os.path.join(hp, "meta.js"), encoding="utf-8").read()
    hm = json.loads(t[t.index("=") + 1:].rstrip().rstrip(";"))
    avail = hm.get("years", [])
    if len(avail) < 8: problems.append(f"past views cover only {len(avail)} years")
    for y in avail:
        if not os.path.exists(os.path.join(hp, f"{y}.js")): problems.append(f"missing hist/{y}.js")
    if not os.path.exists(os.path.join(hp, "people.js")): problems.append("missing hist/people.js")
    if hm.get("last") and meta.get("data_through") and not (0 <= (__import__("datetime").date.fromisoformat(meta["data_through"]) - __import__("datetime").date.fromisoformat(hm["last"])).days <= 3):
        problems.append(f"past views end {hm['last']} but data runs to {meta['data_through']}")
    hist_info = f", past views {hm.get('first')}..{hm.get('last')} ({len(avail)} years)"
except Exception as ex:
    problems.append(f"past views unreadable: {ex!r}"); hist_info = ""

print(f"cubers {meta.get('n_cubers')}, active {meta.get('n_active')}, through {meta.get('data_through')}, "
      f"top MEGA {min(es):.2f}, coverage {cov}%, MEGA error {ov.get('EGA')}{hist_info}")
if problems:
    print("REFUSING TO INSTALL:\n - " + "\n - ".join(problems)); sys.exit(1)
tmp = live + ".new"
shutil.rmtree(tmp, ignore_errors=True); shutil.copytree(new, tmp)
shutil.rmtree(live, ignore_errors=True); os.rename(tmp, live)
print("installed into", live)
