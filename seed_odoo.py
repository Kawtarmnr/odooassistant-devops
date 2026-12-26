"""
Génère des données de test dans Odoo 19 (produits + stock, commandes confirmées, opportunités CRM).

ATTENTION : ce script ÉCRIT dans Odoo. C'est un outil à part, l'application Spring Boot reste en lecture seule.
Prérequis : modules Sales, CRM et Inventory installés. Aucune dépendance Python à installer.

Usage (PowerShell) :
    $env:ODOO_BASE_URL="http://localhost:8069"
    $env:ODOO_DATABASE="odoo_pfa"
    $env:ODOO_API_KEY="ta-cle"
    python seed_odoo.py
"""
import json
import os
import random
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta

BASE_URL = os.environ.get("ODOO_BASE_URL", "http://localhost:8069").rstrip("/")
DATABASE = os.environ.get("ODOO_DATABASE", "odoo_pfa")
API_KEY = os.environ.get("ODOO_API_KEY", "")

if not API_KEY:
    sys.exit("ODOO_API_KEY manquante. Definis-la avec $env:ODOO_API_KEY=\"...\"")

random.seed(42)


def call(model, method, body=None):
    req = urllib.request.Request(
        f"{BASE_URL}/json/2/{model}/{method}",
        data=json.dumps(body or {}).encode("utf-8"),
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "Authorization": f"Bearer {API_KEY}",
            "X-Odoo-Database": DATABASE,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")[:600]
        raise RuntimeError(f"{model}.{method} -> HTTP {e.code}: {detail}") from None
    except urllib.error.URLError as e:
        sys.exit(f"Odoo injoignable ({BASE_URL}) : {e.reason}")


def fmt(dt):
    return dt.strftime("%Y-%m-%d %H:%M:%S")


# ------------------------------------------------------------------ produits
PRODUCTS = [
    ("PFA-001", "Bureau ergonomique", 450.0, 25),
    ("PFA-002", "Chaise de bureau", 180.0, 60),
    ("PFA-003", "Lampe LED", 35.0, 120),
    ("PFA-004", "Ecran 24 pouces", 220.0, 40),
    ("PFA-005", "Clavier sans fil", 49.0, 90),
    ("PFA-006", "Souris optique", 19.0, 150),
    ("PFA-007", "Casque audio", 79.0, 8),
    ("PFA-008", "Armoire de rangement", 310.0, 0),
]


def seed_products():
    print("== Produits ==")
    codes = [p[0] for p in PRODUCTS]
    existing = call("product.product", "search_read", {
        "domain": [["default_code", "in", codes]],
        "fields": ["id", "default_code"],
    })
    by_code = {p["default_code"]: p["id"] for p in existing}
    for code, name, price, qty in PRODUCTS:
        if code in by_code:
            print(f"  deja present : {code}")
            continue
        vals = {"name": name, "default_code": code, "list_price": price,
                "type": "consu", "is_storable": True}
        try:
            tmpl_ids = call("product.template", "create", {"vals_list": [vals]})
        except RuntimeError as e:
            print(f"  (is_storable refuse, nouvel essai sans) {e}")
            vals.pop("is_storable")
            tmpl_ids = call("product.template", "create", {"vals_list": [vals]})
        prod = call("product.product", "search_read", {
            "domain": [["product_tmpl_id", "in", tmpl_ids]], "fields": ["id"], "limit": 1})
        by_code[code] = prod[0]["id"]
        print(f"  cree : {code} {name}")
    return by_code


def seed_stock(by_code):
    print("== Stock ==")
    try:
        wh = call("stock.warehouse", "search_read", {"domain": [], "fields": ["lot_stock_id"], "limit": 1})
        location_id = wh[0]["lot_stock_id"][0]
        for code, _name, _price, qty in PRODUCTS:
            if qty <= 0:
                continue
            quant_ids = call("stock.quant", "create", {
                "vals_list": [{"product_id": by_code[code], "location_id": location_id,
                               "inventory_quantity": qty}],
                "context": {"inventory_mode": True},
            })
            call("stock.quant", "action_apply_inventory", {"ids": quant_ids})
            print(f"  {code} : {qty} en stock")
    except Exception as e:  # le stock n'est pas bloquant pour la suite
        print(f"  ATTENTION stock non initialise : {e}")
        print("  -> Mets les quantites a la main : Inventory > Products > Update Quantity")


# ------------------------------------------------------------------ commandes
def seed_orders(by_code, n=18):
    print("== Commandes de vente ==")
    partners = call("res.partner", "search_read", {
        "domain": [["is_company", "=", True]], "fields": ["id", "name"], "limit": 12})
    if len(partners) < 3:
        partners = call("res.partner", "search_read", {
            "domain": [], "fields": ["id", "name"], "limit": 12})
    product_ids = list(by_code.values())
    created = 0
    for i in range(n):
        partner = random.choice(partners)
        when = datetime.utcnow() - timedelta(days=random.randint(1, 150), hours=random.randint(0, 23))
        lines = []
        for pid in random.sample(product_ids, random.randint(1, 3)):
            lines.append([0, 0, {"product_id": pid, "product_uom_qty": random.randint(1, 6)}])
        try:
            order_ids = call("sale.order", "create", {"vals_list": [{
                "partner_id": partner["id"],
                "date_order": fmt(when),
                "order_line": lines,
            }]})
            call("sale.order", "action_confirm", {"ids": order_ids})
            # la confirmation remet date_order a "maintenant" : on remet la date voulue
            call("sale.order", "write", {"ids": order_ids, "vals": {"date_order": fmt(when)}})
            created += 1
            print(f"  commande {created}/{n} : {partner['name']} le {when:%Y-%m-%d}")
        except RuntimeError as e:
            print(f"  echec commande : {e}")
    print(f"  {created} commandes confirmees")


# ------------------------------------------------------------------ CRM
OPPORTUNITIES = [
    "Refonte du parc informatique", "Equipement salle de reunion", "Contrat annuel mobilier",
    "Installation open space", "Commande ecrans pour agence", "Renouvellement licences",
    "Amenagement nouveau siege", "Projet teletravail", "Fourniture bureaux Casablanca",
    "Equipement centre de formation",
]


def seed_crm():
    print("== Opportunites CRM ==")
    stages = call("crm.stage", "search_read", {"domain": [], "fields": ["id", "name"], "order": "sequence"})
    partners = call("res.partner", "search_read", {
        "domain": [["is_company", "=", True]], "fields": ["id"], "limit": 12})
    if not stages:
        print("  aucune etape CRM trouvee, etape ignoree")
        return
    for name in OPPORTUNITIES:
        vals = {
            "name": name,
            "type": "opportunity",
            "expected_revenue": float(random.choice([2000, 5000, 8000, 12000, 20000, 35000])),
            "probability": float(random.choice([10, 25, 40, 60, 80])),
            "stage_id": random.choice(stages)["id"],
        }
        if partners:
            vals["partner_id"] = random.choice(partners)["id"]
        try:
            call("crm.lead", "create", {"vals_list": [vals]})
            print(f"  cree : {name}")
        except RuntimeError as e:
            print(f"  echec : {e}")


if __name__ == "__main__":
    print(f"Odoo : {BASE_URL}  base : {DATABASE}")
    codes = seed_products()
    seed_stock(codes)
    seed_orders(codes)
    seed_crm()
    print("Termine. Verifie dans Odoo : Sales, CRM, Inventory.")
