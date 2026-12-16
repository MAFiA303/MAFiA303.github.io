"""Select concrete AI developments independently from broad feed discovery."""
import re

LAB_FEEDS = {
    "OpenAI News", "Google DeepMind Blog", "Anthropic News", "Sakana AI",
    "Google AI", "Google Gemini", "Meta Newsroom", "NVIDIA AI", "NVIDIA Developer",
    "Gemini Models", "Anthropic Research", "Mistral Releases", "DeepSeek Releases",
    "Microsoft Research", "MIT News AI", "MIT News Mathematics",
}
EVALUATORS = {"Epoch AI", "METR (Time Horizons)"}
RELEASE_SOURCES = LAB_FEEDS | {"Hugging Face Blog"}
NEWS = {"The Verge AI", "TechCrunch AI", "Ars Technica AI"}

# Include product families for which the version comes after a tier or a modality.
VERSION = re.compile(
    r"\b(?:GPT|Claude(?: (?:Opus|Sonnet|Haiku|Mythos))?|Gemini(?: (?:Decision|Transcribe))?|"
    r"Lyria|Veo|Nano Banana|Imagen|Grok|Qwen|DeepSeek|Kimi|Llama|Nemotron|Mistral(?: Large)?|"
    r"MiniMax|GLM|Muse Ember|Fugu Max)[ -]?[vkm]?\d+(?:\.\d+)*(?:[- ](?:Flash|Pro|Live|Max|"
    r"Ultra|Mini|Decision|Vision|Sonnet|Opus|Haiku))?(?:-\d{4})?\b", re.I)
PRODUCT = re.compile(
    r"\b(ChatGPT|Codex|Claude|Gemini|Siri AI|AI (?:models?|agents?)|coding agents?|"
    r"language models?|open[- ]weights?|LLMs?|image generation|music generation|"
    r"(?:speech|video|vision|reasoning|music|image|multimodal|decision|foundation) models?)\b", re.I)
LAUNCH = re.compile(
    r"\b(meet|introduc(?:e|es|ing)|announc(?:e|es|ing|ed)|launch(?:es|ing|ed)?|releas(?:es?|ing|ed)|"
    r"unveils?|roll(?:s|ing)? out|now available|open[- ]sourc(?:es|ing|ed)|welcome|debuts?|ships?|"
    r"reveals?|enters (?:experimental )?preview)\b", re.I)
CAPABILITY = re.compile(
    r"\b(now (?:lets|supports|can|has|free)|adds?|expands|upgrades?|brings?|"
    r"computer use|voice control|new (?:agent|model)|new capabilities)\b", re.I)
COMMENTARY = re.compile(
    r"\b(may|could|might|reportedly|rumou?rs?|leaks?|speculation|expected|delayed|plans to|"
    r"opinion|my thoughts|weigh in|funding|raises|valuation|partnership|recap|roundup|"
    r"top \d+|tips|trends|year in review|how to|customer story|sponsored)\b", re.I)


def highlight_lane(feed, category, title, summary):
    """Require an actual release, a material capability change or a research finding."""
    if feed.startswith("arXiv") or COMMENTARY.search(title):
        return None
    if (feed == "Terence Tao Blog" and re.search(r"\b(AI-generated|AI-assisted|Claude|GPT-)", summary, re.I)
            and re.search(r"\b(solution|proof|counterexample|conjecture)\b", title, re.I)):
        return "math-rsi"
    if feed == "Anthropic Research" and re.search(
            r"\b(evidence|scaling agents|experiments?|controlled trial|discovery)\b", title, re.I):
        return "math-rsi"
    if feed in EVALUATORS:
        if re.search(r"\b(abilities|measuring|benchmarks?|evaluat\w*|learn from|"
                     r"AI-generated|frontier AI|monitoring)\b", title, re.I):
            return "math-rsi"
        return None
    if feed in LAB_FEEDS:
        if re.search(r"\b(disrupting the use|misuse of|deceptive operation|threat report)\b", title, re.I):
            return "security"
        if re.search(r"\b(AI refusal|AI safety|risk assessments?|system cards?|superintelligence|"
                     r"recursive self[- ]improvement|safety evaluations?)\b", title, re.I):
            return "math-rsi"
    if category == "security":
        # A breach or a vendor patch alone says nothing about AI capability.
        if (feed in {"Microsoft Security", "Mandiant / Google Threat Intel", "Google Project Zero", "CISA Advisories"}
                and re.search(r"\b(AI[- ](?:agents?|driven|powered|enabled)|agentic|LLMs?)\b", title, re.I)
                and re.search(r"\b(supply[- ]chain|government|nationwide|global|millions?|hundreds)\b",
                              title + " " + summary, re.I)):
            return "security"
        return None
    if feed in LAB_FEEDS | {"Quanta Magazine"}:
        if (re.search(r"\b(AI|machine learning|neural networks?)\b", title, re.I)
                and re.search(r"\b(proteins?|molecular|materials|fusion|theorems?|proofs?|"
                              r"open questions|math|physics|quantum field theory|solv\w*)\b", title, re.I)):
            return "math-rsi"
    if feed not in RELEASE_SOURCES | NEWS:
        return None

    if feed in RELEASE_SOURCES:
        # The lab may use only the new product name in its headline.
        if (re.match(r"(?:introducing|welcome|meet|launching|announcing)\b", title, re.I)
                and (PRODUCT.search(summary) or VERSION.search(summary) or feed == "Mistral Releases")):
            return "models"
        if LAUNCH.search(summary) and re.search(
                r"\b(coding agent|orchestration model|new model|AI agent|AI API|open[- ]weight)\b", summary, re.I):
            return "models"
        if (re.match(r"^[\w-]+ \d+(?:\.\d+)*[ :]", title)
                and re.search(r"\bour (?:best|new|latest) (?:\w+ ){0,2}model\b", summary, re.I)):
            return "models"
        if VERSION.search(title) and re.search(
                r"\b(our (?:best|new|latest)|frontier|upgrade|brings?|update|now live)\b", summary, re.I):
            return "models"
        if VERSION.match(summary) and re.search(r"\b(bring\w*|support\w*|launch\w*)\b", summary, re.I):
            return "models"
        if feed == "Hugging Face Blog" and LAUNCH.search(title) and re.search(
                r"\b(generation|open[- ]weights?|inference)\b", title, re.I):
            return "models"
    if feed == "Hugging Face Blog" and not VERSION.search(title):
        return None
    if feed in NEWS and not VERSION.search(title) and not re.search(
            r"\b(launch\w*|announc\w*|roll(?:ing|s)? out|releas\w*|computer use|open[- ]weights?)\b", title, re.I):
        return None
    if VERSION.search(title) or PRODUCT.search(title):
        if LAUNCH.search(title) or CAPABILITY.search(title):
            return "models"
        if feed in RELEASE_SOURCES and LAUNCH.search(summary) and not re.search(r"\bto date\b", summary, re.I):
            return "models"
    return None


def release_key(event):
    """Group reports on exactly the same version and day, retaining distinct variants."""
    if event["category"] != "models" or event.get("highlight") is False:
        return None
    title = event["title"]
    versions = VERSION.findall(title)
    if re.search(r"\bGemini agent\b", title, re.I) and LAUNCH.search(title):
        return event["date"], "gemini agent"
    if len(versions) != 1:
        return None
    return event["date"], re.sub(r"[- ]", "", versions[0].lower())
