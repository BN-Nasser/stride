import json
import re

with open("mo.json", "r") as f:
    text = f.read()

# Clean courses:
courses = re.findall(r'(\{\s*"id":\s*".*?"color":\s*".*?".*?"sessions":\s*\[.*?\]\s*\})', text, re.DOTALL)
unique_courses = []
seen = set()
for c in courses:
    id_match = re.search(r'"id":\s*"(.*?)"', c)
    if id_match:
        cid = id_match.group(1)
        if cid not in seen:
            seen.add(cid)
            # Find the true end of the course object.
            # The regex `\[.*?\]\s*\}` might match too little or too much depending on DOTALL.
            # A safer way to validate JSON:
            unique_courses.append(c)

# Actually, the user duplicated the courses array. Let's find the valid courses array.
# In mo.json, the valid courses block is from:
# { "id": "oop", ...
# up to the end of the "vlm" course.
import ast
# Let's write a recursive bracket matcher to extract JSON objects.
def extract_json_objects(s):
    objs = []
    depth = 0
    start = -1
    in_str = False
    escape = False
    for i, char in enumerate(s):
        if char == '"' and not escape:
            in_str = not in_str
        if not in_str:
            if char == '{':
                if depth == 0:
                    start = i
                depth += 1
            elif char == '}':
                depth -= 1
                if depth == 0 and start != -1:
                    try:
                        obj = json.loads(s[start:i+1])
                        if "id" in obj and "name" in obj and ("sessions" in obj or "nameEn" in obj):
                            objs.append(obj)
                    except:
                        pass
        if in_str and char == '\\':
            escape = not escape
        else:
            escape = False
    return objs

all_objs = extract_json_objects(text)
courses_list = [o for o in all_objs if "sessions" in o]
habits_list = [o for o in all_objs if "iconKey" in o and "nameEn" in o]

# Remove duplicates maintaining order (taking the last occurrence if duplicated, or first?)
# Since the newer ones might be later, let's take unique by id, keeping the last seen.
c_dict = {c["id"]: c for c in courses_list}
h_dict = {h["id"]: h for h in habits_list}

final_courses = list(c_dict.values())
final_habits = list(h_dict.values())

with open("src/config/appData.js", "r") as f:
    app_data = f.read()

# Replace COURSES_BASE
import json
courses_str = json.dumps(final_courses, indent=2)
habits_str = json.dumps(final_habits, indent=2)

app_data = re.sub(r'const COURSES_BASE = \[.*?\];', f'const COURSES_BASE = {courses_str};', app_data, flags=re.DOTALL)
app_data = re.sub(r'const HABITS_BASE = \[.*?\];', f'const HABITS_BASE = {habits_str};', app_data, flags=re.DOTALL)

with open("src/config/appData.js", "w") as f:
    f.write(app_data)
print("INJECTED", len(final_courses), len(final_habits))
