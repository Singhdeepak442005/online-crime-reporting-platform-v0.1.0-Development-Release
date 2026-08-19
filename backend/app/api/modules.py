from fastapi import APIRouter
from ..services.ai import CATEGORY_RULES

router = APIRouter(prefix="/api/modules", tags=["Platform Modules"])

MODULES = [
    {"id": 1, "name": "User Account & Profile", "icon": "user"},
    {"id": 2, "name": "Crime Reporting", "icon": "shield"},
    {"id": 3, "name": "Financial Fraud", "icon": "wallet"},
    {"id": 4, "name": "Phone / Telecom Crime", "icon": "phone"},
    {"id": 5, "name": "Lost / Stolen Mobile", "icon": "smartphone"},
    {"id": 6, "name": "Suspicious Website / URL", "icon": "globe"},
    {"id": 7, "name": "Email Crime", "icon": "mail"},
    {"id": 8, "name": "Social Media Crime", "icon": "users"},
    {"id": 9, "name": "Evidence Management", "icon": "paperclip"},
    {"id": 10, "name": "Complaint Management", "icon": "clipboard"},
    {"id": 11, "name": "Police / Officer Dashboard", "icon": "badge"},
    {"id": 12, "name": "Investigation Features", "icon": "search"},
    {"id": 13, "name": "Location Features", "icon": "map"},
    {"id": 14, "name": "Police Station Services", "icon": "building"},
    {"id": 15, "name": "Women & Child Safety", "icon": "heart"},
    {"id": 16, "name": "Emergency System", "icon": "siren"},
    {"id": 17, "name": "Missing Person Services", "icon": "user-search"},
    {"id": 18, "name": "Stolen Property / Vehicle", "icon": "car"},
    {"id": 19, "name": "Criminal / Wanted Information", "icon": "alert"},
    {"id": 20, "name": "Verification Services", "icon": "check"},
    {"id": 21, "name": "AI / Smart Assistance", "icon": "sparkles"},
    {"id": 22, "name": "Security Features", "icon": "lock"},
    {"id": 23, "name": "Admin Dashboard", "icon": "chart"},
    {"id": 24, "name": "Notification System", "icon": "bell"},
    {"id": 25, "name": "Accessibility & Languages", "icon": "languages"},
    {"id": 26, "name": "Cyber Safety / Awareness", "icon": "book"},
    {"id": 27, "name": "Help & Support", "icon": "help"},
    {"id": 28, "name": "Transparency", "icon": "eye"},
    {"id": 29, "name": "Advanced Case Coordination", "icon": "network"},
]

@router.get("")
def get_modules():
    return MODULES
