from pathlib import Path
import subprocess
repo = Path("/home/kumar/REFUGEE-SYSTEM/repositories/Refugee-Registry")
rel = "refugee-extension/src/openg2p_registry_refugee_extension/app.py"
target = repo / rel
base = subprocess.check_output(["git", "show", f"HEAD:{rel}"], cwd=repo, text=True)
replacements = [
("    G2PIntakeFormSpecificNeeds,\n    G2PRegisterHistoryIdentityDocument,", "    G2PIntakeFormSpecificNeeds,\n    G2PIntakeFormUASCChild,\n    G2PRegisterHistoryIdentityDocument,\n    G2PRegisterHistoryUASCChild,"),
("    G2PRegisterSpecificNeeds,\n)", "    G2PRegisterSpecificNeeds,\n    G2PRegisterUASCChild,\n)"),
("    G2PRegisterDomainServiceSpecificNeeds,\n)", "    G2PRegisterDomainServiceSpecificNeeds,\n    G2PRegisterDomainServiceUASCChild,\n)"),
("        G2PRegisterDomainServiceSpecificNeeds()\n", "        G2PRegisterDomainServiceSpecificNeeds()\n        G2PRegisterDomainServiceUASCChild()\n"),
("                G2PRegisterSpecificNeeds,\n                G2PRegisterHistorySpecificNeeds,\n                G2PIntakeFormSpecificNeeds,", "                G2PRegisterSpecificNeeds,\n                G2PRegisterHistorySpecificNeeds,\n                G2PIntakeFormSpecificNeeds,\n                G2PRegisterUASCChild,\n                G2PRegisterHistoryUASCChild,\n                G2PIntakeFormUASCChild,"),
]
for old, new in replacements:
    if old not in base:
        raise SystemExit(f"Expected anchor not found: {old!r}")
    base = base.replace(old, new, 1)
target.write_text("# ruff: noqa: E402\n" + base)
print("Restored app.py from HEAD plus UASC migration patch and original Ruff E402 directive.")
