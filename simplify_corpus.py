import json
import os

def generate_simplified_data():
    scenes = []
    
    # Theme mapping
    themes = [
        ("th01_social", "Social & People"),
        ("th02_food", "Food & Drinks"),
        ("th03_daily", "Daily Routine"),
        ("th04_transport", "Transportation"),
        ("th05_home", "Housing"),
        ("th06_health", "Health"),
        ("th07_work", "Work & Study"),
        ("th08_leisure", "Leisure")
    ]
    
    # Simple templates for each theme (6 per theme)
    templates = {
        "th01_social": [
            ("Comment tu t'appelles ?", "Je m'appelle Pierre.", "t'appelles", "m'appelle", "What is your name?", "My name is Pierre."),
            ("Tu as quel âge ?", "J'ai vingt ans.", "as", "ai", "How old are you?", "I am twenty years old."),
            ("Où habites-tu ?", "J'habite à Lyon.", "habites", "habite", "Where do you live?", "I live in Lyon."),
            ("Tu es français ?", "Non, je suis italien.", "es", "suis", "Are you French?", "No, I am Italian."),
            ("Comment ça va ?", "Je vais très bien.", "va", "vais", "How is it going?", "I am doing very well."),
            ("Qui est-ce ?", "C'est mon ami Marc.", "est", "C'est", "Who is this?", "This is my friend Marc.")
        ],
        "th02_food": [
            ("Tu veux du café ?", "Oui, j'aime le café.", "veux", "aime", "Do you want coffee?", "Yes, I like coffee."),
            ("Où est le pain ?", "Il est sur la table.", "est", "est", "Where is the bread?", "It is on the table."),
            ("Tu manges de la viande ?", "Non, je suis végétarien.", "manges", "suis", "Do you eat meat?", "No, I am vegetarian."),
            ("Le gâteau est bon ?", "Oui, il est délicieux.", "est", "est", "Is the cake good?", "Yes, it is delicious."),
            ("Tu bois du thé ?", "Oui, je bois du thé noir.", "bois", "bois", "Do you drink tea?", "Yes, I drink black tea."),
            ("Où est le restaurant ?", "Il est près d'ici.", "est", "est", "Where is the restaurant?", "It is near here.")
        ],
        "th03_daily": [
            ("À quelle heure tu te lèves ?", "Je me lève à sept heures.", "lèves", "lève", "What time do you get up?", "I get up at seven o'clock."),
            ("Tu prends une douche ?", "Oui, je prends une douche froide.", "prends", "prends", "Are you taking a shower?", "Yes, I am taking a cold shower."),
            ("Tu travailles aujourd'hui ?", "Non, je me repose.", "travailles", "repose", "Are you working today?", "No, I am resting."),
            ("Où sont tes clés ?", "Je cherche mes clés.", "sont", "cherche", "Where are your keys?", "I am looking for my keys."),
            ("Tu écoutes la radio ?", "Oui, j'écoute les infos.", "écoutes", "écoute", "Are you listening to the radio?", "Yes, I am listening to the news."),
            ("Tu dors bien ?", "Oui, je dors beaucoup.", "dors", "dors", "Do you sleep well?", "Yes, I sleep a lot.")
        ],
        "th04_transport": [
            ("Où est la gare ?", "C'est en face de la banque.", "est", "C'est", "Where is the station?", "It is opposite the bank."),
            ("Tu prends le bus ?", "Oui, je prends le numéro dix.", "prends", "prends", "Are you taking the bus?", "Yes, I am taking number ten."),
            ("Où est ton vélo ?", "Il est dans le garage.", "est", "est", "Where is your bike?", "It is in the garage."),
            ("Le train arrive quand ?", "Il arrive à midi.", "arrive", "arrive", "When does the train arrive?", "It arrives at noon."),
            ("Tu as ton billet ?", "Oui, j'ai mon billet.", "as", "ai", "Do you have your ticket?", "Yes, I have my ticket."),
            ("Où est l'aéroport ?", "Il est loin d'ici.", "est", "est", "Where is the airport?", "It is far from here.")
        ],
        "th05_home": [
            ("Où est ta chambre ?", "Elle est au premier étage.", "est", "est", "Where is your room?", "It is on the first floor."),
            ("La cuisine est grande ?", "Oui, elle est très claire.", "est", "est", "Is the kitchen big?", "Yes, it is very bright."),
            ("Tu ouvres la fenêtre ?", "Oui, il fait chaud.", "ouvres", "fait", "Are you opening the window?", "Yes, it's hot."),
            ("Où est la télé ?", "Elle est dans le salon.", "est", "est", "Where is the TV?", "It is in the living room."),
            ("Tu ranges ta chambre ?", "Oui, je range tout.", "ranges", "range", "Are you tidying your room?", "Yes, I am tidying everything."),
            ("Le jardin est beau ?", "Oui, j'aime les fleurs.", "est", "aime", "Is the garden beautiful?", "Yes, I like the flowers.")
        ],
        "th06_health": [
            ("Tu as mal où ?", "J'ai mal au dos.", "as", "ai", "Where does it hurt?", "My back hurts."),
            ("Tu es malade ?", "Oui, j'ai la grippe.", "es", "ai", "Are you sick?", "Yes, I have the flu."),
            ("Où est le médecin ?", "Il arrive bientôt.", "est", "arrive", "Where is the doctor?", "He is coming soon."),
            ("Tu prends un médicament ?", "Oui, je prends du sirop.", "prends", "prends", "Are you taking medicine?", "Yes, I am taking syrup."),
            ("Tu vas mieux ?", "Oui, je me sens bien.", "vas", "sens", "Are you feeling better?", "Yes, I feel good."),
            ("Tu as de la fièvre ?", "Non, je n'ai pas de fièvre.", "as", "ai", "Do you have a fever?", "No, I don't have a fever.")
        ],
        "th07_work": [
            ("Où travailles-tu ?", "Je travaille dans un bureau.", "travailles", "travaille", "Where do you work?", "I work in an office."),
            ("Tu aimes ton travail ?", "Oui, c'est intéressant.", "aimes", "est", "Do you like your job?", "Yes, it's interesting."),
            ("Tu parles français au travail ?", "Oui, je parle un peu.", "parles", "parle", "Do you speak French at work?", "Yes, I speak a little."),
            ("Tu as une réunion ?", "Oui, elle commence à dix heures.", "as", "commence", "Do you have a meeting?", "Yes, it starts at ten o'clock."),
            ("Tu cherches un emploi ?", "Oui, je regarde les annonces.", "cherches", "regarde", "Are you looking for a job?", "Yes, I am looking at the ads."),
            ("Ton patron est sympa ?", "Oui, il est très gentil.", "est", "est", "Is your boss nice?", "Yes, he is very kind.")
        ],
        "th08_leisure": [
            ("Tu fais du sport ?", "Oui, je joue au tennis.", "fais", "joue", "Do you play sports?", "Yes, I play tennis."),
            ("Tu regardes un film ?", "Oui, je regarde une comédie.", "regardes", "regarde", "Are you watching a movie?", "Yes, I am watching a comedy."),
            ("Où vas-tu ce weekend ?", "Je vais à la plage.", "vas", "vais", "Where are you going this weekend?", "I am going to the beach."),
            ("Tu lis ce livre ?", "Oui, il est passionnant.", "lis", "est", "Are you reading this book?", "Yes, it is exciting."),
            ("Tu joues de la guitare ?", "Non, je joue du piano.", "joues", "joue", "Do you play guitar?", "No, I play piano."),
            ("Tu aimes voyager ?", "Oui, j'aime visiter Paris.", "aimes", "aime", "Do you like to travel?", "Yes, I like to visit Paris.")
        ]
    }

    def tokenize(text):
        # Basic tokenizer to match scramble format
        punctuation = "?!.,"
        for p in punctuation:
            text = text.replace(p, f" {p}")
        return [w for w in text.split() if w]

    def create_message(role, text, correct_verb, en, scene_id, msg_num):
        # Ensure correct gap_text
        gap_text = text.replace(correct_verb, "___")
        scramble = tokenize(text)
        return {
            "role": role,
            "text": text,
            "gap_text": gap_text,
            "correct_verb": correct_verb,
            "scramble": scramble,
            "tense": "present",
            "audio": f"audio_chat_{scene_id}_{msg_num}.mp3",
            "en": en,
            "feedback": {"error_tag": "", "hint_text": "", "explanation": ""}
        }

    scene_counter = 1
    for theme_id, theme_name in themes:
        theme_templates = templates[theme_id]
        for ask, reply, ask_verb, reply_verb, ask_en, reply_en in theme_templates:
            scene_id_str = f"s{scene_counter}"
            
            messages = [
                create_message("ask", ask, ask_verb, ask_en, scene_counter, 1),
                create_message("reply", reply, reply_verb, reply_en, scene_counter, 2)
            ]
            
            scenes.append({
                "id": scene_id_str,
                "title": f"Simplified {theme_name} {scene_counter % 6 or 6}",
                "messages": messages,
                "lastDate": "2000-01-01",
                "level": 0,
                "theme": theme_id
            })
            scene_counter += 1
            
    return scenes

if __name__ == "__main__":
    new_data = generate_simplified_data()
    
    paths = [
        r"d:\ForRunning\ForDev\ptlearn\public\assets\init\chat_init.json",
        r"d:\ForRunning\ForDev\ptlearn\tools\chat\output.json"
    ]
    
    for path in paths:
        try:
            with open(path, 'w', encoding='utf-8') as f:
                json.dump(new_data, f, ensure_ascii=False, indent=2)
            print(f"✅ Updated: {path}")
        except Exception as e:
            print(f"❌ Failed to update {path}: {e}")
