from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from services.bedrock_service import cookgpt_chat, generate_recipe
from services.dynamodb_service import delete_recipe, list_recipes, save_recipe, update_recipe

router = APIRouter(prefix="/api", tags=["recipes"])


class GenerateRecipeRequest(BaseModel):
    ingredientsText: str = ""
    imageS3Key: str | None = None
    videoS3Key: str | None = None
    language: str = "en"


class CookGPTRequest(BaseModel):
    message: str
    recipeContext: dict | None = None
    currentStep: int | None = None
    history: list[dict] | None = None
    language: str = "en"


class SaveRecipeRequest(BaseModel):
    recipeId: str | None = None
    name: str
    subtitle: str = ""
    prepTime: str = "15 mins"
    cookTime: str = "20 mins"
    servings: int = 2
    ingredients: list[dict] = []
    steps: list[dict] = []
    imageUrl: str = ""
    imageSearchTerm: str = ""
    isFavorite: bool = False


class UpdateRecipeRequest(BaseModel):
    name: str | None = None
    subtitle: str | None = None
    isFavorite: bool | None = None


@router.post("/generate-recipe")
def create_recipe(req: GenerateRecipeRequest):
    try:
        return generate_recipe(
            ingredients_text=req.ingredientsText,
            image_s3_key=req.imageS3Key,
            video_s3_key=req.videoS3Key,
            language=req.language,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/cookgpt")
def ask_cookgpt(req: CookGPTRequest):
    try:
        return cookgpt_chat(
            message=req.message,
            recipe_context=req.recipeContext,
            current_step=req.currentStep,
            history=req.history,
            language=req.language,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/recipes")
def get_recipes(favorites: bool = Query(default=False)):
    try:
        return {"recipes": list_recipes(favorites_only=favorites)}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/recipes")
def add_recipe(req: SaveRecipeRequest):
    try:
        return save_recipe(req.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.patch("/recipes/{recipe_id}")
def patch_recipe(recipe_id: str, req: UpdateRecipeRequest):
    try:
        return update_recipe(recipe_id, req.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.delete("/recipes/{recipe_id}")
def remove_recipe(recipe_id: str):
    try:
        return delete_recipe(recipe_id)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
