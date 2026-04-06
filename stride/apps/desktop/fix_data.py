import re
import json

with open("mo.json", "r") as f:
    text = f.read()

# We can fix the JSON by locating the latest "courses": [ ... ] and "habits": [ ... ] blocks
# Actually we can just run a python script to search for the definitions.
# Since it's malformed, let's just use regex to grab the largest valid array for courses and habits.
# Or better yet, we can fix the json manually:
# The file has "courses": [ ... ], { ... }
# What if we just regex replace the initial corrupted array?
pass
