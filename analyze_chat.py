import json

with open(r'd:\ForRunning\ForDev\ptlearn\public\assets\init\chat_init.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

for item in data:
    s = f"ID: {item['id']} Title: {item.get('title', 'N/A')}\n"
    for msg in item.get('messages', []):
        s += f"  {msg['role']}: {msg['text']} ({msg['en']})\n"
    print(s)
