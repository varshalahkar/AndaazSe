from datetime import datetime, timezone
import uuid
import boto3
from config.settings import get_settings


def _table():
    settings = get_settings()
    ddb = boto3.resource("dynamodb", region_name=settings.aws_region)
    return ddb.Table(settings.dynamodb_table)


def list_recipes(favorites_only: bool = False) -> list[dict]:
    """List saved recipes sorted newest-first."""
    resp = _table().scan()
    items = resp.get("Items", [])
    if favorites_only:
        items = [i for i in items if i.get("isFavorite")]
    items.sort(key=lambda x: x.get("createdAt", ""), reverse=True)
    return items


def save_recipe(recipe: dict) -> dict:
    """Save a generated recipe to DynamoDB."""
    now = datetime.now(timezone.utc).isoformat()
    item = {
        "recipeId": recipe.get("recipeId") or uuid.uuid4().hex[:12],
        "name": recipe.get("name", "Untitled Recipe"),
        "subtitle": recipe.get("subtitle", ""),
        "prepTime": recipe.get("prepTime", "15 mins"),
        "cookTime": recipe.get("cookTime", "20 mins"),
        "servings": int(recipe.get("servings", 2)),
        "ingredients": recipe.get("ingredients", []),
        "steps": recipe.get("steps", []),
        "imageUrl": recipe.get("imageUrl", ""),
        "imageSearchTerm": recipe.get("imageSearchTerm", ""),
        "isFavorite": bool(recipe.get("isFavorite", False)),
        "createdAt": now,
    }
    _table().put_item(Item=item)
    return item


def update_recipe(recipe_id: str, updates: dict) -> dict:
    """Update recipe name, subtitle, or favorite flag."""
    allowed = {"name", "subtitle", "isFavorite"}
    filtered = {k: v for k, v in updates.items() if k in allowed and v is not None}
    if not filtered:
        return {"recipeId": recipe_id}

    expr_parts = []
    attr_names = {}
    attr_values = {}
    for idx, (key, val) in enumerate(filtered.items()):
        name_ph = f"#k{idx}"
        val_ph = f":v{idx}"
        expr_parts.append(f"{name_ph} = {val_ph}")
        attr_names[name_ph] = key
        attr_values[val_ph] = val

    resp = _table().update_item(
        Key={"recipeId": recipe_id},
        UpdateExpression="SET " + ", ".join(expr_parts),
        ExpressionAttributeNames=attr_names,
        ExpressionAttributeValues=attr_values,
        ReturnValues="ALL_NEW",
    )
    return resp.get("Attributes", {"recipeId": recipe_id})


def delete_recipe(recipe_id: str) -> dict:
    """Delete a recipe from DynamoDB."""
    _table().delete_item(Key={"recipeId": recipe_id})
    return {"deleted": True, "recipeId": recipe_id}
