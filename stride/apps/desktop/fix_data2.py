import json

with open("mo.json", "r") as f:
    text = f.read()

# To salvage mo.json, we know it has courses and habits.
# Habits is easy: finding '"habits": [' to ']'
habits_start = text.find('"habits": [')
habits_end = text.find(']', habits_start) + 1
habits_array = text[habits_start+10:habits_end]

# Courses: let's just find the last '"courses": [' array.
# wait, actually the valid courses array in mo.json went from '"id": "oop"' to the last course 'vlm'.
# Let's extract manually:
import re
# We find all courses by {"id": "...", "name": "...", ..., "sessions": [...]}
courses = re.findall(r'(\{\s*"id":\s*".*?"color":\s*".*?".*?"sessions":\s*\[.*?\]\s*\})', text, re.DOTALL)
# The last 7 courses are the correct ones since he duplicated them.
unique_courses = []
seen = set()
for c in courses:
    id_match = re.search(r'"id":\s*"(.*?)"', c)
    if id_match:
        cid = id_match.group(1)
        if cid not in seen:
            seen.add(cid)
            unique_courses.append(c)

courses_json = "[\n" + ",\n".join(unique_courses) + "\n]"

with open("src/config/appData.js", "r") as f:
    app_data = f.read()

# Replace COURSES_BASE completely
app_data = re.sub(r'const COURSES_BASE = \[.*?\n\];', f'const COURSES_BASE = {courses_json};', app_data, flags=re.DOTALL)
# It might have been broken in the previous step and ends with ]; instead of ];
# Let's just regex from const COURSES_BASE = to const HABITS_BASE =
import re
app_data = re.sub(r'const COURSES_BASE = .*?const HABITS_BASE = ', f'const COURSES_BASE = {courses_json};\n\nconst HABITS_BASE = ', app_data, flags=re.DOTALL)

with open("src/config/appData.js", "w") as f:
    f.write(app_data)
print("Done!")
