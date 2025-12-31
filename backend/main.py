from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from ultralytics import YOLO
from PIL import Image
import io
import os
import numpy as np
import base64

app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load models
# Adjust paths based on where the backend is run from. 
# Assuming backend is run from 'backend' directory and models are in '../models'
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(os.path.dirname(BASE_DIR), "models")

AXIAL_MODEL_PATH = os.path.join(MODELS_DIR, "axialBest Weights.pt")
CORONAL_MODEL_PATH = os.path.join(MODELS_DIR, "coronalBest weights.pt")

try:
    axial_model = YOLO(AXIAL_MODEL_PATH)
    print(f"Loaded Axial model from {AXIAL_MODEL_PATH}")
except Exception as e:
    print(f"Error loading Axial model: {e}")
    axial_model = None

try:
    coronal_model = YOLO(CORONAL_MODEL_PATH)
    print(f"Loaded Coronal model from {CORONAL_MODEL_PATH}")
except Exception as e:
    print(f"Error loading Coronal model: {e}")
    coronal_model = None

@app.get("/")
async def read_root():
    return {"message": "Kidney Detection API is running"}

@app.post("/predict")
async def predict(
    file: UploadFile = File(...),
    view_type: str = Form(...)
):
    if view_type not in ["axial", "coronal"]:
        raise HTTPException(status_code=400, detail="Invalid view type. Must be 'axial' or 'coronal'.")

    model = None
    if view_type == "axial":
        model = axial_model
    else:
        model = coronal_model

    if model is None:
        raise HTTPException(status_code=500, detail=f"Model for {view_type} view is not loaded.")

    try:
        # Read image
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
        
        # Run inference
        results = model(image)
        
        # Process results
        detections = []
        for result in results:
            # Generate annotated image
            im_array = result.plot()  # plot a BGR numpy array of predictions
            im = Image.fromarray(im_array[..., ::-1])  # RGB PIL image
            
            # Convert to base64 for display
            buffered = io.BytesIO()
            im.save(buffered, format="JPEG")
            img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")
            
            # Extract boxes and classes
            for box in result.boxes:
                detections.append({
                    "class": result.names[int(box.cls)],
                    "confidence": float(box.conf),
                    "bbox": box.xyxy.tolist()[0]
                })

        return JSONResponse(content={
            "detections": detections,
            "annotated_image": f"data:image/jpeg;base64,{img_str}"
        })

    except Exception as e:
        print(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
