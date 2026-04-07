import subprocess
import os

def run(cmd, cwd="backend"):
    try:
        result = subprocess.run(cmd, shell=True, capture_output=True, text=True, cwd=cwd)
        return f"--- {cmd} ---\nSTDOUT:\n{result.stdout}\nSTDERR:\n{result.stderr}\nEXIT CODE: {result.returncode}\n\n"
    except Exception as e:
        return f"--- {cmd} ---\nFAILED: {str(e)}\n\n"

output = ""
output += run("python --version")
output += run("python -m pip list")
output += run("python -m pytest backend/tests/ -v --tb=short", cwd=".")
output += run("sqlite3 c:\\Users\\ELCOT\\Desktop\\HR\\backend\\hr_system.db \".schema\"")
output += run("git status", cwd=".")

with open("audit_diag.txt", "w") as f:
    f.write(output)

print("Done")
