import json

with open(r'd:\ForRunning\ForDev\ptlearn\public\assets\init\chat_init.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

counts = {}
for item in data:
    count = len(item.get('messages', []))
    counts[count] = counts.get(count, 0) + 1

print(counts)
