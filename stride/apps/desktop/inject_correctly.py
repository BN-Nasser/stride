import json
import re

def main():
    with open("mo.json", "r") as f:
        data = json.load(f)

    courses = json.dumps(data.get("courses", []), indent=2)
    habits = json.dumps(data.get("habits", []), indent=2)

    with open("src/config/appData.js", "r") as f:
        app_data = f.read()

    app_data = re.sub(r"const COURSES_BASE = \[.*?\];", lambda m: f"const COURSES_BASE = {courses};", app_data, flags=re.DOTALL)
    app_data = re.sub(r"const HABITS_BASE = \[.*?\];", lambda m: f"const HABITS_BASE = {habits};", app_data, flags=re.DOTALL)

    with open("src/config/appData.js", "w") as f:
        f.write(app_data)

    print(f"Injected {len(data.get('courses', []))} courses and {len(data.get('habits', []))} habits")

if __name__ == "__main__":
    main()
