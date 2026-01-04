import os
import torch
import torch.nn as nn
from flask import Flask, request, jsonify
from torchvision import models, transforms
from PIL import Image

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
NUM_CLASSES = 6
NUM_FRAMES = 16

CLASS_NAMES = [
    "BasketballDunk",
    "BenchPress",
    "BodyWeighSquats",
    "BreastStroke",
    "SoccerJuggling",
    "SoccerPenalty"
]

MODEL_PATH = "cnn_lstm_ucf101.pth"

class CNNLSTM(nn.Module):
    def __init__(self, num_classes):
        super().__init__()

        resnet = models.resnet50(weights=models.ResNet50_Weights.DEFAULT)
        self.cnn = nn.Sequential(*list(resnet.children())[:-1])
        self.feature_dim = 2048

        self.lstm = nn.LSTM(
            input_size=self.feature_dim,
            hidden_size=256,
            num_layers=1,
            batch_first=True
        )

        self.fc = nn.Linear(256, num_classes)

    def forward(self, x):
        B, T, C, H, W = x.shape
        x = x.view(B * T, C, H, W)

        with torch.no_grad():
            features = self.cnn(x)

        features = features.view(B, T, self.feature_dim)
        lstm_out, _ = self.lstm(features)
        out = self.fc(lstm_out[:, -1, :])
        return out


model = CNNLSTM(NUM_CLASSES).to(DEVICE)
model.load_state_dict(torch.load(MODEL_PATH, map_location=DEVICE))
model.eval()

transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

def load_video_frames(video_dir):
    frame_files = sorted(os.listdir(video_dir))
    frames = []

    for f in frame_files[:NUM_FRAMES]:
        img = Image.open(os.path.join(video_dir, f)).convert("RGB")
        img = transform(img)
        frames.append(img)

    while len(frames) < NUM_FRAMES:
        frames.append(frames[-1].clone())

    frames = torch.stack(frames)
    return frames.unsqueeze(0).to(DEVICE)

app = Flask(__name__)

@app.route("/predict", methods=["POST"])
def predict():
    if "frames_dir" not in request.form:
        return jsonify({"error": "frames_dir not provided"}), 400

    video_dir = request.form["frames_dir"]

    if not os.path.exists(video_dir):
        return jsonify({"error": "Directory not found"}), 404

    frames = load_video_frames(video_dir)

    with torch.no_grad():
        outputs = model(frames)
        _, predicted = torch.max(outputs, 1)

    action = CLASS_NAMES[predicted.item()]

    return jsonify({
        "prediction": action
    })

if __name__ == "__main__":
    app.run(debug=True)
