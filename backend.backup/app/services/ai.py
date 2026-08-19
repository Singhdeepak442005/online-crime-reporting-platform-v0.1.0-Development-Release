import re

CATEGORY_RULES = {
    "Financial Fraud": ["upi", "bank", "transaction", "money", "payment", "otp", "debit", "credit"],
    "Phishing / Suspicious URL": ["link", "url", "phishing", "website", "login page", "verify account"],
    "Social Media Crime": ["instagram", "facebook", "telegram", "whatsapp", "fake profile", "social media"],
    "Account Hacking": ["hacked", "password changed", "account stolen", "unauthorized login"],
    "Identity Theft": ["identity", "aadhaar", "personal information", "impersonat"],
    "Threat / Harassment": ["threat", "blackmail", "harass", "stalk", "sextortion"],
    "Telecom Fraud": ["sim", "call", "sms", "fake kyc", "customer care", "phone number"],
}

def analyze_incident(text: str):
    t = text.lower()
    scores = {}
    for category, keywords in CATEGORY_RULES.items():
        scores[category] = sum(1 for k in keywords if k in t)
    category = max(scores, key=scores.get)
    confidence = min(0.95, 0.45 + scores[category] * 0.10) if scores[category] else 0.30
    urls = re.findall(r"https?://[^\s]+", text)
    phones = re.findall(r"\b(?:\+91[- ]?)?[6-9]\d{9}\b", text)
    amounts = re.findall(r"(?:₹|rs\.?|inr)\s*[\d,]+", text, flags=re.I)
    return {
        "suggested_category": category if scores[category] else "Other Cyber Crime",
        "confidence": round(confidence, 2),
        "risk": "high" if any(k in t for k in ["money", "upi", "bank", "blackmail", "threat"]) else "medium",
        "extracted": {"urls": urls, "phone_numbers": phones, "amounts": amounts},
        "note": "AI assistance is advisory. Authorized human review is required for legal/investigative decisions."
    }
