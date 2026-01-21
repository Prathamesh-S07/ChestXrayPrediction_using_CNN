import os
os.environ['PROTOCOL_BUFFERS_PYTHON_IMPLEMENTATION'] = 'python'

import io
import numpy as np
from PIL import Image
from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
from tensorflow.keras.models import load_model

# -------------------- Flask App --------------------
app = Flask(__name__)
CORS(app)

# -------------------- Model Config --------------------
MODEL_PATH = "xray_diagnosis_final.h5"  # Replace with your .keras model
CATEGORIES = ['Covid', 'Normal', 'Pneumonia']

# -------------------- Load Model --------------------
try:
    # Optional: Limit GPU memory growth
    gpus = tf.config.list_physical_devices('GPU')
    if gpus:
        for gpu in gpus:
            tf.config.experimental.set_memory_growth(gpu, True)

    # Load model safely
    model = load_model(MODEL_PATH, compile=False)

    # Ensure input shape is extracted correctly
    input_shape = model.input_shape
    IMG_SIZE = (input_shape[1], input_shape[2])
    CHANNELS = input_shape[3]

    print("✅ Model loaded successfully")
    print("Input shape:", input_shape)

except Exception as e:
    print("❌ Model loading failed:", e)
    model = None
    IMG_SIZE = (224, 224)
    CHANNELS = 3

# -------------------- Image Preprocessing --------------------
def preprocess_image(image: Image.Image) -> np.ndarray:
    """Resize, normalize, and expand dims for model prediction."""
    if CHANNELS == 1:
        image = image.convert("L")
    else:
        image = image.convert("RGB")

    image = image.resize(IMG_SIZE)
    img_array = np.array(image, dtype=np.float32) / 255.0

    if CHANNELS == 1:
        img_array = np.expand_dims(img_array, axis=-1)

    img_array = np.expand_dims(img_array, axis=0)
    return img_array

# -------------------- Routes --------------------
@app.route("/predict", methods=["POST"])
def predict():
    if model is None:
        return jsonify({"error": "Model not loaded"}), 500

    if "image" not in request.files:
        return jsonify({"error": "No image file provided"}), 400

    try:
        file = request.files["image"]
        image = Image.open(io.BytesIO(file.read()))

        img = preprocess_image(image)
        predictions = model.predict(img)[0]

        predicted_index = int(np.argmax(predictions))
        confidence = float(predictions[predicted_index])

        response = {
            "label": CATEGORIES[predicted_index],
            "confidence": round(confidence * 100, 2),
            "predictions": {
                CATEGORIES[i]: round(float(predictions[i]) * 100, 2)
                for i in range(len(CATEGORIES))
            }
        }

        return jsonify(response)

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "model_loaded": model is not None
    })

# -------------------- Run Server --------------------
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=False)
