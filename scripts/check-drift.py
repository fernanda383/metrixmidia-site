#!/usr/bin/env python3
"""
Anti-drift check: compara o conteúdo do repositório local com a VPS
para detectar arquivos publicados diretamente em produção sem passar pelo git.

Uso:
  python3 scripts/check-drift.py              # diff completo
  python3 scripts/check-drift.py --quick      # apenas contagem de diferenças

Requer: ssh configurado para metrix-vps-root
"""
import subprocess
import sys
import os

VPS_HOST = "metrix-vps-root"
VPS_PATH = "/opt/metrix/site/dist/"
LOCAL_PATH = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/"

EXCLUDES = [
    ".git",
    ".vercel",
    "node_modules",
    "scripts",
    "interno",
    # Dashboards de clientes (não estão no repo)
    "decupagem",
    "encantos",
    "encantos-interno",
    "encantos-operacao",
    "encantos-operacao-preview",
    "privacidade-isatm",
    "recriar-hub",
    "sandrefrio",
    "sandrefrio-dinamica-4dd97301",
    "smash-captacao",
    # Arquivos de infraestrutura
    "package.json",
    "package-lock.json",
    "CHANGELOG.md",
    "README.md",
    "docs",
]

def build_exclude_args():
    args = []
    for ex in EXCLUDES:
        args.extend(["--exclude", ex])
    return args

def run_drift_check(quick=False):
    print("🔍 Verificando drift entre repositório local e VPS...")
    print(f"   Local:  {LOCAL_PATH}")
    print(f"   Remote: {VPS_HOST}:{VPS_PATH}")
    print()

    cmd = [
        "rsync", "-avn", "--delete",
        *build_exclude_args(),
        LOCAL_PATH,
        f"{VPS_HOST}:{VPS_PATH}"
    ]

    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    except subprocess.TimeoutExpired:
        print("❌ Timeout: VPS não respondeu em 60s")
        sys.exit(1)
    except FileNotFoundError:
        print("❌ rsync não encontrado. Instale com: brew install rsync")
        sys.exit(1)

    output_lines = result.stdout.strip().split('\n')
    
    # Filter out rsync metadata lines
    changes = []
    for line in output_lines:
        line = line.strip()
        if not line:
            continue
        # Skip rsync summary/metadata lines
        if line.startswith("sending") or line.startswith("sent ") or line.startswith("total size") or line.startswith("./"):
            continue
        # Skip lines starting with "deleting " (files only on VPS)
        if line.startswith("deleting "):
            changes.append(("VPS_ONLY", line.replace("deleting ", "")))
        else:
            changes.append(("LOCAL_ONLY_OR_CHANGED", line))

    if not changes:
        print("✅ Sem drift detectado. Repositório e VPS estão sincronizados.")
        sys.exit(0)

    # Report
    vps_only = [c[1] for c in changes if c[0] == "VPS_ONLY"]
    local_diff = [c[1] for c in changes if c[0] == "LOCAL_ONLY_OR_CHANGED"]

    if quick:
        print(f"⚠️  Drift detectado:")
        print(f"   {len(vps_only)} arquivo(s) apenas na VPS (não estão no repo)")
        print(f"   {len(local_diff)} arquivo(s) diferentes ou apenas no repo")
        sys.exit(1)

    if vps_only:
        print(f"📦 {len(vps_only)} arquivo(s) APENAS na VPS (publicados sem git):")
        for f in vps_only:
            print(f"   🔴 {f}")
        print()

    if local_diff:
        print(f"📝 {len(local_diff)} arquivo(s) diferentes ou apenas no repo:")
        for f in local_diff:
            print(f"   🟡 {f}")
        print()

    print("💡 Para sincronizar a VPS → repo:")
    print(f'   rsync -azv {" ".join(build_exclude_args()[:6])} ... \\')
    print(f'     {VPS_HOST}:{VPS_PATH} {LOCAL_PATH}')
    print()
    print("💡 Para sincronizar o repo → VPS (sem --delete!):")
    print(f'   rsync -azv {" ".join(build_exclude_args()[:6])} ... \\')
    print(f'     {LOCAL_PATH} {VPS_HOST}:{VPS_PATH}')

    sys.exit(1)


if __name__ == "__main__":
    quick = "--quick" in sys.argv
    run_drift_check(quick=quick)
